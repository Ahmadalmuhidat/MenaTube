/**
 * @description Playlist entity to wrap Prisma data
 */
class Playlist {
  public id: string;
  public title: string;
  public description: string | null;
  public isPublic: boolean;
  public createdAt: Date;
  public updatedAt: Date;
  public userId: string;
  public videos: any[];
  public _count?: { videos: number };

  constructor(data: any) {
    this.id = data.id;
    this.title = data.title;
    this.description = data.description;
    this.isPublic = data.isPublic;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    this.userId = data.userId;
    this.videos = data.videos || [];
    const videoCount = Math.max(
      data._count?.videos ?? 0,
      Array.isArray(data.videos) ? data.videos.length : 0
    );
    this._count = { videos: videoCount };
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      isPublic: this.isPublic,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      userId: this.userId,
      videos: this.videos,
      _count: this._count
    };
  }
}

export default Playlist;
