import { RepairTicketStatus } from "@prisma/client";

import type { AuthContext } from "../../common/authenticate.js";
import { HttpError } from "../../common/http-error.js";
import { prisma } from "../../config/prisma.js";
import { LocalAiService } from "../ai/local-ai.service.js";
import type { ListRepairTicketsQuery, SubmitRepairTicketInput } from "./repair.schemas.js";

const ticketCreatorSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true
} as const;

export class RepairService {
  constructor(private readonly aiService = new LocalAiService()) {}

  async submitTicket(userId: string, input: SubmitRepairTicketInput) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new HttpError(404, "User not found");
    }

    const advice = await this.aiService.analyzeRepair(input.deviceName, input.problemDescription);
    const cost = await this.aiService.predictCost(input.deviceName, input.problemDescription);

    return prisma.repairTicket.create({
      data: {
        userId,
        deviceName: input.deviceName,
        problemDescription: input.problemDescription,
        aiRecommendation: `${advice.recommendation} Safety: ${advice.safetyNotes.join(" ")}`,
        repairDifficulty: advice.difficulty,
        estimatedRepairCost: cost.repairCost,
        estimatedResaleValue: cost.resaleValue,
        estimatedReplacementCost: cost.replacementCost,
        status: RepairTicketStatus.AI_RECOMMENDED
      }
    });
  }

  async getTicket(id: string, requester: AuthContext) {
    const ticket = await this.findTicketOrThrow(id);
    this.assertAccess(ticket, requester);
    return ticket;
  }

  async listTickets(query: ListRepairTicketsQuery, requester: AuthContext) {
    const where: Record<string, string> = {};
    if (requester.role === "ADMIN") {
      if (query.userId) where.userId = query.userId;
    } else {
      where.userId = requester.id;
    }
    if (query.status) where.status = query.status;

    return prisma.repairTicket.findMany({
      where,
      include: { user: { select: ticketCreatorSelect } },
      orderBy: { createdAt: "desc" }
    });
  }

  async cancelTicket(id: string, requester: AuthContext) {
    await this.getTicket(id, requester);
    return prisma.repairTicket.update({
      where: { id },
      data: { status: RepairTicketStatus.CANCELLED }
    });
  }

  async updateStatus(id: string, status: RepairTicketStatus, requester: AuthContext) {
    await this.getTicket(id, requester);
    return prisma.repairTicket.update({
      where: { id },
      data: { status }
    });
  }

  private async findTicketOrThrow(id: string) {
    const ticket = await prisma.repairTicket.findUnique({
      where: { id },
      include: { user: { select: ticketCreatorSelect } }
    });
    if (!ticket) {
      throw new HttpError(404, "Repair ticket not found");
    }
    return ticket;
  }

  private assertAccess(ticket: { userId: string }, requester: AuthContext) {
    if (requester.role !== "ADMIN" && ticket.userId !== requester.id) {
      throw new HttpError(403, "You do not have access to this repair ticket");
    }
  }
}

