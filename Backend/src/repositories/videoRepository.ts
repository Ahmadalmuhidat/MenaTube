import prisma from '../database/prisma.js';
import Video from '../entities/video.js';

export default class VideoRepository {
  /**
   * @description search videos
   * @param query search query
   * @param options search options
   * @returns videos
   */
  async search(query: string, { cursor, limit = 12, sortBy = 'latest' }: { cursor?: string, limit?: number, sortBy?: string } = {}) {
    const orderBy: any = sortBy === 'views' ? { viewCount: 'desc' } : { createdAt: 'desc' };

    const videosData = await prisma.video.findMany({
      where: {
        visibility: 'PUBLIC',
        ...(query ? {
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { channel: { name: { contains: query, mode: 'insensitive' } } }
          ]
        } as any : {})
      },
      take: limit + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
      orderBy: [orderBy, { id: 'asc' }],
      select: {
        id: true,
        title: true,
        description: true,
        thumbnailUrl: true,
        viewCount: true,
        likeCount: true,
        dislikeCount: true,
        duration: true,
        visibility: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
        channelId: true,
        channel: {
          select: {
            id: true,
            name: true,
            imageUrl: true,
            user: { select: { image: true } }
          }
        }
      }
    });

    const nextCursor = this.extractNextCursor(videosData, limit);
    return {
      videos: videosData.map(videoData => new Video(videoData)),
      nextCursor
    };
  }

  async getByCategory(category: string, { cursor, limit = 12 }: { cursor?: string, limit?: number } = {}) {
    const videosData = await prisma.video.findMany({
      where: {
        visibility: 'PUBLIC',
        ...(category ? {
          categories: {
            some: {
              name: { equals: category, mode: 'insensitive' }
            }
          }
        } as any : {})
      },
      take: limit + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        thumbnailUrl: true,
        viewCount: true,
        likeCount: true,
        dislikeCount: true,
        duration: true,
        visibility: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
        channelId: true,
        channel: {
          select: {
            id: true,
            name: true,
            imageUrl: true,
            user: { select: { image: true } }
          }
        }
      }
    });

    const nextCursor = this.extractNextCursor(videosData, limit);
    return {
      videos: videosData.map(videoData => new Video(videoData)),
      nextCursor
    };
  }

  /**
   * @description extract next cursor
   * @param items items
   * @param limit limit
   * @returns next cursor
   */
  private extractNextCursor(items: any[], limit: number): string | undefined {
    if (items.length > limit) {
      const nextItem = items.pop();
      return nextItem?.id;
    }

    return undefined;
  }

  /**
   * @description create video
   * @param body video data
   * @returns video
   */
  async create(body: any) {
    const videoData = await prisma.video.create({
      data: {
        title: body.title,
        description: body.description,
        thumbnailUrl: body.thumbnailUrl,
        viewCount: body.viewCount || 0,
        likeCount: 0,
        dislikeCount: 0,
        duration: body.duration || 0,
        visibility: body.visibility || 'DRAFT',
        metadata: body.metadata || {},
        channelId: body.channelId,
        categories: {
          connect: await this.formatCategoryConnections(body.categoryIds)
        }
      },
      include: { categories: true }
    });

    return new Video(videoData);
  }

  /**
   * @description format category connections
   * @param categoryIds category ids
   * @returns category connections
   */
  private async formatCategoryConnections(categoryIds: any) {
    const ids = Array.isArray(categoryIds) ? categoryIds : (categoryIds ? [categoryIds] : []);
    return ids.map((id: string) => ({ id }));
  }

  /**
   * @description delete video
   * @param id video id
   * @returns boolean
   */
  async delete(id: string) {
    await prisma.video.delete({ where: { id } });
    return true;
  }

  /**
   * @description update video
   * @param id video id
   * @param video video data
   * @returns video
   */
  async updateVideo(video: Video) {
    const videoData = await prisma.video.update({
      where: { id: video.id },
      data: {
        title: video.title,
        description: video.description,
        visibility: video.visibility,
        thumbnailUrl: video.thumbnailUrl,
        categories: video.categories ? {
          set: await this.formatCategoryConnections(video.categories)
        } : undefined
      },
      include: { categories: true, channel: true }
    });

    return new Video(videoData);
  }

  /**
   * @description find video by id
   * @param id video id
   * @param userId user id
   * @returns video
   */
  async findById(id: string, userId: string | null = null) {
    const videoData = await prisma.video.findUnique({
      where: { id }, // video id
      include: {
        channel: {
          include: {
            user: true,
            _count: {
              select: {
                subscribers: true,
                videos: true
              }
            }
          }
        },
        comments: { include: { user: true }, orderBy: { createdAt: 'desc' } }
      }
    });

    if (!videoData) return null;

    const userStates = userId ? await this.fetchUserVideoStates(id, userId, videoData.channelId) : this.getDefaultUserStates();

    return new Video({
      ...videoData,
      ...userStates
    });
  }

  /**
   * @description fetch user video states
   * @param videoId video id
   * @param userId user id
   * @param channelId channel id
   * @returns user video states
   */
  private async fetchUserVideoStates(videoId: string, userId: string, channelId: string) {
    const [like, dislike, subscription, watchLater] = await Promise.all([
      prisma.like.findUnique({ where: { userId_videoId: { userId, videoId } } }),
      prisma.dislike.findUnique({ where: { userId_videoId: { userId, videoId } } }),
      prisma.subscription.findUnique({ where: { userId_channelId: { userId, channelId } } }),
      prisma.watchLater.findUnique({ where: { userId_videoId: { userId, videoId } } })
    ]);

    return {
      isLiked: !!like,
      isDisliked: !!dislike,
      isSubscribed: !!subscription,
      isWatchLater: !!watchLater
    };
  }

  /**
   * @description get default user states
   * @returns default user states
   */
  private async getDefaultUserStates() {
    return {
      isLiked: false,
      isDisliked: false,
      isSubscribed: false,
      isWatchLater: false
    };
  }

  /**
   * @description toggle watch later
   * @param videoId video id
   * @param userId user id
   * @returns action
   */
  async toggleWatchLater(videoId: string, userId: string) {
    const existing = await prisma.watchLater.findUnique({
      where: { userId_videoId: { userId, videoId } }
    });

    if (existing) {
      await prisma.watchLater.delete({ where: { id: existing.id } });
      return { action: 'removed' };
    }

    await prisma.watchLater.create({ data: { videoId, userId } });
    return { action: 'added' };
  }

  /**
   * @description get watch later videos
   * @param userId user id
   * @param options options
   * @returns watch later videos
   */
  async getWatchLater(userId: string, { cursor, limit = 12 }: { cursor?: string, limit?: number } = {}) {
    const items = await prisma.watchLater.findMany({
      where: { userId },
      take: limit + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
      orderBy: { createdAt: 'desc' },
      include: { video: { include: { channel: { include: { user: true } } } } }
    });

    const nextCursor = this.extractNextCursor(items, limit);
    return {
      videos: items.map(item => new Video(item.video)),
      nextCursor
    };
  }

  /**
   * @description view video
   * @param videoId video id
   * @param userId user id
   * @returns boolean
   */
  async view(videoId: string, userId: string | null) {
    await (prisma as any).$transaction(async (tx: any) => {
      if (userId) {
        await this.handleUserView(tx, videoId, userId);
      } else {
        await this.incrementViewCount(tx, videoId);
      }
    });
    return true;
  }

  /**
   * @description handle user view
   * @param tx transaction
   * @param videoId video id
   * @param userId user id
   */
  private async handleUserView(tx: any, videoId: string, userId: string) {
    await tx.view.upsert({
      where: { userId_videoId: { userId, videoId } },
      update: { updatedAt: new Date() },
      create: { videoId, userId }
    });

    await this.incrementViewCount(tx, videoId);
  }

  /**
   * @description increment view count
   * @param tx transaction
   * @param videoId video id
   */
  private async incrementViewCount(tx: any, videoId: string) {
    await tx.video.update({
      where: { id: videoId },
      data: { viewCount: { increment: 1 } }
    });
  }

  /**
   * @description get history videos
   * @param userId user id
   * @param options options
   * @returns history videos
   */
  async getHistory(userId: string, { cursor, limit = 12 }: { cursor?: string; limit?: number } = {}) {
    const views = await prisma.view.findMany({
      where: { userId },
      take: limit + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
      orderBy: { updatedAt: 'desc' },
      include: { video: { include: { channel: { include: { user: true } } } } }
    });
    const nextCursor = this.extractNextCursor(views, limit);

    return {
      videos: views.map(view => new Video({ ...view.video, viewedAt: view.updatedAt })),
      nextCursor
    };
  }

  /**
   * @description toggle like
   * @param videoId video id
   * @param userId user id
   * @returns action
   */
  async toggleLike(videoId: string, userId: string) {
    return this.toggleReaction(videoId, userId, 'like');
  }

  /**
   * @description toggle dislike
   * @param videoId video id
   * @param userId user id
   * @returns action
   */
  async toggleDislike(videoId: string, userId: string) {
    return this.toggleReaction(videoId, userId, 'dislike');
  }

  private async toggleReaction(videoId: string, userId: string, type: 'like' | 'dislike') {
    const isLike = type === 'like';
    return await (prisma as any).$transaction(async (tx: any) => {
      const targetModel = isLike ? tx.like : tx.dislike;
      const oppositeModel = isLike ? tx.dislike : tx.like;
      const targetCountField = isLike ? 'likeCount' : 'dislikeCount';
      const oppositeCountField = isLike ? 'dislikeCount' : 'likeCount';

      const existingTarget = await targetModel.findUnique({ where: { userId_videoId: { userId, videoId } } });
      if (existingTarget) {
        await targetModel.delete({ where: { id: existingTarget.id } });
        await tx.video.update({ where: { id: videoId }, data: { [targetCountField]: { decrement: 1 } } });
        return { action: isLike ? 'removed_like' : 'removed_dislike' };
      }

      await targetModel.create({ data: { videoId, userId } });
      await tx.video.update({ where: { id: videoId }, data: { [targetCountField]: { increment: 1 } } });

      const existingOpposite = await oppositeModel.findUnique({ where: { userId_videoId: { userId, videoId } } });
      let removedOpposite = false;
      if (existingOpposite) {
        await oppositeModel.delete({ where: { id: existingOpposite.id } });
        await tx.video.update({ where: { id: videoId }, data: { [oppositeCountField]: { decrement: 1 } } });
        removedOpposite = true;
      }

      return isLike
        ? { action: 'liked', removedDislike: removedOpposite }
        : { action: 'disliked', removedLike: removedOpposite };
    });
  }

  /**
   * @description comment on video
   * @param videoId video id
   * @param userId user id
   * @param content comment content
   * @returns comment
   */
  async comment(videoId: string, userId: string, content: string) {
    return await prisma.comment.create({
      data: { videoId, userId, content },
      include: { user: true }
    });
  }

  /**
   * @description delete comment
   * @param id comment id
   * @returns boolean
   */
  async deleteComment(id: string) {
    return await prisma.comment.delete({ where: { id } });
  }

  /**
   * @description get comment by id
   * @param id comment id
   * @returns comment
   */
  async getComment(id: string) {
    return await prisma.comment.findUnique({ where: { id } });
  }

  /**
   * @description get liked videos
   * @param userId user id
   * @param options options
   * @returns liked videos
   */
  async getLikedVideos(userId: string, options: { cursor?: string, limit?: number } = {}) {
    const limit = options.limit || 12;
    const likes = await prisma.like.findMany({
      where: { userId },
      take: limit + 1,
      cursor: options.cursor ? { id: options.cursor } : undefined,
      skip: options.cursor ? 1 : 0,
      orderBy: { createdAt: 'desc' },
      include: { video: { include: { channel: { include: { user: true } } } } }
    });

    const validLikes = likes.filter(like => like.video != null);
    const nextCursor = this.extractNextCursor(validLikes, limit);

    return {
      videos: validLikes.map(like => new Video(like.video)),
      nextCursor
    };
  }

  /**
   * @description get channel by user id
   * @param userId user id
   * @returns channel
   */
  async getChannelByUserId(userId: string) {
    return await prisma.channel.findFirst({ where: { userId } });
  }
}
