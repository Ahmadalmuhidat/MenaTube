import json
import logging
import time
import pika

from app.config.env import AppConfig
from app.entities.video import Video
from app.core.video_processor import VideoProcessor

logger = logging.getLogger(__name__)


class RabbitMQConsumer:
  def __init__(self, config: AppConfig, processor: VideoProcessor):
    self.config = config
    self.processor = processor
    self.connection = None
    self.channel = None

  def _connect(self):
    if self.config.rabbit_url.startswith("amqp://"):
      params = pika.URLParameters(self.config.rabbit_url)
    else:
      params = pika.ConnectionParameters(host=self.config.rabbit_url)

    for i in range(5):
      try:
        logger.info(f"Connecting to RabbitMQ (attempt {i+1}/5) at {self.config.rabbit_url}...")
        self.connection = pika.BlockingConnection(params)
        break
      except pika.exceptions.AMQPConnectionError:
        logger.warning("RabbitMQ not ready, retrying in 5 seconds...")
        time.sleep(5)

    if not self.connection:
      raise Exception("Could not connect to RabbitMQ after retries.")

    self.channel = self.connection.channel()
    self.channel.queue_declare(queue=self.config.queue_name, durable=True)

    # Declare Dead Letter Queue (DLQ)
    self.dlq_queue = f"{self.config.queue_name}_dlq"
    self.channel.queue_declare(queue=self.dlq_queue, durable=True)

    logger.info(f"Successfully connected to RabbitMQ queue: {self.config.queue_name} (DLQ: {self.dlq_queue})")

  def _send_to_dlq(self, ch, body, error_message: str):
    try:
      headers = {
        "x-original-queue": self.config.queue_name,
        "x-failed-at": time.time(),
        "x-error-message": str(error_message),
      }
      ch.basic_publish(
        exchange="",
        routing_key=self.dlq_queue,
        body=body,
        properties=pika.BasicProperties(
          delivery_mode=2,  # make message persistent
          headers=headers
        )
      )
      logger.warning(f"Routed corrupted/failed message to DLQ: {self.dlq_queue}")
    except Exception as dlq_err:
      logger.error(f"Failed to publish to DLQ: {dlq_err}")

  def _callback(self, ch, method, properties, body):
    try:
      data = json.loads(body)
      video = Video(
        id=data["videoId"],
        url=data["videoUrl"],
        title=data["title"]
      )
      
      success = self.processor.process_video(video)
      
      if success:
        ch.basic_ack(method.delivery_tag)
      else:
        requeue = not method.redelivered
        if not requeue:
          logger.error(f"Processing failed for message {method.delivery_tag} after retry. Routing to DLQ.")
          self._send_to_dlq(ch, body, "Processing failed after retry")
        else:
          logger.warning(f"Processing failed for message {method.delivery_tag}. Retrying once.")
        ch.basic_nack(method.delivery_tag, requeue=requeue)
    except Exception as e:
      logger.exception(f"Unexpected error handling queue message: {e}")
      try:
        requeue = getattr(method, 'redelivered', False) is False
        if not requeue:
          self._send_to_dlq(ch, body, f"Fatal error: {e}")
        ch.basic_nack(method.delivery_tag, requeue=requeue)
      except Exception as nack_error:
        logger.error(f"Could not NACK failed message: {nack_error}")

  def start(self):
    self._connect()
    self.channel.basic_consume(
      queue=self.config.queue_name,
      on_message_callback=self._callback
    )
    logger.info(f"Waiting for messages on queue: {self.config.queue_name}. To exit press CTRL+C")
    try:
      self.channel.start_consuming()
    except pika.exceptions.ConnectionClosedByBroker:
      logger.info("RabbitMQ connection closed by broker.")
    except pika.exceptions.AMQPChannelError as e:
      logger.info(f"RabbitMQ channel error: {e}")
    except KeyboardInterrupt:
      logger.info("Consumer stopped by KeyboardInterrupt.")
      self.stop()
    except Exception as e:
      logger.exception(f"Exception during message consumption: {e}")
      self.stop()

  def stop(self):
    logger.info("Stopping RabbitMQ Consumer...")
    if self.channel and not self.channel.is_closed:
      try:
        self.channel.stop_consuming()
      except Exception as e:
        logger.debug(f"Failed to stop consuming channel cleanly: {e}")
    if self.connection and not self.connection.is_closed:
      try:
        self.connection.close()
        logger.info("RabbitMQ connection closed cleanly.")
      except Exception as e:
        logger.error(f"Failed to close RabbitMQ connection cleanly: {e}")
