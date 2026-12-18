"use client";

// ── Guestbook: the sheet a note opens in ──────────────────────────────────────
// A page of the guestbook lifted off the desk: centred over a blackcurrant scrim on a
// computer, a bottom sheet on a phone (it slides up from the bottom edge). Escape, the
// scrim or the close button put it back; focus moves in on open and returns to the
// button that opened it. The page behind doesn't scroll while it's open.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function GuestSheet({
  open,
  onClose,
  label,
  children,
  width = "md:max-w-[560px]",
  panelClassName = "",
  behind,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  /** The sheet's width from 768px up */
  width?: string;
  /** Extra classes on the scrolling panel (a drop-shadow here isn't clipped by the scroll) */
  panelClassName?: string;
  /** Drawn behind the panel, outside the scroll, so nothing in it gets clipped (pages of a pad) */
  behind?: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  // Mounted a frame before it shows, so the slide-in has something to start from
  const [shown, setShown] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open) {
      opener.current = document.activeElement as HTMLElement | null;
      setMounted(true);
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(raf);
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), 320);
    opener.current?.focus?.();
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // Keep Tab inside the sheet
      if (e.key === "Tab" && panel.current) {
        const items = (panel.current.parentElement ?? panel.current).querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, textarea, [tabindex='0']");
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [mounted, onClose]);

  useEffect(() => {
    if (shown) panel.current?.focus();
  }, [shown]);

  if (!mounted) return null;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[200] flex items-end justify-center md:items-center md:p-8">
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-[rgba(30,5,37,0.72)] transition-opacity duration-[280ms] motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}
      />
      {/* The sheet and its close button. On a computer the button sits outside the paper,
          off its top-right corner on the scrim; on a phone it's inside the bottom sheet's
          top-right corner, clear of the torn edge */}
      <div
        className={`gb-sheet-in relative w-full motion-reduce:transition-none ${width} ${
          shown ? "translate-y-0 scale-100 opacity-100" : "max-md:translate-y-full md:translate-y-6 md:scale-[0.94] md:opacity-0"
        }`}
      >
        {behind}
        <div
          ref={panel}
          tabIndex={-1}
          data-lenis-prevent
          className={`relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain outline-none max-md:rounded-t-[16px] ${panelClassName}`}
        >
          {children}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-5 z-[2] flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[rgba(50,7,62,0.06)] text-heading transition-colors hover:bg-[rgba(50,7,62,0.12)] md:-right-14 md:top-2 md:bg-white/12 md:text-white md:hover:bg-white/24"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>,
    document.body
  );
}
