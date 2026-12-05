import ChannelRepository from '../repositories/channelRepository.js';
import Channel from '../entities/channel.js';
import validator from 'validator';
import VideoService from './videoService.js';

export default class ChannelService {
  private channelRepository: ChannelRepository;
  private storageStrategy: any;
  private videoService: VideoService;

  constructor(storageStrategy: any, videoService: VideoService) {
    this.channelRepository = new ChannelRepository();
    this.storageStrategy = storageStrategy;
    this.videoService = videoService;
  }

  /**
   * @description Create a new channel
   * @param userId User ID
   * @param name Channel name
   * @param description Channel description
   * @returns Created channel
   */
  async create(userId: string, name: string, description?: string) {
    const sanitizedName = typeof name === 'string' ? validator.escape(name.trim()) : name;
    const sanitizedDescription = typeof description === 'string' ? validator.escape(description.trim()) : description;

    await this.verifyChannelDoesNotExist(userId, sanitizedName);

    const result = await this.channelRepository.create(userId, sanitizedName, sanitizedDescription);
    return new Channel(result);
  }

  /**
   * @description Verify channel does not exist
   * @param userId User ID
   * @param name Channel name
   */
  private async verifyChannelDoesNotExist(userId: string, name: string) {
    const existingChannel = await this.channelRepository.getByUserId(userId);
    if (existingChannel) {
      throw new Error(`Channel "${name}" already exists`);
    }
  }

  /**
   * @description Update a channel
   * @param userId User ID
   * @param data Channel data
   * @param imageFile Channel image
   * @param bannerFile Channel banner
   * @returns Updated channel
   */
  async update(userId: string, data: any, imageFile?: any, bannerFile?: any) {
    if (data.name && typeof data.name === 'string') {
      data.name = validator.escape(data.name.trim());
    }
    if (data.description && typeof data.description === 'string') {
      data.description = validator.escape(data.description.trim());
    }

    // Fetch the raw channel directly from repository without signed URLs
    const rawChannel = await this.channelRepository.getByUserId(userId);
    if (!rawChannel) throw new Error('Channel not found');

    const cleanUrl = (url: string | null | undefined) => {
      if (!url) return null;
      return url.split('?')[0];
    };

    const imageUrl = imageFile
      ? await this.uploadMedia(imageFile, process.env.GOOGLE_STORAGE_BUCKET_NAME + '/channels/avatars')
      : cleanUrl(rawChannel.imageUrl);
    const bannerUrl = bannerFile
      ? await this.uploadMedia(bannerFile, process.env.GOOGLE_STORAGE_BUCKET_NAME + '/channels/banners')
      : cleanUrl(rawChannel.bannerUrl);

    const updatePayload: any = {};
    if (data.name !== undefined) updatePayload.name = data.name;
    if (data.description !== undefined) updatePayload.description = data.description;
    if (imageUrl !== undefined) updatePayload.imageUrl = imageUrl;
    if (bannerUrl !== undefined) updatePayload.bannerUrl = bannerUrl;

    const result = await this.channelRepository.update(rawChannel.id, updatePayload);

    const updatedChannel = new Channel(result);
    return await this.prepareChannel(updatedChannel);
  }

  /**
   * @description Upload media to channel
   * @param file File to upload
   * @param path Path to upload to
   * @returns URL of uploaded media
   */
  private async uploadMedia(file: any, path: string) {
    return await this.storageStrategy.upload(file, file.originalname, path);
  }

  private async prepareChannel(channel: Channel, isSubscribed: boolean = false) {
    if (!channel) return null;

    const [imageUrl, bannerUrl] = await Promise.all([
      channel.imageUrl ? this.storageStrategy.getSignedUrl(channel.imageUrl) : Promise.resolve(null),
      channel.bannerUrl ? this.storageStrategy.getSignedUrl(channel.bannerUrl) : Promise.resolve(null),
    ]);

    let preparedVideos = channel.videos;
    if (Array.isArray(channel.videos) && channel.videos.length > 0) {
      preparedVideos = await Promise.all(
        channel.videos.map(async (video: any) => {
          const signedThumbnailUrl = video.thumbnailUrl ? await this.storageStrategy.getSignedUrl(video.thumbnailUrl) : video.thumbnailUrl;
          return { ...video, thumbnailUrl: signedThumbnailUrl };
        })
      );
    }

    return new Channel({
      ...channel,
      imageUrl: imageUrl || channel.imageUrl,
      bannerUrl: bannerUrl || channel.bannerUrl,
      videos: preparedVideos,
      isSubscribed: isSubscribed || channel.isSubscribed || false,
    });
  }

  /**
   * @description Get a channel by user ID
   * @param userId User ID
   * @returns Channel if found
   */
  async getByUserId(userId: string) {
    const raw = await this.channelRepository.getByUserId(userId);
    if (!raw) return null;
    const channel = new Channel(raw);
    return await this.prepareChannel(channel);
  }

  /**
   * @description Get a channel by ID
   * @param id Channel ID
   * @param userId User ID
   * @returns Channel if found
   */
  async getById(id: string, userId?: string | null) {
    const raw = await this.channelRepository.getById(id);
    if (!raw) return null;

    const channel = new Channel(raw);
    const isSubscribed = userId ? await this.channelRepository.isSubscribed(id, userId) : false;
    return await this.prepareChannel(channel, isSubscribed);
  }

  /**
   * @description Subscribe to a channel
   * @param channelId Channel ID
   * @param userId User ID
   * @returns Subscription
   */
  async subscribe(channelId: string, userId: string) {
    const channel = await this.verifyChannelExists(channelId);
    if (channel.userId === userId) {
      const error = new Error('Cannot subscribe to your own channel');
      (error as any).statusCode = 400;
      throw error;
    }

    return await this.channelRepository.subscribe(channelId, userId);
  }

  private async verifyChannelExists(channelId: string) {
    const channel = await this.channelRepository.getById(channelId);
    if (!channel) throw new Error('Channel not found');

    return channel;
  }

  async unsubscribe(channelId: string, userId: string) {
    await this.verifyChannelExists(channelId);
    return await this.channelRepository.unsubscribe(channelId, userId);
  }

  /**
   * @description Get subscribed channels
   * @param userId User ID
   * @returns Subscribed channels
   */
  async getSubscribedChannels(userId: string) {
    const channels = await this.channelRepository.getSubscribedChannels(userId);
    return await Promise.all(channels.map((channel) => this.prepareChannel(new Channel(channel))));
  }

  /**
   * @description Get subscription feed (videos)
   * @param userId User ID
   * @returns Videos from subscribed channels
   */
  async getSubscriptionsFeed(userId: string, options: { cursor?: string, limit?: number } = {}) {
    const channelIds = await this.channelRepository.getSubscribedChannelIds(userId);
    const videos = await this.channelRepository.getSubscriptionsFeed(channelIds, options);

    return {
      videos: await this.videoService.prepareMultiple(videos),
      nextCursor: videos[videos.length - 1].createdAt.toISOString()
    };
  }
}
