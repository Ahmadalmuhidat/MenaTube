import { z } from "zod";
import validator from 'validator';

/**
 * @description create comment validation
 * @param videoId video id
 * @param content comment content
 * @returns comment validation
 */
export const createCommentSchema = z.object({
  videoId: z.string().uuid(),
  content: z.string().min(1).max(1000).transform((val) => validator.escape(val.trim())), // 1 to 1000 characters
});

/**
 * @description comment id validation
 * @param id comment id
 * @returns comment id validation
 */
export const commentIdSchema = z.object({
  id: z.string().uuid(),
});