import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const username = process.env.SITE_USERNAME;
  const password = process.env.SITE_PASSWORD;

  // Fail closed: do not expose the app if private-access credentials are missing.
  if (!username || !password) {
    return new NextResponse("VIANA AI is not configured yet. Set SITE_USERNAME and SITE_PASSWORD in the hosting dashboard.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Basic ")) {
    try {
      const decoded = atob(authorization.slice(6));
      const separator = decoded.indexOf(":");
      const suppliedUser = decoded.slice(0, separator);
      const suppliedPassword = decoded.slice(separator + 1);

      // Constant-time comparison for equal-length strings.
      const safeEqual = (a: string, b: string) => {
        if (a.length !== b.length) return false;
        let result = 0;
        for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
        return result === 0;
      };

      if (separator >= 0 && safeEqual(suppliedUser, username) && safeEqual(suppliedPassword, password)) {
        return NextResponse.next();
      }
    } catch {
      // Return the same challenge for malformed credentials.
    }
  }

  return new NextResponse("Akses pribadi VIANA AI. Masukkan kredensial yang benar.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="VIANA AI Private", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"]
};
