"use client";

// ── Folder art ────────────────────────────────────────────────────────────────
// One folder in the footer badges' soft-touch matte material, drawn in layers so each can move on its own:
//
//   shadow  a soft pool on the table. It stays put when the folder lifts and grows
//           fainter, so the folder reads as rising off the page.
//   body    everything that lifts:
//     back    the back panel and its tab, in the folder's tone.
//     sheets  two sheets of paper inside. The front one carries a stamp of what's in the
//             folder (a game controller, an app window, an article), seen when the sheets slide out.
//     cover   the same material as the social badges: light from the top left, a fine
//             grain, a lit top rim and a pressed bevel. A die-cut vinyl sticker, its corner peeling, carries the name.
//
// Portrait on tablets and up (the sheets slide out to the right); landscape on phones,
// where the papers stick out of the top. Styles: `.folders` in globals.css.

import { AppWindow, Article, GameController } from "@phosphor-icons/react";
import ChevronIcon from "@/components/icons/ChevronIcon";
import type { Folder, FolderGlyph } from "@/content/folders";

const GLYPHS: Record<FolderGlyph, typeof Article> = { controller: GameController, app: AppWindow, article: Article };

export const countLabel = (f: Folder) => `${f.items.length} ${f.items.length === 1 ? f.noun.replace(/s$/, "") : f.noun}`;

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
          {label && (
            <>
              <span className="folder-label">
                <span className="folder-sticker">
                  <span className="folder-print">
                    <span className="folder-name">{folder.name}</span>
                    <span className="folder-count">{countLabel(folder)}</span>
                  </span>
                </span>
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
