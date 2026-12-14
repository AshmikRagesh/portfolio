// ── Folders ───────────────────────────────────────────────────────────────────
// The three folders in the home page's notes section (components/Folders): board games,
// the products Ashmik has made, and his articles. Each folder holds a few items; the first
// three come out of the folder when it opens, and "All" shows the rest on the folder's own
// view.
//
// Board games and products are placeholders until the real items are added. For each one,
// set its real `title`, `summary`, `meta` and, if it lives somewhere, `href`. Items marked
// `placeholder` render without a link.

import { notes } from "@/content/notes";

export type FolderTone = "manila" | "grape" | "blackcurrant";
/** The stamp on the front sheet, seen when the sheets slide out. */
export type FolderGlyph = "dice" | "cube" | "article";

export interface FolderItem {
  title: string;
  /** One or two lines on the card. */
  summary: string;
  /** Small line at the card's foot, e.g. "Sep 2022 · 3 min read". */
  meta: string;
  /** Where the card goes. Outside links open in a new tab. */
  href?: string;
  /** Where it opens, shown on the card's foot ("Medium"). */
  source?: string;
  placeholder?: boolean;
}

export interface Folder {
  id: string;
  name: string;
  /** Word for its items: "games", "products", "articles". */
  noun: string;
  tone: FolderTone;
  glyph: FolderGlyph;
  items: FolderItem[];
}

const placeholders = (noun: string, count: number): FolderItem[] =>
  Array.from({ length: count }, (_, i) => ({
    title: `${noun} ${String(i + 1).padStart(2, "0")}`,
    summary: "Details coming soon.",
    meta: "2026",
    placeholder: true,
  }));

export const folders: Folder[] = [
  {
    id: "board-games",
    name: "Board games",
    noun: "games",
    tone: "grape",
    glyph: "dice",
    items: placeholders("Board game", 4),
  },
  {
    id: "products",
    name: "Products",
    noun: "products",
    tone: "blackcurrant",
    glyph: "cube",
    items: placeholders("Product", 5),
  },
  {
    id: "articles",
    name: "Articles",
    noun: "articles",
    tone: "manila",
    glyph: "article",
    items: notes.map((n) => ({
      title: n.title,
      summary: n.summary,
      meta: `${n.date} · ${n.readTime}`,
      href: n.href,
      source: "Medium",
    })),
  },
];
