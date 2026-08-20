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

type ResendErrorResponse = {
  name?: unknown;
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
    return "1 giờ";
  }

  const minutes = Math.max(1, Math.round(expiresInSeconds / 60));
  return `${minutes} phút`;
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
      "User-Agent": "VocaForge/1.0",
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
    const providerError = (await response
      .json()
      .catch(() => null)) as ResendErrorResponse | null;
    const providerCode =
      typeof providerError?.name === "string" ? providerError.name : "unknown";

    console.error("Authentication email provider rejected a request.", {
      category,
      status: response.status,
      providerCode,
    });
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
    subject: "Xác minh email VocaForge của bạn",
    html: `
        <!doctype html>
        <html lang="vi">
          <body style="margin:0;background:#f7f9f8;color:#17211f;font-family:Arial,Helvetica,sans-serif;">
            <div style="max-width:600px;margin:0 auto;padding:32px 20px;">
              <div style="background:#ffffff;border:1px solid #d8e1de;border-radius:16px;padding:32px;">
                <p style="margin:0 0 20px;color:#0f766e;font-size:15px;font-weight:700;">VocaForge</p>
                <h1 style="margin:0 0 16px;font-size:28px;line-height:1.3;">Xác minh email của bạn</h1>
                <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#52605c;">
                  Xác nhận địa chỉ email này để hoàn tất việc tạo tài khoản VocaForge.
                </p>
                <p style="margin:0 0 24px;">
                  <a href="${safeVerificationLink}" style="display:inline-block;border-radius:12px;background:#0f766e;color:#ffffff;padding:14px 20px;font-size:16px;font-weight:700;text-decoration:none;">
                    Xác minh email
                  </a>
                </p>
                <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#52605c;">
                  Liên kết này sẽ hết hạn sau ${expiryLabel} và chỉ có thể sử dụng một lần.
                </p>
                <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#52605c;">
                  Nếu nút không hoạt động, hãy sao chép và dán liên kết này vào trình duyệt:
                </p>
                <p style="margin:0 0 24px;font-size:13px;line-height:1.6;word-break:break-all;">
                  <a href="${safeVerificationLink}" style="color:#4338ca;">${safeVerificationLink}</a>
                </p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#52605c;">
                  Nếu bạn không tạo tài khoản VocaForge, bạn có thể bỏ qua email này.
                </p>
              </div>
            </div>
          </body>
        </html>
      `,
    text: [
      "VocaForge",
      "",
      "Xác minh email để hoàn tất việc tạo tài khoản VocaForge:",
      verificationLink,
      "",
      `Liên kết này sẽ hết hạn sau ${expiryLabel} và chỉ có thể sử dụng một lần.`,
      "Nếu bạn không tạo tài khoản VocaForge, bạn có thể bỏ qua email này.",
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
    subject: "Đặt lại mật khẩu VocaForge của bạn",
    html: `
      <!doctype html>
      <html lang="vi">
        <body style="margin:0;background:#f7f9f8;color:#17211f;font-family:Arial,Helvetica,sans-serif;">
          <div style="max-width:600px;margin:0 auto;padding:32px 20px;">
            <div style="background:#ffffff;border:1px solid #d8e1de;border-radius:16px;padding:32px;">
              <p style="margin:0 0 20px;color:#0f766e;font-size:15px;font-weight:700;">VocaForge</p>
              <h1 style="margin:0 0 16px;font-size:28px;line-height:1.3;">Đặt lại mật khẩu</h1>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#52605c;">
                Dùng liên kết bảo mật bên dưới để chọn mật khẩu mới cho tài khoản VocaForge.
              </p>
              <p style="margin:0 0 24px;">
                <a href="${escapedResetUrl}" style="display:inline-block;border-radius:12px;background:#0f766e;color:#ffffff;padding:14px 20px;font-size:16px;font-weight:700;text-decoration:none;">
                  Đặt lại mật khẩu
                </a>
              </p>
              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#52605c;">
                Liên kết này sẽ hết hạn sau ${expiryLabel} và chỉ có thể sử dụng một lần.
              </p>
              <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#52605c;">
                Nếu nút không hoạt động, hãy sao chép và dán liên kết này vào trình duyệt:
              </p>
              <p style="margin:0 0 24px;font-size:13px;line-height:1.6;word-break:break-all;">
                <a href="${escapedResetUrl}" style="color:#4338ca;">${escapedResetUrl}</a>
              </p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#52605c;">
                Nếu bạn không yêu cầu đặt lại mật khẩu, bạn có thể bỏ qua email này.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: [
      "VocaForge",
      "",
      "Dùng liên kết bảo mật này để đặt lại mật khẩu VocaForge:",
      safeResetUrl,
      "",
      `Liên kết này sẽ hết hạn sau ${expiryLabel} và chỉ có thể sử dụng một lần.`,
      "Nếu bạn không yêu cầu đặt lại mật khẩu, bạn có thể bỏ qua email này.",
    ].join("\n"),
    category: "password_reset",
    idempotencyKey: `reset-password-${idempotencyHash}`,
  });
}
