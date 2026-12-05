import { z } from "zod";
import validator from 'validator';

/**
 * @description create video validation
 * @param title video title
 * @param description video description
 * @param videoUrl video url
 * @param thumbnailUrl video thumbnail url
 * @param channelId channel id
 * @returns video validation
 */
export const createVideoSchema = z.object({
  title: z.string().min(3).max(100).transform((val) => validator.escape(val.trim())), // 3 to 100 characters
  description: z.string().max(1000).optional().transform((val) => val ? validator.escape(val.trim()) : val), // 1 to 1000 characters
  videoUrl: z.string().url().optional(),
  thumbnailUrl: z.string().url().optional(),
  channelId: z.string().uuid().optional(),
  categoryIds: z.array(z.string()).optional(),
  visibility: z.enum(['PUBLIC', 'PRIVATE', 'UNLISTED', 'DRAFT']).optional(),
});

/**
 * @description direct upload URL request validation
 */
export const uploadUrlSchema = z.object({
  fileName: z.string().min(1, 'fileName is required').max(255),
  contentType: z.string().min(1, 'contentType is required').max(100),
  type: z.enum(['video', 'thumbnail']).optional().default('video'),
});

/**
 * @description video id validation
 * @param videoId video id
 * @returns video id validation
 */
export const videoIdSchema = z.object({
  videoId: z.string().uuid(),
});


