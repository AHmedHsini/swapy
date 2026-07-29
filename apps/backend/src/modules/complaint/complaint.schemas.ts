import { z } from "zod";

export const idParamsSchema = z.object({
  id: z.string().min(1)
});

export const createComplaintSchema = z.object({
  feedbackId: z.string().min(1),
  subject: z.string().trim().min(3).max(255),
  description: z.string().trim().min(10)
});

export const adminReplySchema = z.object({
  reply: z.string().trim().min(1)
});

export const listComplaintsQuerySchema = z.object({
  status: z.enum(["PENDING", "SEEN", "ANSWERED"]).optional(),
  search: z.string().trim().min(1).optional()
});

export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
export type AdminReplyInput = z.infer<typeof adminReplySchema>;
export type ListComplaintsQuery = z.infer<typeof listComplaintsQuerySchema>;
