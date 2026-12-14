"use client";

// ── Folders ───────────────────────────────────────────────────────────────────
// Three glossy plastic folders on the home page (board games, products, articles), after
// the folder motion in Ari's new tab page (x.com/acanthari, Dec 2026), made our own.
// Content: content/folders. Art: FolderArt. Motion helpers: motion.ts.
//
// Tablets and up (side by side, portrait):
//   Hover    the folder lifts off its shadow, the cover swings a little on its left edge,
//            the sheets flick out to the right and a glint follows the pointer.
//   Open     a click swings the cover wide, the first three items slide out from under it
//            one after another, and the folders after it glide over to make room (FLIP).
//            Clicking it again tucks the items back in.
//   All      when a folder holds more than three, "All" shows its own view: the folder
//            shrinks into the header and every item rises in. "All folders" goes back,
//            with the folder still open, as you left it.
// Phones (stacked, landscape):
//   Tap      the papers lift out of the top and a bottom sheet slides up with everything
//            in the folder (FolderSheet). When it goes, the papers settle back.
//
// Everything that moves is transform or opacity, on spring curves, and every transition
// can be interrupted midway. Escape closes. Reduced motion: everything switches instantly.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import ChevronIcon from "@/components/icons/ChevronIcon";
import { folders } from "@/content/folders";
import FolderArt, { countLabel, useGlint } from "./FolderArt";
import FolderSheet from "./FolderSheet";
import ItemCard from "./ItemCard";
import { glide, isPhone, measure, morph, reducedMotion, type Rects } from "./motion";

const PREVIEW = 3;
// How long the items take to tuck back in before the folder closes
const TUCK_MS = 260;
// On phones: how long the papers lift before the sheet comes up
const LIFT_MS = 140;

export default function Folders() {
  const [open, setOpen] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [lifted, setLifted] = useState<string | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);

  const shelfRef = useRef<HTMLUListElement>(null);
  const miniRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const firstRects = useRef<Rects | null>(null);
  const morphFrom = useRef<{ id: string; rect: DOMRect; to: "view" | "shelf" } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const glint = useGlint();

  // After a layout change, glide the folders from where they were
  useLayoutEffect(() => {
    if (firstRects.current) {
      glide(shelfRef.current, firstRects.current);
      firstRects.current = null;
    }
    const m = morphFrom.current;
    if (m) {
      morphFrom.current = null;
      if (m.to === "view") {
        morph(miniRef.current, m.rect);
        backRef.current?.focus({ preventScroll: true });
      } else {
        const btn = shelfRef.current?.querySelector<HTMLElement>(`[data-folder="${m.id}"]`);
        morph(btn ?? null, m.rect);
        btn?.focus({ preventScroll: true });
      }
    }
  }, [open, view]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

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

  const showAll = useCallback((id: string) => {
    const btn = shelfRef.current?.querySelector<HTMLElement>(`[data-folder="${id}"]`);
    if (btn) morphFrom.current = { id, rect: btn.getBoundingClientRect(), to: "view" };
    setView(id);
  }, []);

  const backToShelf = useCallback(() => {
    if (!view) return;
    const r = miniRef.current?.getBoundingClientRect();
    if (r) morphFrom.current = { id: view, rect: r, to: "shelf" };
    setView(null);
  }, [view]);

  // Escape: out of the folder's view first, then close the open folder (the sheet has its own)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || sheet) return;
      if (view) backToShelf();
      else if (open && !leaving) toggle(open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, open, leaving, sheet, backToShelf, toggle]);

  const viewed = folders.find((f) => f.id === view);
  const sheetFolder = folders.find((f) => f.id === sheet);

  // ── A folder's own view (tablets and up) ──
  if (viewed) {
    return (
      <div className="folders folders-view" data-tone={viewed.tone}>
        <button ref={backRef} type="button" onClick={backToShelf} className="folders-back" data-sound-click="page">
          <ChevronIcon dir="left" size={16} />
          All folders
        </button>
        <div className="mt-6 flex items-center gap-5">
          <div ref={miniRef} className="folder folder--mini" data-tone={viewed.tone} aria-hidden="true">
            <FolderArt folder={viewed} label={false} />
          </div>
          <div className="folders-rise" style={{ "--i": 0 } as React.CSSProperties}>
            <h3 className="m-0 font-heading text-[28px] font-normal leading-[32px] tracking-[-1px] text-heading md:text-[32px] md:leading-[36px]">
              {viewed.name}
            </h3>
            <p className="m-0 mt-1 font-body text-[14px] leading-[20px] text-muted">{countLabel(viewed)}</p>
          </div>
        </div>
        <ul className="m-0 mt-8 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {viewed.items.map((item, i) => (
            <li key={item.title} className="folders-rise" style={{ "--i": i + 1 } as React.CSSProperties}>
              <ItemCard item={item} variant="wide" />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // ── The shelf: three folders, one maybe open ──
  return (
    <>
      <ul ref={shelfRef} className="folders folders-shelf m-0 list-none p-0">
        {folders.map((f) => {
          const isOpen = open === f.id;
          const shown = f.items.slice(0, PREVIEW);
          const more = f.items.length > PREVIEW;
          const n = shown.length + (more ? 1 : 0);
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
                {...glint}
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
                  {shown.map((item, i) => (
                    <ItemCard key={item.title} item={item} className="folder-strip-item" style={{ "--i": i } as React.CSSProperties} />
                  ))}
                  {more && (
                    <button
                      type="button"
                      onClick={() => showAll(f.id)}
                      className="folder-strip-item folder-all"
                      style={{ "--i": shown.length } as React.CSSProperties}
                      data-sound-click="page"
                      aria-label={`All ${countLabel(f)} in ${f.name}`}
                    >
                      <span className="folder-all-dot">
                        <ChevronIcon dir="right" size={18} />
                      </span>
                      <span className="folder-all-label">All {f.items.length}</span>
                    </button>
                  )}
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
