// ── /api/guestbook ────────────────────────────────────────────────────────────
// POST GuestInput (+ "website", a honeypot real people never fill) → 201, saved as pending
//
// Nothing a visitor sends is shown on the site: every note waits in the private
// /feedback/guestbook inbox until Ashmik approves it. Rate limited per hashed IP.
// Notes from Ashmik's own browser (lib/owner.ts) are saved as tests.

import { addNote } from "@/lib/guestbook/store";
import { GB_LIMITS, STROKE_RE, isRelation, normaliseLinkedIn, type GuestInput } from "@/lib/guestbook/shared";
import { isOwner } from "@/lib/owner";
import { allow, ipHash, tooMany } from "@/lib/curiosity/guard";

export const dynamic = "force-dynamic";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  // Bots fill every field; pretend it worked
  if (typeof body.website === "string" && body.website) return new Response(null, { status: 201 });
  if (!(await allow("guestbook", ipHash(req.headers), 3, 60 * 60))) return tooMany();

  const strokes = Array.isArray(body.signature) ? body.signature : [];
  const signature = strokes
    .filter((s): s is string => typeof s === "string" && s.length <= GB_LIMITS.strokeChars && STROKE_RE.test(s))
    .slice(0, GB_LIMITS.strokes);

  const input: GuestInput = {
    name: clean(body.name, GB_LIMITS.name),
    role: clean(body.role, GB_LIMITS.role),
    relation: isRelation(body.relation) ? body.relation : "",
    text: clean(body.text, GB_LIMITS.text),
    link: normaliseLinkedIn(clean(body.link, GB_LIMITS.link)),
    signature,
  };
  if (!input.name || input.text.length < 10) return new Response(null, { status: 400 });

  try {
    await addNote(input, { test: await isOwner() });
    return new Response(null, { status: 201 });
  } catch (err) {
    console.error("[guestbook] store failed", err);
    return new Response(null, { status: 503 });
  }
}
