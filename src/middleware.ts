import { NextResponse, type NextRequest } from "next/server";

/** Fast, cookie-presence gate for private areas (real authorisation happens server-side on every request). */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasSession = req.cookies.has("veyra_session");
  if (!hasSession) {
    if (pathname.startsWith("/admin") && pathname !== "/admin/login") return NextResponse.redirect(new URL("/admin/login", req.url));
    const publicAccount = ["/account/login", "/account/register", "/account/forgot-password", "/account/reset-password"];
    if (pathname.startsWith("/account") && !publicAccount.includes(pathname)) {
      const url = new URL("/account/login", req.url);
      url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/account/:path*"] };
