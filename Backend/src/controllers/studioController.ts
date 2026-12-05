import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware.js';
import StudioRepository from '../repositories/studioRepository.js';
import UserService from '../services/userService.js';
import StorageStrategy from 'providers/storageStrategy.js';

export default class StudioController {
  private studioRepository: StudioRepository;
  private userService: UserService;
  private storageStrategy: StorageStrategy;

  constructor(studioRepository: StudioRepository, userService: UserService, storageStrategy: StorageStrategy) {
    this.studioRepository = studioRepository;
    this.userService = userService;
    this.storageStrategy = storageStrategy;
  }

  /**
   * @swagger
   * /api/studio/stats:
   *   get:
   *     summary: Get channel stats
   *     tags: [Studio]
   *     responses:
   *       200:
   *         description: Channel stats
   */
  async getStats(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const stats = await this.studioRepository.getChannelStats(user.id);
    if (!stats) {
      return res.status(404).json({ message: "Channel not found" });
    }

    res.status(200).json(stats);
  }

  /**
   * @swagger
   * /api/studio/videos:
   *   get:
   *     summary: Get channel videos
   *     tags: [Studio]
   *     responses:
   *       200:
   *         description: Channel videos
   */
  async getVideos(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const videos = await this.studioRepository.getChannelVideos(user.id);
    const preparedVideos = await Promise.all(
      videos.map(async (video: any) => {
        const signedThumbnailUrl = video.thumbnailUrl ? await this.storageStrategy.getSignedUrl(video.thumbnailUrl) : video.thumbnailUrl;
        return { ...video, thumbnailUrl: signedThumbnailUrl };
      })
    );

    res.status(200).json(preparedVideos);
  }
}
