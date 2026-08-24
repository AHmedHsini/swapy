import { RepairTicketStatus } from "@prisma/client";
import { z } from "zod";

export const idParamsSchema = z.object({
  id: z.string().min(1)
});

export const submitRepairTicketSchema = z.object({
  deviceName: z.string().trim().min(2).max(160),
  problemDescription: z.string().trim().min(10)
});

export const updateRepairStatusSchema = z.object({
  status: z.nativeEnum(RepairTicketStatus)
});

export const listRepairTicketsQuerySchema = z.object({
  userId: z.string().min(1).optional(),
  status: z.nativeEnum(RepairTicketStatus).optional()
});

export const repairChatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  deviceHint: z.string().trim().max(160).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string().trim().min(1).max(4000)
      })
    )
    .max(20)
    .optional()
});

export type SubmitRepairTicketInput = z.infer<typeof submitRepairTicketSchema>;
export type ListRepairTicketsQuery = z.infer<typeof listRepairTicketsQuerySchema>;
export type RepairChatInput = z.infer<typeof repairChatSchema>;

