import logging
import sys
import signal

from app.config.env import AppConfig
from app.config.database import PostgresDatabase
from app.services.storage import GCSStorageService
from app.services.transcoder import FFmpegTranscoderService
from app.core.video_processor import VideoProcessor
from app.core.consumer import RabbitMQConsumer

# Configure logging
logging.basicConfig(
  level=logging.INFO,
  format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
  handlers=[
    logging.StreamHandler(sys.stdout)
  ]
)
logger = logging.getLogger("main")


def main():
  config = AppConfig()

  # 1. Initialize and connect database (PostgreSQL with native JSONB metadata)
  db = PostgresDatabase(connection_url=config.database_url)
  db.connect()

  consumer = None
  try:
    # 2. Initialize infrastructure services
    storage_service = GCSStorageService(
      original_bucket_name=config.original_bucket,
      processed_bucket_name=config.processed_bucket,
      credentials_path=config.credentials_path
    )
    transcoder_service = FFmpegTranscoderService()

    # 3. Initialize core video processor with injected services
    processor = VideoProcessor(
      config=config,
      db=db,
      storage_service=storage_service,
      transcoder_service=transcoder_service
    )

    # 4. Initialize queue consumer
    consumer = RabbitMQConsumer(config=config, processor=processor)

    # 5. Handle standard OS termination signals
    def handle_shutdown(signum, frame):
      logger.info(f"Received shutdown signal ({signum}). Initiating graceful shutdown...")
      if consumer:
        consumer.stop()

    signal.signal(signal.SIGINT, handle_shutdown)
    signal.signal(signal.SIGTERM, handle_shutdown)

    # Start consuming messages
    consumer.start()

  except Exception as e:
    logger.exception(f"Unhandled exception in main execution loop: {e}")
  finally:
    # 6. Clean database connection on exit
    db.disconnect()
    logger.info("Disconnected from database.")


if __name__ == "__main__":
  main()
