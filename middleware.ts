import { NextRequest, NextResponse } from "next/server";

// Edge-safe lightweight check (full HMAC verification happens again
// server-side in pages/API routes via lib/auth.ts). This just gates
// navigation so unauthenticated users are redirected to /login.
function hasSessionCookie(req: NextRequest) {
  return Boolean(req.cookies.get("onyx_session")?.value);
}

function isAdminCookie(req: NextRequest) {
  const v = req.cookies.get("onyx_session")?.value || "";
  return v.startsWith("admin|");
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (!isAdminCookie(req)) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      url.searchParams.set("need", "admin");
      return NextResponse.redirect(url);
    }
  } else if (pathname.startsWith("/pos") || pathname.startsWith("/events")) {
    if (!hasSessionCookie(req)) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/pos/:path*", "/events/:path*"],
};
