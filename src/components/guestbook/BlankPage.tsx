"use client";

// ── Guestbook: the blank page ─────────────────────────────────────────────────
// The last card in the big row: the same notepad page as the notes, still empty. Dot-grid
// paper where the note would go, a short casual prompt, a dashed line to sign on with a
// pen resting on it, and the citation slot left blank for the guest ("You"). Its right
// edge is a little torn, as if the page came off a pad.
// It rests greyed out, so it never competes with the notes. Hover (or focus) lights it up,
// the pen picks up and writes a short scribble
// on the line; a click brings the colour in and opens "Sign the guestbook". Calm with
// reduced motion: no scribble, the pen only lifts.

import { useEffect, useState } from "react";
import { CLOSED_EVENT, openSignSheet } from "./SignGuestbook";
import { TILTS } from "./NoteCard";

// A ballpoint in the house colours: blackcurrant barrel, grape clip, silver tip
function Pen() {
  return (
    <svg viewBox="0 0 124 20" width="124" height="20" aria-hidden="true" className="gb-pen block overflow-visible">
      {/* Contact shadow on the paper */}
      <ellipse cx="62" cy="17" rx="54" ry="2.6" fill="rgba(30,5,37,0.22)" className="gb-pen-shadow" />
      <g className="gb-pen-body">
        {/* Cap end and barrel */}
        <rect x="2" y="5" width="30" height="10" rx="5" fill="#26052f" />
        <rect x="28" y="5" width="66" height="10" fill="#32073e" />
        {/* Light along the top of the barrel */}
        <rect x="6" y="6.4" width="86" height="1.6" rx="0.8" fill="rgba(255,255,255,0.22)" />
        {/* Clip */}
        <path d="M8 4.2h30a2 2 0 0 1 0 4H12" fill="none" stroke="#9D136A" strokeWidth="2" strokeLinecap="round" />
        {/* Grip, with ridges */}
        <rect x="94" y="5.6" width="12" height="8.8" fill="#4a1a55" />
        <path d="M97 6v8M100 6v8M103 6v8" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
        {/* Tip */}
        <path d="M106 5.6 118 9.4a0.7 0.7 0 0 1 0 1.2L106 14.4Z" fill="#d9d3dc" />
        <path d="M106 7.2 116 9.6" stroke="rgba(255,255,255,0.7)" strokeWidth="0.8" />
        <circle cx="119.4" cy="10" r="0.9" fill="#1c2f7d" />
      </g>
    </svg>
  );
}

export default function BlankPage({ index }: { index: number }) {
  // Grey until it's picked: hover lights the page up, a click brings its colour in, and
  // it keeps the colour while the sheet is open
  const [picked, setPicked] = useState(false);
  useEffect(() => {
    const done = () => setPicked(false);
    window.addEventListener(CLOSED_EVENT, done);
    return () => window.removeEventListener(CLOSED_EVENT, done);
  }, []);

  return (
    <button
      type="button"
      data-picked={picked}
      onClick={() => {
        setPicked(true);
        openSignSheet();
      }}
      aria-label="Sign the guestbook"
      className={`gb-blank gb-torn-r group relative m-0 flex h-full w-full flex-col rounded-[2px] gb-paper p-4 pr-7 text-left text-heading outline-none motion-reduce:!transform-none md:p-5 md:pr-8 ${
        TILTS[index % TILTS.length]
      }`}
    >
      {/* Same top row as the notes, without the punch hole: this page was torn off */}
      <span className="mb-4 flex w-full items-center justify-between border-b border-line/60 pb-[10px] font-brand text-[10px] uppercase leading-[14px] tracking-[1px] text-muted">
        <span>{String(index + 1).padStart(2, "0")}</span>
      </span>

      {/* Dot-grid paper where the note would be written */}
      <span className="gb-dots relative -mx-4 flex flex-1 flex-col gap-2 px-4 pb-6 pt-1 md:-mx-5 md:px-5">
        <span className="relative font-heading text-[18px] leading-[26px] text-heading lg:text-[20px] lg:leading-[28px]">Worked together?</span>
        <span className="relative font-body text-[14px] leading-[20px] text-secondary">Leave a line or two. The pen&apos;s already out.</span>
      </span>

      {/* The line to sign on, with the pen resting across it */}
      <span className="relative -mt-2 mb-[-6px] flex h-[52px] w-full items-end justify-end" aria-hidden="true">
        <svg viewBox="0 0 168 52" width="168" height="52" className="absolute bottom-[6px] right-0 block max-w-full overflow-visible">
          <text x="14" y="38" fill="rgba(92,132,182,0.75)" style={{ font: "12px var(--font-handwriting), cursive" }}>
            ×
          </text>
          <path d="M26 40H160" stroke="rgba(92,132,182,0.55)" strokeWidth="0.8" strokeDasharray="3 3" />
          {/* The scribble the pen writes on hover */}
          <path
            className="gb-scribble"
            pathLength={1}
            d="M34 36c3-8 6-14 8-14s-1 12 1 12 5-9 7-9-1 8 1 8 4-6 6-6 0 6 2 6c6 0 10-4 16-6"
            fill="none"
            stroke="#1c2f7d"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="gb-pen-wrap absolute bottom-[14px] right-[-6px] origin-[96%_50%] -rotate-[24deg]">
          <Pen />
        </span>
      </span>

      {/* The citation slot, left blank for the guest: laid out like the notes' (name, then role) */}
      <span className="mt-5 grid w-full border-t border-line/60 pt-3 font-body text-[12px] leading-[16px] text-secondary">
        <span className="text-[14px] font-medium leading-[20px] text-heading">You</span>
        <span>Your name goes here</span>
      </span>

    </button>
  );
}
