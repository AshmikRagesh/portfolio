import type { NextConfig } from "next";

// None of these limit what the page loads, only who may frame it and what the browser guesses.
const baseHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

// Wall of Portfolios shows each listed site live in an iframe. X-Frame-Options can't name
// another site (and some checkers read it first), so public pages rely on frame-ancestors.
const publicHeaders = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self' https://wallofportfolios.in https://www.wallofportfolios.in",
  },
];

// The owner's pages and the API stay closed to every other site
const privateHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
];
const PRIVATE = "stats|feedback|api";

const nextConfig: NextConfig = {
  // A dev server can build into its own folder (NEXT_DIST_DIR=.next-preview), so two servers
  // running from this folder don't overwrite each other's build cache. Vercel uses .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async headers() {
    return [
      { source: "/:path*", headers: baseHeaders },
      { source: `/((?!(?:${PRIVATE})(?:/|$)).*)`, headers: publicHeaders },
      { source: `/(${PRIVATE})/:path*`, headers: privateHeaders },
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
