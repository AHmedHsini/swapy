import { Router } from "express";

import { asyncHandler } from "../../common/async-handler.js";
import { authenticate } from "../../common/authenticate.js";
import { validate } from "../../common/validate.js";
import { LocalAiService } from "../ai/local-ai.service.js";
import {
  idParamsSchema,
  listRepairTicketsQuerySchema,
  repairChatSchema,
  submitRepairTicketSchema,
  updateRepairStatusSchema,
  type ListRepairTicketsQuery
} from "./repair.schemas.js";
import { RepairService } from "./repair.service.js";

export const repairRouter = Router();
const repairService = new RepairService();
const aiService = new LocalAiService();

repairRouter.use(authenticate);

repairRouter.post(
  "/chat",
  validate(repairChatSchema),
  asyncHandler(async (req, res) => {
    const result = await aiService.chat(req.body);
    res.json(result);
  })
);

repairRouter.post(
  "/tickets",
  validate(submitRepairTicketSchema),
  asyncHandler(async (req, res) => {
    const ticket = await repairService.submitTicket(req.auth!.id, req.body);
    res.status(201).json(ticket);
  })
);

repairRouter.get(
  "/tickets",
  validate(listRepairTicketsQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as ListRepairTicketsQuery;
    const tickets = await repairService.listTickets(query, req.auth!);
    res.json(tickets);
  })
);

repairRouter.get(
  "/tickets/:id",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const ticket = await repairService.getTicket(id, req.auth!);
    res.json(ticket);
  })
);

repairRouter.patch(
  "/tickets/:id/status",
  validate(idParamsSchema, "params"),
  validate(updateRepairStatusSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    const ticket = await repairService.updateStatus(id, req.body.status, req.auth!);
    res.json(ticket);
  })
);

repairRouter.delete(
  "/tickets/:id",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req, res) => {
    const { id } = req.params as { id: string };
    await repairService.cancelTicket(id, req.auth!);
    res.status(204).send();
  })
);
