import logging
import tempfile

from app.entities.video import Video
from app.config.env import AppConfig
from app.config.database import Database
from app.services.storage import StorageService
from app.services.transcoder import TranscoderService

logger = logging.getLogger(__name__)


class VideoProcessor:
  def __init__(
    self,
    config: AppConfig,
    db: Database,
    storage_service: StorageService,
    transcoder_service: TranscoderService
  ):
    self.config = config
    self.db = db
    self.storage_service = storage_service
    self.transcoder_service = transcoder_service

  def process_video(self, video: Video) -> bool:
    logger.info(f"Starting processing workflow for video: {video.title} (ID: {video.id})")

    # Use a temporary directory context to ensure absolute local storage safety and isolation
    with tempfile.TemporaryDirectory(prefix=f"video_proc_{video.id}_") as temp_dir:
      logger.info(f"Isolated temp workspace created at: {temp_dir}")
      try:
        # 1. Download original video into local temp workspace
        raw_path = self.storage_service.download_video(video.url, video.id, temp_dir=temp_dir)
        
        # 2. Transcode into multiple resolutions in temp workspace
        processed_files = self.transcoder_service.transcode_all(raw_path, video.id, temp_dir=temp_dir)
        
        # --- Strict Transcoding Validation ---
        if not processed_files:
          raise Exception("Transcoding yielded 0 successful outputs. Aborting to prevent data loss.")
        
        # 3. Upload all transcoded versions
        for res, path in processed_files:
          self.storage_service.upload_file(video.id, res, path)

        # 4. Update metadata in PostgreSQL
        resolutions = [res for res, _ in processed_files]
        self._update_metadata(video.id, resolutions)

        # 5. Delete original video from incoming bucket
        self.storage_service.delete_original(video.url)

        logger.info(f"Successfully processed and published video {video.id}")
        return True

      except Exception as e:
        logger.error(f"Processing failed for video {video.id}: {e}", exc_info=True)
        return False
      # TemporaryDirectory context will automatically sweep the temp_dir clean on exit, preventing any file leaks.

  def _update_metadata(self, video_id: str, resolutions: list[str]) -> None:
    if not self.db:
      raise Exception("Database is not connected.")

    self.db.update_video_metadata(video_id, resolutions)
