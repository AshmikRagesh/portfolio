"use client";

// ── Folder art ────────────────────────────────────────────────────────────────
// One glossy plastic folder, drawn in layers so each can move on its own:
//
//   shadow  a soft pool on the table. It stays put when the folder lifts and grows
//           fainter, so the folder reads as rising off the page.
//   body    everything that lifts:
//     back    the back panel and its tab, in the folder's tone.
//     sheets  two sheets of paper inside. The front one carries a stamp of what's in the
//             folder (a die, a cube, an article), seen when the sheets slide out.
//     cover   tinted, see-through acrylic: the paper inside shows through it, blurred. A
//             fixed shine across the top left, a rim of light round the edge, and on a
//             mouse a soft glint that follows the pointer. A paper label is stuck on it.
//
// Portrait on tablets and up (the sheets slide out to the right); landscape on phones,
// where the papers stick out of the top. Styles: `.folders` in globals.css.

import { useCallback, useRef } from "react";
import { Article, Cube, DiceFive } from "@phosphor-icons/react";
import ChevronIcon from "@/components/icons/ChevronIcon";
import type { Folder, FolderGlyph } from "@/content/folders";

const GLYPHS: Record<FolderGlyph, typeof DiceFive> = { dice: DiceFive, cube: Cube, article: Article };

export const countLabel = (f: Folder) => `${f.items.length} ${f.items.length === 1 ? f.noun.replace(/s$/, "") : f.noun}`;

/** Moves the cover's glint under the pointer. Spread onto the folder's button. */
export function useGlint() {
  const frame = useRef(0);
  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const host = e.currentTarget;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const glint = host.querySelector<HTMLElement>(".folder-glint");
      if (!glint) return;
      const r = host.getBoundingClientRect();
      glint.style.transform = `translate3d(${clientX - r.left}px, ${clientY - r.top}px, 0)`;
    });
  }, []);
  return { onPointerMove };
}

export default function FolderArt({ folder, label = true }: { folder: Folder; label?: boolean }) {
  const Glyph = GLYPHS[folder.glyph];
  return (
    <>
      <span className="folder-shadow" aria-hidden="true" />
      <span className="folder-body">
        <span className="folder-back" aria-hidden="true" />
        <span className="folder-sheet folder-sheet--2" aria-hidden="true">
          <i /><i /><i />
        </span>
        <span className="folder-sheet folder-sheet--1" aria-hidden="true">
          <Glyph className="folder-glyph" weight="duotone" />
          <i /><i /><i />
        </span>
        <span className="folder-cover">
          <span className="folder-gloss" aria-hidden="true" />
          <span className="folder-glint" aria-hidden="true" />
          {label && (
            <>
              <span className="folder-label">
                <span className="folder-name">{folder.name}</span>
                <span className="folder-count">{countLabel(folder)}</span>
              </span>
              <span className="folder-go" aria-hidden="true">
                <ChevronIcon dir="up" size={16} />
              </span>
            </>
          )}
        </span>
      </span>
    </>
  );
}
