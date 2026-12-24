"use client";

// ── Bella loader ──────────────────────────────────────────────────────────────
// The first thing a visitor sees, once per browser session, while the site loads.
// It is one jump long: about 1.5s of check-in, then the curtain, so the page is in view
// around two seconds after the loader appears. Nothing is sped up to fit; there is just
// less of it (one jump, one chore, one line of note).
// A terminal-style check-in on a midnight screen, in Geist Mono caps:
//
//   left    a list of housekeeping chores ("// Fluffing your pillows...") that drifts
//           slowly upward; the chore under way is marked by a vanilla bar.
//   centre  Bella, in her satin rendered finish, stands in a soft pool of light above
//           the count "( 42% )", set in the display serif. Her face stays calm
//           (eyes ahead, blinking). She stays in one spot and keeps jumping, with
//           the weight of a real object: a crouch, a stretched take-off, a hang at
//           the top, a fall that speeds up, a squash on impact, a small rebound,
//           and a settle. Her contact shadow shrinks and fades as she rises.
//           The jump is CSS (globals.css), so it starts with the first paint, before
//           the scripts do. Tap her to ring for service.
//   right   a note to the guest types itself out: each letter arrives as a solid
//           block, flickers through a few random characters, then settles; a block
//           cursor blinks at the end.
//
// The count reaches 100 as Bella lands, once the fonts and the pictures on the first
// screen are in (or after MAX_MS); the rest of the page keeps loading behind. Then the
// last chore reads "Your room is ready", Bella rings, settles, and the screen opens like a
// curtain while the text fades up and away: two halves part from the middle, their
// inner edges slanted (the bottom travels further than the top), over 1.05s on
// cubic-bezier(0.76, 0, 0.24, 1). A click or key skips once the first screen is ready.
// On phones the three parts stack: list on top, count in the middle, note below.
//
// Bella is flat, so she only moves in the picture plane (hops, squash).
// Shown once per session (sessionStorage "bella-loaded"); ?loader shows it again.
// An inline script in layout.tsx hides it before paint on repeat visits.
// With reduced motion nothing scrolls or scrambles, and the screen fades out.
// Bella's rendered finish (HostCharacter `rendered`) gives her a lit, lacquered
// look with a rim light, so she reads on the dark screen without an outline.

import { useEffect, useRef, useState } from "react";
import HostCharacter, { hostLayout } from "@/components/host/HostCharacter";

const SEEN_KEY = "bella-loaded";
const MAX_MS = 2500; // never hold the visitor longer than this, loaded or not
// Bella's jump, as drawn in globals.css (bella-loader-jump): one cycle, and the parts of it
// she spends in the air. She only finishes the count, and leaves, with her base on the desk.
const JUMP_MS = 1700;
const AIRBORNE = [[0.2, 0.63], [0.69, 0.85]];
const LANDS_MS = 0.63 * JUMP_MS;
const COUNT_MS = 600; // the shortest the count takes, however late the scripts start
const HOLD_MS = 420; // from the landing to the curtain: the small rebound, then rest
const CURTAIN_MS = 1050;
const CURTAIN_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
// Each half: from its side of the screen to off-screen, the inner edge slanting as it goes
const CURTAIN = {
  left: ["polygon(0% -10%, 50% -10%, 50% 110%, 0% 110%)", "polygon(0% -10%, -6% -10%, -86% 110%, 0% 110%)"],
  right: ["polygon(50% -10%, 100% -10%, 100% 110%, 50% 110%)", "polygon(106% -10%, 100% -10%, 100% 110%, 186% 110%)"],
};
const BELLA_H = 88;

const CHORES = [
  "Fluffing the pillows",
  "Polishing the front-desk bell",
  "Dusting off the case studies",
  "Leaving a mint on your pillow",
  "Turning down the bed",
  "Your room is ready",
];
const NOTE = "Welcome in. Fresh sheets, the good soap.";
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/\\[]{}#%&*+=?!;:^~";
const NOTE_CHARS_PER_MS = 0.04; // ~1s to type the note
const SETTLE = 6; // characters behind the head that are still flickering
const NOTE_MS = (NOTE.length + SETTLE) / NOTE_CHARS_PER_MS;

