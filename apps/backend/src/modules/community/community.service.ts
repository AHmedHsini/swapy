import { HelpOfferStatus, HelpRequestStatus, Prisma } from "@prisma/client";

import { HttpError } from "../../common/http-error.js";
import { prisma } from "../../config/prisma.js";
import type {
  CreateHelpOfferInput,
  CreateHelpRequestInput,
  CreateSkillInput,
  ListHelpRequestsQuery,
  UpsertUserSkillInput
} from "./community.schemas.js";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const publicUser = {
  select: {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    campus: true,
    reputationScore: true,
    totalPoints: true,
    imageUrl: true
  }
} as const;

export class CommunityService {
  async listSkills() {
    return prisma.skill.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });
  }

  async createSkill(input: CreateSkillInput) {
    try {
      return await prisma.skill.create({
        data: {
          name: input.name,
          slug: slugify(input.name),
          category: input.category
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new HttpError(409, "Skill already exists");
      }
      throw error;
    }
  }

  async listHelpers(skillId?: string) {
    return prisma.userSkill.findMany({
      where: {
        isAvailable: true,
        ...(skillId ? { skillId } : {})
      },
      include: {
        skill: true,
        user: publicUser
      },
      orderBy: { updatedAt: "desc" }
    });
  }

  async listMySkills(userId: string) {
    return prisma.userSkill.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { updatedAt: "desc" }
    });
  }

  async upsertMySkill(userId: string, input: UpsertUserSkillInput) {
    const skill = await prisma.skill.findUnique({ where: { id: input.skillId } });
    if (!skill) throw new HttpError(404, "Skill not found");

    return prisma.userSkill.upsert({
      where: {
        userId_skillId: { userId, skillId: input.skillId }
      },
      create: {
        userId,
        skillId: input.skillId,
        level: input.level,
        bio: input.bio,
        isAvailable: input.isAvailable ?? true
      },
      update: {
        level: input.level,
        bio: input.bio,
        isAvailable: input.isAvailable
      },
      include: { skill: true }
    });
  }

  async removeMySkill(userId: string, skillId: string) {
    try {
      await prisma.userSkill.delete({
        where: { userId_skillId: { userId, skillId } }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new HttpError(404, "Skill profile not found");
      }
      throw error;
    }
  }

  async listHelpRequests(query: ListHelpRequestsQuery, userId: string) {
    const where: Prisma.HelpRequestWhereInput = {
      skillId: query.skillId
    };

    if (query.mine) {
      where.userId = userId;
      if (query.status) where.status = query.status;
    } else if (query.status) {
      where.status = query.status;
    } else {
      where.status = { in: [HelpRequestStatus.OPEN, HelpRequestStatus.MATCHED, HelpRequestStatus.IN_PROGRESS] };
    }

    return prisma.helpRequest.findMany({
      where,
      include: {
        skill: true,
        requester: publicUser,
        offers: {
          include: { helper: publicUser },
          orderBy: { createdAt: "desc" }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  }

  async createHelpRequest(userId: string, input: CreateHelpRequestInput) {
    if (input.skillId) {
      const skill = await prisma.skill.findUnique({ where: { id: input.skillId } });
      if (!skill) throw new HttpError(404, "Skill not found");
    }

    return prisma.helpRequest.create({
      data: {
        userId,
        title: input.title,
        description: input.description,
        skillId: input.skillId,
        location: input.location
      },
      include: {
        skill: true,
        requester: publicUser,
        offers: true
      }
    });
  }

  async updateHelpRequestStatus(id: string, userId: string, status: HelpRequestStatus) {
    const request = await prisma.helpRequest.findUnique({ where: { id } });
    if (!request) throw new HttpError(404, "Help request not found");
    if (request.userId !== userId) throw new HttpError(403, "Only the requester can update this");

    const updated = await prisma.helpRequest.update({
      where: { id },
      data: { status },
      include: {
        skill: true,
        requester: publicUser,
        offers: { include: { helper: publicUser } }
      }
    });

    if (status === HelpRequestStatus.COMPLETED) {
      const accepted = await prisma.helpOffer.findFirst({
        where: { helpRequestId: id, status: HelpOfferStatus.ACCEPTED }
      });
      if (accepted) {
        await prisma.user.update({
          where: { id: accepted.helperId },
          data: { totalPoints: { increment: 75 } }
        });
      }
      await prisma.user.update({
        where: { id: userId },
        data: { totalPoints: { increment: 25 } }
      });
    }

    return updated;
  }

  async createOffer(helpRequestId: string, helperId: string, input: CreateHelpOfferInput) {
    const request = await prisma.helpRequest.findUnique({ where: { id: helpRequestId } });
    if (!request) throw new HttpError(404, "Help request not found");
    if (request.status !== HelpRequestStatus.OPEN && request.status !== HelpRequestStatus.MATCHED) {
      throw new HttpError(400, "This help request is not open for offers");
    }
    if (request.userId === helperId) {
      throw new HttpError(400, "You cannot offer help on your own request");
    }

    try {
      const offer = await prisma.helpOffer.create({
        data: {
          helpRequestId,
          helperId,
          message: input.message
        },
        include: {
          helper: publicUser,
          helpRequest: { include: { skill: true, requester: publicUser } }
        }
      });

      if (request.status === HelpRequestStatus.OPEN) {
        await prisma.helpRequest.update({
          where: { id: helpRequestId },
          data: { status: HelpRequestStatus.MATCHED }
        });
      }

      await prisma.user.update({
        where: { id: helperId },
        data: { totalPoints: { increment: 15 } }
      });

      return offer;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new HttpError(409, "You already offered help on this request");
      }
      throw error;
    }
  }

  async updateOfferStatus(
    offerId: string,
    actorId: string,
    status: HelpOfferStatus
  ) {
    const offer = await prisma.helpOffer.findUnique({
      where: { id: offerId },
      include: { helpRequest: true }
    });
    if (!offer) throw new HttpError(404, "Offer not found");

    const isRequester = offer.helpRequest.userId === actorId;
    const isHelper = offer.helperId === actorId;

    if (status === HelpOfferStatus.WITHDRAWN && !isHelper) {
      throw new HttpError(403, "Only the helper can withdraw an offer");
    }
    if (
      (status === HelpOfferStatus.ACCEPTED || status === HelpOfferStatus.REJECTED) &&
      !isRequester
    ) {
      throw new HttpError(403, "Only the requester can accept or reject offers");
    }

    const updated = await prisma.helpOffer.update({
      where: { id: offerId },
      data: { status },
      include: {
        helper: publicUser,
        helpRequest: { include: { skill: true, requester: publicUser } }
      }
    });

    if (status === HelpOfferStatus.ACCEPTED) {
      await prisma.helpRequest.update({
        where: { id: offer.helpRequestId },
        data: { status: HelpRequestStatus.IN_PROGRESS }
      });
      await prisma.helpOffer.updateMany({
        where: {
          helpRequestId: offer.helpRequestId,
          id: { not: offerId },
          status: HelpOfferStatus.PENDING
        },
        data: { status: HelpOfferStatus.REJECTED }
      });
      await prisma.user.update({
        where: { id: offer.helperId },
        data: {
          totalPoints: { increment: 50 },
          reputationScore: { increment: 0.05 }
        }
      });
    }

    return updated;
  }
}
