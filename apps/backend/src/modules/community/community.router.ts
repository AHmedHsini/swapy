import { Router } from "express";

import { asyncHandler } from "../../common/async-handler.js";
import { authenticate } from "../../common/authenticate.js";
import { validate } from "../../common/validate.js";
import {
  createHelpOfferSchema,
  createHelpRequestSchema,
  createSkillSchema,
  idParamsSchema,
  listHelpRequestsQuerySchema,
  updateHelpOfferStatusSchema,
  updateHelpRequestStatusSchema,
  upsertUserSkillSchema,
  type ListHelpRequestsQuery
} from "./community.schemas.js";
import { CommunityService } from "./community.service.js";

export const communityRouter = Router();
const communityService = new CommunityService();

communityRouter.get(
  "/skills",
  asyncHandler(async (_req, res) => {
    res.json(await communityService.listSkills());
  })
);

communityRouter.get(
  "/helpers",
  asyncHandler(async (req, res) => {
    const skillId = typeof req.query.skillId === "string" ? req.query.skillId : undefined;
    res.json(await communityService.listHelpers(skillId));
  })
);

communityRouter.use(authenticate);

communityRouter.post(
  "/skills",
  validate(createSkillSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await communityService.createSkill(req.body));
  })
);

communityRouter.get(
  "/me/skills",
  asyncHandler(async (req, res) => {
    res.json(await communityService.listMySkills(req.auth!.id));
  })
);

communityRouter.post(
  "/me/skills",
  validate(upsertUserSkillSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await communityService.upsertMySkill(req.auth!.id, req.body));
  })
);

communityRouter.delete(
  "/me/skills/:id",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    await communityService.removeMySkill(req.auth!.id, id);
    res.status(204).send();
  })
);

communityRouter.get(
  "/help-requests",
  validate(listHelpRequestsQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as ListHelpRequestsQuery;
    res.json(await communityService.listHelpRequests(query, req.auth!.id));
  })
);

communityRouter.post(
  "/help-requests",
  validate(createHelpRequestSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await communityService.createHelpRequest(req.auth!.id, req.body));
  })
);

communityRouter.patch(
  "/help-requests/:id/status",
  validate(idParamsSchema, "params"),
  validate(updateHelpRequestStatusSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    res.json(await communityService.updateHelpRequestStatus(id, req.auth!.id, req.body.status));
  })
);

communityRouter.post(
  "/help-requests/:id/offers",
  validate(idParamsSchema, "params"),
  validate(createHelpOfferSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    res.status(201).json(await communityService.createOffer(id, req.auth!.id, req.body));
  })
);

communityRouter.patch(
  "/offers/:id/status",
  validate(idParamsSchema, "params"),
  validate(updateHelpOfferStatusSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    res.json(await communityService.updateOfferStatus(id, req.auth!.id, req.body.status));
  })
);
