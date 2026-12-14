// ── Item card ─────────────────────────────────────────────────────────────────
// One item from a folder: a card in the strip and the folder's view, or a row in the
// phone's bottom sheet. Outside links open in a new tab; placeholders aren't links.

import type { FolderItem } from "@/content/folders";

export default function ItemCard({
  item,
  variant = "card",
  style,
  className = "",
}: {
  item: FolderItem;
  variant?: "card" | "wide" | "row";
  style?: React.CSSProperties;
  className?: string;
}) {
  const outside = item.href?.startsWith("http");
  const cls = `folder-card folder-card--${variant} ${className}`;
  const body = (
    <>
      <span className="folder-card-title">{item.title}</span>
      <span className="folder-card-summary">{item.summary}</span>
      <span className="folder-card-foot">
        <span className="folder-card-meta">{item.meta}</span>
        {item.source && (
          <span className="shrink-0" title={`Opens on ${item.source}`}>
            <span className="folder-card-source">{item.source} </span>↗
          </span>
        )}
      </span>
    </>
  );
  if (!item.href || item.placeholder) {
    return (
      <div className={cls} style={style} data-placeholder={item.placeholder ? "" : undefined}>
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
    >
      {body}
    </a>
  );
}
