import { z } from 'zod';

export const createMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(1000, 'Message must be 1000 characters or fewer'),
});
