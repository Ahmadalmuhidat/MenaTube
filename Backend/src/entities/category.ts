/**
 * @description Category entity to wrap Prisma data
 */
class Category {
  public id: string;
  public name: string;

  constructor(data: any) {
    this.id = data.id;
    this.name = data.name;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name
    };
  }
}

export default Category;
