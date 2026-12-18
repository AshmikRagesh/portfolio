// ── Guestbook: one notepad card ───────────────────────────────────────────────
// The cream notepad page from the guestbook: grained paper lit from the top left,
// ruled lines under each line of the note, a punched hole in the top-right corner and
// the guest's signature in ink at the bottom right. Used for the big row and for a slip
// opened full size. A note signed without drawing gets the name in handwriting instead.

import Signature from "@/components/Signature";
import PunchHole from "@/components/PunchHole";
import type { PublicNote } from "@/lib/guestbook/shared";

// Cards tilt alternately, like loose pages
export const TILTS = ["-rotate-[0.35deg]", "rotate-[0.4deg]", "rotate-[0.3deg]", "-rotate-[0.4deg]"];

// Two sizes of the same page. The rules follow the note's line height (--gb-rule).
const FULL = {
  page: "p-5 md:p-6",
  top: "mb-5",
  note: "-mx-5 px-5 pb-[28px] text-[20px] leading-[28px] md:-mx-6 md:px-6 lg:text-[22px]",
  sign: "-mb-12 -mt-[22px] h-[76px] w-[180px] lg:-mb-14 lg:-mr-1 lg:h-[84px] lg:w-[196px]",
  hand: "-mb-8 -mt-[12px] text-[36px] leading-[44px]",
  cite: "mt-6 pt-[14px]",
};
const COMPACT = {
  page: "p-4 md:p-5",
  top: "mb-4",
  note: "-mx-4 px-4 pb-[26px] text-[18px] leading-[26px] [--gb-rule:26px] md:-mx-5 md:px-5 lg:pb-[28px] lg:text-[20px] lg:leading-[28px] lg:[--gb-rule:28px]",
  sign: "-mb-9 -mt-[18px] -mr-1 h-[60px] w-[140px] lg:-mb-10 lg:h-[68px] lg:w-[160px]",
  hand: "-mb-6 -mt-[8px] text-[30px] leading-[36px] lg:text-[34px] lg:leading-[40px]",
  cite: "mt-5 pt-3",
};

export function ArrowUpRight({ size }: { size: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 7h10v10" />
      <path d="M7 17 17 7" />
    </svg>
  );
}

export default function NoteCard({
  note,
  index,
  tilt = true,
  inSheet = false,
  compact = false,
  className = "",
}: {
  note: PublicNote;
  index: number;
  /** false for a note opened full size, which lies straight */
  tilt?: boolean;
  /** In a sheet: room on the right of the top row for the close button */
  inSheet?: boolean;
  /** The big row: a smaller page, note and signature, so three notes and the blank page
   *  fit on one line. Names and roles keep their size. */
  compact?: boolean;
  className?: string;
}) {
  const S = compact ? COMPACT : FULL;
  return (
    <figure
      className={`relative m-0 flex h-full flex-col rounded-[2px] gb-paper text-heading ${S.page} ${
        tilt ? `hover:!translate-y-[-6px] hover:!rotate-0 motion-reduce:!transform-none motion-reduce:transition-none ${TILTS[index % TILTS.length]}` : ""
      } ${className}`}
    >
      {/* Number + punch hole — the hole is filled with the panel colour so the
          dark section shows "through" the paper. */}
      <div className={`${S.top} flex items-center justify-between border-b border-line/60 pb-[10px] ${inSheet ? "pr-12" : ""} font-brand text-[10px] uppercase leading-[14px] tracking-[1px] text-muted`}>
        <span>{String(index + 1).padStart(2, "0")}</span>
        <PunchHole index={index} />
      </div>

      {/* Note — written on the ruled part of the page: the rules run edge to edge
          (negative margin out to the paper's edge), one rule per line */}
      <blockquote
        className={`gb-ruled relative m-0 flex-1 font-heading font-normal not-italic tracking-[0px] text-heading ${S.note}`}
        style={compact ? undefined : ({ "--gb-rule": "28px" } as React.CSSProperties)}
      >
        <p className="relative m-0">{note.text}</p>
      </blockquote>

      {/* Signature — its own element on the right, above the footer. The bottom
          crosses the divider; multiply blend lets the paper's ruled lines show through. */}
      {note.signature.length ? (
        <Signature
          strokes={note.signature}
          label={note.name}
          className={`relative z-[1] shrink-0 -rotate-[6deg] self-end mix-blend-multiply ${S.sign}`}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`relative z-[1] shrink-0 -rotate-[6deg] self-end font-handwriting text-[#1c2f7d] mix-blend-multiply ${S.hand}`}
        >
          {note.name.split(" ")[0]}
        </span>
      )}

      {/* Citation */}
      <figcaption className={`${S.cite} border-t border-line/60 font-body text-[12px] not-italic leading-[16px] text-secondary`}>
        <div className="grid min-w-0 grid-cols-1">
          {note.link ? (
            <a
              href={note.link}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex w-fit items-center gap-1 text-[14px] font-medium leading-[20px] text-heading underline underline-offset-2"
            >
              {note.name}
              <ArrowUpRight size={12} />
            </a>
          ) : (
            <span className="text-[14px] font-medium leading-[20px] text-heading">{note.name}</span>
          )}
          {note.role && <span>{note.role}</span>}
        </div>
      </figcaption>
    </figure>
  );
}
