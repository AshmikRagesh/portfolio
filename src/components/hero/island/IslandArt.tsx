"use client";

// ── The hero island ───────────────────────────────────────────────────────────
// Stands where the portrait stood, on its own under the headline. A small island drawn live:
// drag to turn it, hover to stir things, tap an object and it does what it does (a chair
// spins, a lamp goes out, a koi jumps). The drawing
// code (island.js) loads after the page; until then, and without WebGL, a still of it shows. Hero.tsx
// sets its exact size at each screen width; it redraws when that changes.
//
// Drawn in ink. The other two styles are kept: ?art=pixel and ?art=glow still show them.

import { useEffect, useRef, useState } from "react";
import { chimeBell, primeBell, ringBell } from "@/components/host/bellSound";
import Image from "next/image";
import type { Island, IslandStyle } from "./island";

const ALT =
  "A floating island with Ashmik on the path to a tiled guesthouse, a design studio with a desk and a bed inside, a blossom tree, a red phone box and a koi pond that spills over the edge";
const STYLES: { id: IslandStyle }[] = [{ id: "ink" }, { id: "pixel" }, { id: "glow" }];

const SIDE_PX = 120; // how far the picture may reach past the island on each side, for what floats there
const TAP_PX = 6; // moved less than this: a tap, not a drag

const fromUrl = <V extends string>(key: string, all: { id: V }[]) => {
  const v = new URLSearchParams(window.location.search).get(key);
  return all.find((o) => o.id === v)?.id ?? all[0].id;
};

/** How many CSS pixels one drawn pixel covers, finest first. Pixel: a whole number of screen
 *  pixels, so none come out uneven. Ink: finer than the screen, so its lines are smooth. */
function finenesses(style: IslandStyle, width: number) {
  const dpr = window.devicePixelRatio || 1;
  if (style === "pixel") return [Math.max(dpr < 2 ? 2 : 1, Math.round((width < 480 ? 1 : 1.5) * dpr)) / dpr];
  const top = style === "ink" ? Math.max(2, dpr, Math.min(3, dpr * 1.5)) : Math.min(1.6, Math.max(1.25, dpr));
  // the larger islands (1600px screens and up) stop at the screen's own sharpness, or turning them drops frames
  const most = Math.max(1.5, (width > 760 ? 2700 : 3000) / (width + 2 * SIDE_PX));
  return [top, top * 0.8, top * 0.66].map((n) => Math.min(n, most)).map((n) => 1 / Math.max(1, n));
}

