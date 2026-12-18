"use client";

// ── Guestbook: "Sign the guestbook" ───────────────────────────────────────────
// A letter on a pad of real paper, in a sheet: "Dear Ashmik," then the note on ruled
// lines (280 characters), a compact name block (name, role and company, LinkedIn), how
// they know Ashmik (circle one), then the foot of the letter: "Warmly," and a signature
// they draw on the left, the send button on the right. Labels stay visible above every
// field (placeholders only show an example). Only the note and the name are needed: the
// send button switches on once both are there, and nothing else is marked either way.
//
// It's sent to /api/guestbook as pending, so nothing shows on the site until Ashmik
// approves it in the /feedback/guestbook inbox. One sheet for the page (<SignGuestbook />);
// openSignSheet() opens it through a window event (the blank page at the end of the row).

import { useCallback, useEffect, useId, useState } from "react";
import { Undo2 } from "lucide-react";
import Cta from "@/components/Cta";
import GuestSheet from "./GuestSheet";
import ThankYou from "./ThankYou";
import SignaturePad from "./SignaturePad";
import { GB_LIMITS, GUESTBOOK_PATH, RELATIONS, normaliseLinkedIn, type GuestRelation } from "@/lib/guestbook/shared";

const OPEN_EVENT = "guestbook:sign";
/** Sent when the sheet closes, so the blank page can go back to grey */
export const CLOSED_EVENT = "guestbook:closed";
export const openSignSheet = () => window.dispatchEvent(new Event(OPEN_EVENT));

type Phase = "writing" | "sending" | "sent";

/** The pad under the letter, bottom page first: how far each sticks out below (b), how far
 *  in from each side (l, r: a little uneven, as real pages never line up), and its tone */
const PAD_PAGES = [
  { b: 10, l: 4, r: 3, tone: 0.9 },
  { b: 7, l: 2.5, r: 2, tone: 0.93 },
  { b: 4, l: 1, r: 1.5, tone: 0.965 },
];

const EMPTY = { text: "", name: "", role: "", link: "", relation: "colleague" as GuestRelation | "", website: "" };

// A fill-in line on the letter, in the letter's serif, on a bare rule in the ruled lines'
// printer blue, as if written on the page. No caption: the placeholder says what goes
// there, and the label is kept for screen readers only. Grape rule on focus.
function Field({ label, error, ...input }: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="w-full border-0 border-b border-[rgba(92,132,182,0.5)] bg-transparent px-0 font-heading text-[16px] leading-[24px] text-heading outline-none transition-[box-shadow,border-color] placeholder:text-[rgba(86,83,81,0.5)] hover:border-[rgba(92,132,182,0.8)] focus:border-grape focus:shadow-[inset_0_-1px_0_#9D136A] h-[36px]"
        {...input}
      />
      {error && (
        <span id={`${id}-error`} className="font-body text-[12px] leading-[16px] text-grape">
          {error}
        </span>
      )}
    </div>
  );
}

// A choice on paper: the options printed as words; the one picked gets the navbar tabs'
// grape pen loop drawn round it (same path, stroke and timing as .nav-tab-label). Each is
// a real radio input, so keys and screen readers work as usual.
function Circled({ name, value, checked, onPick, children }: { name: string; value: string; checked: boolean; onPick: () => void; children: React.ReactNode }) {
  return (
    <label className="gb-choice relative inline-flex cursor-pointer items-center px-3 py-2" data-sound-click="toggle">
      <input type="radio" name={name} value={value} checked={checked} onChange={onPick} className="peer sr-only" />
      <span className="gb-choice-word relative font-heading text-[16px] leading-[24px] text-secondary">
        {children}
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <path pathLength={1} d="M84 6C66 0 22 1 8 12-3 22 14 37 50 37c36 0 50-10 44-23C88 3 62 1 38 4" />
        </svg>
      </span>
    </label>
  );
}

