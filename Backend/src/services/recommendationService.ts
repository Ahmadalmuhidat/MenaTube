import RecommendationRepository from '../repositories/recommendationRepository.js';
import RedisClient from '../providers/redis.js';
import logger from '../config/logger.js';
import VideoService from './videoService.js';


export default class RecommendationService {
  private recommendationRepository: RecommendationRepository;
  private videoService: VideoService;
  private redisClient: RedisClient;

  constructor(videoService: VideoService) {
    this.recommendationRepository = new RecommendationRepository();
    this.videoService = videoService;
    this.redisClient = RedisClient.getInstance();
  }

  /**
   * @description get recommendations for a user
   * @param userId User ID to get recommendations for
   * @param cursor Cursor to get recommendations from
   * @param limit Number of recommendations to get
   * @returns Array of recommended videos
   */
  async getRecommendations(userId: string | null, { cursor, limit = 12 }: { cursor?: string, limit?: number } = {}) {
    if (userId) {
      const personalizedFeed = await this.getCachedPersonalizedFeed(userId, { cursor, limit });
      if (personalizedFeed.videos.length > 0) {
        return {
          videos: await this.prepareMultipleVideos(personalizedFeed.videos, userId),
          nextCursor: personalizedFeed.nextCursor
        };
      }
    }

    const trendingFeed = await this.getCachedTrendingFeed({ cursor, limit });
    return {
      videos: await this.prepareMultipleVideos(trendingFeed.videos, userId),
      nextCursor: trendingFeed.nextCursor
    };
  }

  /**
   * @description prepare multiple videos
   */
  private async prepareMultipleVideos(videos: any[], userId: string | null = null) {
    if (!videos || videos.length === 0) return [];
    return await this.videoService.prepareMultiple(videos, userId);
  }

  /**
   * @description get cached personalized feed
   */
  private async getCachedPersonalizedFeed(userId: string, { cursor, limit = 12 }: { cursor?: string, limit?: number } = {}) {
    const cacheKey = `recommendations:user:${userId}:${cursor ?? 'start'}:${limit}`;
    return await this.getCachedValue(cacheKey, 60, async () => {
      return await this.recommendationRepository.getPersonalizedVideos(userId, { cursor, limit });
    });
  }

  /**
   * @description get cached trending feed
   * @param cursor Cursor to get feed from
   * @param limit Number of recommendations to get
   * @returns Array of recommended videos
   */
  private async getCachedTrendingFeed({ cursor, limit }: { cursor?: string, limit?: number } = {}) {
    const cacheKey = `recommendations:trending:${cursor ?? 'start'}:${limit ?? 12}`;
    return await this.getCachedValue(cacheKey, 60, async () => {
      return await this.recommendationRepository.getTrendingVideos({ cursor, limit });
    });
  }

  /**
   * @description get cached value
   * @param key Cache key to get value from
   * @param ttlSeconds Time to live in seconds
   * @param loader Function to load value from cache
   * @returns Value from cache
   */
  private async getCachedValue<T>(key: string, ttlSeconds: number, loader: () => Promise<T>) {
    try {
      const cached = await this.redisClient.getJson<T>(key);
      if (cached !== null) {
        return cached;
      }
    } catch (err) {
      logger.warn({ err, key }, '[RecommendationService] Redis cache read failed');
    }

    const value = await loader();

    try {
      await this.redisClient.setJson(key, value, ttlSeconds);
    } catch (err) {
      logger.warn({ err, key }, '[RecommendationService] Redis cache write failed');
    }

    return value;
  }

  /**
   * @description get suggestions for a video
   * @param id Video ID to get suggestions for
   * @returns Array of suggested videos
   */
  async suggestions(id: string) {
    const video = await this.videoService.getVideoById(id);
    if (!video) return [];

    const suggestions = await this.recommendationRepository.suggestions(video.id, video.channelId);
    return await this.videoService.prepareMultiple(suggestions);
  }
}
