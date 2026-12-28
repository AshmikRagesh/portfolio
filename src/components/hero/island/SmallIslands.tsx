"use client";

// ── The small islands ─────────────────────────────────────────────────────────
// Four small islands float around the big one in the hero: a garden, a camp, a lookout and
// a football pitch. They stay there, bobbing a little, however far the page is scrolled.
//
// All four are one drawing (small.js), cut into four canvases, so they cost one WebGL context.
// Tap one and Ashmik appears there (character.js) and uses what is on it.
// Reduced motion: they keep still.

import { useEffect, useRef } from "react";
import type { Island } from "./island";

const COUNT = 4;
const CELL_W = 4; // one island's cell in the drawing, in scene units (CELL in small.js)
const CELL_UP = 3.5;
const CELL_H = CELL_UP + 2.6;
const UP = 0.866; // how tall a unit of height looks from the drawing's angle
const SIZE = 2.1; // each island's own size there

type Spot = [u: number, v: number, size: number]; // across, up, and how big, in the hero's units
const VIEW = 20.8; // the hero's view, as in guesthouse.js
// Around the big island. `beside`: from lg, where the text stands on the left, so they keep to
// the right and to the space under it; `snug`: the same on narrower screens. `wide` and `near`:
// under the text, on tablets and on phones
type Room = "beside" | "snug" | "wide" | "near";
const HOME: Record<Room, Spot[]> = {
  // all one size, so Ashmik is the same height on each as he is on the big one (SHOWN in small.js)
  beside: [[10.1, 7.8, 1.9], [10.9, -0.8, 1.9], [9.3, -8.4, 1.9], [-7.6, -7.8, 1.9]],
  snug: [[8.4, 8.2, 1.9], [-6.0, 7.8, 1.9], [8.2, -7.6, 1.9], [-7.4, -7.6, 1.9]],
  wide: [[-10.8, 0.8, 1.9], [11.0, 1.0, 1.9], [10.6, -4.4, 1.9], [-11.0, -5.4, 1.9]],
  near: [[9.3, 8.8, 1.9], [-8.7, 3.6, 1.9], [8.7, -8.2, 1.9], [-8.5, -6.8, 1.9]],
};

