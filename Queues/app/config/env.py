import os


class AppConfig:
  def __init__(self):
    self.database_url: str = os.getenv("DATABASE_URL", "")
    self.rabbit_url: str = os.getenv("RABBITMQ_URL", "localhost")
    self.queue_name: str = os.getenv("QUEUE_NAME", "video_processing")
    self.original_bucket: str = os.getenv("ORIGINAL_BUCKET", "menatube")
    self.processed_bucket: str = os.getenv("PROCESSED_BUCKET", "menatube-processed")
    self.credentials_path: str = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "./secrets/google-cloud.json")