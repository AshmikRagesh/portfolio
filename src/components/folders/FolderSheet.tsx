"use client";

// ── Folder sheet (phones) ─────────────────────────────────────────────────────
// On phones a tap on a folder lifts its papers and this bottom sheet slides up with
// everything in it. It rises on a spring and follows your finger: drag the top of it
// down and let go (far enough, or with a flick) to put it away. A tap on the page behind,
// the close button or Escape put it away too. The page behind doesn't scroll while it's up,
// and focus goes back to the folder afterwards.

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "@phosphor-icons/react";
import FolderArt, { countLabel } from "./FolderArt";
import ItemCard from "./ItemCard";
import { reducedMotion, springSoft } from "./motion";
import type { Folder } from "@/content/folders";

// Let go past this, or flick faster than this (px per ms), and the sheet goes
const DISMISS_PX = 96;
const DISMISS_SPEED = 0.5;

export default function FolderSheet({ folder, onClosed }: { folder: Folder; onClosed: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const drag = useRef<{ y0: number; dy: number; lastY: number; lastT: number; v: number } | null>(null);

  // Rise in
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    panel.current?.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 720, easing: springSoft() });
    scrim.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: "ease-out" });
  }, []);

  const close = useCallback(
    (fromY = 0) => {
      if (closing.current) return;
      closing.current = true;
      const p = panel.current;
      const s = scrim.current;
      if (!p || !s || reducedMotion()) return onClosed();
      const h = p.getBoundingClientRect().height || 1;
      const left = Math.max(0.2, 1 - fromY / h);
      p.animate([{ transform: `translateY(${fromY}px)` }, { transform: "translateY(100%)" }], {
        duration: 180 + 160 * left,
        easing: "cubic-bezier(0.4, 0, 1, 1)",
        fill: "forwards",
      }).finished.then(onClosed, onClosed);
      s.animate([{ opacity: getComputedStyle(s).opacity }, { opacity: 0 }], { duration: 220, fill: "forwards" });
    },
    [onClosed],
  );

  // While up: Escape closes, the page stays still, focus starts on the close button
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const t = window.setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 80);
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = before;
      window.clearTimeout(t);
    };
  }, [close]);

  // Dragging the top of the sheet
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y0: e.clientY, dy: 0, lastY: e.clientY, lastT: e.timeStamp, v: 0 };
    panel.current?.getAnimations().forEach((a) => a.cancel());
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const p = panel.current;
    if (!d || !p) return;
    const raw = e.clientY - d.y0;
    // Downwards it follows the finger; upwards it gives a little, like it's on a band
    d.dy = raw > 0 ? raw : raw * 0.2;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.v = 0.8 * ((e.clientY - d.lastY) / dt) + 0.2 * d.v;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    p.style.transform = `translateY(${d.dy}px)`;
    if (scrim.current) scrim.current.style.opacity = String(Math.max(0, 1 - d.dy / (p.offsetHeight || 1)));
  };
  const onPointerUp = () => {
    const d = drag.current;
    const p = panel.current;
    drag.current = null;
    if (!d || !p) return;
    if (d.dy > DISMISS_PX || d.v > DISMISS_SPEED) return close(Math.max(0, d.dy));
    // Not far enough: spring back up
    p.style.transform = "";
    if (scrim.current) scrim.current.style.opacity = "";
    if (!reducedMotion() && d.dy !== 0) {
      p.animate([{ transform: `translateY(${d.dy}px)` }, { transform: "translateY(0)" }], { duration: 560, easing: springSoft() });
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="folders folder-sheet-root" data-tone={folder.tone}>
      <div ref={scrim} className="folder-sheet-scrim" onClick={() => close()} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`folder-sheet-${folder.id}`}
        className="folder-sheet-panel"
      >
        <div
          className="folder-sheet-head"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span className="folder-sheet-handle" aria-hidden="true" />
          <div className="flex items-center gap-4">
            <span className="folder folder--mini" data-tone={folder.tone} aria-hidden="true">
              <FolderArt folder={folder} label={false} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 id={`folder-sheet-${folder.id}`} className="m-0 font-heading text-[24px] font-normal leading-[28px] text-heading">
                {folder.name}
              </h3>
              <p className="m-0 mt-1 text-[14px] leading-[20px] text-muted">{countLabel(folder)}</p>
            </div>
            <button ref={closeBtn} type="button" onClick={() => close()} className="folder-sheet-close" aria-label={`Close ${folder.name}`}>
              <X size={18} weight="bold" />
            </button>
          </div>
        </div>
        <ul data-count={folder.items.length} className="folder-sheet-list m-0 list-none p-0">
          {folder.items.map((item, i) => (
            <li key={item.title} className="folders-rise" style={{ "--i": i + 1 } as React.CSSProperties}>
              <ItemCard item={item} variant="row" />
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
