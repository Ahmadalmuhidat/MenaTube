import prisma from '../database/prisma.js';

export default class ChannelRepository {
  /**
   * @description search channels by name
   * @param query search query
   * @param page page number
   * @param limit limit
   * @returns array of channels
   */
  async search(query: string, page: number, limit: number) {
    return await prisma.channel.findMany({
      where: {
        name: { contains: query, mode: 'insensitive' }
      },
      include: {
        _count: {
          select: {
            subscribers: true,
            videos: true
          }
        }
      },
      take: limit,
      skip: (page - 1) * limit
    });
  }

  /**
   * @description get channel by id
   * @param id channel id
   * @returns channel if found
   */
  async getById(id: string) {
    return await prisma.channel.findUnique({
      where: { id },
      include: {
        user: true,
        videos: {
          where: { visibility: 'PUBLIC' },
          orderBy: { createdAt: 'desc' },
          include: { channel: true }
        },
        _count: {
          select: {
            subscribers: true,
            videos: true
          }
        }
      }
    });
  }

  /**
   * @description check if user is subscribed to channel
   * @param channelId channel id
   * @param userId user id
   * @returns boolean
   */
  async isSubscribed(channelId: string, userId: string) {
    return !!await prisma.subscription.findUnique({
      where: { userId_channelId: { userId, channelId } }
    });
  }

  /**
   * @description subscribe user to channel
   * @param channelId channel id
   * @param userId user id
   */
  async subscribe(channelId: string, userId: string) {
    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      select: { userId: true }
    });

    if (channel && channel.userId === userId) {
      const error = new Error('Cannot subscribe to your own channel');
      (error as any).statusCode = 400;
      throw error;
    }

    await prisma.subscription.upsert({
      where: { userId_channelId: { userId, channelId } },
      update: {},
      create: { channelId, userId }
    });
    return true;
  }

  /**
   * @description unsubscribe user from channel
   * @param channelId channel id
   * @param userId user id
   */
  async unsubscribe(channelId: string, userId: string) {
    await prisma.subscription.delete({
      where: { userId_channelId: { userId, channelId } }
    });
    return true;
  }

  /**
   * @description get channel by user id
   * @param userId user id
   * @returns channel if found
   */
  async getByUserId(userId: string) {
    return await prisma.channel.findFirst({
      where: { userId },
      include: {
        user: true,
        _count: {
          select: {
            subscribers: true,
            videos: true
          }
        }
      }
    });
  }

  /**
   * @description create a new channel
   * @param userId user id
   * @param name channel name
   * @param description channel description
   * @returns created channel
   */
  async create(userId: string, name: string, description?: string) {
    return await prisma.channel.create({
      data: {
        userId,
        name,
        description: description || ""
      }
    });
  }

  /**
   * @description update channel
   * @param id channel id
   * @param data channel data
   * @returns updated channel
   */
  async update(id: string, data: any) {
    return await prisma.channel.update({
      where: { id },
      data
    });
  }

  /**
   * @description get subscribed channels
   * @param userId user id
   * @returns array of channels
   */
  async getSubscribedChannels(userId: string) {
    const subscriptions = await prisma.subscription.findMany({
      where: {
        userId,
        channel: {
          userId: { not: userId }
        }
      },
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
        }
      }
    });

    return subscriptions.map(subscription => subscription.channel);
  }

  /**
   * @description get subscribed channel ids
   * @param userId user id
   * @returns array of channel ids
   */
  async getSubscribedChannelIds(userId: string) {
    const subscriptions = await prisma.subscription.findMany({
      where: {
        userId,
        channel: {
          userId: { not: userId }
        }
      },
      select: { channelId: true }
    });

    return subscriptions.map(subscription => subscription.channelId);
  }

  /**
   * @description get subscriptions feed
   * @param channelIds channel ids
   * @returns array of videos
   */
  async getSubscriptionsFeed(channelIds: string[], options: { cursor?: string, limit?: number } = {}) {
    const cursorDate = options.cursor ? new Date(options.cursor) : new Date();
    const limit = options.limit || 12;

    return await prisma.video.findMany({
      where: {
        channelId: { in: channelIds },
        visibility: 'PUBLIC',
        createdAt: { lt: cursorDate }
      },
      include: {
        channel: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
  }
}
