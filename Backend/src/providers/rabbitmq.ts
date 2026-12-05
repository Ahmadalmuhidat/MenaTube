import amqp, { Connection, Channel } from 'amqplib';
import logger from '../config/logger.js';

export default class RabbitMQProvider {
  private url: string;
  private connection: Connection | null;
  private channel: Channel | null;

  constructor() {
    this.url = process.env.RABBITMQ_URL || 'amqp://localhost';
    this.connection = null;
    this.channel = null;
  }

  /**
   * @description connect to RabbitMQ
   */
  async connect() {
    if (this.connection) {
      return;
    }

    try {
      this.connection = await amqp.connect(this.url) as any;
      this.channel = await (this.connection as any).createChannel();
      logger.info('[RabbitMQ] Connected successfully');
    } catch (error) {
      logger.error({ err: error }, '[RabbitMQ] Connection failed');
      throw error;
    }
  }

  /**
   * @description publish message to queue
   * @param queue queue name
   * @param message message to publish
   */
  async publish(queue: string, message: any) {
    if (!this.channel) {
      await this.connect();
    }

    if (this.channel) {
      await this.channel.assertQueue(queue, { durable: true });
      await this.channel.assertQueue(`${queue}_dlq`, { durable: true });
      this.channel.sendToQueue(queue, Buffer.from(JSON.stringify(message)), {
        persistent: true
      });
    }
  }

  /**
   * @description close RabbitMQ connection
   */
  async close() {
    if (this.connection) {
      await (this.connection as any).close();
    }
  }
}
