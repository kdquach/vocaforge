export const AUTH_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 320,
  passwordMin: 8,
  passwordMax: 128,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LoginField = "email" | "password";
export type RegisterField = "name" | LoginField | "confirmPassword";
export type ResetPasswordField = "password" | "confirmPassword";
export type ChangePasswordField =
  | "currentPassword"
  | "newPassword"
  | "confirmPassword";

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export type DisplayNameValidationResult =
  | { success: true; name: string }
  | { success: false; error: string };

export function validateDisplayName(value: unknown): DisplayNameValidationResult {
  if (typeof value !== "string") {
    return { success: false, error: "Nhập tên hiển thị của bạn." };
  }

  const name = value.trim();

  if (name.length < AUTH_LIMITS.nameMin) {
    return {
      success: false,
      error: `Tên phải có ít nhất ${AUTH_LIMITS.nameMin} ký tự.`,
    };
  }

  if (name.length > AUTH_LIMITS.nameMax) {
    return {
      success: false,
      error: `Tên không được vượt quá ${AUTH_LIMITS.nameMax} ký tự.`,
    };
  }

  return { success: true, name };
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateEmailAddress(email: string) {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return "Nhập địa chỉ email của bạn.";
  }

  if (
    normalizedEmail.length > AUTH_LIMITS.emailMax ||
    !EMAIL_PATTERN.test(normalizedEmail)
  ) {
    return "Nhập địa chỉ email hợp lệ.";
  }

  return undefined;
}

export function validateLogin(values: {
  email: string;
  password: string;
}): FieldErrors<LoginField> {
  const errors: FieldErrors<LoginField> = {};
  const emailError = validateEmailAddress(values.email);

  if (emailError) {
    errors.email = emailError;
  }

  if (!values.password) {
    errors.password = "Nhập mật khẩu của bạn.";
  } else if (values.password.length > AUTH_LIMITS.passwordMax) {
    errors.password = "Mật khẩu quá dài.";
  }

  return errors;
}

export function validateRegistration(values: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): FieldErrors<RegisterField> {
  const errors: FieldErrors<RegisterField> = {};
  const nameValidation = validateDisplayName(values.name);
  const emailError = validateEmailAddress(values.email);

  if (!nameValidation.success) {
    errors.name = nameValidation.error;
  }

  if (emailError) {
    errors.email = emailError;
  }

  if (values.password.length < AUTH_LIMITS.passwordMin) {
    errors.password = `Mật khẩu phải có ít nhất ${AUTH_LIMITS.passwordMin} ký tự.`;
  } else if (values.password.length > AUTH_LIMITS.passwordMax) {
    errors.password = `Mật khẩu không được vượt quá ${AUTH_LIMITS.passwordMax} ký tự.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Xác nhận mật khẩu của bạn.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Mật khẩu xác nhận không khớp.";
  }

  return errors;
}

export function validatePasswordReset(values: {
  password: string;
  confirmPassword: string;
}): FieldErrors<ResetPasswordField> {
  const errors: FieldErrors<ResetPasswordField> = {};

  if (values.password.length < AUTH_LIMITS.passwordMin) {
    errors.password = `Mật khẩu phải có ít nhất ${AUTH_LIMITS.passwordMin} ký tự.`;
  } else if (values.password.length > AUTH_LIMITS.passwordMax) {
    errors.password = `Mật khẩu không được vượt quá ${AUTH_LIMITS.passwordMax} ký tự.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Xác nhận mật khẩu mới của bạn.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Mật khẩu xác nhận không khớp.";
  }

  return errors;
}

export function validatePasswordChange(values: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): FieldErrors<ChangePasswordField> {
  const errors: FieldErrors<ChangePasswordField> = {};

  if (!values.currentPassword) {
    errors.currentPassword = "Nhập mật khẩu hiện tại của bạn.";
  } else if (values.currentPassword.length > AUTH_LIMITS.passwordMax) {
    errors.currentPassword = "Mật khẩu hiện tại quá dài.";
  }

  if (values.newPassword.length < AUTH_LIMITS.passwordMin) {
    errors.newPassword = `Mật khẩu mới phải có ít nhất ${AUTH_LIMITS.passwordMin} ký tự.`;
  } else if (values.newPassword.length > AUTH_LIMITS.passwordMax) {
    errors.newPassword = `Mật khẩu mới không được vượt quá ${AUTH_LIMITS.passwordMax} ký tự.`;
  } else if (
    values.currentPassword &&
    values.newPassword === values.currentPassword
  ) {
    errors.newPassword = "Hãy chọn mật khẩu mới khác với mật khẩu hiện tại.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Xác nhận mật khẩu mới của bạn.";
  } else if (values.newPassword !== values.confirmPassword) {
    errors.confirmPassword = "Mật khẩu xác nhận không khớp.";
  }

  return errors;
}

export function hasFieldErrors<Field extends string>(
  errors: FieldErrors<Field>,
) {
  return Object.keys(errors).length > 0;
}

export function getAuthErrorMessage(
  error: unknown,
  action: "login" | "register" | "logout",
) {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : undefined;

  switch (code) {
    case "INVALID_EMAIL":
      return "Nhập địa chỉ email hợp lệ.";
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Email hoặc mật khẩu không chính xác.";
    case "PASSWORD_TOO_SHORT":
      return `Mật khẩu phải có ít nhất ${AUTH_LIMITS.passwordMin} ký tự.`;
    case "PASSWORD_TOO_LONG":
      return `Mật khẩu không được vượt quá ${AUTH_LIMITS.passwordMax} ký tự.`;
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "Email này đã được đăng ký. Hãy thử đăng nhập.";
    default:
      if (action === "login") {
        return "Không thể đăng nhập. Hãy kiểm tra thông tin và thử lại.";
      }

      if (action === "register") {
        return "Không thể tạo tài khoản. Vui lòng thử lại.";
      }

      return "Không thể đăng xuất. Vui lòng thử lại.";
  }
}

export function getAuthErrorCode(error: unknown) {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
    ? error.code
    : undefined;
}

export function getPasswordResetErrorMessage(error: unknown) {
  switch (getAuthErrorCode(error)) {
    case "INVALID_TOKEN":
      return "Liên kết đặt lại không hợp lệ, đã hết hạn hoặc đã được sử dụng.";
    case "PASSWORD_TOO_SHORT":
      return `Mật khẩu phải có ít nhất ${AUTH_LIMITS.passwordMin} ký tự.`;
    case "PASSWORD_TOO_LONG":
      return `Mật khẩu không được vượt quá ${AUTH_LIMITS.passwordMax} ký tự.`;
    default:
      return "Không thể đặt lại mật khẩu. Hãy yêu cầu liên kết mới và thử lại.";
  }
}

export function getChangePasswordErrorMessage(error: unknown) {
  switch (getAuthErrorCode(error)) {
    case "CREDENTIAL_ACCOUNT_NOT_FOUND":
      return "Tài khoản này không có thông tin đăng nhập bằng email và mật khẩu để cập nhật.";
    case "PASSWORD_TOO_SHORT":
      return `Mật khẩu mới phải có ít nhất ${AUTH_LIMITS.passwordMin} ký tự.`;
    case "PASSWORD_TOO_LONG":
      return `Mật khẩu mới không được vượt quá ${AUTH_LIMITS.passwordMax} ký tự.`;
    default:
      return "Không thể đổi mật khẩu. Hãy kiểm tra kết nối và thử lại.";
  }
}
