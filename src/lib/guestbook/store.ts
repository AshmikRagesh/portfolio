// ── Guestbook: storage ────────────────────────────────────────────────────────
// Notes visitors leave in the home page guestbook. Same Upstash database as
// Curiosity and Feedback, own keys:
//
//   guestbook:item:<id>    hash, one note (fields of GuestNote; signature as JSON)
//   guestbook:all          sorted set, id → createdAt (ms); the inbox reads this
//   guestbook:featured     JSON list of up to 3 ids for the big notepad row
//
// Every note arrives as "pending" and is never shown until it's approved in the
// /feedback/guestbook inbox. The hand-picked notes (HOUSE_NOTES) live in code; while
// guestbook:featured is unset they fill the big row.
//
// Production writes "guestbook:…", next dev and Vercel previews write
// "dev:guestbook:…" (GUESTBOOK_NS overrides). Without Upstash an in-memory map
// stands in — enough for local testing, per server instance only.

import { randomUUID } from "node:crypto";
import { unstable_cache } from "next/cache";
import { pipeline, storeConfigured } from "@/lib/curiosity/store";
import {
  FEATURED_MAX,
  HOUSE_NOTES,
  ID_RE,
  isRelation,
  toPublic,
  type GuestInput,
  type GuestNote,
  type GuestStatus,
  type PublicNote,
} from "./shared";

