// ── Folders ───────────────────────────────────────────────────────────────────
// The three folders in the home page's notes section (components/Folders): games,
// the products Ashmik has made, and his articles. Each folder holds two items for now (three at most);
// they all come out of the folder when it opens.
//
// Games and products are placeholders until the real items are added. To add one, replace
// a placeholder with an item like this:
//
//   {
//     title: "Pocket Planner",
//     summary: "A one-screen trip planner I built over a weekend.",
//     meta: "2026 · iOS",
//     href: "https://…",          // optional: where the card goes (opens in a new tab)
//     source: "App Store",        // optional: shown on the card's foot
//     media: {                    // optional: a photo or a short demo video
//       kind: "video",            // or "image"
//       src: "/folders/pocket-planner.mp4",
//       poster: "/folders/pocket-planner.jpg", // first frame; shown before it plays
//       alt: "Adding a stop to a trip in Pocket Planner",
//     },
//   },
//
// Put the files in public/folders/. Media is cropped to fit the card (about 4:3), so export at
// 1200×900 or similar and keep the important part in the middle; videos play muted on a loop,
// so keep them short (5–10 s) and small (under ~2 MB, H.264 .mp4). Items marked `placeholder` render without a link, with an empty
// "Demo coming soon" frame.

import { notes } from "@/content/notes";

export type FolderTone = "terracotta" | "cobalt" | "olive";
/** The stamp on the front sheet, seen when the sheets slide out. */
export type FolderGlyph = "controller" | "app" | "article";

export interface FolderMedia {
  kind: "image" | "video";
  /** Path under public/, e.g. "/folders/my-game.mp4". */
  src: string;
  /** For videos: the still shown before (and instead of, with reduced motion) playing. */
  poster?: string;
  /** What it shows, for screen readers. */
  alt: string;
}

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
  /** A photo or short demo video at the top of the card. */
  media?: FolderMedia;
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
    id: "games",
    name: "Games",
    noun: "games",
    tone: "terracotta",
    glyph: "controller",
    items: placeholders("Game", 2),
  },
  {
    id: "products",
    name: "Products",
    noun: "products",
    tone: "cobalt",
    glyph: "app",
    items: placeholders("Product", 2),
  },
  {
    id: "articles",
    name: "Articles",
    noun: "articles",
    tone: "olive",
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
