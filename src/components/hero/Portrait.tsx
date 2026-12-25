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
  "data:image/webp;base64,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";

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
