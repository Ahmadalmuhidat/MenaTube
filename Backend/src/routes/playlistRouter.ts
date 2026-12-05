import express from 'express';
import PlaylistController from '../controllers/playlistController.js';
import { optionalAuth, requireAuth } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { createPlaylistSchema, updatePlaylistSchema, playlistIdSchema, playlistVideoSchema } from '../validations/playlistValidation.js';
import ElasticsearchProvider from 'providers/elasticsearch.js';
import GoogleStorage from 'providers/googleStorage.js';
import RabbitMQProvider from 'providers/rabbitmq.js';
import StorageStrategy from 'providers/storageStrategy.js';
import UserService from 'services/userService.js';
import VideoService from 'services/videoService.js';
import PlaylistService from 'services/playlistService.js';

const router = express.Router();

const storageStrategy = new StorageStrategy();
storageStrategy.setStorage(new GoogleStorage());

const rabbitMQProvider = new RabbitMQProvider();
const elasticsearchProvider = new ElasticsearchProvider();

const videoService = new VideoService(storageStrategy, rabbitMQProvider, elasticsearchProvider);
const userService = new UserService(storageStrategy, videoService);
const playlistService = new PlaylistService();

const playlistController = new PlaylistController(playlistService, userService);

router.get(
  '/',
  optionalAuth,
  (req, res) => playlistController.getAll(req, res)
);
router.get(
  '/:id',
  optionalAuth,
  validate(playlistIdSchema, 'params'),
  (req, res) => playlistController.getById(req, res)
);
router.post(
  '/',
  requireAuth,
  validate(createPlaylistSchema),
  (req, res) => playlistController.create(req, res)
);
router.put(
  '/:id',
  requireAuth,
  validate(playlistIdSchema, 'params'),
  validate(updatePlaylistSchema),
  (req, res) => playlistController.update(req, res)
);
router.delete(
  '/:id',
  requireAuth,
  validate(playlistIdSchema, 'params'),
  (req, res) => playlistController.delete(req, res)
);
router.post(
  '/:id/video',
  requireAuth,
  validate(playlistIdSchema, 'params'),
  validate(playlistVideoSchema),
  (req, res) => playlistController.addVideo(req, res)
);
router.delete('/:id/video', requireAuth, validate(playlistIdSchema, 'params'), validate(playlistVideoSchema), (req, res) => playlistController.removeVideo(req, res));

export default router;
