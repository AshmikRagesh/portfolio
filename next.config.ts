import type { NextConfig } from "next";

// None of these limit what the page loads, only who may frame it and what the browser guesses.
// Public pages carry no framing limit, so any site (portfolio galleries, for one) can show
// the live site in an iframe.
const baseHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

// The owner's pages and the API stay closed to every other site
const privateHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
];

const nextConfig: NextConfig = {
  // A dev server can build into its own folder (NEXT_DIST_DIR=.next-preview), so two servers
  // running from this folder don't overwrite each other's build cache. Vercel uses .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The image resizer reads and caches files without checking a case study's password, so it
  // never touches a locked folder (lib/caseLock), apart from the two images on its home card.
  // Folder names with encoded characters are refused, so the name can't be disguised
  images: {
    localPatterns: [
      { pathname: "/!(images|*%*)/**" },
      { pathname: "/*" },
      { pathname: "/images/*" },
      { pathname: "/images/!(tcs-search|*%*)/**" },
      { pathname: "/images/tcs-search/cover.webp" },
      { pathname: "/images/tcs-search/card-poster.webp" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: baseHeaders },
      { source: "/(stats|feedback|api)/:path*", headers: privateHeaders },
    ];
  },
  // The Curiosity Pass was retired; old and shared pass links land on the home page
  async redirects() {
    return [
      { source: "/pass", destination: "/", permanent: false },
      { source: "/pass/:code", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
