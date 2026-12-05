import json
import logging
import datetime
from abc import ABC, abstractmethod

logger = logging.getLogger(__name__)


class Database(ABC):
  @abstractmethod
  def connect(self):
    pass
  
  @abstractmethod
  def disconnect(self):
    pass

  @abstractmethod
  def update_video_metadata(self, video_id: str, resolutions: list[str]) -> bool:
    pass


class PostgresDatabase(Database):
  """PostgreSQL database provider using native JSONB field for Video metadata."""
  def __init__(self, connection_url: str):
    self.connection_url = connection_url
    self.connection = None

  def connect(self):
    if not self.connection_url:
      logger.warning("No DATABASE_URL provided for PostgresDatabase.")
      return
    try:
      import psycopg2
      self.connection = psycopg2.connect(self.connection_url)
      self.connection.autocommit = True
      logger.info("Connected to PostgreSQL database.")
    except Exception as e:
      logger.error(f"Failed to connect to PostgreSQL: {e}")
      self.connection = None

  def disconnect(self):
    if self.connection and not self.connection.closed:
      self.connection.close()
      logger.info("Disconnected from PostgreSQL database.")

  def update_video_metadata(self, video_id: str, resolutions: list[str]) -> bool:
    if not self.connection or self.connection.closed:
      self.connect()
    if not self.connection or self.connection.closed:
      logger.error("Postgres connection is unavailable.")
      return False

    metadata_payload = json.dumps({
      "resolutions": resolutions,
      "transcodingDetails": {
        "resolutions": resolutions,
        "codec": "h264",
        "container": "mp4"
      },
      "updatedAt": datetime.datetime.utcnow().isoformat()
    })

    try:
      with self.connection.cursor() as cur:
        query = """
          UPDATE "Video"
          SET "metadata" = COALESCE("metadata", '{}'::jsonb) || %s::jsonb,
              "updatedAt" = NOW()
          WHERE "id" = %s;
        """
        cur.execute(query, (metadata_payload, video_id))
        logger.info(f"PostgreSQL metadata updated for video {video_id} with resolutions: {resolutions}")
        return True
    except Exception as e:
      logger.error(f"Failed to update video metadata in PostgreSQL: {e}")
      return False

