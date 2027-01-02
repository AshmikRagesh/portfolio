// ── Guestbook: shared shapes, limits and the hand-picked notes ────────────────
// Used by the home page guestbook (server + client), /api/guestbook and the
// private /feedback/guestbook inbox. Nothing here touches storage.

export const GUESTBOOK_PATH = "/api/guestbook";

export const GB_LIMITS = {
  text: 280,
  name: 40,
  role: 60,
  link: 140,
  /** Drawn signature: at most this many strokes, each at most this many characters */
  strokes: 16,
  strokeChars: 2400,
} as const;

/** How many notes sit in the big notepad row */
export const FEATURED_MAX = 3;

export const RELATIONS = {
  colleague: "Colleague",
  manager: "Manager",
  report: "Reported to Ashmik",
  client: "Client",
  mentor: "Mentor",
  other: "Other",
} as const;
export type GuestRelation = keyof typeof RELATIONS;
export const isRelation = (v: unknown): v is GuestRelation => typeof v === "string" && v in RELATIONS;

/** pending → waits in the inbox, never shown; approved → shown as a slip (or featured) */
export type GuestStatus = "pending" | "approved";

export interface GuestNote {
  id: string;
  name: string;
  /** e.g. "Software Engineer, Travelopia" */
  role: string;
  relation: GuestRelation | "";
  text: string;
  /** Optional LinkedIn profile URL, or "" */
  link: string;
  /** SVG path strokes in a 168×72 box */
  signature: string[];
  createdAt: number;
  status: GuestStatus;
  /** Written from a browser marked as Ashmik's (owner switch on /stats) */
  test: boolean;
  /** A hand-picked note that lives in code (below), not in storage */
  house?: boolean;
}

/** What the browser sends. The server adds id, createdAt, status and test. */
export type GuestInput = Pick<GuestNote, "name" | "role" | "relation" | "text" | "link" | "signature">;

/** The parts of a note the home page shows */
export type PublicNote = Pick<GuestNote, "id" | "name" | "role" | "text" | "link" | "signature">;

export const ID_RE = /^([0-9a-f-]{36}|house-[a-z]{2,20})$/;
export const LINKEDIN_RE = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]{2,100}\/?$/;
/** A drawn stroke: absolute moves and lines only, numbers to one decimal */
export const STROKE_RE = /^M-?\d{1,3}(\.\d)? -?\d{1,3}(\.\d)?( L-?\d{1,3}(\.\d)? -?\d{1,3}(\.\d)?)*$/;

/** Accepts "linkedin.com/in/x", "www.linkedin.com/in/x/" etc. and returns the https form, or "" */
export function normaliseLinkedIn(raw: string) {
  const v = raw.trim();
  if (!v) return "";
  const withScheme = /^https?:\/\//i.test(v) ? v.replace(/^http:/i, "https:") : `https://${v}`;
  const url = withScheme.replace(/^https:\/\/www\./i, "https://www.").split(/[?#]/)[0];
  return LINKEDIN_RE.test(url) ? url : "";
}

// ── Hand-picked notes ─────────────────────────────────────────────────────────
// They live here, not in storage, so a fresh database still has a guestbook. They're
// featured until the inbox picks other notes for the big row; then they show as slips.
// Each keeps the point its writer made on Ashmik's earlier portfolio, reworded by Ashmik.
// TODO: get each writer's okay on the new wording.
// The signature strokes are drawn to read as each name, not their real signatures.
export const HOUSE_NOTES: GuestNote[] = [
  {
    id: "house-sneha",
    text: "I've worked with Ashmik on several projects now, and each time the designs came back better than I'd pictured. He's a pleasure to work with.",
    name: "Sneha PK",
    role: "Senior Visual Designer, Meesho",
    relation: "colleague",
    link: "",
    signature: [
      "M40 16C36 11 26 11 21 17C16 25 30 30 34 36C38 44 31 54 21 54C15 54 12 50 14 46",
      "M36 54C38 48 40 44 43 45C46 46 45 52 47 54C50 52 56 48 56 44C56 41 51 41 50 46C49 52 54 55 60 52C64 44 68 30 70 18C70 14 66 15 66 22C66 32 66 46 67 54C69 48 72 44 75 45C78 46 77 52 80 54C82 50 84 46 88 45C92 44 92 52 89 54C86 55 84 51 88 48C90 47 92 51 96 54C99 54 102 52 105 49",
      "M110 56C112 42 114 28 116 15C126 10 136 15 134 24C132 32 122 36 114 35",
      "M143 14C142 28 140 42 138 56",
      "M162 14C156 24 149 31 141 36C147 42 154 50 165 53",
    ],
    createdAt: 0,
    status: "approved",
    test: false,
    house: true,
  },
  {
    id: "house-meera",
    text: "The first thing you notice is how good Ashmik's designs look. Then you use them, and you can tell he was thinking about you the whole time.",
    name: "Meera",
    role: "Graphic Designer, Flipkart",
    relation: "colleague",
    link: "",
    signature: [
      "M10 54C12 40 14 26 16 14C20 26 23 36 26 44C30 34 34 22 38 14C38 28 38 42 40 54C46 52 52 48 52 44C52 41 47 41 46 46C45 52 50 55 56 52C62 52 68 48 68 44C68 41 63 41 62 46C61 52 66 55 72 52C75 49 77 46 78 43C79 46 82 46 85 45C83 48 83 54 87 54C89 50 91 46 95 45C99 44 99 52 96 54C93 55 91 51 95 48C97 47 99 51 103 54C119 50 136 45 152 36",
      "M12 64C50 60 100 60 158 50",
    ],
    createdAt: 0,
    status: "approved",
    test: false,
    house: true,
  },
  {
    id: "house-akshay",
    text: "I'm a banker, not a designer, but I know good work when I see it. Ashmik's has impressed me every single time, and he's great to work with.",
    name: "Akshay",
    role: "Investment Banker, Goldman Sachs",
    relation: "colleague",
    link: "",
    signature: [
      "M10 56C16 42 22 26 30 12C31 24 33 40 36 54C30 44 22 40 16 42C24 40 34 42 42 46C46 38 49 26 50 18C50 14 46 15 46 22C46 32 46 46 47 54C49 48 52 43 56 43C59 44 57 49 49 50C54 50 57 54 61 54C65 50 68 46 70 42C71 46 75 51 71 54C68 56 65 54 66 52C72 54 76 50 78 46C82 38 84 28 85 18C85 14 81 15 81 22C81 32 81 46 82 54C84 48 87 44 90 45C93 46 92 52 95 54C97 50 99 46 103 45C107 44 107 52 104 54C101 55 99 51 103 48C105 47 107 51 110 54C113 51 114 47 115 44C115 50 117 54 121 53C124 51 126 47 127 44C127 54 126 66 120 68C114 69 116 60 126 55C138 51 148 45 158 36",
    ],
    createdAt: 0,
    status: "approved",
    test: false,
    house: true,
  },
];

export const toPublic = ({ id, name, role, text, link, signature }: GuestNote): PublicNote => ({ id, name, role, text, link, signature });
