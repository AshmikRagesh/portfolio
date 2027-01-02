import { NextResponse, type NextRequest } from "next/server";
import { cookieName, isUnlocked, lockedPath } from "@/lib/caseLock";

// Locked case studies (lib/caseLock): without the password's cookie, the page shows the
// password screen at the same address, and its images and videos aren't served.
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // The password screen lives only at the case study's own address (rewritten below);
  // its internal /locked/… route is never a page of its own
  if (pathname === "/locked" || pathname.startsWith("/locked/")) {
    const res = NextResponse.rewrite(new URL("/not-found-page", request.url), { status: 404 });
    res.headers.set("X-Robots-Tag", "noindex");
    return res;
  }

  // Decoded first, so an address written as /images/%74cs-search/… is caught too
  let path = pathname;
  try {
    path = decodeURIComponent(pathname).replace(/\/{2,}/g, "/");
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const hit = lockedPath(path);
  if (!hit) return NextResponse.next();

  if (await isUnlocked(hit.slug, request.cookies.get(cookieName(hit.slug))?.value)) {
    const res = NextResponse.next();
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }

  if (hit.kind === "asset") return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });

  const url = request.nextUrl.clone();
  url.pathname = `/locked/${hit.slug}`;
  const res = NextResponse.rewrite(url);
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}

export const config = {
  // The internal password route, then one entry per locked case study in lib/caseLock
  // (its page, plus any asset folders)
  matcher: [
    "/locked", "/locked/:path*", "/works/tcs-search", "/works/tcs-search/:path*", "/images/tcs-search/:path*", "/videos/tcs-search/:path*",
    // any address with encoded characters, which the patterns above would miss
    "/(.*%.*)",
  ],
};
