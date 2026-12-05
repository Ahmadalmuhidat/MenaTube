import { z } from "zod";
import validator from "validator";

/**
 * @description create playlist validation
 * @param name playlist name
 * @param description playlist description
 * @returns playlist validation
 */
export const createPlaylistSchema = z.object({
  name: z.string().min(1).max(100).transform((val) => validator.escape(val.trim())), // 1 to 100 characters
  description: z.string().max(500).optional().transform((val) => val ? validator.escape(val.trim()) : val), // 1 to 500 characters
  isPublic: z.boolean().optional().default(true),
});

/**
 * @description update playlist validation
 * @param title playlist title
 * @param description playlist description
 * @returns playlist validation
 */
export const updatePlaylistSchema = z.object({
  title: z.string().min(1).max(100).optional().transform((val) => val ? validator.escape(val.trim()) : val), // 1 to 100 characters
  description: z.string().max(500).optional().transform((val) => val ? validator.escape(val.trim()) : val), // 1 to 500 characters
  isPublic: z.boolean().optional(),
});

/**
 * @description playlist id validation
 * @param id playlist id
 * @returns playlist id validation
 */
export const playlistIdSchema = z.object({
  id: z.string().uuid(),
});

/**
 * @description playlist video operation validation (add/remove)
 * @param videoId video id
 * @returns playlist video validation
 */
export const playlistVideoSchema = z.object({
  videoId: z.string().uuid(),
});
