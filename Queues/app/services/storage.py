import os
import json
import logging
import urllib.parse

from abc import ABC, abstractmethod
from google.cloud import storage
from google.oauth2 import service_account

logger = logging.getLogger(__name__)


class StorageService(ABC):
  @abstractmethod
  def download_video(self, video_url: str, video_id: str, temp_dir: str = None) -> str:
    """Downloads a video and returns the local file path."""
    pass

  @abstractmethod
  def upload_file(self, video_id: str, resolution: str, file_path: str) -> str:
    """Uploads a transcoded video and returns the remote blob path."""
    pass

  @abstractmethod
  def delete_original(self, video_url: str) -> None:
    """Deletes the original video file from the upload/source bucket."""
    pass


class GCSStorageService(StorageService):
  def __init__(self, original_bucket_name: str, processed_bucket_name: str, credentials_path: str = None):
    self.original_bucket_name = original_bucket_name
    self.processed_bucket_name = processed_bucket_name
    
    # 1. Prioritize raw JSON string passed via env (highly recommended for production)
    gcp_credentials_json = os.getenv("GCP_CREDENTIALS_JSON")
    
    if gcp_credentials_json:
      logger.info("Initializing GCS Client using in-memory GCP_CREDENTIALS_JSON environment variable.")
      try:
        creds_info = json.loads(gcp_credentials_json)
        credentials = service_account.Credentials.from_service_account_info(creds_info)
        self.client = storage.Client(credentials=credentials)
      except Exception as e:
        logger.error(f"Failed to load GCS client using GCP_CREDENTIALS_JSON env: {e}. Falling back to defaults.")
        self.client = storage.Client()
        
    # 2. Fall back to standard GOOGLE_APPLICATION_CREDENTIALS file path if provided
    elif credentials_path and os.path.exists(credentials_path):
      logger.info(f"Initializing GCS Client using credentials file: {credentials_path}")
      if not os.path.isabs(credentials_path):
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        credentials_path = os.path.join(base_dir, credentials_path)
      
      os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = credentials_path
      self.client = storage.Client()
      
    # 3. Fall back to Application Default Credentials (ADC)
    else:
      logger.info("Initializing GCS Client using Application Default Credentials (ADC).")
      self.client = storage.Client()

  def _parse_gcs_url(self, video_url: str) -> tuple[str, str]:
    parts = video_url.split("/")
    bucket = parts[3]
    blob_path = urllib.parse.unquote("/".join(parts[4:]))
    return bucket, blob_path

  def download_video(self, video_url: str, video_id: str, temp_dir: str = None) -> str:
    _, blob_path = self._parse_gcs_url(video_url)
    bucket = self.client.bucket(bucket_name)
    blob = bucket.blob(blob_path)
    
    local_file = f"temp_{video_id}_raw.mp4"
    if temp_dir:
      local_file = os.path.join(temp_dir, local_file)
      
    blob.download_to_filename(local_file)
    logger.info(f"Downloaded {blob_path} from bucket {bucket_name} to {local_file}")
    return local_file

  def upload_file(self, video_id: str, resolution: str, file_path: str) -> str:
    bucket = self.client.bucket(self.processed_bucket_name)
    blob_name = f"videos/{video_id}/{resolution}.mp4"
    blob = bucket.blob(blob_name)
    blob.upload_from_filename(file_path)
    logger.info(f"Uploaded {file_path} to {blob_name} in bucket {self.processed_bucket_name}")
    return blob_name

  def delete_original(self, video_url: str) -> None:
    _, blob_path = self._parse_gcs_url(video_url)
    bucket = self.client.bucket(self.original_bucket_name)
    blob = bucket.blob(blob_path)
    blob.delete()
    logger.info(f"Deleted original {blob_path} from bucket {self.original_bucket_name}")
