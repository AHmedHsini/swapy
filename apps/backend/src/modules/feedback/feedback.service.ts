import { Prisma, TransactionStatus } from "@prisma/client";

import { HttpError } from "../../common/http-error.js";
import { prisma } from "../../config/prisma.js";
import type { CreateFeedbackInput } from "./feedback.schemas.js";

const feedbackInclude = {
  sender: {
    select: { id: true, firstName: true, lastName: true, email: true, imageUrl: true }
  },
  receiver: {
    select: { id: true, firstName: true, lastName: true, email: true, imageUrl: true }
  },
  transaction: {
    select: { id: true, transactionType: true, status: true, completedAt: true }
  },
  complaint: true
} as const;

export class FeedbackService {
  /**
   * Returns the user's completed transactions, enriched with:
   * - the other party's profile
   * - whether feedback has already been submitted for each transaction
   */
  async getMyTransactions(userId: string) {
    const transactions = await prisma.marketplaceTransaction.findMany({
      where: {
        status: TransactionStatus.COMPLETED,
        OR: [{ requesterId: userId }, { ownerId: userId }]
      },
      include: {
        listing: { select: { id: true, title: true } },
        requester: { select: { id: true, firstName: true, lastName: true, email: true, imageUrl: true } },
        owner: { select: { id: true, firstName: true, lastName: true, email: true, imageUrl: true } },
        userFeedbacks: { where: { senderId: userId }, select: { id: true } }
      },
      orderBy: { completedAt: "desc" }
    });

    return transactions.map((tx) => ({
      id: tx.id,
      transactionType: tx.transactionType,
      status: tx.status,
      completedAt: tx.completedAt,
      listing: tx.listing,
      otherParty: tx.requesterId === userId ? tx.owner : tx.requester,
      feedbackAlreadySubmitted: tx.userFeedbacks.length > 0
    }));
  }

  async create(senderId: string, input: CreateFeedbackInput) {
    // Transaction must exist and be COMPLETED
    const transaction = await prisma.marketplaceTransaction.findUnique({
      where: { id: input.transactionId }
    });
    if (!transaction) {
      throw new HttpError(404, "Transaction not found");
    }
    if (transaction.status !== TransactionStatus.COMPLETED) {
      throw new HttpError(400, "Feedback can only be submitted for completed transactions");
    }

    // Sender must be a participant
    const isParticipant =
      transaction.requesterId === senderId || transaction.ownerId === senderId;
    if (!isParticipant) {
      throw new HttpError(403, "You are not a participant in this transaction");
    }

    // Receiver must be the other participant
    const validReceiver =
      (senderId === transaction.requesterId && input.receiverId === transaction.ownerId) ||
      (senderId === transaction.ownerId && input.receiverId === transaction.requesterId);
    if (!validReceiver) {
      throw new HttpError(400, "Receiver must be the other participant in the transaction");
    }

    try {
      return await prisma.userFeedback.create({
        data: {
          transactionId: input.transactionId,
          senderId,
          receiverId: input.receiverId,
          rating: input.rating,
          comment: input.comment
        },
        include: feedbackInclude
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new HttpError(409, "You have already submitted feedback for this transaction");
      }
      throw error;
    }
  }

  async getSent(senderId: string) {
    return prisma.userFeedback.findMany({
      where: { senderId },
      include: feedbackInclude,
      orderBy: { createdAt: "desc" }
    });
  }

  async getReceived(receiverId: string) {
    return prisma.userFeedback.findMany({
      where: { receiverId },
      include: feedbackInclude,
      orderBy: { createdAt: "desc" }
    });
  }

  async getById(id: string, requesterId: string) {
    const feedback = await prisma.userFeedback.findUnique({
      where: { id },
      include: feedbackInclude
    });
    if (!feedback) {
      throw new HttpError(404, "Feedback not found");
    }
    // Only participants or admins should see it — we check here
    if (feedback.senderId !== requesterId && feedback.receiverId !== requesterId) {
      throw new HttpError(403, "Access denied");
    }
    return feedback;
  }

  async searchUsers(query: string) {
    const terms = query.trim().split(/\s+/);
    const conditions: Prisma.UserWhereInput[] = terms.map((term) => ({
      OR: [
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } }
      ]
    }));

    return prisma.user.findMany({
      where: { AND: conditions },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        imageUrl: true
      },
      take: 10
    });
  }
}
