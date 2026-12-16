"use client";

// ── Guestbook: signature pad ──────────────────────────────────────────────────
// Sign with a mouse, pen or finger, in the same 168×72 box the guestbook's signatures
// use, so a drawn signature is written out in ink on the card like the others. Each
// stroke is kept as an SVG path of absolute points to one decimal (what
// /api/guestbook accepts), with points closer than a pen-width dropped.

import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { GB_LIMITS } from "@/lib/guestbook/shared";

const W = 168;
const H = 72;
/** Most points one stroke keeps, so its path stays under the server's length cap */
const MAX_POINTS = 180;
const MIN_STEP = 1.2;

const round = (n: number) => Math.round(n * 10) / 10;

export default function SignaturePad({ strokes, onChange }: { strokes: string[]; onChange: Dispatch<SetStateAction<string[]>> }) {
  const svg = useRef<SVGSVGElement>(null);
  const points = useRef<[number, number][]>([]);
  const [live, setLive] = useState("");

  const at = (e: React.PointerEvent): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    const x = Math.min(W, Math.max(0, ((e.clientX - r.left) / r.width) * W));
    const y = Math.min(H, Math.max(0, ((e.clientY - r.top) / r.height) * H));
    return [round(x), round(y)];
  };
  const toPath = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

  const down = (e: React.PointerEvent) => {
    if (strokes.length >= GB_LIMITS.strokes) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Not a live pointer (some synthetic events): drawing still works without capture
    }
    points.current = [at(e)];
    setLive(toPath(points.current));
  };
  const move = (e: React.PointerEvent) => {
    if (!points.current.length || points.current.length >= MAX_POINTS) return;
    const p = at(e);
    const [lx, ly] = points.current[points.current.length - 1];
    if (Math.hypot(p[0] - lx, p[1] - ly) < MIN_STEP) return;
    points.current.push(p);
    setLive(toPath(points.current));
  };
  const up = () => {
    const pts = points.current;
    points.current = [];
    setLive("");
    if (!pts.length) return;
    // A tap is a dot: a tiny stroke, so it still shows
    if (pts.length === 1) pts.push([round(Math.min(W, pts[0][0] + 0.6)), pts[0][1]]);
    const d = toPath(pts);
    onChange((s) => (s.length < GB_LIMITS.strokes ? [...s, d] : s));
  };

  const ink = (d: string, key: string | number) => (
    <path key={key} d={d} fill="none" stroke="#1c2f7d" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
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
        onPointerCancel={up}
        className="relative block h-[96px] w-[224px] cursor-crosshair touch-none select-none"
      >
        {/* The line to sign on, marked with an ×, as on the guestbook's blank page */}
        <text x="6" y="57" fill="rgba(92,132,182,0.75)" style={{ font: "12px var(--font-handwriting), cursive" }}>
          ×
        </text>
        <path d="M16 58H162" stroke="rgba(92,132,182,0.7)" strokeWidth={0.8} strokeDasharray="2.4 2.4" />
        {strokes.map(ink)}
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
