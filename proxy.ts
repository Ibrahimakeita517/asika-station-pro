import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { APP_SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isPublic = ["/", "/login", "/sw.js", "/manifest.json"].includes(pathname) ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/_next/") ||
    /\.(?:avif|gif|ico|jpe?g|js|json|map|png|svg|webmanifest|webp|woff2?)$/i.test(pathname);

  if (isPublic) return NextResponse.next();

  if (verifySessionToken(request.cookies.get(APP_SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }

  return auth.middleware({
    loginUrl: '/login',
    publicRoutes: ['/', '/login', '/api/auth/.*', '/sw.js', '/manifest.json'],
  })(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
