import PlaylistService from "../services/playlistService.js";
import { Response } from 'express';
import { AuthRequest } from "../middlewares/authMiddleware.js";
import UserService from "../services/userService.js";
import Video from "entities/video.js";

export default class PlaylistController {
  private playlistService: PlaylistService;
  private userService: UserService;

  constructor(playlistService: PlaylistService, userService: UserService) {
    this.playlistService = playlistService
    this.userService = userService
  }

  /**
   * @swagger
   * /api/playlists:
   *   get:
   *     summary: Get all playlists
   *     tags: [Playlists]
   *     responses:
   *       200:
   *         description: Playlists
   */
  async getAll(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const playlists = await this.playlistService.getAll(user.id);
    res.status(200).json(playlists);
  }

  /**
   * @swagger
   * /api/playlists/{id}:
   *   get:
   *     summary: Get playlist by ID
   *     tags: [Playlists]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Playlist
   */
  async getById(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    const playlist = await this.playlistService.getById(req.params.id as string);

    if (!playlist || (!playlist.isPublic && playlist.userId !== user?.id)) {
      res.status(404).json({ error: 'Playlist not found' });
      return;
    }

    const response = playlist.toJSON();
    response.videos = playlist.videos.filter((video: Video) => playlist.userId === user?.id || video.visibility === 'PUBLIC');
    res.status(200).json({ ...response, canEdit: playlist.userId === user?.id });
  }

  /**
   * @swagger
   * /api/playlists:
   *   post:
   *     summary: Create a playlist
   *     tags: [Playlists]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreatePlaylistSchema'
   *     responses:
   *       201:
   *         description: Playlist created
   */
  async create(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const { name, description, isPublic } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }

    const playlist = await this.playlistService.create(user.id, name, description, isPublic);
    res.status(201).json(playlist);
  }


  /**
   * @swagger
   * /api/playlists/{id}:
   *   put:
   *     summary: Update a playlist
   *     tags: [Playlists]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/UpdatePlaylistSchema'
   *     responses:
   *       200:
   *         description: Playlist updated
   */
  async update(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const { name, description, isPublic } = req.body;
    const existing = await this.playlistService.getById(req.params.id as string, user.id);
    if (!existing) {
      res.status(404).json({ error: 'Playlist not found' });
      return;
    }

    const playlist = await this.playlistService.update(
      req.params.id as string,
      user.id,
      name || existing.title,
      description,
      isPublic
    );
    res.status(200).json(playlist);
  }

  /**
   * @swagger
   * /api/playlists/{id}:
   *   delete:
   *     summary: Delete a playlist
   *     tags: [Playlists]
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
   *         description: Playlist deleted
   */
  async delete(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    await this.playlistService.delete(req.params.id as string, user.id);
    res.status(204).send();
  }

  /**
   * @swagger
   * /api/playlists/{id}/video:
   *   post:
   *     summary: Add a video to a playlist
   *     tags: [Playlists]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/PlaylistVideoSchema'
   *     responses:
   *       200:
   *         description: Video added to playlist
   */
  async addVideo(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const playlist = await this.playlistService.addVideo(
      req.params.id as string,
      user.id,
      req.body.videoId as string
    );
    res.status(200).json(playlist);
  }

  /**
   * @swagger
   * /api/playlists/{id}/video:
   *   delete:
   *     summary: Remove a video from a playlist
   *     tags: [Playlists]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/PlaylistVideoSchema'
   *     responses:
   *       200:
   *         description: Video removed from playlist
   */
  async removeVideo(req: AuthRequest, res: Response) {
    const user = await this.userService.getCurrentUser(req, res);
    if (!user) return;

    const playlist = await this.playlistService.removeVideo(
      req.params.id as string,
      user.id,
      req.body.videoId as string
    );
    res.status(200).json(playlist);
  }
}