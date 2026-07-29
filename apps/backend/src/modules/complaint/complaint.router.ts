import { Router } from "express";

import { asyncHandler } from "../../common/async-handler.js";
import { requireAuth, requireRole } from "../../common/require-auth.js";
import { validate } from "../../common/validate.js";
import {
  adminReplySchema,
  createComplaintSchema,
  idParamsSchema,
  listComplaintsQuerySchema,
  type ListComplaintsQuery
} from "./complaint.schemas.js";
import { ComplaintService } from "./complaint.service.js";

export const complaintRouter = Router();
const complaintService = new ComplaintService();

// Create complaint (linked to a feedback)
complaintRouter.post(
  "/",
  requireAuth,
  validate(createComplaintSchema),
  asyncHandler(async (req, res) => {
    const complaint = await complaintService.create(req.user!.sub, req.body);
    res.status(201).json(complaint);
  })
);

// Get my complaints
complaintRouter.get(
  "/my",
  requireAuth,
  asyncHandler(async (req, res) => {
    const complaints = await complaintService.getMy(req.user!.sub);
    res.json(complaints);
  })
);

// Get complaint by id
complaintRouter.get(
  "/:id",
  requireAuth,
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const isAdmin = req.user!.role === "ADMIN";
    const complaint = await complaintService.getById(id, req.user!.sub, isAdmin);
    res.json(complaint);
  })
);

// ─── Admin routes ───────────────────────────────────────────────────────────

// List all complaints (admin)
complaintRouter.get(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  validate(listComplaintsQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as ListComplaintsQuery;
    const complaints = await complaintService.listAll(query);
    res.json(complaints);
  })
);

// Mark seen (admin)
complaintRouter.patch(
  "/:id/seen",
  requireAuth,
  requireRole("ADMIN"),
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const complaint = await complaintService.markSeen(id);
    res.json(complaint);
  })
);

// Reply (admin)
complaintRouter.patch(
  "/:id/reply",
  requireAuth,
  requireRole("ADMIN"),
  validate(idParamsSchema, "params"),
  validate(adminReplySchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const complaint = await complaintService.reply(id, req.body);
    res.json(complaint);
  })
);
