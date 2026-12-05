export default class User {
  public id: string;
  public clerkId: string;
  public name: string;
  public image: string | null;
  public createdAt: Date;
  public updatedAt: Date;

  constructor({ id, clerkId, name, image, createdAt, updatedAt }: any) {
    this.id = id;
    this.clerkId = clerkId;
    this.name = name;
    this.image = image;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  toJSON() {
    return {
      id: this.id,
      clerkId: this.clerkId,
      name: this.name,
      image: this.image,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
