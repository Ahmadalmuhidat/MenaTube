import UserService from "../services/userService.js";
import { Request, Response } from 'express';

export default class UserController {
  private userService: UserService;

  constructor(storageStrategy: any, videoService: any) {
    this.userService = new UserService(storageStrategy, videoService);
  }

  /**
   * @swagger
   * /api/users:
   *   get:
   *     summary: Get all users
   *     tags: [Users]
   *     responses:
   *       200:
   *         description: Users
   */
  async getUsers(req: Request, res: Response) {
    const users = await this.userService.getUsers();
    return res.status(200).json(users);
  }

  /**
   * @swagger
   * /api/users/clerk-webhook:
   *   post:
   *     summary: Handle clerk webhook
   *     tags: [Users]
   *     responses:
   *       200:
   *         description: Webhook handled
   */
  async handleClerkWebhook(req: Request, res: Response) {
    return await this.userService.handleClerkWebhook(req, res);
  }
}