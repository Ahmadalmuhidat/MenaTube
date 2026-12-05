import path from 'path';
import prisma from '../database/prisma.js';
import VideoRepository from '../repositories/videoRepository.js';
import RabbitMQProvider from '../providers/rabbitmq.js';
import ElasticsearchProvider from '../providers/elasticsearch.js';
import Video from '../entities/video.js';
import validator from 'validator';
import logger from '../config/logger.js';

export default class VideoService {
  private videoRepository: VideoRepository;
  private storageStrategy: any;
  private rabbitMQProvider: RabbitMQProvider;
  private elasticsearchProvider: ElasticsearchProvider;

  constructor(storageStrategy: any, rabbitMQProvider: RabbitMQProvider, elasticsearchProvider: ElasticsearchProvider) {
    this.videoRepository = new VideoRepository();
    this.storageStrategy = storageStrategy;
    this.rabbitMQProvider = rabbitMQProvider;
    this.elasticsearchProvider = elasticsearchProvider;
  }

  /**
   * @description Get videos by category
   * @param category Category
   * @param options Pagination options
   * @returns Videos by category
   */
  async getByCategory(category: string, options: { cursor?: string, limit?: number } = {}) {
    const { videos, nextCursor } = await this.videoRepository.getByCategory(category, options);
    return {
      videos: await this.prepareMultiple(videos),
      nextCursor
    };
  }

  /**
   * @description Search for videos
   * @param query Search query
   * @param options Search options
   * @returns Search results
   */
  async search(query: string, options: { cursor?: string, limit?: number, sortBy?: string } = {}) {
    const videos = await this.elasticsearchProvider.searchVideos(
      query,
      Number(options.cursor) || 1,
      options.limit || 20
    );

    // If no results are found in Elasticsearch, fallback to database search
    if (videos.length === 0) {
      return this.searchFallback(query, options);
    }
  
    return {
      videos: await this.prepareMultiple(videos),
      nextCursor: undefined
    };
  }
  
  /**
   * @description Fallback search for videos
   * @param query Search query
   * @param options Search options
   * @returns Search results
   */
  private async searchFallback(query: string, options: { cursor?: string, limit?: number, sortBy?: string } = {}) {
    const result = await this.videoRepository.search(query, options);
  
    return {
      videos: await this.prepareMultiple(result.videos),
      nextCursor: result.nextCursor
    };
  }

  /**
   * @description Get user's watch history
   * @param userId User ID
   * @param options Pagination options
   * @returns User's watch history
   */
  async getWatchHistory(userId: string, options: { cursor?: string, limit?: number } = {}) {
    const result = await this.videoRepository.getHistory(userId, options);
    return {
      videos: await this.prepareMultiple(result.videos),
      nextCursor: result.nextCursor
    };
  }

  /**
   * @description Toggle watch later
   * @param videoId Video ID
   * @param userId User ID
   * @returns Action result
   */
  async toggleWatchLater(videoId: string, userId: string) {
    return await this.videoRepository.toggleWatchLater(videoId, userId);
  }

  /**
   * @description Get user's watch later videos
   * @param userId User ID
   * @param options Pagination options
   * @returns User's watch later videos
   */
  async getWatchLater(userId: string, options: { cursor?: string, limit?: number } = {}) {
    const result = await this.videoRepository.getWatchLater(userId, options);
    return {
      videos: await this.prepareMultiple(result.videos),
      nextCursor: result.nextCursor
    };
  }

  /**
   * @description Get video by ID
   * @param id Video ID
   * @param userId User ID
   * @returns Video
   */
  async getVideoById(id: string, userId: string | null = null) {
    // Validate the video ID format
    if (!validator.isUUID(id)) {
      const error = new Error('Invalid video ID');
      (error as any).statusCode = 400;
      throw error;
    }

    const video = await this.videoRepository.findById(id, userId);
    if (!video) {
      const error = new Error('Video not found');
      (error as any).statusCode = 404;
      throw error;
    }

    if (video.visibility === 'PRIVATE' || video.visibility === 'DRAFT') {
      // Only allow access if the user is the owner of the video
      if (!userId || video.channel.userId !== userId) {
        const error = new Error('Video is not available');
        (error as any).statusCode = 403;
        throw error;
      }
    }

    return await this.prepareVideo(video);
  }

  /**
   * @description Generate a presigned direct-to-cloud upload URL
   * @param fileName File name
   * @param contentType MIME type
   * @param type 'video' | 'thumbnail'
   * @returns Upload URL and public URL
   */
  async getUploadUrl(fileName: string, contentType: string, type: 'video' | 'thumbnail' = 'video') {
    const bucketName = process.env.GOOGLE_STORAGE_BUCKET_NAME || 'menatube-storage';
    const folder = type === 'thumbnail' ? 'thumbnails' : 'videos';
    const sanitizedFileName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const destinationPath = `${bucketName}/${folder}/${Date.now()}-${sanitizedFileName}`;

    return await this.storageStrategy.getSignedUploadUrl(destinationPath, contentType);
  }

