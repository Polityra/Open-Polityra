import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "polityra_session";

// Only allow same-site relative paths, never "//evil.com" or "https://..."
function safeRedirect(value: string | null): string {
  if (value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) {
    return value;
  }
  return "/dashboard";
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const loggedIn = req.cookies.has(SESSION_COOKIE);

  // Logged-in users visiting login/register go straight to the dashboard
  if (pathname === "/login" || pathname === "/register") {
    if (!loggedIn) return NextResponse.next();
    const url = req.nextUrl.clone();
    const target = safeRedirect(req.nextUrl.searchParams.get("redirect"));
    const [path, query = ""] = target.split("?");
    url.pathname = path;
    url.search = query ? `?${query}` : "";
    return NextResponse.redirect(url);
  }

  // Logged-out users can't reach the dashboard
  if (loggedIn) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?redirect=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
