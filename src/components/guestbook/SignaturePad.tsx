"use client";

// ── Guestbook: signature pad ──────────────────────────────────────────────────
// Sign with a mouse, trackpad, pen or finger, in the same 168×72 box the guestbook's
// signatures use, so a drawn signature is written out in ink on the card like the others.
//
// Smooth by design:
//   • every pointer sample is used (getCoalescedEvents), not just one per frame, so fast
//     strokes keep their curves instead of turning into straight chords
//   • a light pull toward the last point (a "lazy" pen) takes the jitter out of a trackpad
//     or a finger without lagging behind the hand
//   • the line is drawn through the midpoints with curves (smoothPath), never as segments
//   • the ink is the cards' ink: a soft bleed under a deeper core line
// Each stroke is still kept as a list of absolute points to one decimal (what
// /api/guestbook accepts), thinned at the end to fit the server's length cap.

import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { GB_LIMITS } from "@/lib/guestbook/shared";
import { curveThrough, fitPoints, smoothPath } from "@/lib/guestbook/smooth";

const W = 168;
const H = 72;
/** Most points one stored stroke keeps, so its path stays under the server's length cap */
const MAX_POINTS = 180;
/** Points closer than this (viewBox units) are skipped */
const MIN_STEP = 0.5;
/** How far each new point moves toward the pointer (1 = no smoothing) */
const EASE = 0.55;

const round = (n: number) => Math.round(n * 10) / 10;

export default function SignaturePad({ strokes, onChange }: { strokes: string[]; onChange: Dispatch<SetStateAction<string[]>> }) {
  const svg = useRef<SVGSVGElement>(null);
  const points = useRef<[number, number][]>([]);
  const pen = useRef<[number, number] | null>(null);
  const frame = useRef(0);
  const [live, setLive] = useState("");

  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    const x = Math.min(W, Math.max(0, ((e.clientX - r.left) / r.width) * W));
    const y = Math.min(H, Math.max(0, ((e.clientY - r.top) / r.height) * H));
    return [x, y];
  };

  // One redraw per frame, however many samples came in
  const paint = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      setLive(curveThrough(points.current));
    });
  };

  const add = (raw: [number, number]) => {
    const prev = pen.current!;
    const p: [number, number] = [prev[0] + (raw[0] - prev[0]) * EASE, prev[1] + (raw[1] - prev[1]) * EASE];
    pen.current = p;
    const [lx, ly] = points.current[points.current.length - 1];
    if (Math.hypot(p[0] - lx, p[1] - ly) < MIN_STEP) return;
    points.current.push([round(p[0]), round(p[1])]);
  };

  const down = (e: React.PointerEvent) => {
    if (strokes.length >= GB_LIMITS.strokes) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Not a live pointer (some synthetic events): drawing still works without capture
    }
    const p = at(e);
    pen.current = p;
    points.current = [[round(p[0]), round(p[1])]];
    paint();
  };
  const move = (e: React.PointerEvent) => {
    if (!pen.current) return;
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const s of samples.length ? samples : [e.nativeEvent]) add(at(s));
    paint();
  };
  const up = (e?: React.PointerEvent) => {
    if (!pen.current) return;
    // Let the pen catch up to where the pointer lifted, so the stroke ends where it should
    if (e) {
      const end = at(e);
      for (let i = 0; i < 4; i++) add(end);
    }
    const pts = points.current;
    points.current = [];
    pen.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    setLive("");
    if (!pts.length) return;
    // A tap is a dot: a tiny stroke, so it still shows
    if (pts.length === 1) pts.push([round(Math.min(W, pts[0][0] + 0.6)), pts[0][1]]);
    const kept = fitPoints(pts, MAX_POINTS);
    const d = kept.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
    onChange((s) => (s.length < GB_LIMITS.strokes ? [...s, d] : s));
  };

  // The cards' ink: a soft bleed under a deeper core
  const ink = (d: string, key: string | number) => (
    <g key={key}>
      <path d={d} fill="none" stroke="#3557b7" strokeOpacity={0.4} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#1c2f7d" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );

  return (
    <div className="gb-dots relative">
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={strokes.length ? "Your signature" : "Signature pad, empty"}
        data-sound="none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => up()}
        className="relative block h-[96px] w-[224px] cursor-crosshair touch-none select-none"
      >
        {/* The line to sign on, marked with an ×, as on the guestbook's blank page */}
        <text x="6" y="57" fill="rgba(92,132,182,0.75)" style={{ font: "12px var(--font-handwriting), cursive" }}>
          ×
        </text>
        <path d="M16 58H162" stroke="rgba(92,132,182,0.7)" strokeWidth={0.8} strokeDasharray="2.4 2.4" />
        {strokes.map((d, i) => ink(smoothPath(d), i))}
        {live && ink(live, "live")}
      </svg>
      {!strokes.length && !live && (
        <span aria-hidden="true" className="pointer-events-none absolute left-6 top-6 font-handwriting text-[20px] leading-[24px] text-[rgba(92,132,182,0.8)]">
          Sign here
        </span>
      )}
    </div>
  );
}
