import express from 'express';
import UserController from '../controllers/userController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import RabbitMQProvider from '../providers/rabbitmq.js';
import ElasticsearchProvider from '../providers/elasticsearch.js';
import StorageStrategy from '../providers/storageStrategy.js';
import GoogleStorage from '../providers/googleStorage.js';
import VideoService from '../services/videoService.js';

const router = express.Router();
const rabbitMQProvider = new RabbitMQProvider();
const elasticsearchProvider = new ElasticsearchProvider();

const storageStrategy = new StorageStrategy();
storageStrategy.setStorage(new GoogleStorage());

const videoService = new VideoService(storageStrategy, rabbitMQProvider, elasticsearchProvider);
const userController = new UserController(storageStrategy, videoService);

router.get(
  '/',
  requireAuth,
  (req, res) => userController.getUsers(req, res)
);
router.post(
  '/webhooks/clerk',
  express.raw({ type: 'application/json' }),
  (req, res) => userController.handleClerkWebhook(req, res)
);

export default router;
