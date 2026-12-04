import { describe, expect, it, vi, afterEach } from "vitest";
import {
  formatAuthProviderError,
  getServerAuthOrigin,
  sanitizeNextPath,
} from "../auth-urls";

describe("auth-urls helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses NEXT_PUBLIC_APP_URL in production and never redirects to localhost", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://fieldly-gis-web.vercel.app/");
    const req = new Request("http://localhost:3000/auth/callback?code=abc", {
      headers: {
        "x-forwarded-host": "fieldly-gis-web.vercel.app",
        "x-forwarded-proto": "https",
      },
    });
    expect(getServerAuthOrigin(req)).toBe("https://fieldly-gis-web.vercel.app");
  });

  it("preserves localhost origin during local development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://fieldly-gis-web.vercel.app");
    const req = new Request("http://localhost:3000/auth/callback?code=abc");
    expect(getServerAuthOrigin(req)).toBe("http://localhost:3000");
  });

  it("blocks open redirect paths", () => {
    expect(sanitizeNextPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeNextPath("/reset-password")).toBe("/reset-password");
    expect(sanitizeNextPath("//evil.example.com")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.example.com")).toBe("/dashboard");
    expect(sanitizeNextPath(null, "/reset-password")).toBe("/reset-password");
  });

  it("formats OAuth cancellation, manual-linking, and provider-disabled errors cleanly", () => {
    expect(formatAuthProviderError("access_denied")).toContain("cancelled");
    expect(formatAuthProviderError("Manual linking is disabled")).toContain(
      "Enable Manual Linking"
    );
    expect(formatAuthProviderError("Unsupported provider: provider is not enabled")).toContain(
      "not enabled"
    );
  });
});
