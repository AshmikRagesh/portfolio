"use client";

// ── The hero portrait ─────────────────────────────────────────────────────────
// Phones get a 720px file (64KB) and larger or sharper screens the full one (157KB), so
// the drawing is there sooner on a slow connection. Until it arrives, a tiny soft copy of
// it (built into the page) holds its place, so the space never looks empty.
// Both files are ready-made: through the optimizer the fine hatching in the transparency
// came back nearly twice the size.

import Image, { type ImageLoaderProps } from "next/image";

const FULL = "/images/portrait-sketch-glasses-cutout.webp";
const SMALL = "/images/portrait-sketch-glasses-cutout-720.webp";
const PREVIEW =
  "data:image/webp;base64,UklGRsACAABXRUJQVlA4WAoAAAAQAAAAJwAAKQAAQUxQSH8BAAARX6CgbRsWF8PbjYiAW958XxFwrW1P23ySQ6Nkl8ZwVi5NgTJzOzJuTBPzxDSzfAM99eVZ+X3aK4jo/wTgT+cLzNv063KyuMQ9vDn2yqdaoolPx7FtdWWQil+O+9VPGXn8ticWzxwVoKx9q1YAb3aQIDZ/lQ/AjBMi4EtdMwARp4cR7lTv8aUx3PGzCuLNb9fujnn3/HPNCQdqp9y+3Fx+2meEoevx9Sb/edd9CtTHvIzwWvnASXNGrg3D+U2Qcz6E8wnM0KJ+jJxPsVGarC9O5uYbOmjhzoyU0UIDDVs53NdtBT3cLVnZtmefh/Lr0sL5FTzy+9dv1eIhHUg/qauEB8uP8nh7Oy3NLIhI9CFACVeQZoB8aCKErTBDFMDJWV2VsAlwzBtA2/puXCMMAHxmr4OlH7smFxKuCACU2vPZ2OzyYnss6wPAXQBEaStuSimzgACkBpkCA4AIBwAB5ipZcEvDBa5JmzpTE4Y7LDSm1AjmElWYBjpoOUhVWZV/CQBWUDggGgEAAPAGAJ0BKigAKgA+7WqrUKmlo6KnOA2xMB2JQbYArMO/nK6hZiZDN+Uwn9onI/Z/wF204dO+w729TPxiLpJ1aIAA/vpfrca102iE0mAuojE2uWgveBSwH2Y0MjICyxmrj6xwIuIJayq44fNxnblKHRgBmMkxR4UWSc3aiT4TxWawj/AALyD8H+eHmYXoqJSc3HmUgYnfokAxXj6igNSqyIkxQPjQs9xKA9I2NHAmCfhS5wNAAo5dmZ3p095qBlw9mwdaHyAaqz2gACls4Bg3+58rmX//I4v746N/9SXZaCjfek2AgG2c8iuANegZxtmWwojHUF6mwTNajWBTntoiou4kWKCxD6LNymVNwRpMyleHesPWtOc2ypQAAA==";

const loader = ({ width }: ImageLoaderProps) => `${width <= 828 ? SMALL : FULL}?w=${width}`;

export default function Portrait() {
  return (
    <Image
      loader={loader}
      src={FULL}
      alt="Portrait of Ashmik Ragesh"
      width={1004}
      height={1053}
      sizes="(max-width: 767px) 80vw, (max-width: 1023px) 400px, 502px"
      priority
      placeholder={PREVIEW}
      style={{ objectFit: "contain", objectPosition: "bottom" }}
      className="absolute inset-0 h-full w-full"
    />
  );
}
