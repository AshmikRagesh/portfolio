"use client";

// ── A light that follows the pointer ──────────────────────────────────────────
// The metal pieces in the hero (the Superhost medal, the Chelsea lion) are lit by SVG
// lighting filters. This moves every `fePointLight[data-light]` inside an SVG to sit
// over the pointer, a little above the surface, so the shine slides over the raised
// edges as the mouse moves. It eases after the pointer instead of jumping. With no
// pointer nearby (or on touch screens) the light drifts back to the top left.
//
// It also leans the element a few degrees towards the pointer while it's close.

import { useEffect, type RefObject } from "react";

export function useCursorLight(
  svg: RefObject<SVGSVGElement | null>,
  view: { w: number; h: number },
  opts: { tilt?: RefObject<HTMLElement | null>; tiltDeg?: number; reduced?: boolean } = {},
) {
  const { tilt, tiltDeg = 8, reduced = false } = opts;
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const lights = Array.from(el.querySelectorAll<SVGElement>("fePointLight[data-light]"));
    const rest = { x: view.w * 0.2, y: view.h * 0.1 };
    const now = { ...rest };
    let target = { ...rest };
    let lean = { x: 0, y: 0 };
    let leanNow = { x: 0, y: 0 };
    let raf = 0;

    // Only touch the SVG when the light has actually moved: every change re-renders the
    // lighting filters, so an idle pointer shouldn't cost a filter pass each frame
    let drawn = "";
    let leaned = "";
    const set = () => {
      const xy = `${now.x.toFixed(1)} ${now.y.toFixed(1)}`;
      if (xy !== drawn) {
        drawn = xy;
        lights.forEach((l) => {
          l.setAttribute("x", now.x.toFixed(1));
          l.setAttribute("y", now.y.toFixed(1));
        });
      }
      if (tilt?.current) {
        const t = `perspective(600px) rotateX(${(-leanNow.y * tiltDeg).toFixed(2)}deg) rotateY(${(leanNow.x * tiltDeg).toFixed(2)}deg)`;
        if (t !== leaned) {
          leaned = t;
          tilt.current.style.transform = t;
        }
      }
    };
    set();
    if (reduced || !window.matchMedia("(hover: hover)").matches) return;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const u = (e.clientX - r.left) / r.width;
      const v = (e.clientY - r.top) / r.height;
      // Only within a couple of object-widths; further away, back to rest
      const near = u > -1.5 && u < 2.5 && v > -1 && v < 2;
      target = near ? { x: u * view.w, y: v * view.h } : { ...rest };
      const inside = u > -0.2 && u < 1.2 && v > -0.2 && v < 1.2;
      lean = inside ? { x: Math.max(-1, Math.min(1, (u - 0.5) * 2)), y: Math.max(-1, Math.min(1, (v - 0.5) * 2)) } : { x: 0, y: 0 };
      if (!raf) raf = requestAnimationFrame(tick);
    };
    // Eases towards the target, then sleeps once it's there (snapped, so nothing creeps by
    // a fraction of a pixel); the next pointer move wakes it. An idle page runs no loop.
    const tick = () => {
      now.x += (target.x - now.x) * 0.12;
      now.y += (target.y - now.y) * 0.12;
      leanNow = { x: leanNow.x + (lean.x - leanNow.x) * 0.1, y: leanNow.y + (lean.y - leanNow.y) * 0.1 };
      const settled =
        Math.abs(target.x - now.x) < 0.05 && Math.abs(target.y - now.y) < 0.05 &&
        Math.abs(lean.x - leanNow.x) < 0.001 && Math.abs(lean.y - leanNow.y) < 0.001;
      if (settled) {
        now.x = target.x;
        now.y = target.y;
        leanNow = { ...lean };
      }
      set();
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [svg, view.w, view.h, tilt, tiltDeg, reduced]);
}
