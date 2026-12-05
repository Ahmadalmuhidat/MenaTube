import express from 'express';
import CategoryController from '../controllers/categoryController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { createCategorySchema, categoryIdSchema } from '../validations/categoryValidation.js';

const router = express.Router();

const categoryController = new CategoryController();

router.get(
  '/',
  (req, res) => categoryController.getAll(req, res)
);
router.post(
  '/',
  requireAuth,
  validate(createCategorySchema),
  (req, res) => categoryController.create(req, res)
);
router.delete(
  '/:id',
  requireAuth,
  validate(categoryIdSchema, 'params'),
  (req, res) => categoryController.delete(req, res)
);

export default router;
