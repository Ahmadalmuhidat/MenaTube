import prisma from '../database/prisma.js';

export default class CategoryRepository {
  /**
   * @description get all categories
   * @returns array of categories
   */
  async getAll() {
    return await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            videos: true
          }
        }
      }
    });
  }

  /**
   * @description create a new category
   * @param name category name
   * @returns created category
   */
  async create(name: string) {
    return await prisma.category.create({
      data: { name }
    });
  }

  /**
   * @description delete a category
   * @param id category id
   * @returns deleted category
   */
  async delete(id: string) {
    return await prisma.category.delete({
      where: { id }
    });
  }

  /**
   * @description find a category by name
   * @param name category name
   * @returns category if found
   */
  async findByName(name: string) {
    return await prisma.category.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive'
        }
      }
    });
  }
}
