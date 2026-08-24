import { ListingStatus, Prisma, TransactionStatus, TransactionType, SustainabilityAction } from "@prisma/client";

import type { AuthContext } from "../../common/authenticate.js";
import { HttpError } from "../../common/http-error.js";
import { prisma } from "../../config/prisma.js";
import type {
  CreateCategoryInput,
  CreateFeedbackInput,
  CreateListingInput,
  ListListingsQuery,
  UpdateListingInput,
  CreateTransactionInput
} from "./marketplace.schemas.js";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const publicUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  imageUrl: true,
  campus: true,
  reputationScore: true,
  totalPoints: true,
  role: true
} as const;

const listingInclude = {
  category: true,
  owner: { select: publicUserSelect }
} as const;

const transactionInclude = {
  listing: { include: { category: true } },
  requester: { select: publicUserSelect },
  owner: { select: publicUserSelect }
} as const;

function DecimalMin(a: Prisma.Decimal, b: Prisma.Decimal): Prisma.Decimal {
  return a.lessThan(b) ? a : b;
}

export class MarketplaceService {
  async createCategory(input: CreateCategoryInput) {
    const slug = slugify(input.name);
    try {
      return await prisma.category.create({ data: { name: input.name, slug } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new HttpError(409, "A category with this name already exists");
      }
      throw error;
    }
  }

  async listCategories() {
    return prisma.category.findMany({ orderBy: { name: "asc" } });
  }

  async createListing(actorId: string, input: CreateListingInput) {
    await this.requireUser(actorId);
    await this.requireCategory(input.categoryId);

    return prisma.listing.create({
      data: {
        userId: actorId,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        condition: input.condition,
        listingType: input.listingType,
        price: input.price === undefined ? undefined : new Prisma.Decimal(input.price),
        imageUrl: input.imageUrl,
        location: input.location,
        status: ListingStatus.PUBLISHED
      },
      include: listingInclude
    });
  }

  async listListings(query: ListListingsQuery, actor?: AuthContext) {
    const where: Prisma.ListingWhereInput = {
      categoryId: query.categoryId,
      listingType: query.listingType
    };

    if (query.mine) {
      if (!actor) throw new HttpError(401, "Authentication required");
      where.userId = actor.id;
      where.status = query.status ?? { not: ListingStatus.DELETED };
    } else {
      where.status = query.status ?? ListingStatus.PUBLISHED;
      if (query.ownerId) where.userId = query.ownerId;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } }
      ];
    }

    return prisma.listing.findMany({
      where,
      include: listingInclude,
      orderBy: { createdAt: "desc" }
    });
  }

  async getListing(id: string) {
    const listing = await prisma.listing.findFirst({
      where: { id, status: { not: ListingStatus.DELETED } },
      include: { ...listingInclude, feedbacks: true }
    });
    if (!listing) throw new HttpError(404, "Listing not found");
    return listing;
  }

  async updateListing(id: string, actor: AuthContext, input: UpdateListingInput) {
    const listing = await this.getListing(id);
    if (listing.userId !== actor.id && actor.role !== "ADMIN") {
      throw new HttpError(403, "You can only edit your own listings");
    }
    if (input.categoryId) await this.requireCategory(input.categoryId);

    return prisma.listing.update({
      where: { id },
      data: {
        ...input,
        price:
          input.price === undefined
            ? undefined
            : input.price === null
              ? null
              : new Prisma.Decimal(input.price)
      },
      include: listingInclude
    });
  }

  async deleteListing(id: string, actor: AuthContext) {
    const listing = await this.getListing(id);
    if (listing.userId !== actor.id && actor.role !== "ADMIN") {
      throw new HttpError(403, "You can only delete your own listings");
    }
    await prisma.listing.update({
      where: { id },
      data: { status: ListingStatus.DELETED }
    });
  }

  async submitFeedback(listingId: string, reviewerId: string, input: CreateFeedbackInput) {
    await this.getListing(listingId);
    try {
      return await prisma.feedback.create({
        data: {
          listingId,
          reviewerId,
          rating: input.rating,
          comment: input.comment
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new HttpError(409, "This reviewer already submitted feedback for this listing");
      }
      throw error;
    }
  }

  async createTransaction(requesterId: string, input: CreateTransactionInput) {
    const listing = await prisma.listing.findUnique({ where: { id: input.listingId } });
    if (!listing) throw new HttpError(404, "Listing not found");
    if (listing.status !== ListingStatus.PUBLISHED) {
      throw new HttpError(400, "Listing is not available for transactions");
    }
    if (listing.userId === requesterId) {
      throw new HttpError(400, "You cannot request a transaction for your own listing");
    }

    // Map listing type to transaction type when client sends mismatch
    const expectedType =
      listing.listingType === "DONATION"
        ? TransactionType.DONATION
        : listing.listingType === "EXCHANGE"
          ? TransactionType.EXCHANGE
          : listing.listingType === "REPAIR_SERVICE"
            ? TransactionType.REPAIR
            : TransactionType.SALE;

    if (input.offeredListingId) {
      const offered = await prisma.listing.findUnique({ where: { id: input.offeredListingId } });
      if (!offered || offered.userId !== requesterId) {
        throw new HttpError(400, "Offered listing must belong to you");
      }
    }

    const openExisting = await prisma.marketplaceTransaction.findFirst({
      where: {
        listingId: input.listingId,
        requesterId,
        status: { in: [TransactionStatus.REQUESTED, TransactionStatus.ACCEPTED] }
      }
    });
    if (openExisting) {
      throw new HttpError(409, "You already have an open request for this listing");
    }

    return prisma.marketplaceTransaction.create({
      data: {
        listingId: input.listingId,
        requesterId,
        ownerId: listing.userId,
        transactionType: expectedType,
        agreedPrice:
          input.agreedPrice !== undefined
            ? new Prisma.Decimal(input.agreedPrice)
            : listing.price,
        offeredListingId: input.offeredListingId || null,
        scheduledLocation: input.scheduledLocation || listing.location,
        status: TransactionStatus.REQUESTED
      },
      include: transactionInclude
    });
  }

  async getTransaction(id: string, actor?: AuthContext) {
    const transaction = await prisma.marketplaceTransaction.findUnique({
      where: { id },
      include: transactionInclude
    });
    if (!transaction) throw new HttpError(404, "Transaction not found");
    if (
      actor &&
      actor.role !== "ADMIN" &&
      transaction.ownerId !== actor.id &&
      transaction.requesterId !== actor.id
    ) {
      throw new HttpError(403, "Not a participant in this transaction");
    }
    return transaction;
  }

  async updateTransactionStatus(id: string, actor: AuthContext, status: TransactionStatus) {
    const transaction = await this.getTransaction(id);
    const isOwner = transaction.ownerId === actor.id;
    const isRequester = transaction.requesterId === actor.id;
    const isAdmin = actor.role === "ADMIN";

    if (!isOwner && !isRequester && !isAdmin) {
      throw new HttpError(403, "Not a participant in this transaction");
    }

    if (
      transaction.status === TransactionStatus.COMPLETED ||
      transaction.status === TransactionStatus.CANCELLED ||
      transaction.status === TransactionStatus.REJECTED
    ) {
      throw new HttpError(400, `Cannot update a ${transaction.status.toLowerCase()} transaction`);
    }

    if (status === TransactionStatus.ACCEPTED || status === TransactionStatus.REJECTED) {
      if (!isOwner && !isAdmin) throw new HttpError(403, "Only the listing owner can accept or reject");
      if (transaction.status !== TransactionStatus.REQUESTED) {
        throw new HttpError(400, "Only requested deals can be accepted or rejected");
      }

      return prisma.$transaction(async (tx) => {
        const updated = await tx.marketplaceTransaction.update({
          where: { id },
          data: { status },
          include: transactionInclude
        });

        if (status === TransactionStatus.ACCEPTED) {
          await tx.listing.update({
            where: { id: transaction.listingId },
            data: { status: ListingStatus.RESERVED }
          });
          // Auto-reject other pending requests for same listing
          await tx.marketplaceTransaction.updateMany({
            where: {
              listingId: transaction.listingId,
              id: { not: id },
              status: TransactionStatus.REQUESTED
            },
            data: { status: TransactionStatus.REJECTED }
          });
        }
        return updated;
      });
    }

    if (status === TransactionStatus.CANCELLED) {
      if (transaction.status === TransactionStatus.ACCEPTED && !isOwner && !isRequester && !isAdmin) {
        throw new HttpError(403, "Cannot cancel this deal");
      }
      return prisma.$transaction(async (tx) => {
        const updated = await tx.marketplaceTransaction.update({
          where: { id },
          data: { status: TransactionStatus.CANCELLED },
          include: transactionInclude
        });
        if (transaction.status === TransactionStatus.ACCEPTED) {
          await tx.listing.update({
            where: { id: transaction.listingId },
            data: { status: ListingStatus.PUBLISHED }
          });
        }
        return updated;
      });
    }

    if (status === TransactionStatus.COMPLETED) {
      if (transaction.status !== TransactionStatus.ACCEPTED) {
        throw new HttpError(400, "Deal must be accepted before it can be completed");
      }
      if (!isOwner && !isRequester && !isAdmin) {
        throw new HttpError(403, "Only participants can complete this deal");
      }
      return this.completeTransaction(id);
    }

    throw new HttpError(400, "Unsupported status transition");
  }

  private async completeTransaction(id: string) {
    const transaction = await this.getTransaction(id);
    const slug = transaction.listing.category.slug;
    let co2 = new Prisma.Decimal("5.00");
    let ewaste = new Prisma.Decimal("0.50");
    let water = new Prisma.Decimal("100.00");
    let money = transaction.agreedPrice || transaction.listing.price || new Prisma.Decimal("15.00");

    if (slug === "electronics" || slug === "tools-lab") {
      ewaste = new Prisma.Decimal("1.50");
      co2 = new Prisma.Decimal("12.00");
      water = new Prisma.Decimal("300.00");
    } else if (slug === "books") {
      ewaste = new Prisma.Decimal("0.00");
      co2 = new Prisma.Decimal("2.00");
      water = new Prisma.Decimal("50.00");
    }

    let action: SustainabilityAction = SustainabilityAction.ITEM_REUSED;
    if (transaction.transactionType === TransactionType.DONATION) {
      action = SustainabilityAction.ITEM_DONATED;
    } else if (transaction.transactionType === TransactionType.EXCHANGE) {
      action = SustainabilityAction.EXCHANGE_COMPLETED;
    } else if (transaction.transactionType === TransactionType.REPAIR) {
      action = SustainabilityAction.DEVICE_REPAIRED;
      ewaste = new Prisma.Decimal("2.00");
      co2 = new Prisma.Decimal("8.00");
    }

    return prisma.$transaction(async (tx) => {
      const updatedTx = await tx.marketplaceTransaction.update({
        where: { id },
        data: { status: TransactionStatus.COMPLETED, completedAt: new Date() },
        include: transactionInclude
      });

      await tx.listing.update({
        where: { id: transaction.listingId },
        data: { status: ListingStatus.COMPLETED }
      });

      await tx.sustainabilityImpactEvent.createMany({
        data: [
          {
            userId: transaction.requesterId,
            listingId: transaction.listingId,
            transactionId: transaction.id,
            action,
            co2KgAvoided: co2,
            ewasteKgReduced: ewaste,
            waterLitersSaved: water,
            moneySaved: money
          },
          {
            userId: transaction.ownerId,
            listingId: transaction.listingId,
            transactionId: transaction.id,
            action,
            co2KgAvoided: co2,
            ewasteKgReduced: ewaste,
            waterLitersSaved: water,
            moneySaved: money
          }
        ]
      });

      const pointsReward = transaction.transactionType === TransactionType.DONATION ? 150 : 100;
      const newRequesterRep = DecimalMin(
        new Prisma.Decimal(transaction.requester.reputationScore).add("0.1"),
        new Prisma.Decimal("5.00")
      );
      const newOwnerRep = DecimalMin(
        new Prisma.Decimal(transaction.owner.reputationScore).add("0.1"),
        new Prisma.Decimal("5.00")
      );

      await tx.user.update({
        where: { id: transaction.requesterId },
        data: { totalPoints: { increment: pointsReward }, reputationScore: newRequesterRep }
      });
      await tx.user.update({
        where: { id: transaction.ownerId },
        data: { totalPoints: { increment: pointsReward }, reputationScore: newOwnerRep }
      });

      return updatedTx;
    });
  }

  async listTransactions(actor: AuthContext, role?: "owner" | "requester") {
    const where: Prisma.MarketplaceTransactionWhereInput =
      actor.role === "ADMIN" && !role
        ? {}
        : role === "owner"
          ? { ownerId: actor.id }
          : role === "requester"
            ? { requesterId: actor.id }
            : { OR: [{ ownerId: actor.id }, { requesterId: actor.id }] };

    return prisma.marketplaceTransaction.findMany({
      where,
      include: transactionInclude,
      orderBy: { createdAt: "desc" }
    });
  }

  private async requireUser(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new HttpError(404, "User not found");
  }

  private async requireCategory(id: string) {
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) throw new HttpError(404, "Category not found");
  }
}