export default function SignGuestbook() {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("writing");
  const [form, setForm] = useState(EMPTY);
  const [strokes, setStrokes] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState("");
  const textId = useId();
  const dearId = useId();
  // The only two things a note needs; everything else can stay blank
  const ready = form.text.trim().length >= 10 && Boolean(form.name.trim());

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    window.dispatchEvent(new Event(CLOSED_EVENT));
    // A sent note starts a fresh page next time; a half-written one is kept
    if (phase === "sent") {
      setTimeout(() => {
        setPhase("writing");
        setForm(EMPTY);
        setStrokes([]);
      }, 300);
    }
  }, [phase]);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((all) => ({ ...all, [k]: "" }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    const next: Record<string, string> = {};
    if (form.link.trim() && !normaliseLinkedIn(form.link)) next.link = "Use your LinkedIn profile link, like linkedin.com/in/yourname.";
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setPhase("sending");
    setFailed("");
    try {
      const res = await fetch(GUESTBOOK_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, link: normaliseLinkedIn(form.link), signature: strokes }),
      });
      if (res.status === 429) throw new Error("You've signed a few times already. Try again in an hour.");
      if (!res.ok) throw new Error("That didn't send. Try again in a moment.");
      setPhase("sent");
    } catch (err) {
      setPhase("writing");
      setFailed(err instanceof Error ? err.message : "That didn't send. Try again in a moment.");
    }
  }


  return (
    <GuestSheet open={open} onClose={close} label="Sign the guestbook" width="md:max-w-[640px]" panelClassName={phase === "sent" ? "gb-pad-lift" : "gb-pad-lift gb-pad-lift--on-pad"}
      behind={
        // The letter is the top page of a pad: under it, the pad's next pages show only as
        // thin edges along the bottom, each a shade deeper and a touch narrower, the way a
        // notepad's block of pages reads from just above. Their tops stay under the letter's
        // torn edge. The thank-you is torn off on its own, so it has no pad.
        phase === "sent" ? null : (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block">
            {PAD_PAGES.map((pg, i) => (
              <div
                key={i}
                className={`gb-paper gb-pad-page absolute rounded-[2px] ${i === 0 ? "gb-pad-page--base" : ""}`}
                style={{ left: pg.l, right: pg.r, top: 10, bottom: -pg.b, filter: `brightness(${pg.tone})` }}
              />
            ))}
          </div>
        )
      }>
      {/* A pad, not a single sheet: two pages peek out under the one being written on, and
          the top page has the torn edge, tooth, laid lines and fibres of real paper (.gb-real) */}
      <div className="relative">
        {/* The top page's torn edge is a mask, which would cut off its own box-shadow, so the
            shadow is a drop-shadow on the sheet's panel (.gb-pad-lift) and follows the tear */}
        <div className="relative">
        <div className={`gb-paper gb-pad-top gb-real relative rounded-[2px] px-5 pb-6 pt-8 ${phase === "sent" ? "" : "gb-slip"} text-heading max-md:rounded-b-none md:px-10 md:pb-7 md:pt-9`}>
          {phase === "sent" ? (
            <ThankYou note={{ id: "preview", name: form.name.trim(), role: form.role.trim(), text: form.text.trim(), link: "", signature: strokes }} />
          ) : (
            <form onSubmit={submit} noValidate className="flex flex-col">
              {/* Salutation — also the note's label */}
              <p id={dearId} className="m-0 mb-2 pr-12 font-heading text-[24px] leading-[32px] tracking-[-0.5px] text-heading md:pr-0">
                Dear Ashmik,
              </p>

              {/* The note, on ruled lines that scroll with the text */}
              <textarea
                id={textId}
                aria-labelledby={dearId}
                value={form.text}
                onChange={set("text")}
                maxLength={GB_LIMITS.text}
                rows={4}
                placeholder="What was it like working with him?"
                className="block w-full resize-none border-0 bg-transparent px-0 font-heading text-[16px] leading-[28px] text-heading outline-none placeholder:text-[rgba(86,83,81,0.5)]"
                style={{
                  // The cards' ruled lines, drawn on the textarea itself (a textarea can't hold
                  // the ::before the cards use), scrolling with the text
                  background: "linear-gradient(transparent 27px, rgba(92,132,182,0.26) 27px) 0 0 / 100% 28px local",
                }}
              />
              <p className="m-0 mt-1 self-end font-body text-[12px] leading-[16px] text-muted" aria-live="polite">
                {form.text.length} / {GB_LIMITS.text}
              </p>

              {/* Who's writing: a compact name block */}
              <div className="mt-6 grid gap-5 md:grid-cols-2 md:gap-x-6">
                <Field label="Your name" value={form.name} onChange={set("name")} maxLength={GB_LIMITS.name} autoComplete="name" placeholder="Your name" />
                <Field label="Role and company" value={form.role} onChange={set("role")} maxLength={GB_LIMITS.role} placeholder="Role and company" autoComplete="organization-title" />
                <div className="md:col-span-2">
                  <Field
                    label="LinkedIn profile"
                    value={form.link}
                    onChange={set("link")}
                    maxLength={GB_LIMITS.link}
                    placeholder="LinkedIn profile link"
                    inputMode="url"
                    autoComplete="url"
                    error={errors.link}
                  />
                </div>
              </div>

              {/* How they know Ashmik: Colleague is circled to start; tap another to change it */}
              <fieldset className="m-0 mt-6 flex min-w-0 flex-col border-0 p-0">
                <legend className="sr-only">How do you know Ashmik?</legend>
                <div className="gb-choices -mx-3 flex flex-wrap gap-x-1">
                  {(Object.keys(RELATIONS) as GuestRelation[]).filter((r) => r !== "other").map((r) => (
                    <Circled key={r} name="relation" value={r} checked={form.relation === r} onPick={() => setForm((f) => ({ ...f, relation: r }))}>
                      {RELATIONS[r]}
                    </Circled>
                  ))}
                </div>
              </fieldset>

              {/* Honeypot: hidden from people, bots fill it */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />

              {/* The foot of the letter: sign-off and signature on the left, where a letter is
                  signed; the send button on the right, at the end of the reading order */}
              <div className="mt-8 flex flex-col gap-5 border-t border-line/60 pt-5 md:flex-row md:items-end md:justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <p className="m-0 font-heading text-[20px] leading-[28px] text-heading">Warmly,</p>
                    {/* Undo the last stroke: pops in once there's ink on the pad */}
                    <button
                      type="button"
                      onClick={() => setStrokes((s) => s.slice(0, -1))}
                      disabled={!strokes.length}
                      aria-label="Undo the last stroke"
                      title="Undo"
                      data-shown={strokes.length > 0}
                      className="gb-undo grid h-[28px] w-[28px] place-items-center rounded-full text-grape"
                    >
                      <Undo2 size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                  <SignaturePad strokes={strokes} onChange={setStrokes} />
                </div>
                <span aria-disabled={!ready || phase === "sending"} className={`gb-send md:mb-3 ${!ready ? "pointer-events-none" : ""}`}>
                  <Cta size="sm" type="submit" off={!ready}>
                    {phase === "sending" ? "Sending…" : "Sign the guestbook"}
                  </Cta>
                </span>
              </div>
              {failed && (
                <p role="alert" className="m-0 mt-3 font-body text-[12px] leading-[16px] text-grape">
                  {failed}
                </p>
              )}
            </form>
          )}
        </div>
        </div>
      </div>
    </GuestSheet>
  );
}
