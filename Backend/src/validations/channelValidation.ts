import { z } from "zod";
import validator from "validator";

/**
 * @description update channel validation
 * @param name channel name
 * @param description channel description
 * @returns channel validation
 */
export const updateChannelSchema = z.object({
  name: z.string().min(3).max(50).optional().transform((val) => val ? validator.escape(val.trim()) : val), // 3 to 50 characters
  description: z.string().max(1000).optional().transform((val) => val ? validator.escape(val.trim()) : val), // 1 to 1000 characters
});

/**
 * @description channel id validation
 * @param id channel id
 * @returns channel id validation
 */
export const channelIdSchema = z.object({
  id: z.string().uuid(),
});

