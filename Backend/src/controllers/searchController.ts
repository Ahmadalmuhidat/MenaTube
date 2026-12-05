import { Request, Response } from 'express';
import SearchService from '../services/searchService.js';

export default class SearchController {
  private searchService: SearchService;

  constructor() {
    this.searchService = new SearchService();
  }

  /**
   * @swagger
   * /api/search:
   *   get:
   *     summary: Search videos or channels
   *     tags: [Search]
   *     parameters:
   *       - in: query
   *         name: query
   *         schema:
   *           type: string
   *         description: Search query
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *         description: Page number
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *         description: Limit
   *       - in: query
   *         name: type
   *         schema:
   *           type: string
   *           enum: [video, channel]
   *         description: Type of search
   *       - in: query
   *         name: cursor
   *         schema:
   *           type: string
   *         description: Cursor for pagination
   *       - in: query
   *         name: sortBy
   *         schema:
   *           type: string
   *         description: Sort by
   *     responses:
   *       200:
   *         description: Search results
   */
  async search(req: Request, res: Response) {
    const { query, page, limit, type, cursor, sortBy } = req.query;

    if (type === 'channel') {
      const channels = await this.searchService.searchChannels(
        query,
        parseInt(page) || 1,
        parseInt(limit) || 10
      );
      return res.status(200).json(channels);
    }

    const videos = await this.searchService.searchVideos(
      query,
      {
        cursor: cursor,
        limit: parseInt(limit) || 20,
        sortBy: sortBy
      }
    );
    return res.status(200).json(videos);
  }
}
