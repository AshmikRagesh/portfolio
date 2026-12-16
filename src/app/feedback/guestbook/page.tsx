import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BookOpen, Lock } from "lucide-react";
import { hasAccess, lock } from "../actions";
import { isOwner } from "@/lib/owner";
import { getFeaturedIds, listNotes } from "@/lib/guestbook/store";
import { FEATURED_MAX, HOUSE_NOTES, RELATIONS, type GuestNote } from "@/lib/guestbook/shared";
import { approve, edit, feature, remove, unapprove, unfeature } from "./actions";
import ConfirmButton from "./ConfirmButton";

// ── /feedback/guestbook ───────────────────────────────────────────────────────
// Private inbox for notes left in the home page guestbook. Everything arrives in
// "Waiting for you" and stays off the site until it's approved. Approved notes show as
// slips; Feature moves one into the big row (3 at most, so a fourth swaps one out).
// The hand-picked notes from lib/guestbook/shared.ts are listed too, to feature or not.
// Same access as the feedback board (STATS_KEY cookie, or a browser marked as Ashmik's).

export const metadata: Metadata = { title: "Guestbook inbox", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

const BTN = "inline-flex h-[32px] items-center rounded-md px-3 text-[14px] leading-[20px] transition-colors";
const QUIET = `${BTN} text-muted hover:bg-[#f4f1f6] hover:text-heading`;
const MAIN = `${BTN} bg-midnight font-medium text-white hover:bg-grape`;
const INPUT = "h-[36px] w-full rounded-md border border-line bg-white px-3 text-[14px] leading-[20px] text-heading outline-none focus:border-grape";

function MiniSignature({ strokes }: { strokes: string[] }) {
  if (!strokes.length) return <span className="text-[12px] leading-[16px] text-muted">No signature drawn</span>;
  return (
    <svg viewBox="0 0 168 72" width="112" height="48" aria-label="Signature" role="img" className="shrink-0">
      {strokes.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#1c2f7d" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

function Note({ note, featuredAt, featured }: { note: GuestNote; featuredAt: number; featured: GuestNote[] }) {
  const id = <input type="hidden" name="id" value={note.id} />;
  const full = featured.length >= FEATURED_MAX;
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-[#ebe7ee] bg-white p-5">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-[16px] text-muted">
        <span className="text-[14px] font-medium leading-[20px] text-heading">{note.name}</span>
        {note.role && <span>· {note.role}</span>}
        {note.relation && <span>· {RELATIONS[note.relation]}</span>}
        <span className="ml-auto">{note.house ? "Hand-picked, in code" : DATE.format(note.createdAt)}</span>
        {note.test && <span className="rounded-full bg-[#f4f1f6] px-2 py-[2px] font-medium text-heading">Test</span>}
        {featuredAt >= 0 && (
          <span className="rounded-full bg-grape-light px-2 py-[2px] font-medium text-grape">Big row · {String(featuredAt + 1).padStart(2, "0")}</span>
        )}
      </header>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="m-0 max-w-[600px] font-heading text-[18px] leading-[26px] text-heading">{note.text}</p>
        <MiniSignature strokes={note.signature} />
      </div>
      {note.link && (
        <a href={note.link} target="_blank" rel="noopener noreferrer nofollow" className="w-fit text-[12px] leading-[16px] text-grape underline underline-offset-2">
          {note.link}
        </a>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-[#f1eef3] pt-4">
        {note.status === "pending" ? (
          <form action={approve}>
            {id}
            <button type="submit" className={MAIN}>
              Approve
            </button>
          </form>
        ) : featuredAt >= 0 ? (
          <form action={unfeature}>
            {id}
            <button type="submit" className={QUIET}>
              Move to the slips
            </button>
          </form>
        ) : (
          <form action={feature} className="flex items-center gap-2">
            {id}
            {full && (
              <select name="swap" aria-label="Note to swap out of the big row" className={`${INPUT} w-auto`} defaultValue={featured[featured.length - 1]?.id}>
                {featured.map((f) => (
                  <option key={f.id} value={f.id}>
                    In place of {f.name}
                  </option>
                ))}
              </select>
            )}
            <button type="submit" className={MAIN}>
              Feature in the big row
            </button>
          </form>
        )}

        {!note.house && note.status === "approved" && (
          <form action={unapprove}>
            {id}
            <button type="submit" className={QUIET}>
              Take off the site
            </button>
          </form>
        )}

        {!note.house && (
          <>
            <details className="group">
              <summary className={`${QUIET} cursor-pointer list-none`}>Edit</summary>
              <form action={edit} className="mt-3 flex w-full min-w-[280px] flex-col gap-3 sm:min-w-[480px]">
                {id}
                <textarea name="text" defaultValue={note.text} rows={4} maxLength={280} required className={`${INPUT} h-auto py-2`} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <input name="name" defaultValue={note.name} required aria-label="Name" className={INPUT} />
                  <input name="role" defaultValue={note.role} aria-label="Role" placeholder="Role" className={INPUT} />
                  <input name="link" defaultValue={note.link} aria-label="LinkedIn" placeholder="LinkedIn" className={INPUT} />
                </div>
                <button type="submit" className={`${MAIN} w-fit`}>
                  Save changes
                </button>
              </form>
            </details>
            <form action={remove} className="ml-auto">
              {id}
              <ConfirmButton message={`Delete the note from ${note.name}? This can't be undone.`} className={QUIET}>
                Delete
              </ConfirmButton>
            </form>
          </>
        )}
      </div>
    </article>
  );
}

function Section({ title, count, children, empty }: { title: string; count: number; children: React.ReactNode; empty: string }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 text-[14px] font-medium leading-[20px] text-heading">
        {title} <span className="text-muted">{count}</span>
      </h2>
      {count ? children : <p className="m-0 rounded-lg border border-dashed border-[#ebe7ee] p-5 text-[14px] leading-[20px] text-muted">{empty}</p>}
    </section>
  );
}

export default async function GuestbookInbox() {
  if (!process.env.STATS_KEY) notFound();
  if (!(await hasAccess())) redirect("/feedback");

  const [owner, notes, featuredIds] = await Promise.all([isOwner(), listNotes(), getFeaturedIds()]);
  const pending = notes.filter((n) => n.status === "pending");
  const approved = [...notes.filter((n) => n.status === "approved"), ...HOUSE_NOTES];
  const byId = new Map(approved.map((n) => [n.id, n]));
  const featured = featuredIds.map((id) => byId.get(id)).filter((n): n is GuestNote => Boolean(n));
  // The big row first, in its order, then the slips
  const onSite = [...featured, ...approved.filter((n) => !featuredIds.includes(n.id))];

  return (
    <div className="min-h-dvh bg-[#fbfafc] font-body text-text-base">
      <header className="flex h-[56px] items-center gap-3 border-b border-[#ebe7ee] bg-background px-4 md:px-6">
        <span className="grid h-[28px] w-[28px] place-items-center rounded-md bg-midnight text-white" aria-hidden="true">
          <BookOpen size={14} />
        </span>
        <h1 className="text-[16px] font-medium leading-[24px] text-heading">Guestbook</h1>
        <span className="hidden h-[20px] w-px bg-[#ebe7ee] sm:block" aria-hidden="true" />
        <span className="hidden text-[14px] leading-[20px] text-muted sm:block">
          <span className="text-heading">{pending.length}</span> waiting · {onSite.length} on the site
        </span>
        <a href="/feedback" className={`${QUIET} ml-auto`}>
          Feedback board
        </a>
        {!owner && (
          <form action={lock}>
            <button type="submit" className={`${QUIET} gap-2`}>
              <Lock size={14} aria-hidden="true" />
              Lock
            </button>
          </form>
        )}
      </header>

      <main className="mx-auto flex max-w-[880px] flex-col gap-10 px-4 py-8 md:px-6 md:py-10">
        <Section title="Waiting for you" count={pending.length} empty="Nothing to review. New notes land here, off the site until you approve them.">
          {pending.map((n) => (
            <Note key={n.id} note={n} featuredAt={-1} featured={featured} />
          ))}
        </Section>
        <Section title="On the site" count={onSite.length} empty="No notes on the site.">
          {onSite.map((n) => (
            <Note key={n.id} note={n} featuredAt={featuredIds.indexOf(n.id)} featured={featured} />
          ))}
        </Section>
      </main>
    </div>
  );
}
