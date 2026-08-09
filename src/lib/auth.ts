import { randomBytes } from "node:crypto";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";

import { AUTH_LIMITS } from "@/lib/auth-validation";
import { prisma } from "@/lib/prisma";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "@/lib/verification-email";

const EMAIL_VERIFICATION_EXPIRES_IN_SECONDS = 60 * 60;
const PASSWORD_RESET_EXPIRES_IN_SECONDS = 60 * 60;

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  trustedOrigins:
    process.env.NODE_ENV === "development"
      ? ["http://localhost:*", "http://127.0.0.1:*"]
      : [],

  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    requireEmailVerification: true,
    minPasswordLength: AUTH_LIMITS.passwordMin,
    maxPasswordLength: AUTH_LIMITS.passwordMax,
    resetPasswordTokenExpiresIn: PASSWORD_RESET_EXPIRES_IN_SECONDS,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url, token }) {
      const account = await prisma.user.findUnique({
        where: { id: user.id },
        select: { status: true },
      });

      if (!account || account.status !== "ACTIVE") {
        return;
      }

      try {
        await sendPasswordResetEmail({
          email: user.email,
          resetUrl: url,
          token,
          expiresInSeconds: PASSWORD_RESET_EXPIRES_IN_SECONDS,
        });
      } catch {
        console.error("Password reset email delivery failed.");
      }
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: false,
    autoSignInAfterVerification: false,
    expiresIn: EMAIL_VERIFICATION_EXPIRES_IN_SECONDS,
  },

  disabledPaths: [
    "/email-otp/send-verification-otp",
    "/email-otp/check-verification-otp",
    "/sign-in/email-otp",
    "/email-otp/request-password-reset",
    "/forget-password/email-otp",
    "/email-otp/reset-password",
    "/email-otp/request-email-change",
    "/email-otp/change-email",
  ],

  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "email-verification") {
          throw new Error("Unsupported email operation.");
        }

        await sendVerificationEmail({
          email,
          token: otp,
          expiresInSeconds: EMAIL_VERIFICATION_EXPIRES_IN_SECONDS,
        });
      },
      generateOTP: () => randomBytes(32).toString("base64url"),
      expiresIn: EMAIL_VERIFICATION_EXPIRES_IN_SECONDS,
      allowedAttempts: 3,
      storeOTP: "hashed",
      resendStrategy: "rotate",
      overrideDefaultEmailVerification: true,
      rateLimit: {
        window: 60,
        max: 3,
      },
    }),
  ],

  advanced: {
    database: {
      generateId: "uuid",
    },
  },
});
