import express from 'express';
import StudioController from '../controllers/studioController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import UserService from 'services/userService.js';
import ElasticsearchProvider from 'providers/elasticsearch.js';
import GoogleStorage from 'providers/googleStorage.js';
import StorageStrategy from 'providers/storageStrategy.js';
import RabbitMQProvider from 'providers/rabbitmq.js';
import VideoService from 'services/videoService.js';
import StorageRepositry from 'repositories/studioRepository.js';

const router = express.Router();

const storageStrategy = new StorageStrategy();
storageStrategy.setStorage(new GoogleStorage());

const rabbitMQProvider = new RabbitMQProvider();
const elasticsearchProvider = new ElasticsearchProvider();

const videoService = new VideoService(storageStrategy, rabbitMQProvider, elasticsearchProvider);
const userService = new UserService(storageStrategy, videoService);

const storageRepositry = new StorageRepositry();

const studioController = new StudioController(storageRepositry, userService, storageStrategy);

router.get(
  '/stats',
  requireAuth,
  (req, res) => studioController.getStats(req, res)
);
router.get(
  '/videos',
  requireAuth,
  (req, res) => studioController.getVideos(req, res)
);

export default router;
