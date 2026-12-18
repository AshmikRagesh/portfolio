"use client";

// ── Guestbook: the page after signing ────────────────────────────────────────
// One plain sheet. On the left, a sent moment plays first: a grape circle draws round,
// fills, a white tick is drawn inside and "Signed and sent" slides in beside it, then the
// thank-you and the line under it rise in.
// On the right, the guest's own note sits as it will in the guestbook (same notepad card,
// their words, their signature writing itself out), and once the ink is down a round rubber
// stamp lands on its corner with the date. No button: the × and the scrim take them back.
//
// The stamp is made to read as ink, not a drawing: rough edges (displacement), speckled
// gaps where the rubber didn't take (a noise threshold), uneven pressure (a gradient mask,
// heavier on one side), a hair of bleed, multiplied onto the paper. Each press lands at a
// slightly different angle with a different speckle, the way a real stamp never lands twice
// the same. Pressing it stamps it again. With reduced motion everything is simply there.

import { useEffect, useId, useRef, useState } from "react";
import NoteCard from "./NoteCard";
import { playSound } from "@/lib/sound/ui";
import type { PublicNote } from "@/lib/guestbook/shared";

const STAMP_AFTER = 2100; // ms: lands once the signature has been written out
const ANGLES = [-12, -7, -15, -9, -4];
const INK = "#86155f";

function Stamp({ press, date }: { press: number; date: Date }) {
  const id = useId().replace(/:/g, "");
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase();
  const year = String(date.getFullYear());
  // Text runs round the band between the two outer rings, starting at the left
  const ring = "M 18 60 A 42 42 0 1 1 102 60 A 42 42 0 1 1 18 60";
  return (
    <svg viewBox="0 0 120 120" width="112" height="112" aria-hidden="true" className="block overflow-visible">
      <defs>
        <filter id={`ink-${id}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          {/* Rough, slightly wandering edges */}
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed={press * 7 + 3} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.5" xChannelSelector="R" yChannelSelector="G" result="rough" />
          {/* A hair of bleed into the paper */}
          <feGaussianBlur in="rough" stdDeviation="0.35" result="soft" />
          {/* Speckled gaps where the rubber didn't take */}
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="4" seed={press * 13 + 5} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4.2 3.05" result="take" />
          <feComposite in="soft" in2="take" operator="in" />
        </filter>
        {/* Uneven pressure: full ink on one side, thinner on the other */}
        <linearGradient id={`press-${id}`} x1="0" y1="0" x2="1" y2="1" gradientTransform={`rotate(${(press * 67) % 360} 0.5 0.5)`}>
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.82" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.5" />
        </linearGradient>
        <mask id={`m-${id}`}>
          <rect x="-10" y="-10" width="140" height="140" fill={`url(#press-${id})`} />
        </mask>
        <path id={`ring-${id}`} d={ring} />
      </defs>
      <g mask={`url(#m-${id})`}>
        <g filter={`url(#ink-${id})`} fill={INK} stroke={INK}>
          <circle cx="60" cy="60" r="55" fill="none" strokeWidth="3.4" />
          <circle cx="60" cy="60" r="50.5" fill="none" strokeWidth="1" />
          <circle cx="60" cy="60" r="33" fill="none" strokeWidth="1.4" />
          <text stroke="none" style={{ font: "700 9.6px var(--font-geist), sans-serif", letterSpacing: "2.1px" }}>
            <textPath href={`#ring-${id}`} startOffset="0" textLength="252" lengthAdjust="spacing">
              ASHMIK&apos;S GUESTBOOK ✦ RECEIVED ✦
            </textPath>
          </text>
          <text x="60" y="56" textAnchor="middle" stroke="none" style={{ font: "800 14px var(--font-geist), sans-serif", letterSpacing: "1px" }}>
            {day}
          </text>
          <path d="M44 62.5h32" strokeWidth="1" />
          <text x="60" y="74" textAnchor="middle" stroke="none" style={{ font: "700 10px var(--font-geist), sans-serif", letterSpacing: "2.4px" }}>
            {year}
          </text>
        </g>
      </g>
    </svg>
  );
}

export default function ThankYou({ note }: { note: PublicNote }) {
  const first = note.name.trim().split(" ")[0];
  const [press, setPress] = useState(0);
  const [date] = useState(() => new Date());
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setPress(1), reduce ? 0 : STAMP_AFTER);
    // A small success sound as the tick is drawn
    const done = window.setTimeout(() => playSound("done"), reduce ? 0 : 480);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(done);
    };
  }, []);

  // Each press: a soft thump, and the card gives a little under it
  useEffect(() => {
    if (!press) return;
    playSound("press", { volume: 0.9, pitch: 0.62 });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      card.current?.animate(
        [{ transform: "translateY(0) scale(1)" }, { transform: "translateY(2px) scale(0.994)" }, { transform: "translateY(0) scale(1)" }],
        { duration: 260, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)" }
      );
    }
  }, [press]);

  return (
    <div className="flex flex-col gap-10 py-4 md:flex-row md:items-center md:gap-12 md:py-8" aria-live="polite">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sent: a grape circle draws round, fills, and a white tick is drawn inside it (with
            one soft ripple out), then a bold "Signed and sent" slides in beside it */}
        <p className="gb-ty-chip m-0 inline-flex w-fit items-center gap-2 rounded-full border border-[rgba(50,7,62,0.12)] bg-white/70 py-1 pl-1 pr-3 shadow-[0_1px_2px_rgba(50,7,62,0.06)]">
          <span className="gb-ty-badge relative flex h-[22px] w-[22px] shrink-0 items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="22" height="22" className="relative block overflow-visible">
              <circle className="gb-ty-fill" cx="14" cy="14" r="14" fill="#9D136A" />
              <path className="gb-ty-check" d="M8.4 14.6l3.7 3.6 7.6-8" pathLength={1} fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="gb-ty-label font-body text-[14px] font-medium leading-[20px] text-heading">
            Signed and sent
          </span>
        </p>

        <h2 className="gb-ty-rise m-0 mt-5 font-heading text-[36px] font-normal leading-[40px] tracking-[-1.5px] text-heading [--d:900ms] md:text-[44px] md:leading-[48px]">
          Thank you, <span className="text-grape">{first}</span>.
        </h2>

        <p className="gb-ty-rise m-0 mt-4 max-w-[320px] font-body text-[16px] leading-[24px] text-secondary [--d:1100ms]">
          Your note goes to Ashmik first, and nothing is public yet. Once he approves it, it goes up in the guestbook as this card, with your name, role and signature.
        </p>
      </div>

      {/* Their note, as it will look on the site, with the stamp on its corner */}
      <div className="relative mx-auto w-full max-w-[264px] shrink-0 md:mx-0 md:w-[256px]">
        <div ref={card} className="gb-preview md:-rotate-[1deg]">
          <NoteCard note={note} index={1} compact />
        </div>
        {press > 0 && (
          <button
            key={press}
            type="button"
            onClick={() => setPress((n) => n + 1)}
            aria-label="Received stamp. Press to stamp it again"
            data-sound="none"
            style={{ "--r": `${ANGLES[(press - 1) % ANGLES.length]}deg` } as React.CSSProperties}
            className="gb-stamp absolute -bottom-9 -right-9 z-[2] cursor-pointer rounded-full border-0 bg-transparent p-0"
          >
            <Stamp press={press} date={date} />
          </button>
        )}
      </div>
    </div>
  );
}
