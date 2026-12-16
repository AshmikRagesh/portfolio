/**
 * The site's one chevron for anything that pages (carousels, rails, the lightbox, the trips
 * book): a plain 24-grid chevron, 1.8 stroke, round caps. Use this rather than an icon set's
 * chevron or a hand-drawn one, so every pager looks the same.
 */
type Dir = "left" | "right" | "up" | "down";

const PATH: Record<Dir, string> = {
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
};

export default function ChevronIcon({ dir, size = 18, className }: { dir: Dir; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATH[dir]} />
    </svg>
  );
}
