import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  formatAuthProviderError,
  getServerAuthOrigin,
  sanitizeNextPath,
} from "@/lib/auth-urls";

function isPkceVerifierError(message: string | undefined): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return lower.includes("code verifier") || lower.includes("pkce");
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const { searchParams } = url;
  const origin = getServerAuthOrigin(request);

  const authError = searchParams.get("error");
  const authErrorDesc = searchParams.get("error_description");
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const defaultNext = type === "recovery" ? "/reset-password" : "/dashboard";
  const safeNext = sanitizeNextPath(searchParams.get("next"), defaultNext);

  if (authError || authErrorDesc) {
    const friendly = formatAuthProviderError(authErrorDesc || authError);
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(friendly)}`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?error=backend_unconfigured`);
  }

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Ensure a profile exists for first-time OAuth users without overwriting custom avatars or existing names
      const authUser = data.user;
      if (authUser) {
        const metaAvatar =
          (authUser.user_metadata?.avatar_url as string | undefined) ??
          (authUser.user_metadata?.picture as string | undefined) ??
          null;
        const safeInitialAvatar =
          metaAvatar && metaAvatar.startsWith("https://") ? metaAvatar : null;
        const fallbackName =
          (authUser.user_metadata?.full_name as string | undefined)?.trim() ||
          (authUser.user_metadata?.name as string | undefined)?.trim() ||
          authUser.email?.split("@")[0] ||
          "Fieldly User";

        await supabase
          .from("profiles")
          .upsert(
            {
              id: authUser.id,
              email: authUser.email ?? "",
              display_name: fallbackName.slice(0, 60),
              avatar_path: safeInitialAvatar,
            },
            { onConflict: "id", ignoreDuplicates: true }
          );
      }

      return NextResponse.redirect(`${origin}${safeNext}`);
    }

    // Cross-browser / phone link click where Supabase already verified the email before redirecting with ?code=
    if (isPkceVerifierError(error.message)) {
      if (safeNext === "/reset-password") {
        return NextResponse.redirect(`${origin}/forgot-password?error=cross_browser_reset`);
      }
      return NextResponse.redirect(`${origin}/login?confirmed=1`);
    }

    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(formatAuthProviderError(error.message))}`
    );
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(formatAuthProviderError(error.message))}`
    );
  }

  return NextResponse.redirect(`${origin}/login?error=invalid_callback`);
}
