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

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateEmailAddress(email: string) {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return "Enter your email address.";
  }

  if (
    normalizedEmail.length > AUTH_LIMITS.emailMax ||
    !EMAIL_PATTERN.test(normalizedEmail)
  ) {
    return "Enter a valid email address.";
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
    errors.password = "Enter your password.";
  } else if (values.password.length > AUTH_LIMITS.passwordMax) {
    errors.password = "That password is too long.";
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
  const name = values.name.trim();
  const emailError = validateEmailAddress(values.email);

  if (name.length < AUTH_LIMITS.nameMin) {
    errors.name = `Use at least ${AUTH_LIMITS.nameMin} characters for your name.`;
  } else if (name.length > AUTH_LIMITS.nameMax) {
    errors.name = `Keep your name under ${AUTH_LIMITS.nameMax} characters.`;
  }

  if (emailError) {
    errors.email = emailError;
  }

  if (values.password.length < AUTH_LIMITS.passwordMin) {
    errors.password = `Use at least ${AUTH_LIMITS.passwordMin} characters for your password.`;
  } else if (values.password.length > AUTH_LIMITS.passwordMax) {
    errors.password = `Keep your password under ${AUTH_LIMITS.passwordMax} characters.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "The passwords do not match.";
  }

  return errors;
}

export function validatePasswordReset(values: {
  password: string;
  confirmPassword: string;
}): FieldErrors<ResetPasswordField> {
  const errors: FieldErrors<ResetPasswordField> = {};

  if (values.password.length < AUTH_LIMITS.passwordMin) {
    errors.password = `Use at least ${AUTH_LIMITS.passwordMin} characters for your password.`;
  } else if (values.password.length > AUTH_LIMITS.passwordMax) {
    errors.password = `Keep your password under ${AUTH_LIMITS.passwordMax} characters.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your new password.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "The passwords do not match.";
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
      return "Enter a valid email address.";
    case "INVALID_EMAIL_OR_PASSWORD":
      return "The email or password is incorrect.";
    case "PASSWORD_TOO_SHORT":
      return `Your password must be at least ${AUTH_LIMITS.passwordMin} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Your password must be no more than ${AUTH_LIMITS.passwordMax} characters.`;
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try logging in instead.";
    default:
      if (action === "login") {
        return "We could not log you in. Check your details and try again.";
      }

      if (action === "register") {
        return "We could not create your account. Please try again.";
      }

      return "We could not log you out. Please try again.";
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
      return "This reset link is invalid, expired, or has already been used.";
    case "PASSWORD_TOO_SHORT":
      return `Your password must be at least ${AUTH_LIMITS.passwordMin} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Your password must be no more than ${AUTH_LIMITS.passwordMax} characters.`;
    default:
      return "We could not reset your password. Request a new link and try again.";
  }
}
