// ── Item card ─────────────────────────────────────────────────────────────────
// One item from a folder, on a sheet of light paper: the title and summary at the top, an
// optional photo or demo video filling the rest, and (articles only) the date at the bottom. As a card in the strip, or as a
// row in the phone's bottom sheet. Outside links open in a new tab; placeholders aren't links.

import type { FolderItem } from "@/content/folders";
import FolderMedia from "./FolderMedia";

export default function ItemCard({
  item,
  variant = "card",
  style,
  className = "",
}: {
  item: FolderItem;
  variant?: "card" | "row";
  style?: React.CSSProperties;
  className?: string;
}) {
  const outside = item.href?.startsWith("http");
  const hasMedia = Boolean(item.media || item.placeholder);
  const cls = `folder-card folder-card--${variant} ${className}`;
  const body = (
    <>
      <span className="folder-card-body">
        <span className="folder-card-title">{item.title}</span>
        <span className="folder-card-summary">{item.summary}</span>
      </span>
      {item.comingSoon ? (
        <span className="folder-media folder-media--stamp" aria-hidden="true">
          <span className="folder-stamp">Coming soon</span>
        </span>
      ) : (
        <FolderMedia media={item.media} placeholder={item.placeholder} />
      )}
      {item.meta && (
        <span className="folder-card-foot">
          <span className="folder-card-meta">{item.meta}</span>
          {item.source && (
            <span className="shrink-0" title={`Opens on ${item.source}`}>
              <span className="folder-card-source">{item.source} </span>↗
            </span>
          )}
        </span>
      )}
    </>
  );
  const data = {
    "data-placeholder": item.placeholder ? "" : undefined,
    "data-media": hasMedia ? "" : undefined,
    // Products leave the date out: their title stays on one line. Articles get two lines.
    "data-title": item.meta ? "two" : "one",
  };
  if (!item.href || item.placeholder) {
    return (
      <div className={cls} style={style} {...data}>
        {body}
      </div>
    );
  }
  return (
    <a
      href={item.href}
      target={outside ? "_blank" : undefined}
      rel={outside ? "noopener noreferrer" : undefined}
      aria-label={outside ? `${item.title}. Opens on ${item.source ?? "another site"} in a new tab.` : undefined}
      className={cls}
      style={style}
      {...data}
    >
      {body}
    </a>
  );
}
