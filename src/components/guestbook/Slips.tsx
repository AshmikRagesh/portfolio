"use client";

// ── Guestbook: the slips ──────────────────────────────────────────────────────
// Every approved note that isn't in the big row, as a small torn-off slip: the start of
// the note, the name and a small signature. Click one and it opens as a full notepad
// page in a sheet. The last slip is a blank one that opens "Sign the guestbook".
//
// From 768px: a grid (3 across, 4 from 1280px), the first two rows shown, then "Show all".
// On a phone: one row of slips you swipe sideways, snapping slip by slip.

import { useState } from "react";
import Signature from "@/components/Signature";
import type { PublicNote } from "@/lib/guestbook/shared";
import GuestSheet from "./GuestSheet";
import NoteCard from "./NoteCard";
import { openSignSheet } from "./SignGuestbook";

/** Slips shown on a computer before "Show all" (with the blank slip, two rows of 4) */
const FIRST_ROWS = 7;
const SLIP_TILTS = ["-rotate-[0.8deg]", "rotate-[0.6deg]", "rotate-[1deg]", "-rotate-[0.5deg]", "rotate-[0.4deg]"];

const SLIP = "relative flex h-[176px] shrink-0 snap-start flex-col rounded-[2px] p-4 text-left max-md:w-[248px] md:w-auto";

export default function Slips({ notes, offset }: { notes: PublicNote[]; offset: number }) {
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const hidden = notes.length - FIRST_ROWS;

  return (
    <div className="mt-10 md:mt-14">
      <p className="m-0 mb-4 font-geist text-[12px] font-medium uppercase leading-[16px] tracking-[1px] text-white/60">
        {notes.length ? (
          <>
            More notes <span className="text-white">{String(notes.length).padStart(2, "0")}</span>
          </>
        ) : (
          "Your note here"
        )}
      </p>

      <ul className="-mx-6 m-0 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 pb-6 pt-1 [scrollbar-width:none] md:mx-0 md:grid md:snap-none md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {notes.map((n, i) => (
          <li key={n.id} className={`gb-sheet ${!all && i >= FIRST_ROWS ? "md:hidden" : ""}`}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Read the note from ${n.name}`}
              className={`${SLIP} gb-paper gb-slip w-full text-heading hover:!-translate-y-1 hover:!rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grape focus-visible:ring-offset-2 focus-visible:ring-offset-primary motion-reduce:!transform-none ${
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

        {/* The blank slip: sign the guestbook */}
        <li>
          <button
            type="button"
            onClick={openSignSheet}
            className={`${SLIP} h-[176px] w-full justify-between border border-dashed border-white/40 text-white transition-colors hover:border-white/80 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
          >
            <span className="font-heading text-[20px] leading-[28px]">Worked with Ashmik?</span>
            <span className="font-body text-[14px] font-medium leading-[20px] underline underline-offset-2">Sign the guestbook</span>
          </button>
        </li>
      </ul>

      {hidden > 0 && (
        <div className="mt-6 hidden justify-center md:flex">
          <button
            type="button"
            onClick={() => setAll((a) => !a)}
            aria-expanded={all}
            className="font-body text-[14px] font-medium leading-[20px] text-white underline underline-offset-2 hover:text-white/80"
          >
            {all ? "Show fewer" : `Show all ${notes.length} notes`}
          </button>
        </div>
      )}

      <GuestSheet open={open !== null} onClose={() => setOpen(null)} label={open !== null ? `Note from ${notes[open]?.name}` : "Note"}>
        {open !== null && notes[open] && <NoteCard note={notes[open]} index={offset + open} tilt={false} inSheet className="max-md:rounded-b-none max-md:pb-12" />}
      </GuestSheet>
    </div>
  );
}
