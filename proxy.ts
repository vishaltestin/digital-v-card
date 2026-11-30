import { NextResponse, type NextRequest } from "next/server"

const SESSION_COOKIES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
]

/**
 * Optimistic auth gate: bounces visitors without a session cookie away from
 * private areas before rendering. Authoritative checks (session validity,
 * membership and RBAC) happen in `requireWorkspace()` / `getActor()`.
 */
/** `/<name>-<token>` short card links (used on custom domains and NFC tags). */
const SHORT_CARD = /^\/([a-z0-9]+(?:-[a-z0-9]+)*-[a-z2-9]{10})$/

export function proxy(request: NextRequest) {
  const short = SHORT_CARD.exec(request.nextUrl.pathname)
  if (short) {
    const url = request.nextUrl.clone()
    url.pathname = `/c/${short[1]}`
    return NextResponse.rewrite(url)
  }

  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name))
  const { pathname, search } = request.nextUrl

  if (!hasSession) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }
    const url = request.nextUrl.clone()
    url.pathname = "/sign-in"
    url.search = `?next=${encodeURIComponent(pathname + search)}`
    return NextResponse.redirect(url)
  }

  const response = NextResponse.next()
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  response.headers.set("Cache-Control", "private, no-store")
  return response
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/print/:path*",
    "/api/qr/:path*",
    "/api/employees/:path*",
    "/api/analytics/:path*",
    "/:slug([a-z0-9-]+-[a-z2-9]{10})",
  ],
}
