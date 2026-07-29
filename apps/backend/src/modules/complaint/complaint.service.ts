import { ComplaintStatus, Prisma } from "@prisma/client";

import { HttpError } from "../../common/http-error.js";
import { prisma } from "../../config/prisma.js";
import type { AdminReplyInput, CreateComplaintInput, ListComplaintsQuery } from "./complaint.schemas.js";

const complaintInclude = {
  feedback: {
    include: {
      sender: {
        select: { id: true, firstName: true, lastName: true, email: true, imageUrl: true }
      },
      receiver: {
        select: { id: true, firstName: true, lastName: true, email: true, imageUrl: true }
      },
      transaction: {
        select: { id: true, transactionType: true, status: true, completedAt: true }
      }
    }
  },
  user: {
    select: { id: true, firstName: true, lastName: true, email: true, imageUrl: true }
  }
} as const;

export class ComplaintService {
  async create(userId: string, input: CreateComplaintInput) {
    // Feedback must exist
    const feedback = await prisma.userFeedback.findUnique({
      where: { id: input.feedbackId }
    });
    if (!feedback) {
      throw new HttpError(404, "Feedback not found");
    }

    // Only the feedback sender can create a complaint about it
    if (feedback.senderId !== userId) {
      throw new HttpError(403, "You can only create complaints for your own feedback");
    }

    try {
      return await prisma.complaint.create({
        data: {
          feedbackId: input.feedbackId,
          userId,
          subject: input.subject,
          description: input.description
        },
        include: complaintInclude
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new HttpError(409, "A complaint already exists for this feedback");
      }
      throw error;
    }
  }

  async getMy(userId: string) {
    return prisma.complaint.findMany({
      where: { userId },
      include: complaintInclude,
      orderBy: { createdAt: "desc" }
    });
  }

  async getById(id: string, userId: string, isAdmin: boolean) {
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: complaintInclude
    });
    if (!complaint) {
      throw new HttpError(404, "Complaint not found");
    }
    if (!isAdmin && complaint.userId !== userId) {
      throw new HttpError(403, "Access denied");
    }
    return complaint;
  }

  // Admin only
  async listAll(query: ListComplaintsQuery) {
    const where: Prisma.ComplaintWhereInput = {};
    if (query.status) {
      where.status = query.status as ComplaintStatus;
    }
    if (query.search) {
      where.OR = [
        { subject: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
        {
          user: {
            OR: [
              { firstName: { contains: query.search, mode: "insensitive" } },
              { lastName: { contains: query.search, mode: "insensitive" } }
            ]
          }
        }
      ];
    }

    return prisma.complaint.findMany({
      where,
      include: complaintInclude,
      orderBy: { createdAt: "desc" }
    });
  }

  async markSeen(id: string) {
    await this.requireComplaint(id);
    return prisma.complaint.update({
      where: { id },
      data: { status: ComplaintStatus.SEEN },
      include: complaintInclude
    });
  }

  async reply(id: string, input: AdminReplyInput) {
    await this.requireComplaint(id);
    return prisma.complaint.update({
      where: { id },
      data: {
        adminReply: input.reply,
        status: ComplaintStatus.ANSWERED
      },
      include: complaintInclude
    });
  }

  private async requireComplaint(id: string) {
    const complaint = await prisma.complaint.findUnique({ where: { id } });
    if (!complaint) {
      throw new HttpError(404, "Complaint not found");
    }
    return complaint;
  }
}
