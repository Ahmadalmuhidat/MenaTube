import CategoryRepository from "../repositories/categoryRepository.js";
import Category from "../entities/category.js";

export default class CategoryService {
  private categoryRepository: CategoryRepository;

  constructor() {
    this.categoryRepository = new CategoryRepository();
  }

  /**
   * @description Get all categories
   * @returns All categories
   */
  async getAll() {
    const categories = await this.categoryRepository.getAll();
    return categories.map((c: any) => new Category(c));
  }

  /**
   * @description Create a new category
   * @param name Category name
   * @returns Created category
   */
  async create(name: string) {
    const existingCategory = await this.categoryRepository.findByName(name);
    if (existingCategory) {
      throw new Error(`Category "${name}" already exists`);
    }

    // create new category
    const result = await this.categoryRepository.create(name);
    return new Category(result);
  }

  /**
   * @description Delete a category
   * @param id Category ID
   * @returns Void
   */
  async delete(id: string) {
    const category = await this.categoryRepository.findByName(id);
    if (!category) {
      throw new Error(`Category with ID "${id}" not found`);
    }

    // delete category
    await this.categoryRepository.delete(id);
  }

  /**
   * @description Find a category by name
   * @param name Category name
   * @returns Found category
   */
  async findByName(name: string) {
    const result = await this.categoryRepository.findByName(name);
    return result ? new Category(result) : null;
  }
}