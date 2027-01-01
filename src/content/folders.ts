// ── Folders ───────────────────────────────────────────────────────────────────
// The two folders in the home page's "Off the clock." section (components/Folders): the
// products Ashmik has made (Utter, Dodo Payments, Bella, and Snakes and Ladders) and his articles.
// A folder holds four items at most; they all come out of the folder when it opens, and all
// of them fit on screen without scrolling (see .folder-strip in globals.css).
//
// The products are placeholders until their details arrive. To fill one in, replace it with
// an item like this:
//
//   {
//     title: "Pocket Planner",
//     summary: "A one-screen trip planner I built over a weekend.",
//     meta: "2026 · iOS",          // optional: the footer line; products leave it out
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
  /** Which part to keep when the card crops it (object-position); the centre by default. */
  position?: string;
  /** What it shows, for screen readers. */
  alt: string;
}

export interface FolderItem {
  title: string;
  /** One or two lines on the card. */
  summary: string;
  /** Small line at the card's foot, e.g. "Sep 2022 · 3 min read". Leave it out (as products
   *  do) and the card has no footer, so its photo or demo gets the room. */
  meta?: string;
  /** Where the card goes. Outside links open in a new tab. */
  href?: string;
  /** Where it opens, shown on the card's foot ("Medium"). */
  source?: string;
  /** A photo or short demo video in the middle of the card. */
  media?: FolderMedia;
  placeholder?: boolean;
  /** Not started yet: the card shows a "Coming soon" rubber stamp instead of a demo. */
  comingSoon?: boolean;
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

export const folders: Folder[] = [
  {
    id: "products",
    name: "Products",
    noun: "products",
    tone: "cobalt",
    glyph: "app",
    // Summaries are placeholders from the demos until the full details arrive
    items: [
      {
        title: "Utter",
        summary: "Free voice typing that lives in your Mac's notch.",
        href: "https://github.com/AshmikRagesh/Utter",
        source: "GitHub",
        media: {
          kind: "video",
          src: "/folders/utter.mp4",
          poster: "/folders/utter.jpg",
          alt: "Utter turning speech into text in Slack, WhatsApp and Claude from the Mac's notch",
        },
      },
      {
        title: "Dodo Payments",
        summary: "A dodo that prints your fees as a receipt.",
        href: "/works/dodo-payments",
        media: {
          kind: "video",
          src: "/folders/dodo-payments.mp4",
          poster: "/folders/dodo-payments.jpg",
          position: "50% 6%",
          alt: "A dodo printing a receipt from its beak, listing each fee and what you keep from a sale",
        },
      },
      {
        title: "Bella",
        summary: "The desk bell that hosts this site and times your visit.",
        href: "/works/bella",
        media: {
          kind: "video",
          src: "/folders/bella.mp4",
          poster: "/folders/bella.jpg",
          alt: "Bella the desk bell ringing, then holding up a board that counts the time spent on the site",
        },
      },
      {
        title: "Snakes and Ladders",
        summary: "The classic board game, on a 3D board.",
        href: "https://snakes-and-ladders-2.vercel.app/",
        source: "Vercel",
        media: {
          kind: "video",
          src: "/folders/snakes-and-ladders.mp4",
          poster: "/folders/snakes-and-ladders.jpg",
          alt: "A game of Snakes and Ladders on a 3D board, from the first roll to the win",
        },
      },
    ],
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
