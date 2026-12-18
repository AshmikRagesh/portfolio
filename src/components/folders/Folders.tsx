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
// settled for a beat (SETTLE_MS, so a fast scroll past doesn't fire it), it peeks the way it
// does on hover, then swings open (PEEK_MS later) and stays open until the visitor closes it. Not on phones,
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
// moving keeps resetting it), then how long it peeks before it swings open
const SETTLE_MS = 300;
const PEEK_MS = 380;
// "Whole folder in view": a hair under 1, since sub-pixel edges never quite reach 1
const IN_VIEW = 0.98;

export default function Folders() {
  const [open, setOpen] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [lifted, setLifted] = useState<string | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const [peek, setPeek] = useState<string | null>(null);

  const shelfRef = useRef<HTMLUListElement>(null);
  const firstRects = useRef<Rects | null>(null);
  const timer = useRef<number | undefined>(undefined);
  // Set once the first folder has opened by itself, or the visitor has clicked a folder
  const autoDone = useRef(false);

  // After a layout change, glide the folders from where they were
  useLayoutEffect(() => {
    if (firstRects.current) {
      glide(shelfRef.current, firstRects.current);
      firstRects.current = null;
    }
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Open the first folder by itself once all of it is on screen: settle, peek, open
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
          const go = () => {
            setPeek(null);
            firstRects.current = measure(shelfRef.current);
            setOpen((cur) => cur ?? folders[0].id);
          };
          if (reducedMotion()) return go();
          setPeek(folders[0].id);
          wait = window.setTimeout(go, PEEK_MS);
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
      <ul ref={shelfRef} className="folders folders-shelf m-0 list-none p-0">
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
                data-peek={peek === f.id ? "" : undefined}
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
