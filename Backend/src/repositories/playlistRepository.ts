import prisma from '../database/prisma.js';

const PLAYLIST_INCLUDE = {
  videos: {
    include: { channel: true },
    orderBy: { createdAt: 'desc' as const }
  },
  _count: { select: { videos: true } }
};

export default class PlaylistRepository {
  /**
   * @description get all playlists
   * @returns array of playlists
   */
  async getAll(userId: string) {
    return await prisma.playlist.findMany({
      where: { userId },
      include: PLAYLIST_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });
  }

  /**
   * @description get playlist by id
   * @param id playlist id
   * @returns playlist if found
   */
  async getById(id: string, userId?: string) {
    return await prisma.playlist.findFirst({
      where: { id, ...(userId ? { userId } : {}) },
      include: { videos: { include: { channel: true }, orderBy: { createdAt: 'desc' } } },
    });
  }

  /**
   * @description create a new playlist
   * @param userId user id
   * @param title playlist title
   * @param description playlist description
   * @returns created playlist
   */
  async create(userId: string, title: string, description?: string, isPublic = true) {
    return await prisma.playlist.create({
      data: { userId, title, description, isPublic },
      include: PLAYLIST_INCLUDE
    });
  }

  /**
   * @description update playlist
   * @param id playlist id
   * @param title playlist title
   * @param description playlist description
   * @returns updated playlist
   */
  async update(id: string, title: string, description: string | undefined, isPublic?: boolean) {
    return await prisma.playlist.update({
      where: { id },
      data: { title, description, ...(isPublic === undefined ? {} : { isPublic }) },
      include: PLAYLIST_INCLUDE
    });
  }

  /**
   * @description delete playlist
   * @param id playlist id
   */
  async delete(id: string) {
    await prisma.playlist.delete({ where: { id } });
  }

  /**
   * @description add video to playlist
   * @param playlistId playlist id
   * @param videoId video id
   * @returns updated playlist
   */
  async addVideo(playlistId: string, videoId: string) {
    return await prisma.playlist.update({
      where: { id: playlistId },
      data: { videos: { connect: { id: videoId } } },
      include: PLAYLIST_INCLUDE
    });
  }

  async isPublicVideo(videoId: string) {
    const video = await prisma.video.findFirst({
      where: { id: videoId },
      select: { id: true },
    });
    return !!video;
  }

  /**
   * @description remove video from playlist
   * @param playlistId playlist id
   * @param videoId video id
   * @returns updated playlist
   */
  async removeVideo(playlistId: string, videoId: string) {
    return await prisma.playlist.update({
      where: { id: playlistId },
      data: { videos: { disconnect: { id: videoId } } },
      include: PLAYLIST_INCLUDE
    });
  }
}