export default function IslandArt() {
  const box = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<IslandStyle | null>(null);
  const still = useRef<HTMLImageElement>(null);

  useEffect(() => setStyle(fromUrl("art", STYLES)), []);

  useEffect(() => {
    const el = box.current;
    const stand = el?.parentElement;
    if (!style || !el || !stand) return;
    const poster = still.current;
    let island: Island | null = null;
    let frame = 0;
    let gone = false;
    let sizes: ResizeObserver | null = null;
    const stop = new AbortController();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A fresh canvas each time: a drawing context can't be handed on
    const canvas = document.createElement("canvas");
    canvas.className = "pointer-events-none absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 opacity-0 transition-opacity duration-300";
    canvas.setAttribute("aria-hidden", "true");
    if (style === "pixel") canvas.style.imageRendering = "pixelated";
    let seen = true;
    const watch = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    const unprime = primeBell();

    import("./island")
      .then(({ Island }) => {
        if (gone) return;
        // As far as the screen has room. The touch area grows with it
        const size = () => {
          const width = stand.offsetWidth;
          const { left, right } = stand.getBoundingClientRect(); // the wider side decides; Hero.tsx clips the other
          const side = Math.max(0, Math.min(SIDE_PX, Math.floor(Math.max(left, document.documentElement.clientWidth - right))));
          el.style.left = el.style.right = `${-side}px`;
          return { width, side };
        };
        const { width, side } = size();
        let fine = finenesses(style, width);
        const isle = (island = new Island(canvas, style, {
          width,
          side,
          px: fine[0],
          calm,
          sound: (name) => (name === "bell" ? ringBell() : chimeBell()),
        }));
        el.append(canvas);
        // On whole screen pixels, or the browser would blur it by a fraction of one
        const snap = () => {
          canvas.style.translate = "";
          const dpr = window.devicePixelRatio || 1;
          const r = canvas.getBoundingClientRect();
          const off = (n: number) => Math.round(n * dpr) / dpr - n;
          canvas.style.translate = `${off(r.left)}px ${off(r.top + window.scrollY)}px`;
        };
        snap();
        canvas.style.opacity = "1";
        if (poster) poster.style.opacity = "0";
        watch.observe(canvas);

        // ── Touch ──
        const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
          el.addEventListener(type, fn, { signal: stop.signal });
        const under = (e: PointerEvent) => {
          const r = canvas.getBoundingClientRect();
          return isle.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        };
        // Reduced motion: draw only when something changed
        const still = () => calm && isle.step(0);
        let hold: { id: number; x: number; y: number; x0: number; y0: number; t: number; vx: number; moved: boolean } | null = null;
        const letGo = (vx: number) => {
          hold = null;
          delete el.dataset.dragging;
          isle.release(vx);
          still();
        };
        const pointAt = (e: PointerEvent) => {
          const live = isle.move.hover(under(e));
          if (live) el.dataset.cursor = "hover";
          else delete el.dataset.cursor;
        };

        on("pointerdown", (e) => {
          if (e.button !== 0 || hold) return;
          hold = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, vx: 0, moved: false };
        });
        on("pointermove", (e) => {
          if (!hold) {
            if (e.pointerType === "mouse") pointAt(e);
            return;
          }
          if (e.pointerId !== hold.id) return;
          if (!hold.moved) {
            if (Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) < TAP_PX) return;
            hold.moved = true;
            hold.x = e.clientX;
            hold.y = e.clientY;
            el.setPointerCapture(e.pointerId);
            el.dataset.dragging = "";
            isle.move.hover(null);
          }
          const dx = e.clientX - hold.x;
          const dt = Math.max(1, e.timeStamp - hold.t);
          hold.vx += ((dx / dt) * 1000 - hold.vx) * Math.min(1, dt / 50);
          // Up and down only tips it with a mouse: on a touch screen that is scrolling
          isle.drag(dx, e.pointerType === "mouse" ? e.clientY - hold.y : 0);
          Object.assign(hold, { x: e.clientX, y: e.clientY, t: e.timeStamp });
          still();
        });
        on("pointerup", (e) => {
          if (!hold || e.pointerId !== hold.id) return;
          if (hold.moved) return letGo(e.timeStamp - hold.t < 80 ? hold.vx : 0);
          hold = null;
          isle.move.tap(under(e));
          still();
        });
        on("pointercancel", () => hold && letGo(0));
        on("pointerleave", () => {
          if (hold?.moved) return;
          hold = null;
          isle.move.hover(null);
          delete el.dataset.cursor;
        });
        on("keydown", (e) => {
          const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (!way) return;
          e.preventDefault();
          isle.turn((way * Math.PI) / 8);
          still();
        });

        // ── Size ── The box has an exact size at each screen width; redraw at the new one
        let level = 0;
        let dpr = window.devicePixelRatio;
        sizes = new ResizeObserver(() => {
          const { width: w, side: s } = size();
          // zooming the page changes how many screen pixels there are, so it is drawn again to match
          if (!w || (w === isle.width && s === isle.side && dpr === window.devicePixelRatio)) return;
          dpr = window.devicePixelRatio;
          fine = finenesses(style, w);
          isle.width = w;
          isle.side = s;
          isle.draw(fine[level]);
          snap();
          isle.step(0);
        });
        sizes.observe(stand);
        sizes.observe(document.documentElement);

        if (calm) return;

        // ── Time ── Every frame while something is being touched or turned; about 30 a second
        // while only the water and petals move. If frames come late, draw less finely. When
        // that doesn't help, the screen itself is slow (a battery saver caps it at 30), so go
        // back to the finest and stop trying.
        let last = performance.now();
        let slow = 0;
        let pace = 1 / 60; // seconds a frame, smoothed
        let before = 0; // the pace before the last change, while waiting to see if it helped
        let wait = 0;
        let capped = false;
        const tick = (now: number) => {
          frame = requestAnimationFrame(tick);
          if (!seen) {
            last = now;
            return;
          }
          const lively = isle.lively;
          if (!lively && now - last < 28) return;
          const dt = (now - last) / 1000;
          last = now;
          if (lively && dt < 0.2 && !capped) {
            pace += (dt - pace) * 0.1;
            if (wait) {
              if (!--wait && pace > before * 0.85) {
                capped = true;
                isle.draw(fine[(level = 0)]);
              }
            } else {
              slow = dt > 0.022 ? slow + 1 : Math.max(0, slow - 0.5);
              if (slow > 14 && level < fine.length - 1) {
                slow = 0;
                before = pace;
                wait = 40;
                isle.draw(fine[++level]);
              }
            }
          }
          isle.step(dt);
        };
        frame = requestAnimationFrame(tick);
        // It wakes with a slow part-turn, which also says that it can be turned
        isle.arrive();
      })
      .catch(() => {}); // the still stays

    return () => {
      gone = true;
      stop.abort();
      unprime();
      cancelAnimationFrame(frame);
      watch.disconnect();
      sizes?.disconnect();
      island?.dispose();
      canvas.remove();
      if (poster) poster.style.opacity = "1";
      delete el.dataset.dragging;
      delete el.dataset.cursor;
    };
  }, [style]);

  return (
    <>
      {/* The island as it opens, in the same place to the pixel. When the island's look
          changes, save its canvas again with reduced motion on, cut to the stand's width. */}
      <Image
        ref={still}
        src="/hero/island.webp"
        alt=""
        width={1480}
        height={1680}
        priority
        quality={60}
        sizes="(min-width: 1024px) 480px, 60vw" // smaller than it is shown: it is only up for a moment
        className="pointer-events-none absolute left-0 top-1/2 h-auto w-full max-w-none transition-opacity delay-300 duration-300"
        style={{ marginTop: `${(-10.6 / 20.8) * 100}%` }}
        draggable={false}
      />
    <div
      ref={box}
      tabIndex={0}
      role="img"
      aria-label={`${ALT}. Left and right arrow keys turn it.`}
      className="absolute inset-0 select-none rounded-lg [-webkit-tap-highlight-color:transparent] [touch-action:pan-y]"
    />
    </>
  );
}
