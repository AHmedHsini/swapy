import { AuthProvider, UserRole, type User } from "@prisma/client";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import jwt, { type SignOptions } from "jsonwebtoken";

import { HttpError } from "../../common/http-error.js";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { toPublicUser } from "../users/users.presenter.js";
import type { GoogleAuthInput, LoginInput } from "./auth.schemas.js";

export class AuthService {
  private googleClient = env.googleClientId ? new OAuth2Client(env.googleClientId) : null;

  getProviders() {
    return {
      googleEnabled: Boolean(env.googleClientId),
      googleClientId: env.googleClientId || null,
      allowedHostedDomain: env.googleAllowedHd || null
    };
  }

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) {
      throw new HttpError(401, "Invalid email or password");
    }

    if (!user.passwordHash) {
      throw new HttpError(
        401,
        "This account uses Google Sign-In. Please continue with Google."
      );
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
      throw new HttpError(401, "Invalid email or password");
    }

    return this.createSession(user);
  }

  async loginWithGoogle(input: GoogleAuthInput) {
    if (!env.googleClientId || !this.googleClient) {
      throw new HttpError(503, "Google Sign-In is not configured on the server");
    }

    let payload;
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: input.credential,
        audience: env.googleClientId
      });
      payload = ticket.getPayload();
    } catch {
      throw new HttpError(401, "Invalid Google credential");
    }

    if (!payload?.sub || !payload.email) {
      throw new HttpError(401, "Google account is missing required profile fields");
    }

    if (payload.email_verified !== true) {
      throw new HttpError(401, "Google email is not verified");
    }

    if (env.googleAllowedHd) {
      const hd = payload.hd ?? payload.email.split("@")[1];
      if (hd?.toLowerCase() !== env.googleAllowedHd.toLowerCase()) {
        throw new HttpError(
          403,
          `Only accounts from ${env.googleAllowedHd} can sign in with Google`
        );
      }
    }

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    const firstName = (payload.given_name || payload.name?.split(" ")[0] || "Student").slice(0, 80);
    const lastName = (
      payload.family_name ||
      payload.name?.split(" ").slice(1).join(" ") ||
      "User"
    ).slice(0, 80);
    const imageUrl = payload.picture?.slice(0, 500);

    const existingByGoogle = await prisma.user.findUnique({ where: { googleId } });
    if (existingByGoogle) {
      const updated = await prisma.user.update({
        where: { id: existingByGoogle.id },
        data: {
          email,
          emailVerified: true,
          imageUrl: imageUrl ?? existingByGoogle.imageUrl,
          firstName: existingByGoogle.firstName || firstName,
          lastName: existingByGoogle.lastName || lastName
        }
      });
      return this.createSession(updated);
    }

    const existingByEmail = await prisma.user.findUnique({ where: { email } });
    if (existingByEmail) {
      const linked = await prisma.user.update({
        where: { id: existingByEmail.id },
        data: {
          googleId,
          emailVerified: true,
          imageUrl: imageUrl ?? existingByEmail.imageUrl,
          authProvider: existingByEmail.passwordHash ? AuthProvider.LOCAL : AuthProvider.GOOGLE
        }
      });
      return this.createSession(linked);
    }

    const created = await prisma.user.create({
      data: {
        email,
        googleId,
        firstName,
        lastName,
        imageUrl,
        passwordHash: null,
        authProvider: AuthProvider.GOOGLE,
        emailVerified: true,
        role: UserRole.STUDENT
      }
    });

    return this.createSession(created);
  }

  private createSession(user: User) {
    const signOptions: SignOptions = {
      expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"]
    };
    const token = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, signOptions);

    return {
      accessToken: token,
      tokenType: "Bearer" as const,
      user: toPublicUser(user)
    };
  }
}
