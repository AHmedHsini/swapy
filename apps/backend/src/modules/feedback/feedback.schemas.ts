import { z } from "zod";

export const idParamsSchema = z.object({
  id: z.string().min(1)
});

export const createFeedbackSchema = z.object({
  transactionId: z.string().min(1),
  receiverId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional()
});

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().min(1).max(80)
});

export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;
export type SearchUsersQuery = z.infer<typeof searchUsersQuerySchema>;