export const GB_NS =
  process.env.GUESTBOOK_NS ||
  (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview" ? "guestbook" : "dev:guestbook");

/** Cache tag for the home page's guestbook; the inbox revalidates it on every change */
export const GUESTBOOK_TAG = "guestbook";

const READ_LIMIT = 500;
const DEFAULT_FEATURED = HOUSE_NOTES.slice(0, FEATURED_MAX).map((n) => n.id);

type Memory = { notes: Map<string, GuestNote>; featured: string[] | null };
const memory: Memory = ((globalThis as { __guestbook?: Memory }).__guestbook ??= { notes: new Map(), featured: null });

function parseStrokes(raw: string | undefined) {
  try {
    const v = JSON.parse(raw ?? "[]");
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

function fromHash(flat: string[] | null): GuestNote | null {
  if (!flat || !flat.length) return null;
  const h: Record<string, string> = {};
  for (let i = 0; i < flat.length; i += 2) h[flat[i]] = flat[i + 1];
  return {
    id: h.id,
    name: h.name ?? "",
    role: h.role ?? "",
    relation: isRelation(h.relation) ? h.relation : "",
    text: h.text ?? "",
    link: h.link ?? "",
    signature: parseStrokes(h.signature),
    createdAt: Number(h.createdAt),
    status: h.status === "approved" ? "approved" : "pending",
    test: h.test === "true",
  };
}

const toFields = (note: Partial<GuestNote>) =>
  Object.entries(note).flatMap(([k, v]) => [k, k === "signature" ? JSON.stringify(v) : String(v)]);

async function readNotes(ids: string[]) {
  if (!ids.length) return [];
  const rows: { result: string[] | null }[] = await pipeline(ids.map((id) => ["HGETALL", `${GB_NS}:item:${id}`]));
  return rows.map((r) => fromHash(r.result)).filter((x): x is GuestNote => x !== null);
}

export async function addNote(input: GuestInput, opts: { test?: boolean } = {}): Promise<GuestNote> {
  const note: GuestNote = { ...input, id: randomUUID(), createdAt: Date.now(), status: "pending", test: Boolean(opts.test) };
  if (!storeConfigured) {
    memory.notes.set(note.id, note);
    return note;
  }
  await pipeline([
    ["HSET", `${GB_NS}:item:${note.id}`, ...toFields(note)],
    ["ZADD", `${GB_NS}:all`, note.createdAt, note.id],
  ]);
  return note;
}

/** Every visitor note, newest first — for the inbox. */
export async function listNotes(): Promise<GuestNote[]> {
  if (!storeConfigured) return [...memory.notes.values()].sort((a, b) => b.createdAt - a.createdAt);
  const [{ result: ids }] = await pipeline([["ZRANGE", `${GB_NS}:all`, 0, READ_LIMIT - 1, "REV"]]);
  return readNotes(ids ?? []);
}

async function exists(id: string) {
  if (!storeConfigured) return memory.notes.has(id);
  const [{ result }] = await pipeline([["EXISTS", `${GB_NS}:item:${id}`]]);
  return Boolean(result);
}

export async function setNoteStatus(id: string, status: GuestStatus) {
  if (!(await exists(id))) return;
  if (!storeConfigured) {
    memory.notes.get(id)!.status = status;
  } else {
    await pipeline([["HSET", `${GB_NS}:item:${id}`, "status", status]]);
  }
  // A note sent back to pending can't stay in the big row
  if (status === "pending") await setFeatured((await getFeaturedIds()).filter((f) => f !== id));
}

/** Ashmik fixing a typo: only the words and the citation, never the signature */
export async function editNote(id: string, fields: Pick<GuestNote, "name" | "role" | "text" | "link">) {
  if (!(await exists(id))) return;
  if (!storeConfigured) {
    Object.assign(memory.notes.get(id)!, fields);
    return;
  }
  await pipeline([["HSET", `${GB_NS}:item:${id}`, ...toFields(fields)]]);
}

export async function deleteNote(id: string) {
  await setFeatured((await getFeaturedIds()).filter((f) => f !== id));
  if (!storeConfigured) {
    memory.notes.delete(id);
    return;
  }
  await pipeline([
    ["DEL", `${GB_NS}:item:${id}`],
    ["ZREM", `${GB_NS}:all`, id],
  ]);
}

/** A saved pick can name a hand-picked note that's since left the code. A current one that
 *  isn't already in the row takes its place, so the row never shows a gap. */
function replaceRetired(ids: string[]) {
  const spare = DEFAULT_FEATURED.filter((d) => !ids.includes(d));
  return ids.flatMap((id) => {
    if (!id.startsWith("house-") || HOUSE_NOTES.some((n) => n.id === id)) return [id];
    const next = spare.shift();
    return next ? [next] : [];
  });
}

export async function getFeaturedIds(): Promise<string[]> {
  if (!storeConfigured) return memory.featured ?? DEFAULT_FEATURED;
  const [{ result }] = await pipeline([["GET", `${GB_NS}:featured`]]);
  if (result === null) return DEFAULT_FEATURED;
  try {
    const ids = JSON.parse(result);
    return Array.isArray(ids) ? replaceRetired(ids.filter((i): i is string => typeof i === "string" && ID_RE.test(i))) : DEFAULT_FEATURED;
  } catch {
    return DEFAULT_FEATURED;
  }
}

export async function setFeatured(ids: string[]) {
  const clean = [...new Set(ids.filter((i) => ID_RE.test(i)))].slice(0, FEATURED_MAX);
  if (!storeConfigured) {
    memory.featured = clean;
    return;
  }
  await pipeline([["SET", `${GB_NS}:featured`, JSON.stringify(clean)]]);
}

/**
 * What the home page shows: the big row (featured, in order) and the slips (every other
 * approved note, newest first, then the hand-picked ones). Falls back to the hand-picked
 * notes if storage is down, so the guestbook never disappears.
 */
async function readGuestbook(): Promise<{ featured: PublicNote[]; slips: PublicNote[] }> {
  let visitors: GuestNote[] = [];
  let featuredIds = DEFAULT_FEATURED;
  try {
    [visitors, featuredIds] = await Promise.all([listNotes(), getFeaturedIds()]);
  } catch (err) {
    console.error("[guestbook] read failed", err);
  }
  const approved = [...visitors.filter((n) => n.status === "approved"), ...HOUSE_NOTES];
  const byId = new Map(approved.map((n) => [n.id, n]));
  const featured = featuredIds.map((id) => byId.get(id)).filter((n): n is GuestNote => Boolean(n));
  const taken = new Set(featured.map((n) => n.id));
  const slips = approved.filter((n) => !taken.has(n.id));
  return { featured: featured.map(toPublic), slips: slips.map(toPublic) };
}

/** Cached for the home page; revalidated by tag whenever the inbox changes something. The
 *  hand-picked notes are part of the key, so a release that changes them shows at once. */
export const getGuestbook = unstable_cache(readGuestbook, ["guestbook", JSON.stringify(HOUSE_NOTES.map(toPublic))], { tags: [GUESTBOOK_TAG], revalidate: 3600 });
