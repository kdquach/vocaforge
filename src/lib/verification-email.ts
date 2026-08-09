import "server-only";

import { createHash } from "node:crypto";

const RESEND_EMAIL_ENDPOINT = "https://api.resend.com/emails";

type SendVerificationEmailInput = {
  email: string;
  token: string;
  expiresInSeconds: number;
};

type SendPasswordResetEmailInput = SendVerificationEmailInput & {
  resetUrl: string;
};

type SendAuthEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  category: "email_verification" | "password_reset";
  idempotencyKey: string;
};

function getRequiredEnvironmentVariable(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required email configuration: ${name}`);
  }

  return value;
}

function getApplicationUrl() {
  const value = getRequiredEnvironmentVariable("BETTER_AUTH_URL");
  const url = new URL(value);
  const isLocalDevelopmentUrl =
    process.env.NODE_ENV === "development" &&
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1");

  if (url.protocol !== "https:" && !isLocalDevelopmentUrl) {
    throw new Error("BETTER_AUTH_URL must use HTTPS outside local development.");
  }

  return url;
}

function getOptionalEnvironmentVariable(name: string) {
  return process.env[name]?.trim() || undefined;
}

function getSafeApplicationLink(value: string) {
  const applicationUrl = getApplicationUrl();
  const link = new URL(value);

  if (link.origin !== applicationUrl.origin) {
    throw new Error("Authentication email link must use the application origin.");
  }

  return link;
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
      })[character] ?? character,
  );
}

function getExpiryLabel(expiresInSeconds: number) {
  if (expiresInSeconds === 60 * 60) {
    return "1 hour";
  }

  const minutes = Math.max(1, Math.round(expiresInSeconds / 60));
  return `${minutes} minutes`;
}

async function sendAuthEmail({
  to,
  subject,
  html,
  text,
  category,
  idempotencyKey,
}: SendAuthEmailInput) {
  const apiKey = getRequiredEnvironmentVariable("RESEND_API_KEY");
  const from = getRequiredEnvironmentVariable("AUTH_EMAIL_FROM");
  const replyTo = getOptionalEnvironmentVariable("AUTH_EMAIL_REPLY_TO");
  const response = await fetch(RESEND_EMAIL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({
      from,
      to: [to],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject,
      html,
      text,
      tags: [{ name: "category", value: category }],
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Authentication email delivery failed.");
  }
}

export async function sendVerificationEmail({
  email,
  token,
  expiresInSeconds,
}: SendVerificationEmailInput) {
  const verificationUrl = new URL("/verify-email", getApplicationUrl());
  verificationUrl.searchParams.set("email", email);
  verificationUrl.searchParams.set("token", token);

  const verificationLink = verificationUrl.toString();
  const safeVerificationLink = escapeHtml(verificationLink);
  const expiryLabel = getExpiryLabel(expiresInSeconds);
  const idempotencyHash = createHash("sha256")
    .update(`vocaforge-email-verification:${token}`)
    .digest("hex");

  await sendAuthEmail({
    to: email,
    subject: "Verify your VocaForge email",
    html: `
        <!doctype html>
        <html lang="en">
          <body style="margin:0;background:#f7f9f8;color:#17211f;font-family:Arial,Helvetica,sans-serif;">
            <div style="max-width:600px;margin:0 auto;padding:32px 20px;">
              <div style="background:#ffffff;border:1px solid #d8e1de;border-radius:16px;padding:32px;">
                <p style="margin:0 0 20px;color:#0f766e;font-size:15px;font-weight:700;">VocaForge</p>
                <h1 style="margin:0 0 16px;font-size:28px;line-height:1.3;">Verify your email</h1>
                <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#52605c;">
                  Confirm this email address to finish creating your VocaForge account.
                </p>
                <p style="margin:0 0 24px;">
                  <a href="${safeVerificationLink}" style="display:inline-block;border-radius:12px;background:#0f766e;color:#ffffff;padding:14px 20px;font-size:16px;font-weight:700;text-decoration:none;">
                    Verify email
                  </a>
                </p>
                <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#52605c;">
                  This link expires in ${expiryLabel} and can be used only once.
                </p>
                <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#52605c;">
                  If the button does not work, copy and paste this link into your browser:
                </p>
                <p style="margin:0 0 24px;font-size:13px;line-height:1.6;word-break:break-all;">
                  <a href="${safeVerificationLink}" style="color:#4338ca;">${safeVerificationLink}</a>
                </p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#52605c;">
                  If you did not create a VocaForge account, you can safely ignore this email.
                </p>
              </div>
            </div>
          </body>
        </html>
      `,
    text: [
      "VocaForge",
      "",
      "Verify your email to finish creating your VocaForge account:",
      verificationLink,
      "",
      `This link expires in ${expiryLabel} and can be used only once.`,
      "If you did not create a VocaForge account, you can safely ignore this email.",
    ].join("\n"),
    category: "email_verification",
    idempotencyKey: `verify-email-${idempotencyHash}`,
  });
}

export async function sendPasswordResetEmail({
  email,
  token,
  resetUrl,
  expiresInSeconds,
}: SendPasswordResetEmailInput) {
  const safeResetUrl = getSafeApplicationLink(resetUrl).toString();
  const escapedResetUrl = escapeHtml(safeResetUrl);
  const expiryLabel = getExpiryLabel(expiresInSeconds);
  const idempotencyHash = createHash("sha256")
    .update(`vocaforge-password-reset:${token}`)
    .digest("hex");

  await sendAuthEmail({
    to: email,
    subject: "Reset your VocaForge password",
    html: `
      <!doctype html>
      <html lang="en">
        <body style="margin:0;background:#f7f9f8;color:#17211f;font-family:Arial,Helvetica,sans-serif;">
          <div style="max-width:600px;margin:0 auto;padding:32px 20px;">
            <div style="background:#ffffff;border:1px solid #d8e1de;border-radius:16px;padding:32px;">
              <p style="margin:0 0 20px;color:#0f766e;font-size:15px;font-weight:700;">VocaForge</p>
              <h1 style="margin:0 0 16px;font-size:28px;line-height:1.3;">Reset your password</h1>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#52605c;">
                Use the secure link below to choose a new password for your VocaForge account.
              </p>
              <p style="margin:0 0 24px;">
                <a href="${escapedResetUrl}" style="display:inline-block;border-radius:12px;background:#0f766e;color:#ffffff;padding:14px 20px;font-size:16px;font-weight:700;text-decoration:none;">
                  Reset password
                </a>
              </p>
              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#52605c;">
                This link expires in ${expiryLabel} and can be used only once.
              </p>
              <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#52605c;">
                If the button does not work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 24px;font-size:13px;line-height:1.6;word-break:break-all;">
                <a href="${escapedResetUrl}" style="color:#4338ca;">${escapedResetUrl}</a>
              </p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#52605c;">
                If you did not request a password reset, you can safely ignore this email.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: [
      "VocaForge",
      "",
      "Use this secure link to reset your VocaForge password:",
      safeResetUrl,
      "",
      `This link expires in ${expiryLabel} and can be used only once.`,
      "If you did not request a password reset, you can safely ignore this email.",
    ].join("\n"),
    category: "password_reset",
    idempotencyKey: `reset-password-${idempotencyHash}`,
  });
}
