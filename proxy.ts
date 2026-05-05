import { NextResponse } from "next/server";

import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  // Lightweight security headers for Edge Runtime
  // Heavy headers are in next.config.ts; this handles path-based logic
  const response = NextResponse.next();

  // Prevent the checkout page from being iframed (clickjacking)
  if (request.nextUrl.pathname.startsWith("/p/")) {
    response.headers.set("X-Frame-Options", "DENY");
  }

  return response;
}

export const config = {
  matcher: [
    // Match all paths except static files and API
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