export default function SmallIslands() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current;
    const page = root?.parentElement;
    if (!root || !page) return;
    const stand = page.querySelector<HTMLElement>("[data-island-stand]");
    const boats = [...root.children] as HTMLElement[];
    if (!stand) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stop = new AbortController();
    let isle: Island | null = null;
    let frame = 0;
    let gone = false;
    let sizes: ResizeObserver | null = null;
    let seen = true;
    const watch = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { rootMargin: "80px" });

    import("./island")
      .then(({ Island }) => {
        if (gone) return;
        const source = document.createElement("canvas");
        const paper = boats.map((b) => b.querySelector("canvas")!.getContext("2d")!);

        // ── Where everything is, measured only when the page changes size ──
        let P = 0; // CSS pixels to a scene unit in their own drawing
        let at: { x: number; y: number; k: number }[] = [];
        const measure = () => {
          const w = document.documentElement.clientWidth;
          const o = page.getBoundingClientRect();
          const s = stand.getBoundingClientRect();
          const unit = s.width / VIEW;
          // drawn at the size they are shown, on whole screen pixels, so they stay sharp
          const dpr = Math.min(3, window.devicePixelRatio || 1);
          const p = Math.round(((HOME.beside[0][2] * unit) / SIZE) * CELL_W * dpr) / (CELL_W * dpr);
          const fits = HOME.wide.every(([u]) => Math.abs(u) + 1.2 <= w / 2 / unit) && w >= 768;
          const room: Room = w >= 1360 ? "beside" : w >= 1024 ? "snug" : fits ? "wide" : "near";
          at = HOME[room].map(([u, v, size]) => ({
            // drawn in from the screen's right edge where it would be cut off
            x: Math.min(s.left - o.left + s.width / 2 + u * unit, w - 8 - size * unit * 0.72),
            y: s.top - o.top + s.height / 2 - v * unit,
            k: (size / SIZE) * (unit / p),
          }));
          if (p === P) return;
          P = p;
          for (const b of boats) Object.assign(b.style, { width: `${CELL_W * P}px`, height: `${CELL_H * P}px`, transformOrigin: `50% ${(100 * CELL_UP) / CELL_H}%` });
          const px = 1 / Math.max(2.5, Math.min(4, dpr * 2)); // drawn finer, then averaged down (island.js)
          if (!isle) isle = new Island(source, "ink", { scene: "small", width: COUNT * CELL_W * P, px, calm });
          else {
            isle.width = COUNT * CELL_W * P;
            isle.draw(px);
          }
          for (const c of paper) {
            c.canvas.width = Math.floor(source.width / COUNT);
            c.canvas.height = source.height;
          }
          isle.step(0);
        };
        measure();
        const parts = isle!.move.group("isles");

        const place = () =>
          at.forEach((a, i) => {
            // The island's own bob, nudge and tilt move its whole canvas, not the island inside
            // it: that way a push can never run it into the edge of the drawing or its neighbour
            const own = parts[i].carry(isle!.move.t);
            const x = a.x + own.x * P * a.k - (CELL_W * P) / 2;
            const y = a.y - own.y * UP * P * a.k - CELL_UP * P;
            boats[i].style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${(-own.rz * 57.3).toFixed(2)}deg) scale(${a.k.toFixed(4)})`;
          });
        const copy = () => {
          const w = source.width / COUNT;
          paper.forEach((c, i) => {
            c.clearRect(0, 0, c.canvas.width, c.canvas.height);
            c.drawImage(source, Math.round(i * w), 0, c.canvas.width, c.canvas.height, 0, 0, c.canvas.width, c.canvas.height);
          });
        };
        place();
        isle!.step(0);
        copy();
        root.style.opacity = "1";

        // ── Touch ──
        boats.forEach((boat, i) => {
          const grip = boat.querySelector<HTMLElement>("[data-grip]")!;
          const under = (e: PointerEvent | MouseEvent) => {
            const r = boat.getBoundingClientRect();
            return isle!.hit((i + (e.clientX - r.left) / r.width) / COUNT, (e.clientY - r.top) / r.height);
          };
          const still = () => {
            if (!calm) return;
            isle!.step(0);
            copy();
          };
          grip.addEventListener("pointermove", (e) => {
            if (e.pointerType !== "mouse") return;
            if (isle!.move.hover(under(e))) grip.dataset.cursor = "hover";
            else delete grip.dataset.cursor;
          }, { signal: stop.signal });
          grip.addEventListener("pointerleave", () => {
            isle!.move.hover(null);
            delete grip.dataset.cursor;
          }, { signal: stop.signal });
          grip.addEventListener("click", (e) => {
            isle!.move.tap(under(e));
            still();
          }, { signal: stop.signal });
        });

        const resize = () => {
          measure();
          place();
          isle!.step(0);
          copy();
        };
        sizes = new ResizeObserver(resize);
        sizes.observe(page);
        sizes.observe(stand);
        window.addEventListener("resize", resize, { signal: stop.signal });
        if (calm) window.addEventListener("ashmik-moved", resize, { signal: stop.signal });
        if (calm) return;

        // ── Time ── Every frame while touched, about 30 a second at rest, and nothing at all
        // while the hero is off screen
        watch.observe(page);
        let last = performance.now();
        const tick = (now: number) => {
          frame = requestAnimationFrame(tick);
          if (!seen) {
            last = now;
            return;
          }
          if (!isle!.lively && now - last < 28) return;
          isle!.step(Math.min(0.05, (now - last) / 1000));
          last = now;
          place();
          copy();
        };
        frame = requestAnimationFrame(tick);
      })
      .catch(() => {}); // without WebGL the page simply does without them

    return () => {
      gone = true;
      stop.abort();
      cancelAnimationFrame(frame);
      sizes?.disconnect();
      watch.disconnect();
      isle?.dispose();
    };
  }, []);

  return (
    <div ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-500">
      {Array.from({ length: COUNT }, (_, i) => (
        <div key={i} className="absolute left-0 top-0 will-change-transform">
          <canvas className="h-full w-full" />
          {/* Only the island itself takes the pointer, not the air round it */}
          <div data-grip="" className="pointer-events-auto absolute inset-x-[24%] bottom-[20%] top-[6%]" />
        </div>
      ))}
    </div>
  );
}
