"use client";

// ── Guestbook: the slips ──────────────────────────────────────────────────────
// Every approved note that isn't in the big row, on its own line below it, as a small
// torn-off slip: the start of the note, the name and a small signature. Click one and it
// opens as a full notepad page in a sheet. Nothing shows until there's a note to show.
//
// One row of slips that slides sideways, snapping slip by slip: swipe on a phone, the
// arrow buttons (or a trackpad) on a computer. The arrows dim at either end.

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Signature from "@/components/Signature";
import type { PublicNote } from "@/lib/guestbook/shared";
import GuestSheet from "./GuestSheet";
import NoteCard from "./NoteCard";

const SLIP_TILTS = ["-rotate-[0.8deg]", "rotate-[0.6deg]", "rotate-[1deg]", "-rotate-[0.5deg]", "rotate-[0.4deg]"];
/** Slip width plus the gap between slips: how far one arrow press moves */
const STEP = 256 + 16;

function Arrow({ dir, disabled, onClick }: { dir: "prev" | "next"; disabled: boolean; onClick: () => void }) {
  const Icon = dir === "prev" ? ArrowLeft : ArrowRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "prev" ? "Earlier notes" : "More notes"}
      className="grid h-[36px] w-[36px] place-items-center rounded-full border border-white/24 text-white transition-colors hover:border-white/60 hover:bg-white/[0.06] disabled:pointer-events-none disabled:opacity-30"
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}

export default function Slips({ notes, offset }: { notes: PublicNote[]; offset: number }) {
  const [open, setOpen] = useState<number | null>(null);
  const row = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });

  // Which ends the row has reached, for the arrows
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const read = () => setEnds({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    read();
    el.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      el.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [notes.length]);

  if (!notes.length) return null;
  const slide = (by: number) => row.current?.scrollBy({ left: by, behavior: "smooth" });

  return (
    <div className="mt-10 md:mt-14">
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="m-0 font-geist text-[12px] font-medium uppercase leading-[16px] tracking-[1px] text-white/60">
          More notes <span className="text-white">{String(notes.length).padStart(2, "0")}</span>
        </p>
        {!(ends.start && ends.end) && (
          <div className="hidden gap-2 md:flex">
            <Arrow dir="prev" disabled={ends.start} onClick={() => slide(-STEP)} />
            <Arrow dir="next" disabled={ends.end} onClick={() => slide(STEP)} />
          </div>
        )}
      </div>

      {/* The row bleeds to the panel's inset on a phone so slips slide in from the edge */}
      <ul
        ref={row}
        className="-mx-6 m-0 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 pb-6 pt-2 [scrollbar-width:none] md:mx-0 md:scroll-px-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {notes.map((n, i) => (
          <li key={n.id} className="gb-sheet shrink-0 snap-start">
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Read the note from ${n.name}`}
              className={`gb-paper gb-slip relative flex h-[176px] w-[240px] flex-col rounded-[2px] p-4 text-left text-heading hover:!-translate-y-1 hover:!rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grape focus-visible:ring-offset-2 focus-visible:ring-offset-primary motion-reduce:!transform-none md:w-[256px] ${
                SLIP_TILTS[i % SLIP_TILTS.length]
              }`}
            >
              <span className="line-clamp-3 font-heading text-[16px] leading-[24px] text-heading">{n.text}</span>
              <span className="mt-auto flex items-end justify-between gap-2">
                <span className="min-w-0">
                  <span className="block truncate font-body text-[12px] font-medium leading-[16px] text-heading">{n.name}</span>
                  {n.role && <span className="block truncate font-body text-[12px] leading-[16px] text-secondary">{n.role}</span>}
                </span>
                {n.signature.length ? (
                  <Signature strokes={n.signature} label={n.name} className="-mb-2 -mr-1 h-[36px] w-[84px] shrink-0 -rotate-[6deg] mix-blend-multiply" />
                ) : (
                  <span aria-hidden="true" className="-mb-1 shrink-0 -rotate-[6deg] font-handwriting text-[22px] leading-[24px] text-[#1c2f7d] mix-blend-multiply">
                    {n.name.split(" ")[0]}
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <GuestSheet open={open !== null} onClose={() => setOpen(null)} label={open !== null ? `Note from ${notes[open]?.name}` : "Note"}>
        {open !== null && notes[open] && <NoteCard note={notes[open]} index={offset + open} tilt={false} inSheet className="max-md:rounded-b-none max-md:pb-12" />}
      </GuestSheet>
    </div>
  );
}
