"use client";

// ── Guestbook: "Sign the guestbook" ───────────────────────────────────────────
// A blank notepad page in a sheet: the note on ruled lines (280 characters), who they
// are, how they know Ashmik, an optional LinkedIn link and a signature they draw. It's
// sent to /api/guestbook as pending, so nothing shows on the site until Ashmik approves it
// in the /feedback/guestbook inbox; the thank-you says so.
//
// One sheet for the page (<SignGuestbook />); any <SignButton /> opens it, through a
// window event, so the header button and the slip at the end of the row share it.

import { useCallback, useEffect, useId, useState } from "react";
import Cta from "@/components/Cta";
import PunchHole from "@/components/PunchHole";
import GuestSheet from "./GuestSheet";
import SignaturePad from "./SignaturePad";
import { GB_LIMITS, GUESTBOOK_PATH, RELATIONS, normaliseLinkedIn, type GuestRelation } from "@/lib/guestbook/shared";

const OPEN_EVENT = "guestbook:sign";
export const openSignSheet = () => window.dispatchEvent(new Event(OPEN_EVENT));

/** The pill that opens the sheet, on the dark guestbook panel */
export function SignButton({ className = "" }: { className?: string }) {
  return (
    <span className={className}>
      <Cta size="sm" dark onClick={openSignSheet}>
        Sign the guestbook
      </Cta>
    </span>
  );
}

type Phase = "writing" | "sending" | "sent";

const EMPTY = { text: "", name: "", role: "", link: "", relation: "" as GuestRelation | "", website: "" };

function Field({
  label,
  hint,
  error,
  ...input
}: { label: string; hint?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1">
      <span className="font-brand text-[10px] uppercase leading-[14px] tracking-[1px] text-muted">
        {label}
        {hint && <span className="normal-case tracking-[0px]"> · {hint}</span>}
      </span>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        className="h-[36px] w-full border-0 border-b border-line bg-transparent px-0 font-body text-[14px] leading-[20px] text-heading outline-none placeholder:text-muted/70 focus:border-grape"
        {...input}
      />
      {error && <span className="font-body text-[12px] leading-[16px] text-grape">{error}</span>}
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

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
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
    const next: Record<string, string> = {};
    if (form.text.trim().length < 10) next.text = "Write a line or two first.";
    if (!form.name.trim()) next.name = "Add your name.";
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

  const first = form.name.trim().split(" ")[0];

  return (
    <GuestSheet open={open} onClose={close} label="Sign the guestbook" width="md:max-w-[640px]">
      <div className="gb-paper rounded-[2px] p-5 pb-6 text-heading max-md:rounded-b-none md:p-8">
        <div className="mb-5 flex items-center justify-between border-b border-line/60 pb-[10px] pr-12 font-brand text-[10px] uppercase leading-[14px] tracking-[1px] text-muted">
          <span>A new page</span>
          <PunchHole index={5} />
        </div>

        {phase === "sent" ? (
          <div className="flex flex-col items-start gap-4 py-4" aria-live="polite">
            <h2 className="m-0 font-heading text-[28px] font-normal leading-[32px] tracking-[-1px] text-heading">Thank you, {first}.</h2>
            <p className="m-0 max-w-[440px] font-body text-[14px] leading-[22px] text-secondary">
              Your note is with Ashmik. Once he&apos;s read it, it joins the guestbook.
            </p>
            <Cta size="sm" onClick={close}>
              Back to the guestbook
            </Cta>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-6">
            {/* The note, on the ruled part of the page */}
            <div className="flex flex-col gap-2">
              <label htmlFor={textId} className="sr-only">
                Your note
              </label>
              <textarea
                id={textId}
                value={form.text}
                onChange={set("text")}
                maxLength={GB_LIMITS.text}
                rows={5}
                aria-invalid={errors.text ? true : undefined}
                placeholder="What was it like working with Ashmik?"
                className="-mx-5 block w-[calc(100%+40px)] resize-none border-0 bg-transparent px-5 font-heading text-[20px] leading-[28px] text-heading outline-none placeholder:text-muted/70 md:-mx-8 md:w-[calc(100%+64px)] md:px-8 lg:text-[22px]"
                style={{
                  // The cards' ruled lines, drawn on the textarea itself (a textarea can't hold
                  // the ::before the cards use), scrolling with the text
                  background: "linear-gradient(transparent 27px, rgba(92,132,182,0.26) 27px) 0 0 / 100% 28px local",
                }}
              />
              <div className="flex justify-between gap-4 font-body text-[12px] leading-[16px]">
                <span className="text-grape">{errors.text}</span>
                <span className="shrink-0 text-muted">
                  {form.text.length} / {GB_LIMITS.text}
                </span>
              </div>
            </div>

            {/* Who they are, and the signature beside it */}
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:gap-8">
              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <Field label="Your name" value={form.name} onChange={set("name")} maxLength={GB_LIMITS.name} autoComplete="name" error={errors.name} />
                <Field label="Role and company" hint="optional" value={form.role} onChange={set("role")} maxLength={GB_LIMITS.role} placeholder="Product Designer, Acme" autoComplete="organization-title" />
                <Field
                  label="LinkedIn"
                  hint="optional"
                  value={form.link}
                  onChange={set("link")}
                  maxLength={GB_LIMITS.link}
                  placeholder="linkedin.com/in/yourname"
                  inputMode="url"
                  autoComplete="url"
                  error={errors.link}
                />
              </div>
              <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
                <SignaturePad strokes={strokes} onChange={setStrokes} />
                <button
                  type="button"
                  onClick={() => setStrokes((s) => s.slice(0, -1))}
                  disabled={!strokes.length}
                  className="font-body text-[12px] leading-[16px] text-muted underline underline-offset-2 disabled:invisible"
                >
                  Undo last stroke
                </button>
              </div>
            </div>

            {/* How they know Ashmik */}
            <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
              <legend className="mb-2 p-0 font-brand text-[10px] uppercase leading-[14px] tracking-[1px] text-muted">
                How do you know Ashmik? <span className="normal-case tracking-[0px]">· optional</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(RELATIONS) as GuestRelation[]).map((r) => (
                  <label key={r} className="cursor-pointer" data-sound-click="toggle">
                    <input
                      type="radio"
                      name="relation"
                      value={r}
                      checked={form.relation === r}
                      onChange={() => setForm((f) => ({ ...f, relation: r }))}
                      className="peer sr-only"
                    />
                    <span className="inline-flex h-[32px] items-center rounded-full border border-line px-3 font-body text-[12px] leading-[16px] text-secondary transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-grape">
                      {RELATIONS[r]}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Honeypot: hidden from people, bots fill it */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />

            <div className="flex flex-col-reverse gap-4 border-t border-line/60 pt-5 md:flex-row md:items-center md:justify-between">
              <p className="m-0 font-body text-[12px] leading-[16px] text-muted">Ashmik reads every note before it goes up.</p>
              <Cta size="sm" type="submit">
                {phase === "sending" ? "Sending…" : "Sign the guestbook"}
              </Cta>
            </div>
            {failed && (
              <p role="alert" className="-mt-2 m-0 font-body text-[12px] leading-[16px] text-grape">
                {failed}
              </p>
            )}
          </form>
        )}
      </div>
    </GuestSheet>
  );
}
