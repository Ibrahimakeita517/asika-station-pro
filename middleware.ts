import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Autoriser les routes publiques, les fichiers statiques et l'API Auth
  const isPublic = ['/', '/login', '/sw.js', '/manifest.json'].includes(pathname) ||
                   pathname.startsWith('/api/auth/') ||
                   pathname.startsWith('/_next/') ||
                   pathname.includes('.');

  if (isPublic) return NextResponse.next();

  // 2. BYPASS DE DÉVELOPPEMENT
  // Si le cookie dev_bypass est présent, on laisse passer sans vérifier la session Neon
  const bypass = request.cookies.get("dev_bypass");
  if (bypass?.value === "true") {
    return NextResponse.next();
  }

  // 3. SÉCURITÉ NEON AUTH (Production)
  return auth.middleware({
    loginUrl: '/login',
    publicRoutes: ['/', '/login', '/api/auth/.*', '/sw.js', '/manifest.json'],
  })(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
