"use client";

// ── Folder media ──────────────────────────────────────────────────────────────
// The picture at the top of a folder's card: a photo, or a short demo video that plays
// muted on a loop while the card is on screen (and only shows its poster when the visitor
// prefers reduced motion). On a card it fills the space between the text and the date, cropped
// to fit (object-fit: cover), so every card's media is the same size whatever the file; in the
// phone sheet it's 4:3. Placeholders get an empty frame that says what's coming.

import { useEffect, useRef } from "react";
import { FilmStrip } from "@phosphor-icons/react";
import type { FolderMedia as Media } from "@/content/folders";
import { reducedMotion } from "./motion";

export default function FolderMedia({ media, placeholder }: { media?: Media; placeholder?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);

  // Play only while at least half the card is on screen
  useEffect(() => {
    const v = video.current;
    if (!v || reducedMotion()) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  if (!media) {
    if (!placeholder) return null;
    return (
      <span className="folder-media folder-media--empty" aria-hidden="true">
        <FilmStrip size={18} />
        <span>Demo coming soon</span>
      </span>
    );
  }

  if (media.kind === "video") {
    return (
      <span className="folder-media">
        <video
          ref={video}
          src={media.src}
          poster={media.poster}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={media.alt}
        />
      </span>
    );
  }

  return (
    <span className="folder-media">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={media.src} alt={media.alt} loading="lazy" decoding="async" />
    </span>
  );
}
