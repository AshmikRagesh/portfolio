"use client";

// ── Folders ───────────────────────────────────────────────────────────────────
// Three paper folders on the home page (board games, products, articles), after the
// folder motion in Ari's new tab page (x.com/acanthari, Dec 2026). Content: content/folders.
//
//   Rest     each folder is a back panel with a tab, two sheets inside and a frosted cover.
//            A sliver of the first sheet shows past the cover's edge.
//   Hover    the cover swings a little on its left edge and the sheets slide out to the
//            right, so you can tell what's inside before you open it. Mouse and trackpad only.
//   Open     a click swings the cover wide, the first three items slide out from under it
//            one after another, and the folders after it glide over to make room (FLIP).
//            Clicking it again tucks the items back in.
//   All      when a folder holds more than three, "All" shows its own view: the folder
//            shrinks into the header and every item rises in. "All folders" goes back, with
//            the folder still open, as you left it.
//
// Only transform and opacity animate, so it stays on the compositor. Escape closes.
// Reduced motion: everything switches instantly. Styles: `.folders` in globals.css.
// All sizes are multiples of 2/4px.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import ChevronIcon from "@/components/icons/ChevronIcon";
import { folders, type Folder, type FolderItem } from "@/content/folders";

const PREVIEW = 3;
// Ease for things that move a long way (the folders gliding, the folder shrinking)
const GLIDE = "cubic-bezier(0.32, 0.72, 0, 1)";
// How long the items take to tuck back in before the folder closes
const TUCK_MS = 260;

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Rects = Map<string, DOMRect>;

function measure(root: HTMLElement | null): Rects {
  const m: Rects = new Map();
  root?.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => m.set(el.dataset.flip!, el.getBoundingClientRect()));
  return m;
}

// Plays each [data-flip] element from where it was (first) to where it is now
function glide(root: HTMLElement | null, first: Rects) {
  if (!root || reducedMotion()) return;
  root.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => {
    const a = first.get(el.dataset.flip!);
    if (!a) return;
    const b = el.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 560, easing: GLIDE });
  });
}

// Grows or shrinks `el` from the rect `from` into its own place
function morph(el: HTMLElement | null, from: DOMRect | undefined) {
  if (!el || !from || reducedMotion()) return;
  const to = el.getBoundingClientRect();
  if (!to.width || !to.height) return;
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  el.animate(
    [
      { transformOrigin: "0 0", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${sx}, ${sy})` },
      { transformOrigin: "0 0", transform: "none" },
    ],
    { duration: 600, easing: GLIDE },
  );
}

const countLabel = (f: Folder) => `${f.items.length} ${f.items.length === 1 ? f.noun.replace(/s$/, "") : f.noun}`;

// ── The folder itself: back panel + tab, two sheets, frosted cover ────────────
function FolderArt({ folder, label = true }: { folder: Folder; label?: boolean }) {
  return (
    <>
      <span className="folder-back" aria-hidden="true" />
      <span className="folder-sheet folder-sheet--2" aria-hidden="true">
        <i /><i /><i />
      </span>
      <span className="folder-sheet folder-sheet--1" aria-hidden="true">
        <i /><i /><i /><i />
      </span>
      <span className="folder-cover">
        {label && (
          <>
            <span className="folder-name">{folder.name}</span>
            <span className="folder-count">{countLabel(folder)}</span>
          </>
        )}
      </span>
    </>
  );
}

// ── One item card, in the strip or the folder's view ──────────────────────────
function ItemCard({ item, style, className = "" }: { item: FolderItem; style?: React.CSSProperties; className?: string }) {
  const outside = item.href?.startsWith("http");
  const body = (
    <>
      <span className="folder-card-title">{item.title}</span>
      <span className="folder-card-summary">{item.summary}</span>
      <span className="folder-card-foot">
        <span className="folder-card-meta">{item.meta}</span>
        {item.source && (
          <span className="shrink-0" title={`Opens on ${item.source}`}>
            <span className="folder-card-source">{item.source} </span>↗
          </span>
        )}
      </span>
    </>
  );
  if (!item.href || item.placeholder) {
    return (
      <div className={`folder-card ${className}`} style={style} data-placeholder={item.placeholder ? "" : undefined}>
        {body}
      </div>
    );
  }
  return (
    <a
      href={item.href}
      target={outside ? "_blank" : undefined}
      rel={outside ? "noopener noreferrer" : undefined}
      aria-label={outside ? `${item.title}. Opens on ${item.source ?? "another site"} in a new tab.` : undefined}
      className={`folder-card ${className}`}
      style={style}
    >
      {body}
    </a>
  );
}

export default function Folders() {
  const [open, setOpen] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);

  const shelfRef = useRef<HTMLUListElement>(null);
  const miniRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const firstRects = useRef<Rects | null>(null);
  const morphFrom = useRef<{ id: string; rect: DOMRect; to: "view" | "shelf" } | null>(null);
  const tuckTimer = useRef<number | undefined>(undefined);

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

  useEffect(() => () => window.clearTimeout(tuckTimer.current), []);

  const openFolder = useCallback((id: string | null) => {
    firstRects.current = measure(shelfRef.current);
    setOpen(id);
  }, []);

  // Tuck the open folder's items back in, then close it (and open `next`, if any)
  const toggle = useCallback(
    (id: string) => {
      window.clearTimeout(tuckTimer.current);
      if (!open) return openFolder(id);
      const next = open === id ? null : id;
      if (reducedMotion()) return openFolder(next);
      setLeaving(open);
      tuckTimer.current = window.setTimeout(() => {
        setLeaving(null);
        openFolder(next);
      }, TUCK_MS);
    },
    [open, openFolder],
  );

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

  // Escape: out of the folder's view first, then close the open folder
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (view) backToShelf();
      else if (open && !leaving) toggle(open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, open, leaving, backToShelf, toggle]);

  const viewed = folders.find((f) => f.id === view);

  // ── A folder's own view ──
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
              <ItemCard item={item} className="folder-card--wide" />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // ── The shelf: three folders, one maybe open ──
  return (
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
              aria-expanded={isOpen}
              aria-controls={`folder-${f.id}`}
              aria-label={`${f.name}, ${countLabel(f)}`}
              onClick={() => toggle(f.id)}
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
  );
}
