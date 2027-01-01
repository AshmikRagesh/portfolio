"use client";

import { useEffect, useRef } from "react";

/** The prototype's own dodo: its eye follows the pointer and it blinks now and then. Its
 *  shoulders run off both sides, so whatever sits below reads as its body. */
export default function DodoHead({ className = "" }: { className?: string }) {
  const eye = useRef<SVGGElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const look = (e: PointerEvent) => {
      if (frame || e.pointerType !== "mouse") return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const el = eye.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        const a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
        el.style.transform = `translate(${Math.cos(a) * 7}px, ${Math.sin(a) * 7}px)`;
      });
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => {
      window.removeEventListener("pointermove", look);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <svg viewBox="50 0 690 390" aria-hidden="true" className={`block overflow-visible ${className}`}>
      <path d="M196 226H452C440 268 376 288 306 282 250 278 212 262 196 226Z" fill="#7FA60A" />
      <g fill="#00160D">
        <path d="M570 70C606 26 654 20 690 38 664 46 650 64 640 120Z" />
        <path d="M600 110C650 66 700 72 726 98 696 100 676 116 656 170Z" />
        <path d="M362 186C362 92 428 30 512 30 600 30 658 92 662 170 664 262 692 322 780 346 900 376 1060 384 1400 391H-1200C-500 388-120 384 80 374 300 362 402 346 404 270 400 236 362 230 362 186Z" />
      </g>
      <g stroke="#2B4A3B" strokeWidth="5" strokeLinecap="round" fill="none">
        {[[596, 232], [618, 258], [566, 284], [612, 300], [588, 326], [636, 332], [540, 322], [560, 352], [612, 358], [662, 354]].map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}q12 16 24 0`} />
        ))}
      </g>
      <path d="M520 76C470 68 440 98 404 110 340 82 236 76 168 108 96 140 66 208 82 290 87 314 111 318 120 295 134 260 164 240 214 238L470 242C538 242 588 206 590 156 592 110 562 82 520 76Z" fill="#C6FE1E" />
      <path d="M214 238L470 242C538 242 588 206 590 156 578 196 536 216 474 216H232Z" fill="#A5D911" />
      <path d="M254 88C222 91 194 97 168 108 96 140 66 208 82 290 87 314 111 318 120 295 134 260 164 240 214 238 246 196 228 138 254 88Z" fill="#00160D" />
      <path d="M112 178C124 150 144 132 172 122" stroke="#4A6456" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M404 111C424 148 420 194 398 226" stroke="#7FA60A" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M286 172C300 158 324 154 342 162 330 174 306 180 286 172Z" fill="#00160D" />
      <g className="dodo-blink">
        <g ref={eye} className="transition-transform duration-150 ease-out">
          <circle cx="504" cy="148" r="25" fill="#00160D" />
          <circle cx="495" cy="139" r="8" fill="#fff" />
        </g>
      </g>
    </svg>
  );
}
