// Canonical authentication origin and safe redirect helpers.
// Uses NEXT_PUBLIC_APP_URL in production so authentication links never fall back to localhost,
// while preserving localhost origins during local development.

function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === "localhost" || lower === "127.0.0.1" || lower === "::1" || lower === "[::1]";
}

function normalizeConfiguredOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical origin for browser-initiated Supabase auth redirects
 * (signup confirmation, resend confirmation, OAuth, password recovery).
 */
export function getBrowserAuthOrigin(): string {
  const configured = normalizeConfiguredOrigin(process.env.NEXT_PUBLIC_APP_URL);

  if (typeof window !== "undefined") {
    const currentOrigin = window.location.origin;
    const currentHost = window.location.hostname;

    // Preserve local development on localhost/127.0.0.1
    if (isLocalHostname(currentHost)) {
      return currentOrigin;
    }

    // In production/deployed environments, prefer non-localhost NEXT_PUBLIC_APP_URL
    if (configured) {
      try {
        const cfgUrl = new URL(configured);
        if (!isLocalHostname(cfgUrl.hostname)) {
          return cfgUrl.origin;
        }
      } catch {
        // fall through to currentOrigin
      }
    }

    return currentOrigin;
  }

  return configured ?? "";
}

/**
 * Resolves the canonical origin inside server Route Handlers (such as /auth/callback),
 * accounting for Vercel/reverse-proxy forwarded headers and preventing localhost redirects in production.
 */
export function getServerAuthOrigin(request: Request): string {
  const reqUrl = new URL(request.url);
  const configured = normalizeConfiguredOrigin(process.env.NEXT_PUBLIC_APP_URL);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  // Local development request
  if (
    process.env.NODE_ENV !== "production" &&
    isLocalHostname(reqUrl.hostname) &&
    (!forwardedHost || isLocalHostname(forwardedHost.split(":")[0]))
  ) {
    return reqUrl.origin;
  }

  // Production: prefer configured non-localhost NEXT_PUBLIC_APP_URL
  if (configured) {
    try {
      const cfgUrl = new URL(configured);
      if (!isLocalHostname(cfgUrl.hostname)) {
        return cfgUrl.origin;
      }
    } catch {
      // fall through
    }
  }

  // Fallback to reverse-proxy forwarded host
  if (forwardedHost && !isLocalHostname(forwardedHost.split(":")[0])) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return reqUrl.origin;
}

/**
 * Ensures redirect targets are strictly internal relative paths (prevents open redirects).
 */
export function sanitizeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || typeof next !== "string") return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  return trimmed;
}

/**
 * Maps raw OAuth/Supabase provider errors to clear, user-friendly messages.
 */
export function formatAuthProviderError(rawError: string | null | undefined): string {
  if (!rawError) return "Authentication could not be completed. Please try again.";
  const lower = rawError.toLowerCase();
  if (lower.includes("access_denied") || lower.includes("cancel")) {
    return "Google sign-in was cancelled. You can try again or sign in with email and password.";
  }
  if (lower.includes("manual linking")) {
    return "In-app account linking is disabled in Supabase Auth settings. Turn on 'Enable Manual Linking' in Supabase Authentication settings, or sign out and use 'Continue with Google' with your verified email.";
  }
  if (lower.includes("unsupported provider") || lower.includes("provider is not enabled")) {
    return "Google sign-in is not enabled yet for this project. Use email and password, or enable Google in Supabase Authentication settings.";
  }
  if (lower.includes("otp_expired") || lower.includes("expired") || lower.includes("invalid")) {
    return "This verification link is invalid or has already been used. Request a fresh link or sign in if your email is already confirmed.";
  }
  return rawError;
}
