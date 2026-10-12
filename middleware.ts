import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isPublicRoute, canAccess } from "@/lib/auth/route-access";
import { parseTokenEdge } from "@/lib/auth/session-token";
import type { UserRole } from "@/lib/auth/auth-context";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static assets, images, and API routes (API routes enforce auth in their handlers)
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // Allow public routes
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get("makerspace_session");
  if (!sessionCookie || !sessionCookie.value) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  const payload = parseTokenEdge(sessionCookie.value);
  if (!payload || !payload.id) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  const userRole: UserRole = payload.role || "user";

  if (!canAccess(pathname, userRole)) {
    const fallbackHome = userRole === "user" || userRole === "faculty" ? "/user-dashboard" : "/dashboard";
    return NextResponse.redirect(new URL(fallbackHome, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
