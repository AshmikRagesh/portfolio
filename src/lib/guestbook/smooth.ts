// ── Guestbook: smooth ink ─────────────────────────────────────────────────────
// Drawn signatures are stored as plain point lists ("M x y L x y …", what the API
// accepts). Drawn as straight segments they look jagged, so they're drawn through
// the midpoints with quadratic curves instead: each stored point becomes a control
// point, and the line flows through the halfway points between them. Paths that
// aren't plain point lists (the hand-made house signatures) are left as they are.

const POINTS_RE = /^M-?\d{1,3}(\.\d)? -?\d{1,3}(\.\d)?( L-?\d{1,3}(\.\d)? -?\d{1,3}(\.\d)?)*$/;

const r2 = (n: number) => Math.round(n * 100) / 100;

export function toPoints(d: string): [number, number][] {
  return d
    .slice(1)
    .split(" L")
    .map((pair) => pair.trim().split(" ").map(Number) as [number, number]);
}

/** A point list drawn as one smooth curve through its midpoints */
export function curveThrough(pts: [number, number][]): string {
  if (!pts.length) return "";
  if (pts.length < 3) return pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    d += ` Q${x} ${y} ${r2((x + nx) / 2)} ${r2((y + ny) / 2)}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return `${d} L${lx} ${ly}`;
}

/** A stored stroke, ready to draw: curved if it's a point list, untouched otherwise */
export function smoothPath(d: string): string {
  return POINTS_RE.test(d) ? curveThrough(toPoints(d)) : d;
}

/** Ramer–Douglas–Peucker: drop points that sit within eps of the line between their neighbours */
function simplify(pts: [number, number][], eps: number): [number, number][] {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0];
  const [bx, by] = pts[pts.length - 1];
  const len = Math.hypot(bx - ax, by - ay) || 1;
  let max = 0;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i];
    const dist = Math.abs((by - ay) * px - (bx - ax) * py + bx * ay - by * ax) / len;
    if (dist > max) {
      max = dist;
      at = i;
    }
  }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  return [...simplify(pts.slice(0, at + 1), eps).slice(0, -1), ...simplify(pts.slice(at), eps)];
}

/** Thin a stroke to at most `max` points, losing as little of its shape as possible */
export function fitPoints(pts: [number, number][], max: number): [number, number][] {
  let eps = 0.15;
  let out = simplify(pts, eps);
  while (out.length > max) {
    eps *= 1.4;
    out = simplify(pts, eps);
  }
  return out;
}
