export const LEARNING_SETTINGS_PATH = "/settings/learning";

type ProtectedLearnerUser = {
  status: string;
  emailVerified: boolean;
  onboardingCompletedAt: Date | null;
};

export function getProtectedLearnerRedirect({
  hasSession,
  user,
  nextPath,
}: {
  hasSession: boolean;
  user: ProtectedLearnerUser | null;
  nextPath: `/${string}`;
}) {
  if (!hasSession) {
    return `/login?next=${nextPath}`;
  }

  if (!user || user.status !== "ACTIVE") {
    return "/login?error=account-unavailable";
  }

  if (!user.emailVerified) {
    return "/verify-email";
  }

  if (!user.onboardingCompletedAt) {
    return "/onboarding";
  }

  return null;
}
