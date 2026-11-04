import { NextRequest, NextResponse } from "next/server";
import { sessionCookieName, verifySessionToken } from "@/lib/session";
import { invalidRecordParent, normalizePageFilters } from "@/lib/page-filters";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(sessionCookieName)?.value;
  const user = await verifySessionToken(token);
  const isProtectedRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/professor");

  if (isProtectedRoute && !user) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    if (token) response.cookies.delete(sessionCookieName);
    return response;
  }

  if (pathname === "/login" && user) {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }

  if (request.method === "GET" && (pathname.startsWith("/admin/") || pathname.startsWith("/professor/"))) {
    const parent = invalidRecordParent(pathname);
    if (parent) return NextResponse.redirect(new URL(parent, request.url));
    const clean = normalizePageFilters(pathname, request.nextUrl.searchParams);
    if (clean.toString() !== request.nextUrl.searchParams.toString()) {
      const url = request.nextUrl.clone();
      url.search = clean.toString();
      return NextResponse.redirect(url);
    }
  }

  const response = NextResponse.next();
  if (token && !user) response.cookies.delete(sessionCookieName);
  return response;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/admin/:path*",
    "/professor/:path*",
    "/acesso-negado",
    "/dashboard/:path*",
    "/usuarios/:path*",
    "/configuracoes/:path*",
  ],
};
