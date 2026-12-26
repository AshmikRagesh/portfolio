"use client";

// ── Sound layer ───────────────────────────────────────────────────────────────
// Listens across the whole page and plays the DS interface sounds (lib/sound/ui), so
// components only describe what they are and never call audio code themselves:
//
//   any link or button                  → the hover tick, and the click
//   data-sound="whisper"                → the hover tick on something else (media, diagrams)
//   data-sound="note"                   → the hover tick on a chart bar or point
//   data-sound="none"                   → silent (things with a sound of their own, like Bella)
//   data-sound-click="toggle" | …       → the click on something that isn't a link or button
//
// One sound per element entered, not per pixel moved; while something is being dragged
// (an ancestor has data-dragging) hovering stays quiet. Only the mouse moving onto something
// counts: when things move or appear under a still pointer (an object flying in, a book's
// pages turning, the page scrolling) the browser reports an enter too, and those used to tick.
// Phones have no hover, so no hover tick: taps click, and sliding a finger sideways across
// a chart ticks over the bars it crosses.

import { useEffect } from "react";
import { clickHeard, isSoundName, playSound, soundsMuted, unlockSounds } from "@/lib/sound/ui";

const INTERACTIVE = "a[href], button, [role=button], [role=tab], summary, select, input[type=checkbox], input[type=radio]";
const THROTTLE_MS = 70; // sweeping across a chart or a row of links stays sparse

function soundFor(el: Element) {
  // In case study feedback mode, clicks on the page pick a block instead of doing
  // their usual thing, so the page's links, buttons and media stay silent
  if (document.documentElement.dataset.feedback === "on" && el.closest("[data-cs-main]")) return null;
  // The nearest one wins, so a video's own buttons tick inside the video's larger area
  const own = el.closest(`[data-sound], ${INTERACTIVE}`);
  if (own?.hasAttribute("data-sound")) {
    const name = own.getAttribute("data-sound") ?? "";
    return isSoundName(name) ? { el: own, name } : { el: own, name: null };
  }
  if (!own || (own as HTMLButtonElement).disabled) return null;
  return { el: own, name: "tick" as const };
}

// Links, buttons and anything marked data-sound-click; not things with their own sound
function clicks(el: Element) {
  const marked = el.closest("[data-sound-click]");
  if (marked) return !(marked as HTMLButtonElement).disabled;
  return !!el.closest(INTERACTIVE) && !!soundFor(el)?.name;
}

export default function SoundLayer() {
  useEffect(() => {
    let current: Element | null = null;
    let last = 0;
    let touch = false;
    let pressed = false; // the mouse press in progress has already clicked
    let moved = 0; // when the mouse itself last moved
    let sweep: { x: number; y: number; dir: "x" | "y" | null; el: Element | null } | null = null;

    const play = (s: ReturnType<typeof soundFor>) => {
      if (!s?.name) return;
      const now = performance.now();
      if (now - last < THROTTLE_MS) return;
      last = now;
      // Bars sit side by side, so each is lighter than a link or button
      playSound(s.name, { volume: s.name === "note" ? 0.7 : 1 });
    };

    const onDown = (e: PointerEvent) => {
      unlockSounds();
      touch = e.pointerType !== "mouse";
      // With a mouse the click sounds as the button goes down, the way a real one does
      pressed = !touch && e.button === 0 && !soundsMuted() && e.target instanceof Element && clicks(e.target);
      if (pressed) playSound("click");
    };
    const onKey = () => unlockSounds();

    const onMove = (e: MouseEvent) => {
      if (e.movementX || e.movementY) moved = performance.now();
    };
    const onOver = (e: MouseEvent) => {
      if (touch || !(e.target instanceof Element)) return;
      const s = soundFor(e.target);
      if (!s || s.el === current) return;
      current = s.el;
      if (s.el.closest("[data-dragging]")) return;
      // Something slid under a still pointer: no sound
      if (performance.now() - moved > 120) return;
      play(s);
    };
    const onOut = (e: MouseEvent) => {
      if (current && !(e.relatedTarget instanceof Node && current.contains(e.relatedTarget))) current = null;
    };
    const onClick = (e: MouseEvent) => {
      if (!e.isTrusted) return;
      // Taps and keys click here: a finger going down may only be the start of a scroll
      if (!touch && e.detail > 0) {
        if (pressed) clickHeard();
      } else if (e.target instanceof Element && clicks(e.target)) playSound("click");
    };

    // Phones: a sideways slide across [data-sound] things plays each one it crosses
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      sweep = t ? { x: t.clientX, y: t.clientY, dir: null, el: null } : null;
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!sweep || !t) return;
      if (!sweep.dir) {
        const dx = Math.abs(t.clientX - sweep.x);
        const dy = Math.abs(t.clientY - sweep.y);
        if (dx < 6 && dy < 6) return;
        sweep.dir = dx > dy ? "x" : "y";
      }
      if (sweep.dir !== "x") return;
      const under = document.elementFromPoint(t.clientX, t.clientY);
      const s = under ? soundFor(under) : null;
      if (s?.name !== "note" || s.el === sweep.el) return;
      sweep.el = s.el;
      play(s);
    };
    const onTouchEnd = () => (sweep = null);

    const opts = { capture: true, passive: true } as const;
    document.addEventListener("pointerdown", onDown, opts);
    document.addEventListener("keydown", onKey, opts);
    document.addEventListener("mousemove", onMove, opts);
    document.addEventListener("mouseover", onOver, opts);
    document.addEventListener("mouseout", onOut, opts);
    document.addEventListener("click", onClick, opts);
    document.addEventListener("touchstart", onTouchStart, opts);
    document.addEventListener("touchmove", onTouchMove, opts);
    document.addEventListener("touchend", onTouchEnd, opts);
    document.addEventListener("touchcancel", onTouchEnd, opts);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseover", onOver, true);
      document.removeEventListener("mouseout", onOut, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("touchstart", onTouchStart, true);
      document.removeEventListener("touchmove", onTouchMove, true);
      document.removeEventListener("touchend", onTouchEnd, true);
      document.removeEventListener("touchcancel", onTouchEnd, true);
    };
  }, []);

  return null;
}
