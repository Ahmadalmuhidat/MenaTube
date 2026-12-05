import express from 'express';
import SearchController from '../controllers/searchController.js';

const router = express.Router();

const searchController = new SearchController();

router.get(
  '/',
  (req, res) => searchController.search(req, res)
);

export default router;
