import { z } from "zod";

/**
 * @description create category validation
 * @param name category name
 * @returns category validation
 */
export const createCategorySchema = z.object({
  name: z.string().min(2).max(50), // 2 to 50 characters
});

/**
 * @description category id validation
 * @param id category id
 * @returns category id validation
 */
export const categoryIdSchema = z.object({
  id: z.string().uuid(), // 36 characters
});
