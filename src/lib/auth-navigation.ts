const INTERNAL_URL_BASE = "https://vocaforge.invalid";

export function getSafeInternalPath(
  value: string | undefined,
  fallback = "/dashboard",
) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return fallback;
  }

  try {
    const base = new URL(INTERNAL_URL_BASE);
    const destination = new URL(value, base);

    if (destination.origin !== base.origin) {
      return fallback;
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}
