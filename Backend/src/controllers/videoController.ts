import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware.js';
import VideoService from '../services/videoService.js';
import UserService from '../services/userService.js';
import ChannelService from '../services/channelService.js';
import RecommendationService from '../services/recommendationService.js';
import RedisClient from '../providers/redis.js';

export default class VideoController {
  private videoService: VideoService;
  private channelService: ChannelService;
  private userService: UserService;
  private recommendationService: RecommendationService;
  private redisClient: RedisClient;

  constructor(
    videoService: VideoService,
    channelService: ChannelService,
    userService: UserService,
    recommendationService: RecommendationService,
    redisClient: RedisClient = RedisClient.getInstance()
  ) {
    this.videoService = videoService;
    this.channelService = channelService;
    this.userService = userService;
    this.recommendationService = recommendationService;
    this.redisClient = redisClient;
  }

  /**
   * @swagger
   * /api/videos:
   *   get:
   *     summary: Get videos feed
   *     tags: [Videos]
   *     parameters:
   *       - in: query
   *         name: cursor
   *         schema:
   *           type: string
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *       - in: query
   *         name: category
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Videos feed
   */
  async feed(req: Request, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    const { cursor, limit, category } = req.query;

    const pageLimit = limit ? parseInt(limit, 10) : 12;

    if (category) {
      const result = await this.videoService.getByCategory(category, {
        cursor: cursor,
        limit: pageLimit,
      });

      return res.status(200).json(result);
    }

    // eg: feed:userId:cursor:limit
    const cacheKey = [
      'feed',
      user?.id ?? 'guest',
      cursor ?? 'start',
      pageLimit,
    ].join(':');

    // Try cache first
    const cached = await this.redisClient.getJson<typeof result>(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    // Cache miss
    const result = await this.recommendationService.getRecommendations(
      user?.id ?? null,
      {
        cursor: cursor,
        limit: pageLimit,
      }
    );

    // Cache feed for 60 seconds
    await this.redisClient.setJson(
      cacheKey,
      result,
      60
    );

    return res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos/subscriptions:
   *  get:
   *    summary: Get subscriptions feed
   *    tags: [Videos]
   *    security:
   *      - bearerAuth: []
   *  responses:
   *    200:
   *    description: Subscriptions feed  
   */
  async getSubscriptionsFeed(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const { cursor, limit } = req.query;
    const result = await this.channelService.getSubscriptionsFeed(user.id, {
      cursor: cursor,
      limit: limit ? parseInt(limit) : 12
    });

    res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos/search/{query}:
   *   get:
   *     summary: Search videos
   *     tags: [Videos]
   *     parameters:
   *       - in: path
   *         name: query
   *         required: true
   *         schema:
   *           type: string
   *       - in: query
   *         name: cursor
   *         schema:
   *           type: string
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *       - in: query
   *         name: sortBy
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Search results
   */
  async search(req: Request, res: Response) {
    const { cursor, limit, sortBy } = req.query;
    const result = await this.videoService.search(req.params.query as string, {
      cursor: cursor,
      limit: limit ? parseInt(limit) : 12,
      sortBy: (sortBy) || 'latest'
    });

    res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos/history:
   *   get:
   *     summary: Get watch history
   *     tags: [Videos]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Watch history
   */
  async history(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const { cursor, limit } = req.query;
    const result = await this.videoService.getWatchHistory(user.id, {
      cursor: cursor,
      limit: limit ? parseInt(limit) : 12
    });

    res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos/watch-later:
   *   get:
   *     summary: Get watch later videos
   *     tags: [Videos]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Watch later videos
   */
  async getWatchLater(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const { cursor, limit } = req.query;
    const result = await this.videoService.getWatchLater(user.id, {
      cursor: cursor,
      limit: limit ? parseInt(limit) : 12
    });

    res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos/watch-later/{id}/toggle:
   *   post:
   *     summary: Toggle watch later
   *     tags: [Videos]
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
   *         description: Toggle watch later status success
   */
  async toggleWatchLater(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const result = await this.videoService.toggleWatchLater(req.params.id as string, user.id);
    res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos/suggestions/{id}:
   *   get:
   *     summary: Get suggestions
   *     tags: [Videos]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Suggestions
   */
  async suggestions(req: Request, res: Response) {
    const videos = await this.recommendationService.suggestions(req.params.id as string);
    res.status(200).json(videos);
  }

  /**
   * @swagger
   * /api/videos/{id}:
   *   get:
   *     summary: Get video by ID
   *     tags: [Videos]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Video by ID
   */
  async getById(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    const video = user 
      ? await this.videoService.getVideoById(req.params.id as string, user.id) 
      : await this.videoService.getVideoById(req.params.id as string);

    if (!video) {
      return res.status(404).json({ message: "Video not found" });
    }

    res.status(200).json(video);
  }

  /**
   * @swagger
   * /api/videos/upload-url:
   *   post:
   *     summary: Get presigned direct-to-cloud upload URL
   *     tags: [Videos]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [fileName, contentType]
   *             properties:
   *               fileName:
   *                 type: string
   *               contentType:
   *                 type: string
   *               type:
   *                 type: string
   *                 enum: [video, thumbnail]
   *     responses:
   *       200:
   *         description: Presigned upload URL generated successfully
   */
  async getUploadUrl(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const channel = await this.channelService.getByUserId(user.id);
    if (!channel) {
      return res.status(400).json({ message: "You must create a channel to upload videos." });
    }

    const { fileName, contentType, type } = req.body;
    const result = await this.videoService.getUploadUrl(fileName, contentType, type);

    res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos:
   *   post:
   *     summary: Upload new video
   *     tags: [Videos]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateVideoSchema'
   *     responses:
   *       201:
   *         description: Video created successfully
   */
  async uploadVideo(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const channel = await this.channelService.getByUserId(user.id);
    if (!channel) {
      return res.status(400).json({ message: "You must create a channel to upload videos." });
    }

    req.body.channelId = channel.id;
    const newVideo = await this.videoService.createVideo(req.body, req.files);

    res.status(201).json(newVideo);
  }

  /**
   * @swagger
   * /api/videos/{id}:
   *   delete:
   *     summary: Delete video
   *     tags: [Videos]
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
   *         description: Delete video
   */
  async deleteVideo(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const videoId = req.params.id as string;
    const video = await this.videoService.getVideoById(videoId);
    if (!video) {
      return res.status(404).json({ message: "Video not found" });
    }

    const channel = await this.channelService.getByUserId(user.id);
    if (!channel || channel.id !== video.channelId) {
      return res.status(403).json({ message: "Forbidden: You don't own this video" });
    }

    await this.videoService.deleteVideo(videoId);
    res.status(200).json({ message: 'Video deleted successfully' });
  }

  /**
   * @swagger
   * /api/videos/{id}:
   *   put:
   *     summary: Update video
   *     tags: [Videos]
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
   *         description: Update video
   */
  async updateVideo(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const updatedVideo = await this.videoService.updateVideo(
      req.params.id as string,
      user.id,
      req.body,
      req.files
    );
    res.status(200).json(updatedVideo);
  }

  /**
   * @swagger
   * /api/videos/view:
   *   post:
   *     summary: View video
   *     tags: [Videos]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/VideoIdSchema'
   *     responses:
   *       200:
   *         description: View video
   */
  async view(req: AuthRequest, res: Response) {
    const user = await this.userService.getUser(req);
    const { videoId } = req.body;
    if (!videoId) {
      return res.status(400).json({ error: 'videoId is required' });
    }

    await this.videoService.viewVideo(videoId, user?.id || null);
    res.status(200).json({ message: 'Video viewed successfully' });
  }

  /**
   * @swagger
   * /api/videos/like:
   *   post:
   *     summary: Like video
   *     tags: [Videos]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/VideoIdSchema'
   *     responses:
   *       200:
   *         description: Watch history
   */
  async like(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const result = await this.videoService.toggleLike(req.body.videoId, user.id);
    res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos/dislike:
   *   post:
   *     summary: Dislike video
   *     tags: [Videos]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/VideoIdSchema'
   *     responses:
   *       200:
   *         description: Watch history
   */
  async dislike(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const result = await this.videoService.toggleDislike(req.body.videoId, user.id);
    res.status(200).json(result);
  }

  /**
   * @swagger
   * /api/videos/comment:
   *   post:
   *     summary: Add comment
   *     tags: [Videos]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateCommentSchema'
   *     responses:
   *       200:
   *         description: Add comment
   */
  async comment(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const { videoId, content } = req.body;
    const comment = await this.videoService.addComment(videoId, user.id, content);
    res.status(200).json({ message: 'Comment added successfully', comment });
  }

  /**
   * @swagger
   * /api/videos/comment/{id}:
   *   delete:
   *     summary: Delete comment
   *     tags: [Videos]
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
   *         description: Delete comment
   */
  async deleteComment(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    await this.videoService.deleteComment(req.params.id as string, user.id);
    res.status(200).json({ message: 'Comment deleted successfully' });
  }

  /**
   * @swagger
   * /api/videos/liked:
   *   get:
   *     summary: Get liked videos
   *     tags: [Videos]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Liked videos
   */
  async getLikedVideos(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const { cursor, limit } = req.query;
    const result = await this.videoService.getLikedVideos(user.id, {
      cursor: cursor,
      limit: limit ? parseInt(limit) : 12
    });
    res.status(200).json(result);
  }
}
