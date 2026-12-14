// ── Folder motion ─────────────────────────────────────────────────────────────
// Springs and the layout glide shared by the folders, their strip and the bottom sheet.
// The springs are sampled into CSS linear() curves (damping 0.8 and 0.62), so the browser
// still runs them on the compositor; where linear() isn't supported they fall back to a
// cubic-bezier with a little overshoot. The same curves live in globals.css as
// --spring-soft / --spring-lively for the CSS transitions.

/** Damping 0.8: settles with a 1.5% overshoot. Covers, lifts, the sheet. */
const SOFT =
  "linear(0, 0.022, 0.0781, 0.1557, 0.2451, 0.3391, 0.4324, 0.5213, 0.6035, 0.6775, 0.7427, 0.7991, 0.8469, 0.8868, 0.9194, 0.9455, 0.9661, 0.982, 0.9938, 1.0023, 1.0082, 1.012, 1.0141, 1.0151, 1.0151, 1.0145, 1.0134, 1.0121, 1.0107, 1.0093, 1.0079, 1.0066, 1.0054, 1.0044, 1.0035, 1.0027, 1)";

const linearSupported = () => typeof CSS !== "undefined" && CSS.supports("transition-timing-function", "linear(0, 1)");

export const springSoft = () => (linearSupported() ? SOFT : "cubic-bezier(0.22, 1.12, 0.36, 1)");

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
export function glide(root: HTMLElement | null, first: Rects) {
  if (!root || reducedMotion()) return;
  const easing = springSoft();
  root.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => {
    const a = first.get(el.dataset.flip!);
    if (!a) return;
    const b = el.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 760, easing });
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
    { duration: 820, easing: springSoft() },
  );
}
