"use client";

// ── Pixel press ───────────────────────────────────────────────────────────────
// Pressing any CTA (components/Cta) sends a wave of 6px pixels out across it from where it
// was pressed, after the button on arccc.co. One listener for the whole site: the button
// itself stays plain markup. A mouse gets it on the way down; touch and keyboard on the
// click, so a finger that is only scrolling past never sets it off.

import { useEffect } from "react";

const CELL = 6; // the same step as the button's corners
const MS = 320;

function wave(button: HTMLElement, at?: { x: number; y: number }) {
  const bg = button.querySelector<HTMLElement>(".work-cta__bg");
  if (!bg) return;
  bg.querySelector("canvas")?.remove();
  const w = Math.ceil(bg.offsetWidth / CELL);
  const h = Math.ceil(bg.offsetHeight / CELL);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx || !w || !h) return;
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${w * CELL}px`;
  canvas.style.height = `${h * CELL}px`;
  bg.append(canvas);
  const box = bg.getBoundingClientRect();
  const cx = (at ? at.x - box.left : box.width / 2) / CELL - 0.5;
  const cy = (at ? at.y - box.top : box.height / 2) / CELL - 0.5;
  const reach = Math.max(1, ...[0, w - 1].flatMap((x) => [0, h - 1].map((y) => Math.hypot(x - cx, y - cy))));
  const img = ctx.createImageData(w, h);
  const start = performance.now();
  const draw = (now: number) => {
    const t = Math.min(1, (now - start) / MS);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = Math.hypot(x - cx, y - cy);
        const grain = ((x * 37 + y * 83 + x * y * 17) % 101) / 100;
        const age = t - ((0.88 * d) / reach + 0.12 * grain * Math.min(1, d / 2)) * 0.8;
        // Nothing yet, the soft front of the wave, its bright crest, then a light tint behind it
        const light = age < 0 ? 0 : age < 0.055 ? 0.14 : age < 0.14 ? ((x * 17 + y * 29 + x * y * 7) % 7 < 3 ? 0.36 : 0.24) : 0.16;
        img.data.set([255, 255, 255, light * 255], (y * w + x) * 4);
      }
    }
    ctx.putImageData(img, 0, 0);
    if (t < 1) requestAnimationFrame(draw);
    else canvas.animate({ opacity: [1, 0] }, { duration: 200, easing: "ease-out", fill: "forwards" }).finished.then(() => canvas.remove(), () => {});
  };
  requestAnimationFrame(draw);
}

export default function PixelPress() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pressed = 0; // when a mouse press last played it, so its click doesn't play it again
    const find = (e: Event) => {
      const el = e.target instanceof Element ? e.target : null;
      const on = el?.closest<HTMLElement>(".work-cta");
      return { on, button: on ?? el?.closest(".group")?.querySelector<HTMLElement>(".work-cta:not(.work-cta--off)") };
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      const { on, button } = find(e);
      if (!button) return;
      pressed = e.timeStamp;
      wave(button, on ? { x: e.clientX, y: e.clientY } : undefined);
    };
    const click = (e: MouseEvent) => {
      if (e.timeStamp - pressed < 1000) return;
      const { on, button } = find(e);
      if (button) wave(button, on && e.detail ? { x: e.clientX, y: e.clientY } : undefined);
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("click", click, true);
    };
  }, []);
  return null;
}
