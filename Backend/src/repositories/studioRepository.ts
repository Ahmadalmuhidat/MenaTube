import prisma from '../database/prisma.js';

export default class StudioRepository {
  /**
   * @description get channel stats
   * @param userId user id
   * @returns channel stats
   */
  async getChannelStats(userId: string) {
    const channel = await prisma.channel.findFirst({
      where: { userId },
      include: {
        _count: {
          select: {
            subscribers: true,
            videos: true
          }
        },
        videos: {
          select: {
            viewCount: true,
            _count: {
              select: {
                likes: true
              }
            }
          }
        }
      }
    });

    if (!channel) {
      return null;
    }

    const totalViews = channel.videos.reduce((acc: number, video: any) => acc + video.viewCount, 0);
    const totalLikes = channel.videos.reduce((acc: number, video: any) => acc + (video._count?.likes ?? 0), 0);

    return {
      subscribers: channel._count.subscribers,
      videos: channel._count.videos,
      views: totalViews,
      likes: totalLikes
    };
  }

  /**
   * @description get channel videos
   * @param userId user id
   * @returns array of videos
   */
  async getChannelVideos(userId: string) {
    const channel = await prisma.channel.findFirst({
      where: { userId },
      select: { id: true }
    });

    if (!channel) {
      return [];
    }

    return await prisma.video.findMany({
      where: { channelId: channel.id },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            comments: true,
            likes: true,
            dislikes: true
          }
        }
      }
    });
  }
}
