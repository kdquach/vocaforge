"use server";

import { auth } from "@/lib/auth";
import {
  normalizeEmail,
  validateEmailAddress,
} from "@/lib/auth-validation";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/verification-email";

const EMAIL_VERIFICATION_EXPIRES_IN_SECONDS = 60 * 60;
const RESEND_RATE_LIMIT_WINDOW_SECONDS = 60;
const RESEND_RATE_LIMIT_MAX = 3;
const MINIMUM_RESPONSE_TIME_MS = 500;

type RequestVerificationEmailResult =
  | { success: true }
  | {
      success: false;
      message: string;
      fieldError?: string;
      retryAfterSeconds?: number;
    };

async function waitForMinimumResponseTime(startedAt: number) {
  const remaining = MINIMUM_RESPONSE_TIME_MS - (Date.now() - startedAt);

  if (remaining > 0) {
    await new Promise((resolve) => setTimeout(resolve, remaining));
  }
}

export async function requestVerificationEmail(
  input: unknown,
): Promise<RequestVerificationEmailResult> {
  const startedAt = Date.now();
  const submittedEmail =
    input &&
    typeof input === "object" &&
    !Array.isArray(input) &&
    "email" in input &&
    typeof input.email === "string"
      ? input.email
      : "";
  const validationError = validateEmailAddress(submittedEmail);

  if (validationError) {
    return {
      success: false,
      message: "Hãy kiểm tra địa chỉ email và thử lại.",
      fieldError: validationError,
    };
  }

  const email = normalizeEmail(submittedEmail);
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      emailVerified: true,
      status: true,
    },
  });

  if (!user || user.emailVerified || user.status !== "ACTIVE") {
    await waitForMinimumResponseTime(startedAt);
    return { success: true };
  }

  const identifier = `email-verification-otp-${email}`;
  const rateLimitStartedAt = new Date(
    Date.now() - RESEND_RATE_LIMIT_WINDOW_SECONDS * 1000,
  );
  const recentRequestCount = await prisma.verification.count({
    where: {
      identifier,
      createdAt: { gte: rateLimitStartedAt },
    },
  });

  if (recentRequestCount >= RESEND_RATE_LIMIT_MAX) {
    await waitForMinimumResponseTime(startedAt);
    return {
      success: false,
      message: "Bạn đã yêu cầu quá nhiều liên kết. Vui lòng đợi một phút rồi thử lại.",
      retryAfterSeconds: RESEND_RATE_LIMIT_WINDOW_SECONDS,
    };
  }

  try {
    const token = await auth.api.createVerificationOTP({
      body: {
        email,
        type: "email-verification",
      },
    });

    await sendVerificationEmail({
      email,
      token,
      expiresInSeconds: EMAIL_VERIFICATION_EXPIRES_IN_SECONDS,
    });
  } catch {
    await waitForMinimumResponseTime(startedAt);
    return {
      success: false,
      message:
        "Hiện chưa thể gửi email xác minh. Vui lòng thử lại sau ít phút.",
    };
  }

  await waitForMinimumResponseTime(startedAt);
  return { success: true };
}
