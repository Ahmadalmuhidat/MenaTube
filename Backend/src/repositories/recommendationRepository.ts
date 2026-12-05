import prisma from '../database/prisma.js';

const VIDEO_CARD_SELECT = {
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
} as const;

function paginateVideos(videosData: any[], limit: number) {
  let nextCursor: string | undefined = undefined;
  if (videosData.length > limit) {
    const nextItem = videosData.pop() as any;
    nextCursor = nextItem.id;
  }
  return { videos: videosData, nextCursor };
}

class RecommendationRepository {
  async getPersonalizedVideos(userId: string, { cursor, limit = 12 }: { cursor?: string, limit?: number } = {}) {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId },
      select: { channelId: true }
    });
    const channelIds = subscriptions.map(s => s.channelId);

    const likedCategories = await prisma.category.findMany({
      where: {
        videos: {
          some: {
            likes: {
              some: { userId }
            }
          }
        }
      },
      select: { id: true }
    });
    const likedCategoryIds = likedCategories.map(c => c.id);

    // If user has no subscriptions and no liked categories, fallback to trending
    if (channelIds.length === 0 && likedCategoryIds.length === 0) {
      return await this.getTrendingVideos({ cursor, limit });
    }

    const orConditions: any[] = [];
    if (channelIds.length > 0) {
      orConditions.push({ channelId: { in: channelIds } });
    }
    if (likedCategoryIds.length > 0) {
      orConditions.push({
        categories: {
          some: { id: { in: likedCategoryIds } }
        }
      });
    }

    const videosData = await prisma.video.findMany({
      where: {
        visibility: 'PUBLIC',
        NOT: {
          views: {
            some: { userId }
          }
        },
        OR: orConditions
      },
      take: limit + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
      orderBy: [
        { createdAt: 'desc' },
        { id: 'asc' }
      ],
      select: VIDEO_CARD_SELECT
    });

    const result = paginateVideos(videosData, limit);

    // If personalized query yielded no videos on initial fetch, fall back to trending
    if (result.videos.length === 0 && !cursor) {
      return await this.getTrendingVideos({ cursor, limit });
    }

    return result;
  }

  async getTrendingVideos({ cursor, limit = 12 }: { cursor?: string, limit?: number } = {}) {
    const videosData = await prisma.video.findMany({
      where: { visibility: 'PUBLIC' },
      take: limit + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
      orderBy: [
        { views: { _count: 'desc' } },
        { id: 'asc' }
      ],
      select: VIDEO_CARD_SELECT
    });

    return paginateVideos(videosData, limit);
  }

  async suggestions(videoId: string, channelId: string) {
    const videoWithCategories = await prisma.video.findUnique({
      where: { id: videoId },
      select: {
        categories: {
          select: { id: true }
        }
      }
    });

    const categoryIds = videoWithCategories?.categories.map(category => category.id) ?? [];
    const sameChannel = await prisma.video.findMany({
      where: { channelId, id: { not: videoId }, visibility: 'PUBLIC' },
      take: 20,
      orderBy: [
        { viewCount: 'desc' },
        { createdAt: 'desc' }
      ],
      include: {
        channel: {
          include: {
            user: true
          }
        }
      }
    });

    if (sameChannel.length >= 10 || categoryIds.length === 0) return sameChannel;

    const remaining = 20 - sameChannel.length;
    const excludeIds = [videoId, ...sameChannel.map(v => v.id)];

    const categoryFallback = await prisma.video.findMany({
      where: {
        visibility: 'PUBLIC',
        id: { notIn: excludeIds },
        categories: { some: { id: { in: categoryIds } } }
      },
      take: remaining,
      orderBy: [
        { viewCount: 'desc' },
        { createdAt: 'desc' }
      ],
      include: {
        channel: {
          include: { user: true }
        }
      }
    });

    return [...sameChannel, ...categoryFallback];
  }
}

export default RecommendationRepository;
