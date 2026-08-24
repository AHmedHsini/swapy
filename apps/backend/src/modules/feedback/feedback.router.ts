import { Router } from "express";

import { asyncHandler } from "../../common/async-handler.js";
import { requireAuth } from "../../common/require-auth.js";
import { validate } from "../../common/validate.js";
import {
  createFeedbackSchema,
  idParamsSchema,
  searchUsersQuerySchema
} from "./feedback.schemas.js";
import { FeedbackService } from "./feedback.service.js";

export const feedbackRouter = Router();
const feedbackService = new FeedbackService();

// Get user's completed transactions (for feedback creation dropdown)
feedbackRouter.get(
  "/my-transactions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const transactions = await feedbackService.getMyTransactions(req.user!.sub);
    res.json(transactions);
  })
);

// Search users by name (for receiver selection)
feedbackRouter.get(
  "/users/search",
  requireAuth,
  validate(searchUsersQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const { q } = req.query as { q: string };
    const users = await feedbackService.searchUsers(q);
    res.json(users);
  })
);

// Create feedback
feedbackRouter.post(
  "/",
  requireAuth,
  validate(createFeedbackSchema),
  asyncHandler(async (req, res) => {
    const senderId = req.user!.sub;
    const feedback = await feedbackService.create(senderId, req.body);
    res.status(201).json(feedback);
  })
);

// Get sent feedback
feedbackRouter.get(
  "/sent",
  requireAuth,
  asyncHandler(async (req, res) => {
    const feedbacks = await feedbackService.getSent(req.user!.sub);
    res.json(feedbacks);
  })
);

// Get received feedback
feedbackRouter.get(
  "/received",
  requireAuth,
  asyncHandler(async (req, res) => {
    const feedbacks = await feedbackService.getReceived(req.user!.sub);
    res.json(feedbacks);
  })
);

// Get feedback by id
feedbackRouter.get(
  "/:id",
  requireAuth,
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const feedback = await feedbackService.getById(id, req.user!.sub);
    res.json(feedback);
  })
);
