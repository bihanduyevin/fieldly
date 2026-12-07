import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/projects",
  "/surveys",
  "/collect",
  "/interviews",
  "/map",
  "/submissions",
  "/traffic-sessions",
  "/team",
  "/settings",
  "/offline",
];

export async function middleware(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Redirect /?join=CODE to /join?code=CODE for backward-compatible invite links
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.has("join")) {
    const code = request.nextUrl.searchParams.get("join") ?? "";
    const url = request.nextUrl.clone();
    url.pathname = "/join";
    url.searchParams.delete("join");
    url.searchParams.set("code", code);
    return NextResponse.redirect(url);
  }

  // Forward auth callback parameters that land on / or /reset-password to /auth/callback
  if (
    (request.nextUrl.pathname === "/" || request.nextUrl.pathname === "/reset-password") &&
    (request.nextUrl.searchParams.has("code") ||
      (request.nextUrl.searchParams.has("token_hash") && request.nextUrl.searchParams.has("type")))
  ) {
    const callbackUrl = request.nextUrl.clone();
    if (request.nextUrl.pathname === "/reset-password" && !callbackUrl.searchParams.has("next")) {
      callbackUrl.searchParams.set("next", "/reset-password");
    }
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  // If Supabase is not configured, allow client-side opt-in demo mode / configuration screen to handle routing
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options as Parameters<typeof response.cookies.set>[2])
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  // Check if user opted into local demo workspace cookie
  const isDemoCookie = request.cookies.get("fieldly_demo_mode")?.value === "1";

  if (isProtected && !user && !isDemoCookie) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("returnTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|icons/|media/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4)$).*)",
  ],
};
