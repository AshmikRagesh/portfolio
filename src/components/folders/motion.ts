// ── Folder motion ─────────────────────────────────────────────────────────────
// Springs and the layout glide shared by the folders, their strip and the bottom sheet.
// One calm ease-out for everything that moves a long way (no overshoot). globals.css has
// the matching --spring-soft / --spring-lively for the CSS transitions.

export const springSoft = () => "cubic-bezier(0.22, 1, 0.36, 1)";

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Phones get the bottom sheet instead of opening folders in place. */
export const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

export type Rects = Map<string, DOMRect>;

export function measure(root: HTMLElement | null): Rects {
  const m: Rects = new Map();
  root?.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => m.set(el.dataset.flip!, el.getBoundingClientRect()));
  return m;
}

/** Plays each [data-flip] element from where it was (first) to where it is now. */
export function glide(root: HTMLElement | null, first: Rects, duration = 640) {
  if (!root || reducedMotion()) return;
  const easing = springSoft();
  root.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => {
    const a = first.get(el.dataset.flip!);
    if (!a) return;
    const b = el.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration, easing });
  });
}

/** Grows or shrinks `el` from the rect `from` into its own place. */
export function morph(el: HTMLElement | null, from: DOMRect | undefined) {
  if (!el || !from || reducedMotion()) return;
  const to = el.getBoundingClientRect();
  if (!to.width || !to.height) return;
  el.animate(
    [
      {
        transformOrigin: "0 0",
        transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
      },
      { transformOrigin: "0 0", transform: "none" },
    ],
    { duration: 680, easing: springSoft() },
  );
}