// The next moment, from t on the jump's clock, that she is standing on the desk
const nextOnDesk = (t: number) => {
  const phase = (t % JUMP_MS) / JUMP_MS;
  const air = AIRBORNE.find(([up, down]) => phase > up && phase < down);
  return air ? t + (air[1] - phase) * JUMP_MS : t;
};

export default function BellaLoader() {
  const [gone, setGone] = useState(false);
  const [n, setN] = useState(0);
  const [head, setHead] = useState(-1); // how far the note has typed
  const [tick, setTick] = useState(0); // re-rolls the flickering characters
  const [ding, setDing] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const bellaRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // The last chore is under way when the visitor walks in, and done at 100
  const active = n >= 100 ? CHORES.length - 1 : CHORES.length - 2;

  useEffect(() => {
    const html = document.documentElement;
    const el = rootRef.current;
    const forced = new URLSearchParams(window.location.search).has("loader");
    let seen = false;
    try {
      seen = !!sessionStorage.getItem(SEEN_KEY);
    } catch {}
    if (seen && !forced) {
      setGone(true);
      return;
    }
    // Scripts that start this late (a very slow connection) find the CSS safety net already
    // fading the loader out and the page coming into view: let it finish, don't bring it back
    if (el && Number(getComputedStyle(el).opacity) < 1) {
      const t = window.setTimeout(() => setGone(true), 400);
      return () => window.clearTimeout(t);
    }
    // The scripts are running: switch the safety net off (globals.css, .bella-loader:not([data-live]))
    el?.setAttribute("data-live", "");
    html.classList.remove("loader-skip");
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The jump has been running since the first paint; everything keeps time with it
    const jump = bellaRef.current?.getAnimations?.()[0];
    const opened = performance.now() - Number(jump?.currentTime ?? 0);
    const clock = () => performance.now() - opened;
    const start = clock();
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    // Ready means the first screen is: the fonts, and the pictures a visitor lands on.
    // Waiting for the whole page would hold phones for pictures far down it.
    let fontsReady = false;
    (document.fonts?.ready ?? Promise.resolve()).then(() => (fontsReady = true));
    const firstScreen = Array.from(document.images).filter((img) => {
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.top < window.innerHeight && r.bottom > 0;
    });
    const isReady = () => clock() > MAX_MS || (fontsReady && firstScreen.every((img) => img.complete));

    // ── Leaving: the curtain opens at once while the text fades up and away ───
    let leaving = false;
    let restored = false;
    const restore = () => {
      if (restored) return;
      restored = true;
      html.style.overflow = prevOverflow;
      setGone(true);
    };
    const leave = () => {
      if (leaving) return;
      leaving = true;
      window.clearInterval(counter);
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      const root = rootRef.current;
      if (reduced) {
        root?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: "ease-out", fill: "forwards" }).finished.then(restore, restore);
        at(520, restore);
        return;
      }
      if (root) root.style.pointerEvents = "none";
      contentRef.current?.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-12px)" }], { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
      const halves = (["left", "right"] as const).map((side) =>
        root?.querySelector<HTMLElement>(`[data-curtain="${side}"]`)?.animate([{ clipPath: CURTAIN[side][0] }, { clipPath: CURTAIN[side][1] }], { duration: CURTAIN_MS, easing: CURTAIN_EASE, fill: "forwards" }),
      );
      Promise.all(halves.map((a) => a?.finished)).then(restore, restore);
      at(CURTAIN_MS + 200, restore); // in case the tab never paints it
    };

    const skip = (e: Event) => {
      // A tap on Bella rings her instead
      if (e.target instanceof Node && bellaRef.current?.contains(e.target)) return;
      if (isReady()) leave();
    };
    window.addEventListener("keydown", skip);
    rootRef.current?.addEventListener("pointerdown", skip);

    // ── The count and the note, on a timer so they run in a tab that isn't painting
    // The count aims for a landing. If the first screen isn't in by then it waits at 94
    // while she jumps on, and aims for the next time she is standing.
    let shown = 0;
    let from = { at: start, count: 0 };
    let aim = nextOnDesk(Math.max(LANDS_MS, start + COUNT_MS));
    // The note is typed out by the time she leaves; late scripts find it a few words in
    const noteFrom = Math.min(start, aim + HOLD_MS - NOTE_MS);
    let ready = false;
    let finished = false;
    const counter = window.setInterval(() => {
      const t = clock();
      if (!finished) {
        if (!ready && isReady()) {
          ready = true;
          if (t > aim - 240) {
            from = { at: t, count: shown };
            aim = nextOnDesk(t + 240);
          }
        }
        const p = Math.min(1, Math.max(0, (t - from.at) / (aim - from.at)));
        shown = Math.max(shown, Math.min(ready ? 100 : 94, from.count + (100 - from.count) * (1 - Math.pow(1 - p, 1.6))));
        setN(Math.floor(shown));
      }
      setHead(reduced ? NOTE.length + SETTLE : (t - noteFrom) * NOTE_CHARS_PER_MS);
      setTick((k) => k + 1);
      if (shown >= 100 && !finished) {
        finished = true;
        if (!reduced) setDing((d) => d + 1);
        at(reduced ? 600 : nextOnDesk(t + HOLD_MS) - t, leave);
      }
    }, 40);

    return () => {
      window.clearInterval(counter);
      timers.forEach(window.clearTimeout);
      window.removeEventListener("keydown", skip);
      html.style.overflow = prevOverflow;
    };
  }, []);

  // Tap Bella to ring for service (doesn't skip the loader)
  const ring = (e: React.PointerEvent) => {
    e.stopPropagation();
    setDing((d) => d + 1);
  };

  if (gone) return null;

  const bella = hostLayout(BELLA_H);
  const chores = [...CHORES, ...CHORES];

  return (
    <div
      ref={rootRef}
      className={`bella-loader fixed inset-0 z-[1000] select-none font-code text-caption uppercase`}
      role="progressbar"
      aria-label="Loading the site"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={n}
    >
      {/* The curtain: two midnight halves that part when it's time to go */}
      <div data-curtain="left" className="bella-loader-curtain" style={{ clipPath: CURTAIN.left[0] }} aria-hidden="true" />
      <div data-curtain="right" className="bella-loader-curtain" style={{ clipPath: CURTAIN.right[0] }} aria-hidden="true" />
      <div ref={contentRef} className="relative flex h-full flex-col items-center justify-between px-4 py-12 md:flex-row md:px-5 md:py-0">
        {/* The chores, drifting upward on a loop */}
        <div className="bella-loader-list h-[164px] w-full overflow-hidden md:w-auto">
          <ul className="bella-loader-items flex flex-col gap-3">
            {chores.map((c, i) => (
              <li key={i} className={`bella-loader-item relative mx-auto w-fit md:mx-0 ${i % CHORES.length === active ? "is-active" : ""}`}>
                {`// ${c}...`}
              </li>
            ))}
          </ul>
        </div>

        {/* Bella on top of the count */}
        <div className="relative flex flex-col items-center md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-[60%]">
          {/* The pool of light she stands in, and her contact shadow (both stay on the floor when she hops) */}
          <div className="bella-loader-pool" style={{ top: bella.base - 16 }} aria-hidden="true" />
          <div className="bella-loader-contact" style={{ top: bella.base - 2 }} aria-hidden="true" />
          <div ref={bellaRef} onPointerDown={ring} className="bella-loader-bella relative cursor-pointer" style={{ transformOrigin: `50% ${bella.base}px` }} title="Ring for service">
            <HostCharacter rendered ding={ding} gaze={{ x: 0, y: 0 }} style={{ width: bella.width, height: BELLA_H }} />
          </div>
          <div className="relative mt-4 whitespace-pre font-heading text-h2 tabular-nums normal-case md:text-h2-md">{`( ${n}% )`}</div>
        </div>

        {/* The note, typing itself out */}
        <p className="relative max-w-[320px] text-center [text-wrap:balance] md:max-w-[300px] md:text-right" aria-label={NOTE}>
          <span aria-hidden="true">
            {"// "}
            {Array.from(NOTE).map((ch, i) => {
              const behind = head - i;
              if (behind < 0) return <span key={i} className="opacity-0">{ch}</span>;
              if (/\s/.test(ch) || behind >= SETTLE) return <span key={i}>{ch}</span>;
              if (behind < 1.5) return <span key={i} className="bella-loader-block">{ch}</span>;
              return <span key={i}>{GLYPHS[(i * 7 + tick * 13) % GLYPHS.length]}</span>;
            })}
            <span className={`bella-loader-block ${head >= NOTE.length ? "bella-loader-cursor" : "opacity-0"}`}>{" "}</span>
          </span>
        </p>
      </div>
    </div>
  );
}
