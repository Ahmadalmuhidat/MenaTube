import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware.js';
import ChannelService from '../services/channelService.js';
import UserService from '../services/userService.js';

export default class ChannelController {
  private channelService: ChannelService;
  private userService: UserService;

  constructor(channelService: ChannelService, userService: UserService) {
    this.channelService = channelService
    this.userService = userService
  }

  /**
   * @swagger
   * /api/channels/{id}:
   *   put:
   *     summary: Update a channel
   *     tags: [Channels]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/UpdateChannelSchema'
   *     responses:
   *       200:
   *         description: Channel updated
   */
  async update(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const files = req.files as any;
    const imageFile = files?.image?.[0];
    const bannerFile = files?.banner?.[0];

    const channel = await this.channelService.update(user.id, req.body, imageFile, bannerFile);
    res.status(200).json(channel);
  }

  /**
   * @swagger
   * /api/channels:
   *   post:
   *     summary: Create a channel
   *     tags: [Channels]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               name:
   *                 type: string
   *               description:
   *                 type: string
   *             required:
   *               - name
   *     responses:
   *       201:
   *         description: Channel created
   */
  async create(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const existingChannel = await this.channelService.getByUserId(user.id);
    if (existingChannel) {
      return res.status(400).json({ error: 'Channel already exists for this user' });
    }

    const { name, description } = req.body;
    const channel = await this.channelService.create(user.id, name, description);
    res.status(201).json(channel);
  }

  /**
   * @swagger
   * /api/channels/me:
   *   get:
   *     summary: Get my channel
   *     tags: [Channels]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Channel
   */
  async getMyChannel(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const channel = await this.channelService.getByUserId(user.id);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    res.status(200).json(channel);
  }

  /**
   * @swagger
   * /api/channels/{id}:
   *   get:
   *     summary: Get channel by ID
   *     tags: [Channels]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Channel
   */
  async getChannelById(req: AuthRequest, res: Response) {
    const user = await this.userService.getUser(req);

    const channel = await this.channelService.getById(req.params.id as string, user?.id);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    res.status(200).json(channel);
  }

  /**
   * @swagger
   * /api/channels/{id}/subscribe:
   *   post:
   *     summary: Subscribe to a channel
   *     tags: [Channels]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Subscribed successfully
   */
  async subscribe(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    await this.channelService.subscribe(req.params.id as string, user.id);
    res.status(200).json({ message: "Subscribed successfully" });
  }

  /**
   * @swagger
   * /api/channels/{id}/unsubscribe:
   *   post:
   *     summary: Unsubscribe from a channel
   *     tags: [Channels]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Unsubscribed successfully
   */
  async unsubscribe(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    await this.channelService.unsubscribe(req.params.id as string, user.id);
    res.status(200).json({ message: "Unsubscribed successfully" });
  }

  /**
   * @swagger
   * /api/channels/subscribed:
   *   get:
   *     summary: Get subscribed channels
   *     tags: [Channels]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Subscribed channels
   */
  async getSubscribedChannels(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const channels = await this.channelService.getSubscribedChannels(user.id);
    res.status(200).json(channels);
  }

  /**
   * @swagger
   * /api/channels/subscription-feed:
   *   get:
   *     summary: Get subscription feed
   *     tags: [Channels]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Subscription feed
   */
  async getSubscriptionFeed(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const videos = await (this.channelService as any).getSubscriptionFeed(user.id);
    res.status(200).json(videos);
  }
}

