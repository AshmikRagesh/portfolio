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
// Amlan's quote is the recommendation as written, with the pronouns corrected to he/him.
// TODO: Muzammil's (rewritten 16 Dec 2026) and Anish's (shortened 17 Nov 2026) are drafts;
// confirm both with them before publishing. Their signature strokes are drawn to read as
// each name, scribbles, not their real signatures.
export const HOUSE_NOTES: GuestNote[] = [
  {
    id: "house-amlan",
    text: "His ability to take full ownership, navigate tough situations, and apply his solid design-system expertise makes him stand out. He leads with clarity, confidence, and accountability.",
    name: "Amlan Mukherjee",
    role: "Ex-Design Manager, Travelopia",
    relation: "manager",
    link: "",
    signature: [
      "M10 56C16 42 22 26 30 12C31 24 33 40 36 54C30 44 22 40 16 42C24 40 34 42 42 46C44 42 46 40 48 42C49 46 48 52 48 54C50 46 53 41 56 42C58 44 57 50 58 54C62 44 68 28 70 18C71 14 67 14 66 22C65 32 66 46 70 54C72 50 72 46 76 44C80 43 81 50 78 53C76 55 73 52 76 48C78 46 80 50 82 54C84 48 86 44 89 44C92 44 91 50 94 54",
      "M104 54C106 40 108 26 110 14C113 26 116 36 118 42C122 32 126 22 130 14C130 28 130 42 132 54C134 48 135 44 137 46C138 50 139 54 142 52C144 50 145 46 146 44C146 48 147 52 150 54C154 46 156 34 158 24",
      "M12 64C50 60 100 60 160 50",
    ],
    createdAt: 0,
    status: "approved",
    test: false,
    house: true,
  },
  {
    id: "house-muzammil",
    text: "Ashmik designs with the components we already have and builds the flow himself, so his handoff is close to finished code. We spend our time shipping it, not decoding it.",
    name: "Muzammil Osman",
    role: "Software Engineer, Travelopia",
    relation: "colleague",
    link: "",
    signature: [
      "M10 54C12 40 14 26 16 14C20 26 23 36 26 44C30 34 34 22 38 14C38 28 38 42 40 54C42 48 44 44 46 44C46 48 46 52 49 54C52 52 54 48 55 44C55 48 56 52 59 54C62 50 64 46 68 44C66 44 64 44 62 45C66 47 69 50 66 54C64 56 62 55 63 53C66 52 68 50 72 46C70 44 67 49 69 53C71 55 75 50 76 45C76 49 77 52 80 54C81 50 83 46 85 44C87 46 86 50 87 54C88 49 90 45 92 44C94 46 93 50 94 54C95 49 97 45 99 44C101 46 100 50 102 54C103 49 105 45 107 44C109 46 108 50 109 54C110 49 112 45 114 44C116 46 115 50 117 54C119 50 120 47 121 44C121 48 121 52 124 54C126 50 128 47 129 44C129 48 129 52 132 54C136 46 139 32 141 20C142 14 138 14 137 22C136 32 137 46 140 54C146 52 152 48 158 44",
      "M120.5 37l1.2 0.6",
      "M128.5 37l1.2 0.6",
      "M12 64C50 60 100 60 158 50",
    ],
    createdAt: 0,
    status: "approved",
    test: false,
    house: true,
  },
  {
    id: "house-anish",
    text: "Ashmik turns a rough brief into a flow the team can actually build, and every design decision comes with a reason.",
    name: "Anish",
    role: "Product Manager, Enchanting Travels",
    relation: "colleague",
    link: "",
    signature: [
      "M10 56C16 42 22 26 30 12C31 24 33 40 36 54C30 44 22 40 16 42C24 40 34 42 42 46C44 42 46 40 48 42C50 45 49 52 50 54C52 50 54 46 56 45C56 49 56 52 59 54C61 52 63 49 65 46C69 48 69 52 65 54C63 55 61 54 62 52C66 54 70 50 72 42C74 32 76 24 78 18C78 14 74 15 74 22C74 32 74 46 75 54C77 48 80 44 83 45C86 46 85 52 88 54C100 52 116 46 130 40",
      "M56 36l1.2 0.6",
      "M12 64C50 60 100 60 158 50",
    ],
    createdAt: 0,
    status: "approved",
    test: false,
    house: true,
  },
];

export const toPublic = ({ id, name, role, text, link, signature }: GuestNote): PublicNote => ({ id, name, role, text, link, signature });
