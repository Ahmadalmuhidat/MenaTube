import { VideoVisibility } from '@prisma/client';
import Channel from './channel.js';

class Video {
  public id: string;
  public title: string;
  public description: string | null;
  public thumbnailUrl: string | null;
  public viewCount: number;
  public likeCount: number;
  public dislikeCount: number;
  public duration: number;
  public visibility: VideoVisibility;
  public metadata: any;
  public createdAt: Date;
  public updatedAt: Date;
  public channelId: string;
  public channel: any;
  public categories: any[];
  public comments: any[];
  public isLiked: boolean;
  public isDisliked: boolean;
  public isSubscribed: boolean;
  public isWatchLater: boolean;
  public viewedAt: Date | null;
  public commentCount: number;

  constructor(data: any) {
    this.id = data.id;
    this.title = data.title;
    this.description = data.description;
    this.thumbnailUrl = data.thumbnailUrl;
    this.viewCount = data.viewCount || 0;
    this.likeCount = data.likeCount || 0;
    this.dislikeCount = data.dislikeCount || 0;
    this.commentCount = data._count?.comments || 0;
    this.duration = data.duration || 0;
    this.visibility = data.visibility;
    this.metadata = data.metadata || {};
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    this.channelId = data.channelId;
    this.channel = data.channel ? (data.channel.subscriberCount !== undefined ? data.channel : new Channel(data.channel).toJSON()) : data.channel;
    this.categories = data.categories;
    this.comments = data.comments;

    // Interaction status for the current user
    this.isLiked = data.isLiked || false;
    this.isDisliked = data.isDisliked || false;
    this.isSubscribed = data.isSubscribed || false;
    this.isWatchLater = data.isWatchLater || false;
    this.viewedAt = data.viewedAt || null;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      thumbnailUrl: this.thumbnailUrl,
      viewCount: this.viewCount,
      likeCount: this.likeCount,
      dislikeCount: this.dislikeCount,
      commentCount: this.commentCount,
      duration: this.duration,
      visibility: this.visibility,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      channelId: this.channelId,
      channel: this.channel,
      categories: this.categories,
      comments: this.comments,
      isLiked: this.isLiked,
      isDisliked: this.isDisliked,
      isSubscribed: this.isSubscribed,
      isWatchLater: this.isWatchLater,
      viewedAt: this.viewedAt
    };
  }
}

export default Video;