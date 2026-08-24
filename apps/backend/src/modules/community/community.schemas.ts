import { HelpOfferStatus, HelpRequestStatus, Prisma, SkillLevel } from "@prisma/client";
import { z } from "zod";

export const idParamsSchema = z.object({
  id: z.string().min(1)
});

export const createSkillSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80)
});

export const upsertUserSkillSchema = z.object({
  skillId: z.string().min(1),
  level: z.nativeEnum(SkillLevel).default(SkillLevel.INTERMEDIATE),
  bio: z.string().trim().max(1000).optional(),
  isAvailable: z.boolean().optional()
});

export const createHelpRequestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10),
  skillId: z.string().min(1).optional(),
  location: z.string().trim().min(2).max(160).optional()
});

export const listHelpRequestsQuerySchema = z.object({
  status: z.nativeEnum(HelpRequestStatus).optional(),
  skillId: z.string().min(1).optional(),
  mine: z
    .union([z.literal("true"), z.literal("false")])
    .optional()
    .transform((v) => v === "true")
});

export const createHelpOfferSchema = z.object({
  message: z.string().trim().min(5).max(1000)
});

export const updateHelpOfferStatusSchema = z.object({
  status: z.nativeEnum(HelpOfferStatus)
});

export const updateHelpRequestStatusSchema = z.object({
  status: z.nativeEnum(HelpRequestStatus)
});

export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type UpsertUserSkillInput = z.infer<typeof upsertUserSkillSchema>;
export type CreateHelpRequestInput = z.infer<typeof createHelpRequestSchema>;
export type ListHelpRequestsQuery = z.infer<typeof listHelpRequestsQuerySchema>;
export type CreateHelpOfferInput = z.infer<typeof createHelpOfferSchema>;

export { Prisma };
