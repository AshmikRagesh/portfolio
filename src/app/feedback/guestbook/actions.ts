"use server";

// ── /feedback/guestbook actions ───────────────────────────────────────────────
// Every change checks the same access as the feedback board, then refreshes the inbox
// and the home page guestbook (its cache tag), so an approved note shows straight away.

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { hasAccess } from "../actions";
import { GUESTBOOK_TAG, deleteNote, editNote, getFeaturedIds, setFeatured, setNoteStatus } from "@/lib/guestbook/store";
import { FEATURED_MAX, GB_LIMITS, ID_RE, normaliseLinkedIn } from "@/lib/guestbook/shared";

const VISITOR_RE = /^[0-9a-f-]{36}$/;

async function guard(form: FormData) {
  if (!(await hasAccess())) redirect("/feedback/guestbook");
  return String(form.get("id") ?? "");
}

function refresh() {
  revalidateTag(GUESTBOOK_TAG);
  revalidatePath("/feedback/guestbook");
  revalidatePath("/");
}

export async function approve(form: FormData) {
  const id = await guard(form);
  if (!VISITOR_RE.test(id)) return;
  await setNoteStatus(id, "approved");
  refresh();
}

/** Back to pending: off the site (and out of the big row) until approved again */
export async function unapprove(form: FormData) {
  const id = await guard(form);
  if (!VISITOR_RE.test(id)) return;
  await setNoteStatus(id, "pending");
  refresh();
}

/** Into the big row, at the end. When it's full, `swap` names the note it replaces. */
export async function feature(form: FormData) {
  const id = await guard(form);
  if (!ID_RE.test(id)) return;
  const swap = String(form.get("swap") ?? "");
  let ids = (await getFeaturedIds()).filter((f) => f !== id);
  if (ids.length >= FEATURED_MAX) {
    if (!ids.includes(swap)) return;
    ids = ids.map((f) => (f === swap ? id : f));
  } else {
    ids = [...ids, id];
  }
  await setFeatured(ids);
  refresh();
}

export async function unfeature(form: FormData) {
  const id = await guard(form);
  await setFeatured((await getFeaturedIds()).filter((f) => f !== id));
  refresh();
}

/** Fixing a typo: the words and the citation, never the signature */
export async function edit(form: FormData) {
  const id = await guard(form);
  if (!VISITOR_RE.test(id)) return;
  const get = (k: string, max: number) => String(form.get(k) ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const text = get("text", GB_LIMITS.text);
  const name = get("name", GB_LIMITS.name);
  if (!text || !name) return;
  await editNote(id, { text, name, role: get("role", GB_LIMITS.role), link: normaliseLinkedIn(get("link", GB_LIMITS.link)) });
  refresh();
}

export async function remove(form: FormData) {
  const id = await guard(form);
  if (!VISITOR_RE.test(id)) return;
  await deleteNote(id);
  refresh();
}