  /**
   * @description Create a new video
   * @param data Video data
   * @param files Video files
   * @returns Created video
   */
  async createVideo(data: {title: string, description: string, channelId: string, videoUrl: string, thumbnailUrl: string, tags: string[], category: string}, files: any) {
    if (!data.title || !data.description) {
      const error = new Error('Missing required fields: title, description');
      (error as any).statusCode = 403;
      throw error;
    }

    data.title = validator.escape(data.title.trim());
    data.description = validator.escape(data.description.trim());

    const { videoUrl, thumbnailUrl } = await this.processMediaUploads(data.videoUrl, data.thumbnailUrl, files);
    const newVideo = await this.videoRepository.create({
      ...data,
      thumbnailUrl,
      channelId: data.channelId,
    });

    await this.indexVideoInElasticsearch(newVideo, data.description, data.tags, data.category, files);
    await this.rabbitMQProvider.publish('video_processing', {
      videoId: newVideo.id,
      videoUrl: videoUrl,
      title: data.title
    });

    return newVideo;
  }

  /**
   * @description Process media uploads
   * @param data Video data
   * @param files Video files
   * @returns Video URL and thumbnail URL
   */
  private async processMediaUploads(videoUrl: string, thumbnailUrl: string, files: any) {
    if (files) {
      const uploaded = await this.uploadFiles(files); // Upload files to cloud storage

      // If the upload was successful, update the videoUrl and thumbnailUrl with the uploaded URLs
      if (uploaded.videoUrl) videoUrl = uploaded.videoUrl;
      if (uploaded.thumbnailUrl) thumbnailUrl = uploaded.thumbnailUrl;
    }

    return { videoUrl, thumbnailUrl };
  }

  /**
   * @description Index new video
   * @param video Video object
   * @param data Video data
   * @param files Video files
   * @returns Void
   */
  private async indexVideoInElasticsearch(video: any, description: string, tags: string[], category: string, files: any) {
    await this.elasticsearchProvider.indexVideo({
      ...video,
      tempMetadata: {
        originalName: files?.video?.[0]?.originalname,
        uploadTimestamp: new Date(),
        description: description,
        tags: tags,
        category: category,
      }
    });
  }

  /**
   * @description Upload files
   * @param files Video files
   * @returns Video URL and thumbnail URL
   */
  private async uploadFiles(files: any) {
    let videoUrl = null;
    let thumbnailUrl = null;

    if (files?.video) {
      videoUrl = await this.storageStrategy.upload(files.video[0], files.video[0].originalname, process.env.GOOGLE_STORAGE_BUCKET_NAME + '/videos');
    }
    if (files?.thumbnail) {
      thumbnailUrl = await this.storageStrategy.upload(files.thumbnail[0], files.thumbnail[0].originalname, process.env.GOOGLE_STORAGE_BUCKET_NAME + '/thumbnails');
    }

    return { videoUrl, thumbnailUrl };
  }

  /**
   * @description Delete a video
   * @param id Video ID
   * @returns Deleted video
   */
  async deleteVideo(id: string) {
    const video = await this.videoRepository.findById(id);
    if (!video) throw new Error('Video not found');

    await this.DeleteVideoFromCloudStorage(id, video.thumbnailUrl);

    return await this.videoRepository.delete(id);
  }

