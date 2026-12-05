import CategoryService from '../services/categoryService.js';
import { Request, Response } from 'express';

export default class CategoryController {
  private categoryService: CategoryService;

  constructor(categoryService: CategoryService = new CategoryService()) {
    this.categoryService = categoryService;
  }

  /**
   * @swagger
   * /api/categories:
   *   get:
   *     summary: Get all categories
   *     tags: [Categories]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Categories
   */
  async getAll(req: Request, res: Response) {
    const categories = await this.categoryService.getAll();
    res.status(200).json(categories);
  }

  /**
   * @swagger
   * /api/categories:
   *   post:
   *     summary: Create a category
   *     tags: [Categories]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateCategorySchema'
   *     responses:
   *       201:
   *         description: Category created
   */
  async create(req: Request, res: Response) {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const existing = await this.categoryService.findByName(name);
    if (existing) {
      return res.status(400).json({ error: 'Category already exists' });
    }

    const category = await this.categoryService.create(name);
    res.status(201).json(category);
  }

  /**
   * @swagger
   * /api/categories/{id}:
   *   delete:
   *     summary: Delete a category
   *     tags: [Categories]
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
   *       204:
   *         description: Category deleted
   */
  async delete(req: Request, res: Response) {
    await this.categoryService.delete(req.params.id as string);
    res.status(204).send();
  }
}
