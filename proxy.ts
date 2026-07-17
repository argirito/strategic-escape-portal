import { NextResponse } from "next/server";
import { auth } from "@/auth";

const ADMIN_PREFIX = "/admin";
const PARTICIPANT_PREFIX = "/participant";

// First line of route protection. Defense in depth against this being
// bypassed (e.g. CVE-2025-29927-style header spoofing) lives in
// app/(protected)/admin/layout.tsx and app/(protected)/participant/layout.tsx,
// which independently re-check the session on every request to those routes.
export const proxy = auth((request) => {
  const { pathname } = request.nextUrl;
  const session = request.auth;

  if (!session?.user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname.startsWith(ADMIN_PREFIX) && session.user.role !== "admin") {
    return NextResponse.redirect(new URL("/participant", request.url));
  }

  if (
    pathname.startsWith(PARTICIPANT_PREFIX) &&
    session.user.role !== "participant"
  ) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/participant/:path*"],
};
