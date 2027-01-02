"use client";

// ── The home page's dashed guide lines ────────────────────────────────────────
// After arccc.co, always behind everything else: down both sides of the content (24px clear
// of it, 10px on phones), and across the page along the top and bottom of whatever carries
// [data-guides], or midway to the next element with data-guides="after".
// Goes inside a positioned element with its own stacking context (the page's content layer);
// the sections over it need see-through backgrounds.

import { useEffect, useRef, useState } from "react";

export default function Backdrop() {
  const root = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<number[]>([]);

  // The lines across: along the edges of the marked blocks, wherever they end up
  useEffect(() => {
    const page = root.current?.parentElement;
    if (!page) return;
    const blocks = [...page.querySelectorAll<HTMLElement>("[data-guides]")];
    const measure = () => {
      const top = page.getBoundingClientRect().top;
      const next = blocks.flatMap((b) => {
        const lift = new DOMMatrix(getComputedStyle(b).transform).m42; // a hovered card is 4px up
        const r = b.getBoundingClientRect();
        const at = [r.top - top - lift, r.bottom - top - lift - 1];
        return (b.dataset.guides === "after" && b.nextElementSibling ? [(r.bottom + b.nextElementSibling.getBoundingClientRect().top) / 2 - top] : at).map(Math.round);
      });
      // cards side by side share their lines
      const once = [...new Set(next)];
      setLines((now) => (now.join() === once.join() ? now : once));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(page);
    for (const b of blocks) watch.observe(b);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="page-container absolute inset-y-0 left-1/2 -translate-x-1/2">
        <div className="relative h-full">
          <span className="guide-y absolute inset-y-0 -left-[10px] md:-left-6" />
          <span className="guide-y absolute inset-y-0 -right-[10px] md:-right-6" />
        </div>
      </div>
      {lines.map((y) => (
        <span key={y} className="guide-x absolute inset-x-0" style={{ top: y }} />
      ))}
    </div>
  );
}
