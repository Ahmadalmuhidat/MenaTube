import { Request, Response } from 'express';
import { Webhook } from 'svix';
import UserRepository from "../repositories/userRepository.js";
import ChannelService from "./channelService.js";
import logger from '../config/logger.js';
import { AuthRequest } from 'middlewares/authMiddleware.js';

export default class UserService {
  private userRepository: UserRepository;
  private channelService: ChannelService;

  constructor(storageStrategy: any, videoService: any) {
    this.userRepository = new UserRepository();
    this.channelService = new ChannelService(storageStrategy, videoService);
  }

  /**
   * @description Get user by Clerk ID
   * @param req Request object
   * @returns User or null if not found
   */
  async getUser(req: AuthRequest) {
    const clerkId = req.auth?.userId;
    if (!clerkId) return null;

    return await this.userRepository.findByClerkId(clerkId);
  }

  /**
   * @description Get current user
   * @param req Request object
   * @param res Response object
   * @returns Current user or null if unauthorized
   */
  async getCurrentUser(req: AuthRequest, res: Response) {
    const user = await this.getUser(req);
    if (!user) return null;
    return user;
  }

  /**
   * @description Get all users
   * @returns All users
   */
  async getUsers() {
    return await this.userRepository.getUsers();
  }

  /**
   * @description Handle Clerk webhook
   * @param req Request object
   * @param res Response object
   * @returns Response
   */
  async handleClerkWebhook(req: Request, res: Response) {
    try {
      const event = await this.verifyWebhook(req);
      const userData = await this.extractUserData(event);

      await this.processUserEvent(userData);

      return res.status(200).json({ message: 'Success' });
    } catch (err: any) {
      logger.error({ err }, 'Webhook processing failed');
      const statusCode = err.message === 'Missing CLERK_SIGNING_SECRET' ? 500 : 400;
      return res.status(statusCode).json({ error: err.message });
    }
  }

  /**
   * @description Verify webhook
   * @param req Request object
   * @returns Verified webhook
   */
  private async verifyWebhook(req: Request) {
    const WEBHOOK_SECRET = process.env.CLERK_SIGNING_SECRET;
    if (!WEBHOOK_SECRET) {
      throw new Error('Missing CLERK_SIGNING_SECRET');
    }

    const payload = (req as any).rawBody
      ? (req as any).rawBody.toString('utf8')
      : (typeof req.body === 'string' ? req.body : JSON.stringify(req.body));

    const headers = req.headers;
    const webhook = new Webhook(WEBHOOK_SECRET);

    try {
      return webhook.verify(payload, {
        "svix-id": headers["svix-id"] as string,
        "svix-timestamp": headers["svix-timestamp"] as string,
        "svix-signature": headers["svix-signature"] as string,
      });
    } catch (err) {
      throw new Error('Verification failed');
    }
  }

  /**
   * @description Extract user data from event
   * @param event Event object
   * @returns User data
   */
  private async extractUserData(event: any) {
    const { id, first_name, last_name, image_url } = event.data;
    const name = `${first_name ?? ''} ${last_name ?? ''}`.trim();

    return {
      clerkId: id,
      name,
      image: image_url,
      eventType: event.type
    };
  }

  /**
   * @description Process user event
   * @param userData User data
   * @returns Void
   */
  private async processUserEvent(userData: any) {
    const savedUser = await this.userRepository.save(userData);

    if (userData.eventType === "user.created" && savedUser) {
      await this.channelService.create(
        savedUser.id,
        userData.name,
        `The legendary channel of ${userData.name}`
      );
    }
  }
}