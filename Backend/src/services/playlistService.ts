import PlaylistRepository from "../repositories/playlistRepository.js";
import Playlist from "../entities/playlist.js";
import validator from "validator";
import StorageStrategy from '../providers/storageStrategy.js';
import GoogleStorage from '../providers/googleStorage.js';

export default class PlaylistService {
  private playlistRepository: PlaylistRepository;
  private storageStrategy: StorageStrategy;

  constructor() {
    this.playlistRepository = new PlaylistRepository();
    this.storageStrategy = new StorageStrategy();
    this.storageStrategy.setStorage(new GoogleStorage());
  }

  private async preparePlaylist(playlistData: any) {
    let preparedVideos = playlistData.videos || [];
    if (Array.isArray(playlistData.videos) && playlistData.videos.length > 0) {
      preparedVideos = await Promise.all(
        playlistData.videos.map(async (video: any) => {
          const signedThumbnailUrl = video.thumbnailUrl ? await this.storageStrategy.getSignedUrl(video.thumbnailUrl) : video.thumbnailUrl;
          return { ...video, thumbnailUrl: signedThumbnailUrl };
        })
      );
    }

    return new Playlist({
      ...playlistData,
      videos: preparedVideos
    });
  }

  /**
   * @description Get all playlists
   * @returns All playlists
   */
  async getAll(userId: string) {
    const playlists = await this.playlistRepository.getAll(userId);
    return await Promise.all(playlists.map((p: any) => this.preparePlaylist(p)));
  }

  /**
   * @description Get a playlist by ID
   * @param id Playlist ID
   * @returns Found playlist
   */
  async getById(id: string, userId?: string) {
    const playlist = await this.playlistRepository.getById(id, userId);
    return playlist ? await this.preparePlaylist(playlist) : null;
  }

  /**
   * @description Create a new playlist
   * @param userId User ID
   * @param title Playlist title
   * @param description Playlist description
   * @returns Created playlist
   */
  async create(userId: string, title: string, description?: string, isPublic = true) {
    const sanitizedTitle = validator.escape(title.trim());
    const sanitizedDescription = validator.escape((description ?? '').trim());

    const result = await this.playlistRepository.create(userId, sanitizedTitle, sanitizedDescription, isPublic);
    return await this.preparePlaylist(result);
  }

  /**
   * @description Update a playlist
   * @param id Playlist ID
   * @param title Playlist title
   * @param description Playlist description
   * @returns Updated playlist
   */
  async update(id: string, userId: string, title: string, description?: string, isPublic?: boolean) {
    await this.ensureOwnership(id, userId);
    const sanitizedTitle = typeof title === 'string' ? validator.escape(title.trim()) : title;
    const sanitizedDescription = typeof description === 'string' ? validator.escape(description.trim()) : description;
    const result = await this.playlistRepository.update(id, sanitizedTitle, sanitizedDescription, isPublic);

    return await this.preparePlaylist(result);
  }

  /**
   * @description Delete a playlist
   * @param id Playlist ID
   * @returns Void
   */
  async delete(id: string, userId: string) {
    await this.ensureOwnership(id, userId);
    await this.playlistRepository.delete(id);
  }

  /**
   * @description Add a video to a playlist
   * @param playlistId Playlist ID
   * @param videoId Video ID
   * @returns Added video
   */
  async addVideo(playlistId: string, userId: string, videoId: string) {
    await this.ensureOwnership(playlistId, userId);
    if (!(await this.playlistRepository.isPublicVideo(videoId))) {
      throw new Error('Video not found');
    }
    const result = await this.playlistRepository.addVideo(playlistId, videoId);
    return await this.preparePlaylist(result);
  }

  /**
   * @description Remove a video from a playlist
   * @param playlistId Playlist ID
   * @param videoId Video ID
   * @returns Removed video
   */
  async removeVideo(playlistId: string, userId: string, videoId: string) {
    await this.ensureOwnership(playlistId, userId);
    const result = await this.playlistRepository.removeVideo(playlistId, videoId);
    return await this.preparePlaylist(result);
  }

  private async ensureOwnership(id: string, userId: string) {
    const playlist = await this.playlistRepository.getById(id, userId);
    if (!playlist) throw new Error('Playlist not found');
  }
}