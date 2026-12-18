"use client";

// ── Folders ───────────────────────────────────────────────────────────────────
// Two matte folders on the home page (products, articles), after
// the folder motion in Ari's new tab page (x.com/acanthari, Dec 2026), made our own.
// Content: content/folders. Art: FolderArt. Motion helpers: motion.ts.
//
// Tablets and up (side by side, portrait):
//   Hover    the folder lifts off its shadow, the cover swings a little on its left edge
//            and the sheets slide out to the right.
//   Open     a click swings the cover wide, its items (three at most) slide out from under
//            it one after another, and the folders after it glide over to make room (FLIP).
//            Each item links straight to it; clicking the folder again tucks them back in.
// Phones (stacked, landscape):
//   Tap      the papers lift out of the top and a bottom sheet slides up with everything
//            in the folder (FolderSheet). When it goes, the papers settle back.
//
// First visit: as soon as the whole first folder (Products) is on screen and the page has
// settled for a beat (SETTLE_MS, so a fast scroll past doesn't fire it), it opens by itself in
// one long, soft motion (the shelf's data-auto slows every part of the open down and eases it
// in, so nothing starts with a jolt) and stays open until the visitor closes it. Its pictures
// are fetched and decoded while the shelf is still coming up the page, so nothing loads mid-motion. Not on phones,
// where opening means a bottom sheet over the page, and never once they've clicked a folder.
//
// Everything that moves is transform or opacity, on one calm ease-out, and every
// transition can be interrupted midway. Escape closes. Reduced motion: everything switches instantly.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { folders } from "@/content/folders";
import FolderArt, { countLabel } from "./FolderArt";
import FolderSheet from "./FolderSheet";
import ItemCard from "./ItemCard";
import { glide, isPhone, measure, reducedMotion, type Rects } from "./motion";

// How long the items take to tuck back in before the folder closes
const TUCK_MS = 260;
// On phones: how long the papers lift before the sheet comes up
const LIFT_MS = 140;
// Auto-open: how long the whole first folder must stay on screen (a scroll that's still
// moving keeps resetting it)
const SETTLE_MS = 300;
// How long the slow, eased auto-open runs before clicks get the normal timing back
const AUTO_MS = 1800;
// "Whole folder in view": a hair under 1, since sub-pixel edges never quite reach 1
const IN_VIEW = 0.98;

export default function Folders() {
  const [open, setOpen] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [lifted, setLifted] = useState<string | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const [auto, setAuto] = useState(false);

  const shelfRef = useRef<HTMLUListElement>(null);
  const firstRects = useRef<Rects | null>(null);
  const timer = useRef<number | undefined>(undefined);
  // Set once the first folder has opened by itself, or the visitor has clicked a folder
  const autoDone = useRef(false);
  // The next layout glide's length: longer for the auto-open
  const glideMs = useRef(640);

  // After a layout change, glide the folders from where they were
  useLayoutEffect(() => {
    if (firstRects.current) {
      glide(shelfRef.current, firstRects.current, glideMs.current);
      firstRects.current = null;
      glideMs.current = 640;
    }
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Fetch and decode the first folder's pictures while the shelf is still coming up the page
  useEffect(() => {
    const shelf = shelfRef.current;
    if (!shelf || isPhone() || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        for (const item of folders[0].items) {
          const src = item.media?.kind === "video" ? item.media.poster : item.media?.src;
          if (!src) continue;
          const img = new Image();
          img.src = src;
          img.decode?.().catch(() => {});
        }
      },
      { rootMargin: "0px 0px 800px 0px" },
    );
    io.observe(shelf);
    return () => io.disconnect();
  }, []);

  // Open the first folder by itself once all of it is on screen and the scroll has settled
  useEffect(() => {
    const first = shelfRef.current?.querySelector<HTMLElement>(`[data-folder="${folders[0].id}"]`);
    if (!first || isPhone() || !("IntersectionObserver" in window)) return;
    let wait: number | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(wait);
        if (autoDone.current) return io.disconnect();
        if (entry.intersectionRatio < IN_VIEW) return;
        wait = window.setTimeout(() => {
          if (autoDone.current || isPhone()) return;
          autoDone.current = true;
          io.disconnect();
          const slow = !reducedMotion();
          if (slow) setAuto(true);
          firstRects.current = measure(shelfRef.current);
          glideMs.current = slow ? 1200 : 640;
          setOpen((cur) => cur ?? folders[0].id);
          if (slow) wait = window.setTimeout(() => setAuto(false), AUTO_MS);
        }, SETTLE_MS);
      },
      { threshold: [0, 0.5, IN_VIEW, 1] },
    );
    io.observe(first);
    return () => {
      window.clearTimeout(wait);
      io.disconnect();
    };
  }, []);

  const openFolder = useCallback((id: string | null) => {
    firstRects.current = measure(shelfRef.current);
    setOpen(id);
  }, []);

  // Tuck the open folder's items back in, then close it (and open `next`, if any)
  const toggle = useCallback(
    (id: string) => {
      window.clearTimeout(timer.current);
      if (!open) return openFolder(id);
      const next = open === id ? null : id;
      if (reducedMotion()) return openFolder(next);
      setLeaving(open);
      timer.current = window.setTimeout(() => {
        setLeaving(null);
        openFolder(next);
      }, TUCK_MS);
    },
    [open, openFolder],
  );

  const onFolder = useCallback(
    (id: string) => {
      autoDone.current = true;
      setAuto(false);
      if (!isPhone()) return toggle(id);
      // Phones: lift the papers, then bring the sheet up
      window.clearTimeout(timer.current);
      setLifted(id);
      timer.current = window.setTimeout(() => setSheet(id), reducedMotion() ? 0 : LIFT_MS);
    },
    [toggle],
  );

  const sheetClosed = useCallback(() => {
    const id = sheet;
    setSheet(null);
    setLifted(null);
    if (id) shelfRef.current?.querySelector<HTMLElement>(`[data-folder="${id}"]`)?.focus({ preventScroll: true });
  }, [sheet]);

  // Escape closes the open folder (the sheet has its own)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || sheet) return;
      if (open && !leaving) toggle(open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, leaving, sheet, toggle]);

  const sheetFolder = folders.find((f) => f.id === sheet);

  return (
    <>
      <ul ref={shelfRef} data-auto={auto ? "" : undefined} className="folders folders-shelf m-0 list-none p-0">
        {folders.map((f) => {
          const isOpen = open === f.id;
          const n = f.items.length;
          return (
            <li key={f.id} data-flip={f.id} className="folder-slot" data-open={isOpen ? "" : undefined}>
              <button
                type="button"
                data-folder={f.id}
                data-tone={f.tone}
                data-open={isOpen && leaving !== f.id ? "" : undefined}
                data-lifted={lifted === f.id ? "" : undefined}
                aria-expanded={isOpen || sheet === f.id}
                aria-controls={`folder-${f.id}`}
                aria-label={`${f.name}, ${countLabel(f)}`}
                onClick={() => onFolder(f.id)}
                className="folder"
                data-sound-click="toggle"
              >
                <FolderArt folder={f} />
              </button>
              {isOpen && (
                <div
                  id={`folder-${f.id}`}
                  className="folder-strip"
                  data-leaving={leaving === f.id ? "" : undefined}
                  style={{ "--n": n } as React.CSSProperties}
                >
                  {f.items.map((item, i) => (
                    <ItemCard key={item.title} item={item} className="folder-strip-item" style={{ "--i": i } as React.CSSProperties} />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {sheetFolder && <FolderSheet folder={sheetFolder} onClosed={sheetClosed} />}
    </>
  );
}
