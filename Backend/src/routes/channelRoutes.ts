import express from 'express';
import ChannelController from '../controllers/channelController.js';
import { requireAuth, optionalAuth } from '../middlewares/authMiddleware.js';

import multer from 'multer';
import { validate } from '../middlewares/validationMiddleware.js';
import { updateChannelSchema, channelIdSchema } from '../validations/channelValidation.js';
import ChannelService from 'services/channelService.js';
import ElasticsearchProvider from 'providers/elasticsearch.js';
import GoogleStorage from 'providers/googleStorage.js';
import RabbitMQProvider from 'providers/rabbitmq.js';
import StorageStrategy from 'providers/storageStrategy.js';
import VideoService from 'services/videoService.js';
import UserService from 'services/userService.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const rabbitMQProvider = new RabbitMQProvider();
const elasticsearchProvider = new ElasticsearchProvider();

const storageStrategy = new StorageStrategy();
storageStrategy.setStorage(new GoogleStorage());

const videoService = new VideoService(storageStrategy, rabbitMQProvider, elasticsearchProvider);
const channelService = new ChannelService(storageStrategy, videoService);
const userService = new UserService(storageStrategy, videoService);

const channelController = new ChannelController(channelService, userService);

router.get(
    '/my',
  requireAuth,
  (req, res) => channelController.getMyChannel(req, res)
);
router.patch(
  '/me',
  requireAuth,
  upload.fields([{ name: 'image', maxCount: 1 }, { name: 'banner', maxCount: 1 }]),
  validate(updateChannelSchema),
  (req, res) => channelController.update(req, res)
);
router.get(
  '/subscriptions',
  requireAuth,
  (req, res) => channelController.getSubscribedChannels(req, res)
);
router.get(
  '/feed',
  requireAuth,
  (req, res) => channelController.getSubscriptionFeed(req, res)
);
router.get(
  '/:id',
  optionalAuth,
  validate(channelIdSchema, 'params'),
  (req, res) => channelController.getChannelById(req, res)
);
router.post(
  '/:id/subscribe',
  requireAuth,
  validate(channelIdSchema, 'params'),
  (req, res) => channelController.subscribe(req, res)
);
router.post('/:id/unsubscribe', requireAuth, validate(channelIdSchema, 'params'), (req, res) => channelController.unsubscribe(req, res));
router.post('/', requireAuth, (req, res) => channelController.create(req, res));

export default router;
