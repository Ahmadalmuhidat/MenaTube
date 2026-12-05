import express from 'express';
import multer from 'multer';
import VideoController from '../controllers/videoController.js';
import VideoService from '../services/videoService.js';
import ChannelService from '../services/channelService.js';
import UserService from '../services/userService.js';
import RecommendationService from '../services/recommendationService.js';
import StorageStrategy from '../providers/storageStrategy.js';
import GoogleStorage from '../providers/googleStorage.js';
import RabbitMQProvider from '../providers/rabbitmq.js';
import ElasticsearchProvider from '../providers/elasticsearch.js';
import { requireAuth, optionalAuth } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { createVideoSchema, uploadUrlSchema, videoIdSchema } from '../validations/videoValidation.js';
import { createCommentSchema, commentIdSchema } from '../validations/commentValidation.js';
import RedisRateLimiter from '../middlewares/rateLimitMiddleware.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit for in-memory thumbnail fallback
  }
});

// Initialize dependencies
const storageStrategy = new StorageStrategy();
storageStrategy.setStorage(new GoogleStorage());

const rabbitMQProvider = new RabbitMQProvider();
const elasticsearchProvider = new ElasticsearchProvider();

const videoService = new VideoService(storageStrategy, rabbitMQProvider, elasticsearchProvider);
const channelService = new ChannelService(storageStrategy, videoService);
const userService = new UserService(storageStrategy, videoService);
const recommendationService = new RecommendationService(videoService);

const videoController = new VideoController(
  videoService,
  channelService,
  userService,
  recommendationService
);

const rateLimiter = new RedisRateLimiter();
const uploadLimiter = rateLimiter.getUploadLimiter();
const commentLimiter = rateLimiter.getCommentLimiter();

router.get(
  '/',
  optionalAuth,
  (req, res) => videoController.feed(req, res)
);
router.get(
  '/subscriptions/feed',
  requireAuth,
  (req, res) => videoController.getSubscriptionsFeed(req, res)
);
router.get(
  '/history',
  requireAuth,
  (req, res) => videoController.history(req, res)
);
router.get(
  '/watch-later',
  requireAuth,
  (req, res) => videoController.getWatchLater(req, res)
);
router.get(
  '/liked',
  requireAuth,
  (req, res) => videoController.getLikedVideos(req, res)
);
router.post(
  '/watch-later/:id/toggle',
  requireAuth,
  (req, res) => videoController.toggleWatchLater(req, res)
);
router.get(
  '/suggestions/:id',
  (req, res) => videoController.suggestions(req, res)
);
router.get(
  '/search/:query',
  (req, res) => videoController.search(req, res)
);
router.get(
  '/:id',
  optionalAuth,
  (req, res) => videoController.getById(req, res)
);
router.post(
  '/upload-url',
  requireAuth,
  uploadLimiter,
  validate(uploadUrlSchema),
  (req, res) => videoController.getUploadUrl(req, res)
);
router.post(
  '/',
  requireAuth,
  uploadLimiter,
  upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 }
  ]),
  validate(createVideoSchema),
  (req, res) => videoController.uploadVideo(req, res)
);
router.put(
  '/:id',
  requireAuth,
  upload.fields([
    { name: 'thumbnail', maxCount: 1 }
  ]),
  (req, res) => videoController.updateVideo(req, res)
);
router.delete(
  '/:id',
  requireAuth,
  (req, res) => videoController.deleteVideo(req, res)
);
router.post(
  '/view',
  optionalAuth,
  validate(videoIdSchema),
  (req, res) => videoController.view(req, res)
);
router.post(
  '/like',
  requireAuth,
  validate(videoIdSchema),
  (req, res) => videoController.like(req, res)
);
router.post(
  '/dislike',
  requireAuth,
  validate(videoIdSchema),
  (req, res) => videoController.dislike(req, res)
);
router.post(
  '/comment',
  requireAuth,
  commentLimiter,
  validate(createCommentSchema),
  (req, res) => videoController.comment(req, res)
);
router.delete(
  '/comment/:id',
  requireAuth,
  validate(commentIdSchema, 'params'),
  (req, res) => videoController.deleteComment(req, res)
);

export default router;
