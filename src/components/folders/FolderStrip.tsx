"use client";

// ── Folder strip ──────────────────────────────────────────────────────────────
// The open folder's cards, in one row beside it. Cards keep their size however many there
// are: what doesn't fit waits past the end under a small blur, and the row scrolls sideways
// to it. The blur goes at the end that has nothing more to show.

import { useEffect, useRef, useState } from "react";
import type { Folder } from "@/content/folders";
import ItemCard from "./ItemCard";

export default function FolderStrip({ folder, leaving }: { folder: Folder; leaving: boolean }) {
  const strip = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ before: false, after: false });

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const read = () => {
      const before = el.scrollLeft > 8;
      const after = el.scrollLeft + el.clientWidth < el.scrollWidth - 8;
      setMore((m) => (m.before === before && m.after === after ? m : { before, after }));
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    const size = new ResizeObserver(read);
    size.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      size.disconnect();
    };
  }, []);

  return (
    <div
      className="folder-strip-frame"
      data-more-before={more.before && !leaving ? "" : undefined}
      data-more-after={more.after && !leaving ? "" : undefined}
    >
      <div
        ref={strip}
        id={`folder-${folder.id}`}
        className="folder-strip"
        data-leaving={leaving ? "" : undefined}
        style={{ "--n": folder.items.length } as React.CSSProperties}
      >
        {folder.items.map((item, i) => (
          <ItemCard key={item.title} item={item} className="folder-strip-item" style={{ "--i": i } as React.CSSProperties} />
        ))}
      </div>
    </div>
  );
}
