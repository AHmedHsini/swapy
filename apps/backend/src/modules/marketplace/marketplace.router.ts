import { Router } from "express";

import { asyncHandler } from "../../common/async-handler.js";
import { authenticate, optionalAuthenticate } from "../../common/authenticate.js";
import { HttpError } from "../../common/http-error.js";
import { validate } from "../../common/validate.js";
import {
  createCategorySchema,
  createFeedbackSchema,
  createListingSchema,
  idParamsSchema,
  listListingsQuerySchema,
  updateListingSchema,
  createTransactionSchema,
  updateTransactionStatusSchema,
  type ListListingsQuery
} from "./marketplace.schemas.js";
import { MarketplaceService } from "./marketplace.service.js";

export const marketplaceRouter = Router();
const marketplaceService = new MarketplaceService();

marketplaceRouter.get(
  "/categories",
  asyncHandler(async (_req, res) => {
    res.json(await marketplaceService.listCategories());
  })
);

marketplaceRouter.get(
  "/listings",
  optionalAuthenticate,
  validate(listListingsQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as ListListingsQuery;
    res.json(await marketplaceService.listListings(query, req.auth));
  })
);

marketplaceRouter.get(
  "/listings/:id",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    res.json(await marketplaceService.getListing(id));
  })
);

marketplaceRouter.post(
  "/categories",
  authenticate,
  validate(createCategorySchema),
  asyncHandler(async (req, res) => {
    if (req.auth!.role !== "ADMIN") throw new HttpError(403, "Admin only");
    res.status(201).json(await marketplaceService.createCategory(req.body));
  })
);

marketplaceRouter.post(
  "/listings",
  authenticate,
  validate(createListingSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await marketplaceService.createListing(req.auth!.id, req.body));
  })
);

marketplaceRouter.patch(
  "/listings/:id",
  authenticate,
  validate(idParamsSchema, "params"),
  validate(updateListingSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    res.json(await marketplaceService.updateListing(id, req.auth!, req.body));
  })
);

marketplaceRouter.delete(
  "/listings/:id",
  authenticate,
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    await marketplaceService.deleteListing(id, req.auth!);
    res.status(204).send();
  })
);

marketplaceRouter.post(
  "/listings/:id/feedback",
  authenticate,
  validate(idParamsSchema, "params"),
  validate(createFeedbackSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    res.status(201).json(await marketplaceService.submitFeedback(id, req.auth!.id, req.body));
  })
);

marketplaceRouter.post(
  "/transactions",
  authenticate,
  validate(createTransactionSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await marketplaceService.createTransaction(req.auth!.id, req.body));
  })
);

marketplaceRouter.get(
  "/transactions",
  authenticate,
  asyncHandler(async (req, res) => {
    const role = req.query.role as "owner" | "requester" | undefined;
    res.json(await marketplaceService.listTransactions(req.auth!, role));
  })
);

marketplaceRouter.get(
  "/transactions/:id",
  authenticate,
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    res.json(await marketplaceService.getTransaction(id, req.auth!));
  })
);

marketplaceRouter.patch(
  "/transactions/:id/status",
  authenticate,
  validate(idParamsSchema, "params"),
  validate(updateTransactionStatusSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    res.json(await marketplaceService.updateTransactionStatus(id, req.auth!, req.body.status));
  })
);