  /**
   * @description Cleanup storage resources
   * @param videoId Video ID
   * @param thumbnailUrl Thumbnail URL
   * @returns Void
   */
  private async DeleteVideoFromCloudStorage(videoId: string, thumbnailUrl: string | null) {
    await this.storageStrategy.deleteFolder(`${process.env.GOOGLE_STORAGE_BUCKET_NAME}/videos/${videoId}`);

    if (thumbnailUrl) {
      const decodedUrl = decodeURIComponent(thumbnailUrl);
      const fileName = decodedUrl.split('/').pop()?.replace(/^thumbnails\//, '') || '';
      await this.storageStrategy.delete(fileName, `${process.env.GOOGLE_STORAGE_BUCKET_NAME}/thumbnails`);
    }
  }

  /**
   * @description Update a video
   * @param id Video ID
   * @param userId User ID
   * @param data Video data
   * @param files Video files
   * @returns Updated video
   */
  async updateVideo(id: string, userId: string, data: any, files: any) {
    if (!data.title || !data.title.trim()) {
      const error = new Error('Missing required field: title');
      (error as any).statusCode = 400;
      throw error;
    }

    const video = await this.videoRepository.findById(id);
    if (!video) throw new Error('Video not found');

    await this.guardVideoOwnership(userId, video.channelId);

    video.title = validator.escape(data.title.trim());
    if (data.description !== undefined) {
      video.description = validator.escape(String(data.description).trim());
    }
    if (data.visibility) {
      video.visibility = data.visibility;
    }

    const thumbnailUrl = await this.handleThumbnailUpdate(video.thumbnailUrl, data.thumbnailUrl, files);
    video.thumbnailUrl = thumbnailUrl;

    return await this.videoRepository.updateVideo(video);
  }

  /**
   * @description Check ownership
   * @param userId User ID
   * @param targetChannelId Target channel ID
   * @returns Void
   */
  private async guardVideoOwnership(userId: string, targetChannelId: string) {
    const channel = await this.videoRepository.getChannelByUserId(userId);
    if (!channel || channel.id !== targetChannelId) {
      throw new Error('Unauthorized');
    }
  }

  /**
   * @description Handle thumbnail update
   * @param oldThumbnailUrl Old thumbnail URL
   * @param newThumbnailUrl New thumbnail URL
   * @param files Video files
   * @returns Final thumbnail URL
   */
  private async handleThumbnailUpdate(oldThumbnailUrl: string | null, newThumbnailUrl: string | undefined, files: any) {
    if (files?.thumbnail) {
      if (oldThumbnailUrl) {
        const oldFileName = oldThumbnailUrl.split('/').pop();
        if (oldFileName) await this.storageStrategy.delete(oldFileName, 'menatube/thumbnails');
      }
      return await this.storageStrategy.upload(files.thumbnail[0], files.thumbnail[0].originalname, 'menatube/thumbnails');
    }

    return newThumbnailUrl ?? oldThumbnailUrl;
  }

  /**
   * @description View a video
   * @param videoId Video ID
   * @param userId User ID
   * @returns Video
   */
  async viewVideo(videoId: string, userId: string | null) {
    const video = await this.getVideoById(videoId);
    if (!video) throw new Error('Video not found');

    return await this.videoRepository.view(video.id, userId);
  }

  /**
   * @description Toggle like
   * @param videoId Video ID
   * @param userId User ID
   * @returns Action result
   */
  async toggleLike(videoId: string, userId: string) {
    return await this.videoRepository.toggleLike(videoId, userId);
  }

  /**
   * @description Toggle dislike
   * @param videoId Video ID
   * @param userId User ID
   * @returns Action result
   */
  async toggleDislike(videoId: string, userId: string) {
    return await this.videoRepository.toggleDislike(videoId, userId);
  }

  /**
   * @description Add a comment
   * @param videoId Video ID
   * @param userId User ID
   * @param content Comment content
   * @returns Comment
   */
  async addComment(videoId: string, userId: string, content: string) {
    const sanitizedContent = validator.escape(content.trim());
    return await this.videoRepository.comment(videoId, userId, sanitizedContent);
  }

  /**
   * @description Get required video
   * @param videoId Video ID
   * @returns Video
   */
  private async getRequiredVideo(videoId: string) {
    const video = await this.videoRepository.findById(videoId);
    if (!video) throw new Error('Video not found');
    return video;
  }

  /**
   * @description Delete a comment
   * @param commentId Comment ID
   * @param userId User ID
   * @returns Deleted comment
   */
  async deleteComment(commentId: string, userId: string) {
    const comment = await this.videoRepository.getComment(commentId);
    if (!comment) throw new Error('Comment not found');

    const video = await this.getRequiredVideo(comment.videoId);
    this.verifyCommentDeletionAuth(comment, video, userId);

    return await this.videoRepository.deleteComment(commentId);
  }

  /**
   * @description Verify comment deletion authorization
   * @param comment Comment object
   * @param video Video object
   * @param userId User ID
   * @returns Void
   */
  private async verifyCommentDeletionAuth(comment: any, video: any, userId: string) {
    const isCommentOwner = comment.userId === userId;
    const isVideoOwner = video.channelId === userId;
    if (!isCommentOwner && !isVideoOwner) throw new Error('Unauthorized');
  }

  /**
   * @description Get liked videos
   * @param userId User ID
   * @param options Pagination options
   * @returns Videos and next cursor
   */
  async getLikedVideos(userId: string, options: { cursor?: string, limit?: number } = {}) {
    const result = await this.videoRepository.getLikedVideos(userId, options);
    return {
      videos: await this.prepareMultiple(result.videos),
      nextCursor: result.nextCursor
    };
  }

  /**
   * @description Prepare a video
   * @param video Video object
   * @param resolutionLabels Pre-fetched resolution labels. Pass this from a batched lookup
   *        (see `_prepareMultiple`) to avoid a per-video metadata query. Omit for a single
   *        video and the labels will be fetched on demand.
   * @returns Prepared video
   */
  async prepareVideo(video: any, resolutionLabels?: string[]) {
    if (!video) return null;

    const labels = resolutionLabels && resolutionLabels.length > 0
      ? resolutionLabels
      : (this.extractResolutionLabels(video.metadata) ?? (await this.getResolutionsMap([video.id], [video])).get(video.id) ?? []);

    const [signedThumbnailUrl, signedChannelImageUrl, resolutions] = await Promise.all([
      this.storageStrategy.getSignedUrl(video.thumbnailUrl),
      video.channel?.imageUrl ? this.storageStrategy.getSignedUrl(video.channel.imageUrl) : Promise.resolve(null),
      this.buildResolutions(video.id, labels)
    ]);

    const preparedChannel = video.channel
      ? {
          ...video.channel,
          imageUrl: signedChannelImageUrl || video.channel.imageUrl
        }
      : video.channel;

    const preparedVideo = new Video({
      ...video,
      thumbnailUrl: signedThumbnailUrl,
      channel: preparedChannel
    });
    const defaultVideoUrl = this.getDefaultVideoUrl(resolutions);

    return { ...preparedVideo, videoUrl: defaultVideoUrl, resolutions };
  }

  private extractResolutionLabels(metadata: any): string[] | null {
    const res = metadata?.transcodingDetails?.resolutions ?? metadata?.resolutions;
    return Array.isArray(res) && res.length > 0 ? res : null;
  }

  /**
   * @description Batch-fetch transcoding resolution labels for many videos in a single query.
   *              Reads directly from PostgreSQL metadata JSON field.
   * @param videoIds Video IDs
   * @param videos Video objects if already loaded
   * @returns Map of videoId -> resolution labels
   */
  private async getResolutionsMap(videoIds: string[], videos?: any[]) {
    const map = new Map<string, string[]>();
    if (videoIds.length === 0) return map;

    if (videos && videos.length > 0) {
      for (const v of videos) {
        const res = this.extractResolutionLabels(v?.metadata);
        if (res) {
          map.set(v.id, res);
        }
      }
      if (map.size === videoIds.length) {
        return map;
      }
    }

    try {
      const pgVideos = await prisma.video.findMany({
        where: { id: { in: videoIds } },
        select: { id: true, metadata: true }
      });
      for (const v of pgVideos) {
        const res = this.extractResolutionLabels(v.metadata);
        if (res) {
          map.set(v.id, res);
        }
      }
    } catch (err) {
      logger.error({ err }, '[prepareVideo] Failed to fetch resolutions from Postgres');
    }

    return map;
  }

  /**
   * @description Build signed resolution URLs from resolution labels.
   * @param videoId Video ID
   * @param labels Resolution labels (e.g. ['360', '720', '1080'])
   * @returns Resolutions array
   */
  private async buildResolutions(videoId: string, labels: string[]) {
    if (!labels || labels.length === 0) return [];

    return await Promise.all(
      labels.map(async (res: string) => {
        const resPath = `https://storage.googleapis.com/menatube-processed/videos/${videoId}/${res}.mp4`;
        const signedUrl = await this.storageStrategy.getSignedUrl(resPath);
        return { label: res, url: signedUrl };
      })
    );
  }

  /**
   * @description Get default video URL
   * @param resolutions Resolutions array
   * @returns Default video URL
   */
  private getDefaultVideoUrl(resolutions: { label: string, url: string }[]) {
    if (resolutions.length === 0) return null;
    return [...resolutions].sort((a, b) => parseInt(b.label) - parseInt(a.label))[0].url;
  }

  /**
   * @description Prepare multiple videos.
   *              Resolution metadata for the whole batch is read from PostgreSQL native JSONB
   *              instead of one query per video, eliminating the N+1.
   * @param videos Array of video objects
   * @param userId User ID
   * @returns Array of prepared videos
   */
  async prepareMultiple(videos: any[], userId: string | null = null) {
    if (!videos || videos.length === 0) return [];

    const resolutionsMap = await this.getResolutionsMap(videos.map((video: any) => video.id), videos);
    const watchLaterSet = new Set<string>();

    if (userId) {
      try {
        const watchLaters = await prisma.watchLater.findMany({
          where: {
            userId,
            videoId: { in: videos.map((video: any) => video.id) }
          },
          select: { videoId: true }
        });
        watchLaters.forEach(wl => watchLaterSet.add(wl.videoId));
      } catch (err) {
        logger.error({ err, userId }, '[_prepareMultiple] Failed to fetch watchLater statuses');
      }
    }

    return await Promise.all(
      videos.map((video: any) => {
        const isWatchLater = userId ? watchLaterSet.has(video.id) : (video.isWatchLater || false);
        return this.prepareVideo({ ...video, isWatchLater }, resolutionsMap.get(video.id) ?? []);
      })
    ) as unknown as Video[];
  }
}