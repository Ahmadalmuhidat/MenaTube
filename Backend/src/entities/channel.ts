/**
 * @description Channel entity to wrap Prisma data and add computed properties
 */
class Channel {
  public id: string;
  public name: string;
  public description: string | null;
  public imageUrl: string | null;
  public bannerUrl: string | null;
  public userId: string;
  public createdAt: Date;
  public updatedAt: Date;
  public subscriberCount: number;
  public videoCount: number;
  public isSubscribed: boolean;
  public user?: any;
  public videos?: any[];

  constructor(data: any) {
    const raw = data || {};
    this.id = raw.id || '';
    this.name = raw.name || '';
    this.description = raw.description ?? null;
    this.imageUrl = raw.imageUrl ?? null;
    this.bannerUrl = raw.bannerUrl ?? null;
    this.userId = raw.userId || '';
    this.createdAt = raw.createdAt || new Date();
    this.updatedAt = raw.updatedAt || new Date();
    
    // Handle Prisma count aggregation
    this.subscriberCount = raw.subscriberCount ?? raw._count?.subscribers ?? 0;
    this.videoCount = raw.videoCount ?? raw._count?.videos ?? 0;
    
    // Interaction status
    this.isSubscribed = raw.isSubscribed || false;

    // Relationships
    if (raw.user) this.user = raw.user;
    if (raw.videos) this.videos = raw.videos;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      imageUrl: this.imageUrl,
      bannerUrl: this.bannerUrl,
      userId: this.userId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      subscriberCount: this.subscriberCount,
      videoCount: this.videoCount,
      isSubscribed: this.isSubscribed,
      user: this.user,
      videos: this.videos
    };
  }
}

export default Channel;
