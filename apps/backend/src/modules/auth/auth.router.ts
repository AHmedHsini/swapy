import { Router } from "express";

import { asyncHandler } from "../../common/async-handler.js";
import { validate } from "../../common/validate.js";
import { googleAuthSchema, loginSchema } from "./auth.schemas.js";
import { AuthService } from "./auth.service.js";

export const authRouter = Router();
const authService = new AuthService();

authRouter.get(
  "/providers",
  asyncHandler(async (_req, res) => {
    res.json(authService.getProviders());
  })
);

authRouter.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const session = await authService.login(req.body);
    res.json(session);
  })
);

authRouter.post(
  "/google",
  validate(googleAuthSchema),
  asyncHandler(async (req, res) => {
    const session = await authService.loginWithGoogle(req.body);
    res.json(session);
  })
);
