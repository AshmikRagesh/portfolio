// Ashmik's body: one smooth 3D shape over a skeleton, drawn by the same light and ink as the
// island. The design is the pixel portrait in my-portfolio/character/final, and the
// measurements are its pixels: he stands 98 high, faces +z, and his left is +x.
// What he does with it is in acts.js; where he goes is in character.js.
import * as T from "three";

const { sin, cos, PI, abs, max, min, sqrt, exp, hypot } = Math;
export const TALL = 98;
const INK = { skin: "#f6c096", skin2: "#e2a276", skin3: "#c37c52", lip: "#934a3b", iris: "#4b2418", white: "#fbf3ea", hair: "#2a1233", hair2: "#5e3a6a", hair3: "#170820", hair4: "#3c1a48", blush: "#e8a27c", tee: "#1b0a22", tee2: "#12061a", trim: "#d8c8e0", trim2: "#9a82a6", jean: "#291d3e", jean2: "#1b122c", jean3: "#5a4878", red: "#e02c50", red2: "#8f1933", black: "#190a1e", rod: "#b5573c", grip: "#5a2a30", steel: "#9aa3c4", ember: "#ff8a3c" };

// ── Bones: where each joint is when he stands straight ──
const REST = {
  hips: [0, 43, 0], chest: [0, 54, 0], neck: [0, 71, -0.6], head: [0, 76, 0.2], eyes: [0, 84.4, 0], lids: [0, 84.4, 0], mouth: [0, 79, 0],
  armL: [11, 67.4, 0], foreL: [11, 54, 0], handL: [11, 41.8, 0], tipL: [11, 37, 0.9], tip2L: [11, 34.2, 0.9], curlL: [11, 37, -1.6], curl2L: [11, 34.4, -1.6],
  armR: [-11, 67.4, 0], foreR: [-11, 54, 0], handR: [-11, 41.8, 0], tipR: [-11, 37, 0.9], tip2R: [-11, 34.2, 0.9], curlR: [-11, 37, -1.6], curl2R: [-11, 34.4, -1.6],
  legL: [5, 43, 0], shinL: [5, 24.4, 0], footL: [5, 6, 0], legR: [-5, 43, 0], shinR: [-5, 24.4, 0], footR: [-5, 6, 0],
  prop: [0, 0, 0], ball: [0, 0, 0],
};
const BONES = Object.keys(REST), at = Object.fromEntries(BONES.map((b, i) => [b, i]));
const HEAD = 1.16, BIG = new T.Vector3(HEAD, HEAD, HEAD), UP_ARM = 13.4, FORE = 12.2, THIGH = 18.6, SHIN = 18.4;

// ── Skin and clothes ──────────────────────────────────────────────────────────
class Cloth {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.d = []; this.id = 700; this.kind = 0; }
  tri(a, b, c) { for (const v of [a, b, c]) { this.p.push(...v.p); this.n.push(...v.n); this.c.push(...v.c); this.b.push(...v.b); this.d.push(this.id, this.kind, v.e ?? 0); } }
  /** A tube through rings: { c: middle, u, v: its two half-widths, col, b: [bone, bone, how much of the second], q: squareness } */
  loft(rings, { seg = 18, tint, fold, same = false, open = false } = {}) {
    if (!same) this.id++; const R = rings.map((r) => ({ q: 2, ...r })), P = R.map((r) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * 2 * PI, x = Math.sign(cos(a)) * abs(cos(a)) ** (2 / r.q), y = Math.sign(sin(a)) * abs(sin(a)) ** (2 / r.q); const g = 1 + (fold ? fold(a, r.c[1]) / 6 : 0); return [0, 1, 2].map((k) => r.c[k] + (r.u[k] * x + r.v[k] * y) * g); }));
    const vec = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };
    const N = P.map((ring, j) => ring.map((p, i) => { const along = vec(P[max(0, j - 1)][i], P[min(P.length - 1, j + 1)][i]), round = vec(ring[(i + seg - 1) % seg], ring[(i + 1) % seg]); let n = cross(round, along); if (hypot(...n) < 1e-6) n = along; n = unit(n); const out = vec(R[j].c, p); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map((x) => -x); return n; }));
    const V = (j, i) => { i %= seg; const col = tint?.(P[j][i], j, i) ?? R[j].col; return { p: P[j][i], n: N[j][i], c: rgb(col), b: bone(R[j].b), e: R[j].e }; };
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < seg; i++) { this.tri(V(j, i), V(j, i + 1), V(j + 1, i + 1)); this.tri(V(j, i), V(j + 1, i + 1), V(j + 1, i)); }
    if (!open) for (const [j, s] of [[0, -1], [R.length - 1, 1]]) { const n = unit(vec(R[j ? j - 1 : 1].c, R[j].c)).map((x) => x * (s < 0 || j ? 1 : 1)), mid = { p: R[j].c, n, c: rgb(R[j].cap ?? R[j].col), b: bone(R[j].b), e: R[j].e }; for (let i = 0; i < seg; i++) this.tri(mid, { ...V(j, i), n, c: mid.c }, { ...V(j, i + 1), n, c: mid.c }); }
    return this;
  }
  /** Upright tube: [y, half-width, half-depth, x, z] */
  stack(list, col, b, o = {}) { return this.loft(list.map(([y, rx, rz = rx, x = 0, z = 0]) => ({ c: [x, y, z], u: [rx, 0, 0], v: [0, 0, rz], col: typeof col === "function" ? col(y) : col, b: typeof b === "function" ? b(y) : b, q: o.q ?? 2, e: o.e })), o); }
  tube(a, b, r0, r1, col, bn, o = {}) { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new T.Vector3(abs(d.y) > 0.9 ? 1 : 0, abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u), n = o.n ?? 1; return this.loft(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, r = r0 + (r1 - r0) * t; return { c: a.map((x, k) => x + (b[k] - x) * t), u: u.toArray().map((x) => x * r), v: v.toArray().map((x) => x * r), col, b: bn, e: o.e }; }), { seg: 10, ...o }); }
  ball(c, r, col, b, o = {}) { const R = Array.isArray(r) ? r : [r, r, r], n = 10; return this.loft(Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * PI, s = max(0.02, sin(a)); return { c: [c[0], c[1] - cos(a) * R[1], c[2]], u: [R[0] * s, 0, 0], v: [0, 0, R[2] * s], col, b, e: o.e }; }), { seg: 16, ...o }); }
  /** A patch laid on a surface. on(x, y) gives { p, n } */
  patch(x0, y0, x1, y1, col, b, on, n = 2) { const c = rgb(col), B = bone(b), v = (i, j) => ({ ...on(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / n), c, b: B }); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { this.tri(v(i, j), v(i + 1, j), v(i + 1, j + 1)); this.tri(v(i, j), v(i + 1, j + 1), v(i, j + 1)); } return this; }
  geometry() { const g = new T.BufferGeometry(); for (const [k, a, n] of [["position", this.p, 3], ["normal", this.n, 3], ["col", this.c, 3], ["bon", this.b, 3], ["dat", this.d, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return g; }
}
const rgb = (name) => { const c = new T.Color(INK[name] ?? name); return [c.r, c.g, c.b]; };
const bone = (b) => (Array.isArray(b) ? [at[b[0]], at[b[1]], b[2]] : [at[b], at[b], 0]);
const mix = (a, b, t) => a + (b - a) * t, hill = (x, m, w) => exp(-(((x - m) / w) ** 2));
/** More rings between the given ones, on a smooth curve, so cloth can fold */
const fine = (L, n) => { const o = []; for (let i = 0; i < L.length - 1; i++) { const p = [L[max(0, i - 1)], L[i], L[i + 1], L[min(L.length - 1, i + 2)]]; for (let j = 0; j < n; j++) { const t = j / n; o.push([0, 1, 2, 3, 4].map((k) => { const [a, b, c, d] = p.map((r) => r[k] ?? 0); return k ? 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) : b + (c - b) * t; })); } } o.push([0, 1, 2, 3, 4].map((k) => L[L.length - 1][k] ?? 0)); return o; };
const ramp = (x, a, b) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The surface of a stack at a height, seen from the front (or the back) */
const front = (list, lift = 0.12, s = 1) => (x, y) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] < y) i++; const a = list[i], b = list[i + 1], t = min(1, max(0, (y - a[0]) / (b[0] - a[0]))), m = (k) => (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * t, rx = m(1), rz = m(2), u = max(-0.98, min(0.98, x / rx)), z = sqrt(1 - u * u); const n = new T.Vector3(u / rx, 0, (s * z) / rz).normalize(); return { p: [x, y, m(4) + s * (rz * z + lift)], n: n.toArray() }; };

const TEE = [[42.4, 9.9, 7.2], [45, 9.8, 7.1], [49, 9.4, 6.7], [54, 9.3, 6.5], [59, 9.9, 6.7], [64, 10.6, 6.6], [67.5, 10.6, 6], [70, 8.4, 5], [71.6, 4.9, 4.2]];
const FACE = [[75.8, 2.6, 2.4, 0, 3.4], [77, 4.6, 4.4, 0, 2.5], [79, 6.1, 6.3, 0, 1.4], [81.5, 7.2, 7.5, 0, 0.6], [84.5, 7.8, 8.1, 0, 0.1], [88, 7.9, 8.2, 0, 0], [91, 7.2, 7.6, 0, -0.2], [93.6, 5, 5.4, 0, -0.4], [95, 2, 2.2, 0, -0.5]];

function body() {
  const C = new Cloth();
  // trousers: loose, with a crease down the front and a break at the shoe
  C.stack([[37.5, 6, 5], [40, 9.2, 6.6], [44, 9.5, 6.8], [48, 8.6, 6.1]], "jean", "hips"); const hipId = C.id;
  for (const s of [1, -1]) { const k = s > 0 ? "L" : "R", x = 5 * s; C.id = hipId;
    C.stack(fine([[45, 4.2, 5.4, x * 0.9], [41, 5, 5.9, x * 0.98], [36, 5, 5.8, x, 0.1], [30, 4.5, 5.1, x, 0.2], [26, 4.2, 4.7, x, 0.3], [22.4, 4.1, 4.6, x, 0.1], [18, 4.3, 4.9, x, -0.4], [12, 4.2, 4.8, x, -0.2], [8, 4.4, 5, x, 0.1], [5.8, 4.6, 5.3, x, 0.2]], 5), "jean", (y) => (y > 34 ? [`leg${k}`, "hips", ramp(y, 38, 46) * 0.75] : y > 14 ? [`leg${k}`, `shin${k}`, ramp(-y, -28, -21)] : [`shin${k}`, `foot${k}`, ramp(-y, -9, -4) * 0.4]),
      { same: true, seg: 20, fold: (a, y) => 0.22 * sin(y * 1.5 + 2.2 * sin(a + s) + s) * hill(y, 25, 4) + 0.28 * sin(y * 1.9 + 1.6 * cos(a * 2 + s)) * hill(y, 9.4, 3) + 0.3 * sin(a * 3 + y * 0.5) * hill(y, 39, 5), tint: (p, j, i) => { const a = (i / 20) * 2 * PI; return cos(a - PI / 2) > 0.98 && p[1] < 42 ? "jean3" : cos(a - (s > 0 ? PI : 0)) > 0.75 || (p[1] < 7 && j % 2) ? "jean2" : "jean"; } });
    C.tube([x + 3.6 * s, 43.4, 4.6], [x + 5.1 * s, 38.6, 2.4], 0.3, 0.3, "jean3", "hips", { same: true, seg: 5 });
  }
  for (const s of [1, -1]) { const k = s > 0 ? "L" : "R", x = 5 * s, b = `foot${k}`; // red shoes, white toes and soles
    const sole = (y, g, col) => ({ c: [x + 0.3 * s, y, 2.8], u: [3.9 + g, 0, 0], v: [0, 0, 8 + g], col, b, q: 2.5 }); C.loft([sole(0, -0.4, "trim"), sole(0.7, 0, "trim"), sole(0.8, 0, "white"), sole(2.1, -0.1, "white")], { seg: 24 });
    const up = [[-4.8, 3.2, 1.6], [-4.3, 5.4, 2.9], [-2, 6.8, 3.4], [1, 6.9, 3.5], [3.6, 5.8, 3.6], [6, 5, 3.6], [8.4, 4.3, 3.3], [8.6, 4.2, 3.2], [10.4, 2.8, 2]]; C.loft(up.map(([z, h, w]) => ({ c: [x + 0.3 * s, 1.6, z], u: [w, 0, 0], v: [0, h - 1.6, 0], col: z > 8.5 ? "white" : "red", b, q: 2.2 })), { seg: 18 });
    for (const [z, y] of [[2.6, 6.55], [4.1, 5.8], [5.4, 5.15]]) C.tube([x - 1.7 + 0.3 * s, y, z], [x + 1.7 + 0.3 * s, y, z], 0.42, 0.42, "white", b, { same: true, seg: 6 }); }
  // the tee: oversized, a dotted hem, the pointer on the chest
  const tb = (y) => ["hips", "chest", ramp(y, 44, 56)]; C.stack(fine(TEE, 5), (y) => (y < 43 ? "tee2" : "tee"), tb, { seg: 36, q: 2.2, fold: (a, y) => 0.42 * sin(a * 7 + 1 + y * 0.12) * ramp(-y, -56, -43) + 0.32 * sin(y * 0.9 + 3 * abs(cos(a)) + 1) * hill(y, 51, 6) * abs(cos(a)) + 0.24 * sin(a * 5 + y * 0.6) * hill(y, 62, 5) * (1 - abs(sin(a))) }); const on = front(TEE.map(([y, a, b]) => [y, a * 1.03, b * 1.03]), 0.16), back = front(TEE.map(([y, a, b]) => [y, a * 1.05, b * 1.05]), 0.16, -1);
  for (let x = -8; x <= 8; x += 2) { C.patch(x - 0.5, 44.2, x + 0.5, 45.3, "trim", ["hips", "chest", 0], on, 1); C.patch(x - 0.5, 44.2, x + 0.5, 45.3, "trim", ["hips", "chest", 0], back, 1); }
  ["X......", "XX.....", "XXX....", "XXXX...", "XXXXX..", "XXXXXX.", "XXXX...", "X.YX...", "...YX.."].forEach((row, j) => [...row].forEach((q, i) => { if (q !== ".") C.patch(-3.4 + i, 63.4 - j, -2.4 + i, 64.4 - j, q === "X" ? "trim" : "trim2", ["hips", "chest", 1], on, 1); }));
  C.stack([[70.6, 5.6, 4.9, 0, 0.1], [71.6, 5.3, 4.8, 0, 0.1], [72.6, 4.7, 4.4, 0, 0.1]], "trim", "chest"); C.stack([[66, 3.6, 3.6, 0, -0.4], [71, 3.7, 3.7, 0, -0.3], [76, 3.8, 3.9, 0, 0], [80, 4, 4, 0, 0]], "skin3", (y) => ["neck", "head", ramp(y, 73, 78)]);
  // arms and hands
  for (const s of [1, -1]) { const k = s > 0 ? "L" : "R", x = 11 * s, arm = `arm${k}`, fore = `fore${k}`, h = `hand${k}`;
    C.stack(fine([[71, 2, 2.8, x * 0.76], [70, 3.4, 3.9, x * 0.84], [67.6, 4.1, 4.5, x * 0.94], [63, 4.1, 4.6, x], [58, 4.2, 4.7, x], [54.2, 4.4, 4.9, x]], 4), "tee", (y) => [arm, "chest", ramp(y, 64, 71) * 0.7], { fold: (a, y) => 0.36 * sin(y * 1.1 + 2.4 * sin(a + s)) * hill(y, 61, 5) + 0.3 * sin(a * 5 + s) * ramp(-y, -60, -54) }); C.stack([[56.8, 4.4, 4.9, x], [55.6, 4.5, 5, x]], "trim", arm, { same: true, open: true });
    C.stack(fine([[60, 2.9, 3, x], [54, 2.6, 2.9, x], [51, 2.8, 3.2, x, 0.2], [47.4, 2.4, 2.7, x, 0.1], [44, 1.8, 2.1, x], [41, 1.8, 2.2, x]], 3), "skin", (y) => [arm, fore, ramp(-y, -56.5, -51.5)], { seg: 14 });
    C.stack([[43, 1.8, 2.1, x], [41, 1.95, 2.8, x, 0.1], [38.4, 2, 3.6, x, 0], [36.4, 1.75, 3.6, x, -0.1]], "skin", (y) => [fore, h, ramp(-y, -43.5, -41.5)], { seg: 14 }); const id = C.id;
    for (const [f, f2, z, l] of [[`tip${k}`, `tip2${k}`, 2.5, 6.2], [`tip${k}`, `tip2${k}`, 0.8, 7], [`curl${k}`, `curl2${k}`, -0.9, 6.6], [`curl${k}`, `curl2${k}`, -2.6, 5.2]]) { C.id += 0.25; C.stack([[37.8, 1.25, 0.92, x, z * 0.95], [36, 1.25, 0.95, x, z], [34.4, 1.2, 0.92, x, z], [33.2, 1.12, 0.9, x, z], [38.2 - l, 1, 0.84, x, z], [37.6 - l, 0.5, 0.45, x, z]], (y) => (y < 38.4 - l ? "skin" : "skin"), (y) => [f, f2, ramp(-y, -35.2, -33.4)], { seg: 9, same: true }); } C.id = id; C.tube([x - 0.4 * s, 40.4, 2.6], [x - 1.9 * s, 35.8, 4.7], 1.35, 0.95, "skin", h, { same: true, n: 2, seg: 8 });
    if (s > 0) { C.stack([[45.6, 2.5, 2.8, x], [43.2, 2.4, 2.7, x]], "black", fore, { seg: 14 }); C.loft([{ c: [x + 2.2, 44.4, 0], u: [0, 1.5, 0], v: [0, 0, 1.5], col: "black", b: fore }, { c: [x + 2.9, 44.4, 0], u: [0, 1.4, 0], v: [0, 0, 1.4], col: "white", b: fore }], { seg: 10, same: true }); } }
  // the head: a soft jaw, ears, eyes that look about, and the glasses
  C.stack(FACE, "skin", "head", { seg: 24, tint: (p) => (p[1] < 77.5 ? "skin2" : "skin") }); const on2 = front(FACE, 0.1), head = C.id;
  C.loft([{ c: [0, 84.6, 7.6], u: [0.5, 0, 0], v: [0, 0.4, 0], col: "skin", b: "head" }, { c: [0, 82.4, 8.9], u: [1, 0, 0], v: [0, 0.8, 0.3], col: "skin", b: "head" }, { c: [0, 81.4, 8.7], u: [1.1, 0, 0], v: [0, 0.6, 0.4], col: "skin2", b: "head" }, { c: [0, 80.9, 7], u: [0.6, 0, 0], v: [0, 0.4, 0.3], col: "skin2", b: "head" }], { same: true, seg: 10 });
  for (const s of [1, -1]) { C.id = head + 40; C.ball([7.9 * s, 83.6, -0.6], [1.2, 2.5, 1.7], "skin2", "head", { same: true }); C.id = head;
    C.patch(1.8 * s, 83.1, 5.3 * s, 85.3, "white", "eyes", on2, 4); C.patch(2.75 * s, 83, 4.45 * s, 85.3, "iris", "eyes", front(FACE, 0.2), 2); C.patch(3.2 * s, 83.3, 4 * s, 84.6, "black", "eyes", front(FACE, 0.26), 1); C.patch(3.5, 84.5, 4.05, 85.05, "white", "eyes", (u, v) => front(FACE, 0.32)(s > 0 ? u : u - 7.1, v), 1);
    C.patch(1.6 * s, 85.1, 5.6 * s, 85.8, "hair3", "eyes", front(FACE, 0.28), 4); C.patch(1.5 * s, 88, 5.9 * s, 89, "hair", "head", (u, v) => front(FACE, 0.3)(u, v - 0.05 * (abs(u) - 3) ** 2), 5); C.patch(4.2 * s, 79.7, 6 * s, 81.1, "blush", "head", front(FACE, 0.08), 3); C.ball([8.5 * s, 83.6, -0.5], [0.8, 1.4, 0.9], "skin3", "head", { same: true });
    C.patch(1.9 * s, 83.4, 5.5 * s, 84.3, "hair3", "lids", (u, v) => front(FACE, 0.34)(u, v + 0.16 * (abs(u) - 3.7) ** 2), 6); // the eye when it is shut: one curved line
    // a rounded frame round each eye, and an arm back to the ear
    const pts = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * PI, q = (v) => Math.sign(v) * abs(v) ** 0.55, x = 3.9 * s + 3.4 * q(cos(a)), y = 84.3 + 2.8 * q(sin(a)); return [x, y, 9.35 - 0.045 * x * x]; }); const n = [0.15 * s, 0, 0.99];
    pts.forEach((p, i) => { const q = pts[(i + 1) % 20], o = (v, g, d) => ({ p: [3.9 * s + (v[0] - 3.9 * s) * g, 84.3 + (v[1] - 84.3) * g, v[2] - d], n, c: rgb("black"), b: bone("head") }); C.tri(o(p, 1.06, 0), o(q, 1.06, 0), o(q, 0.8, 0)); C.tri(o(p, 1.06, 0), o(q, 0.8, 0), o(p, 0.8, 0)); C.tri(o(p, 1.06, 0), o(q, 1.06, 0), o(q, 1.06, 0.9)); C.tri(o(p, 1.06, 0), o(q, 1.06, 0.9), o(p, 1.06, 0.9)); });
    C.tube([7.2 * s, 85.4, 7.1], [8.2 * s, 85, -0.4], 0.42, 0.42, "black", "head", { same: true, seg: 6 }); }
  C.tube([-0.9, 85, 9.3], [0.9, 85, 9.3], 0.45, 0.45, "black", "head", { same: true, seg: 6 }); C.patch(-2.1, 78.7, 2.1, 79.4, "lip", "mouth", (u, v) => front(FACE, 0.14)(u, v + 0.13 * u * u - 0.1), 6);
  hair(C);
  // ── things he holds. kind: only drawn when he has it ──
  const held = (kind, fn) => { C.kind = kind; fn(); C.kind = 0; };
  held(1, () => { C.tube([0, -5.5, 0], [0, 6, 0], 1, 1, "red", "prop", { n: 2 }); C.ball([-1, 6, 0], [1.9, 1.7, 1.7], "red", "prop", { same: true }); C.ball([-1, -5.5, 0], [1.9, 1.7, 1.7], "red", "prop", { same: true }); });
  held(2, () => { C.tube([0, 0, 0], [0, 5.4, 0], 0.55, 0.55, "white", "prop"); C.tube([0, 5.4, 0], [0, 6.6, 0], 0.62, 0.55, "ember", "prop", { same: true, e: 1 }); });
  held(3, () => { C.tube([0, -9, 0], [0, 7, 0], 1.05, 0.95, "grip", "prop"); C.tube([0, 7, 0], [0, 58, 0], 0.7, 0.32, "rod", "prop", { n: 6, same: true }); C.ball([0, 6, 1.7], [1.5, 1.5, 1.2], "steel", "prop", { same: true }); });
  held(4, () => { C.stack([[-12, 5.8], [-10, 6.2], [-4, 6.2], [-2, 5.6]], "red", "prop"); C.tube([0, -10, 5], [0, -2, 17], 1.4, 1, "red", "prop"); C.tube([0, -2, 17], [0, -1.4, 18.6], 2.2, 2.6, "red2", "prop", { same: true }); const h = [[0, -3, -5.4], [0, 0.4, -4.4], [0, 1.6, 0], [0, 0.2, 4], [0, -3, 5]]; for (let i = 0; i < 4; i++) C.tube(h[i], h[i + 1], 0.8, 0.8, "red2", "prop", { same: true, seg: 6 }); });
  held(5, () => { C.ball([0, 0, 0], 7.6, "white", "ball"); for (const v of [[0, 1, 0], [0, -1, 0], ...[0, 1, 2, 3, 4].flatMap((i) => [[0.894 * cos(i * 1.257), 0.447, 0.894 * sin(i * 1.257)], [0.894 * cos(i * 1.257 + 0.628), -0.447, 0.894 * sin(i * 1.257 + 0.628)]])]) { const n = new T.Vector3(...v), u = new T.Vector3(v[1], v[2], v[0]).cross(n).normalize(), w = n.clone().cross(u); C.loft([7.45, 7.75].map((r) => ({ c: v.map((x) => x * r), u: u.toArray().map((x) => x * (r > 7.5 ? 2.2 : 2.7)), v: w.toArray().map((x) => x * (r > 7.5 ? 2.2 : 2.7)), col: "tee", b: "ball" })), { seg: 5, same: true }); } });
  held(6, () => { C.ball([0, 0.4, 0], [1.7, 1.7, 1.7], "red", "ball"); C.ball([0, -0.8, 0], [1.74, 1.1, 1.74], "white", "ball", { same: true }); C.tube([0, 1.6, 0], [0, 4, 0], 0.35, 0.3, "white", "ball", { same: true, seg: 6 }); });
  return C.geometry();
}
/** Short, with a parting: two fronts that sweep to the temples in soft uneven locks, over the ears, close at the neck */
function hair(C) {
  C.id += 60; const U = 72, V = 34, part = 0.12, jag = (a) => abs(sin(a * 7.3 + 1)) * 1.1 + abs(sin(a * 12.7 + 2.2)) * 0.6, line = (a) => { const s = abs(a - part * 0.5); return (s < 1.1 ? 94.6 - 2.4 * ramp(s, 0.04, 0.6) - 3 * ramp(s, 0.6, 1.1) : s < 1.75 ? 89.2 - 2.8 * ramp(s, 1.1, 1.4) - 2 * ramp(s, 1.62, 1.75) : 84.4 - 7.6 * ramp(s, 1.75, 2.4)) - jag(a) * ramp(s, 0.2, 0.5); };
  const P = (i, j) => { // a: round from the front, his left positive. e: from the crown down
    const a = (i / U) * 2 * PI - PI, e = (j / V) * 2.35, dy = cos(e), r = sin(e), d = a - part, sweep = abs(d) * 4.6 + e * 2.2 + sin(a * 3.1) * 0.8, lock = sin(sweep) * 0.62 + sin(sweep * 2.3 + 1.7) * 0.34, y = 86.4 + dy * 10, fr = cos(a) > 0 ? 1 : 0, over = ramp(y, line(a) - 0.6, line(a) + 0.5), split = exp(-((d * min(1.3, r * 1.6)) ** 2) / 0.012) * ramp(r, 0.02, 0.3) * fr;
    const puff = 1.1 * ramp(abs(d), 0.1, 0.55) * (1 - ramp(abs(d), 0.8, 1.7)) * ramp(e, 0.25, 0.8), R = 9.4 + 0.5 * ramp(r, 0.5, 0.9) * (dy > 0 ? 1 : 0) + lock * ramp(e, 0.1, 0.6) * 0.8 + puff - split * 0.9, k = over + (1 - over) * 0.7; return { p: [sin(a) * r * R * 0.94 * k, 86.4 + dy * (9.7 + lock * 0.55 + 0.7 * ramp(abs(d), 0.1, 0.9) * fr - split * 0.7) * (over + (1 - over) * 0.86), cos(a) * r * R * k - 0.4], s: sin(sweep), e, on: over, split }; };
  const G = Array.from({ length: U + 1 }, (_, i) => Array.from({ length: V + 1 }, (_, j) => P(i, j))), g3 = (i, j) => new T.Vector3(...G[((i % U) + U) % U][j].p);
  const nrm = (i, j) => { const n = g3(i + 1, j).sub(g3(i - 1, j)).cross(g3(i, min(V, j + 1)).sub(g3(i, max(0, j - 1)))), o = g3(i, j).sub(new T.Vector3(0, 86, 0)); if (n.lengthSq() < 1e-8) return [0, 1, 0]; n.normalize(); return (n.dot(o) < 0 ? n.negate() : n).toArray(); };
  const v = (i, j) => { const g = G[i][j]; return { p: g.p, n: nrm(i, j), c: rgb(g.split > 0.45 ? "hair3" : g.s > 0.8 && g.e > 0.5 && g.e < 1.1 ? "hair2" : "hair"), b: bone("head") }; };
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { if (max(G[i][j].on, G[i + 1][j].on, G[i][j + 1].on, G[i + 1][j + 1].on) < 0.02) continue; C.tri(v(i, j), v(i + 1, j), v(i + 1, j + 1)); C.tri(v(i, j), v(i + 1, j + 1), v(i, j + 1)); }
  // locks: swept from the parting to the temples, and from the crown down the back. Their ends break the outline
  const at3 = (a, e, h) => [sin(a) * sin(e) * (9.7 + h) * 0.94, 86.4 + cos(e) * (9.9 + h), cos(a) * sin(e) * (9.7 + h) - 0.4], rnd = (n) => { const v = sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
  for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 22, a1 = part + side * (0.24 + q * 2.85 + (rnd(i) - 0.5) * 0.1), wrap = min(1, abs(a1 - part) / 1.4), a0 = part + (a1 - part) * mix(0.3, 0.72, wrap), end = Math.acos(max(-0.95, min(0.95, (line(a1) - (0.2 + rnd(i + 50) * 0.9) * mix(0.5, 1.4, wrap) - 86.4) / 10.4))), e0 = mix(0.3, 0.62, rnd(i + 9)), W = mix(1.5, 2.3, rnd(i + 20)), up = mix(0.3, 0.8, rnd(i + 70)), n = 8, col = rnd(i + 5) > 0.72 ? "hair4" : rnd(i + 5) < 0.2 ? "hair3" : "hair", c = Array.from({ length: n + 1 }, (_, j) => { const t = j / n; return at3(a0 + (a1 - a0) * t ** 0.8, e0 + (end - e0) * t, 0.1 + up * sin(PI * t ** 0.7) * 0.8 + 0.5 * t * t); });
    C.loft(c.map((p, j) => { const t = j / n, d = new T.Vector3(...c[min(n, j + 1)]).sub(new T.Vector3(...c[max(0, j - 1)])).normalize(), o = new T.Vector3(p[0], p[1] - 86.4, p[2]).normalize(), u = d.clone().cross(o).normalize(), w = W * sin(PI * min(1, 0.22 + t * 0.6)) * (1 - t ** 5) + 0.1; return { c: p, u: u.toArray().map((x) => x * w), v: o.toArray().map((x) => x * mix(0.5, 0.28, t) * 1.3), col: t > 0.28 && t < 0.46 && rnd(i + 5) > 0.5 ? "hair2" : col, b: "head" }; }), { seg: 7, same: true }); }
}

// ── Drawing ───────────────────────────────────────────────────────────────────
const VERT = `in vec3 col,bon,dat; uniform mat4 uVP; uniform mat4 uB[${BONES.length}]; uniform float uKind,uKind2,uWarp,uSize; out vec3 vC; out vec3 vN; flat out vec2 vD; out float vH;
void main(){ vH=step(73.5,position.y); mat4 a=uB[int(bon.x+.5)], b=uB[int(bon.y+.5)]; vec4 p=mix(a*vec4(position,1.),b*vec4(position,1.),bon.z); vN=mix(mat3(a)*normal,mat3(b)*normal,bon.z); vC=col; vD=vec2(dat.x,dat.z);
 if(dat.y>.5&&abs(dat.y-uKind)>.5&&abs(dat.y-uKind2)>.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float n=sin(position.x*2.1+position.z*1.3)+sin(position.x*5.3-position.z*3.1); p.y+=uWarp*uWarp*uSize*(.10+.16*n); gl_Position=uVP*p; }`;
const FRAG = `precision highp float; in vec3 vC; in vec3 vN; flat in vec2 vD; in float vH; uniform float uWarp; uniform vec3 uVD; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; float h(float n){ return fract(sin(n*91.7)*4371.5); }
void main(){ float c=floor(gl_FragCoord.x/3.); if(uWarp>0.&&h(c)*.92+.06<uWarp) discard; vec3 n=normalize(vN); if(!gl_FrontFacing&&dot(n,uVD)<0.) n=-n; float e=1.-max(0.,dot(n,uVD)); vec3 b=vC+(vec3(.50,.42,.78)-vC*.4)*smoothstep(.5,.95,e)*.42*(1.-smoothstep(.2,.55,dot(vC,vec3(.3,.6,.1)))); vec3 k=mix(b,vec3(.86,.84,1.),uWarp*step(.45,h(c+5.))); o0=vec4(k,max(vD.y,uWarp*.9)); o1=vec4(n*.5+.5,1.); o2=vec4(fract(vD.x*.0390625),fract(vD.x/512.),vH>.5?.26:.22,1.); }`;

const v3 = () => new T.Vector3(), _a = v3(), _b = v3(), _c = v3(), _d = v3(), X = v3(), Y = v3(), Z = v3(), _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, "YXZ"), _m = new T.Matrix4(), ONE = v3().set(1, 1, 1);
let shape = null;

export class Figure {
  constructor(uVP, uVD) {
    this.w = Object.fromEntries(BONES.map((b) => [b, new T.Matrix4()])); this.mats = BONES.map(() => new T.Matrix4()); this.q = Object.fromEntries(BONES.map((b) => [b, new T.Quaternion()])); this.at = Object.fromEntries(BONES.map((b) => [b, v3().set(...REST[b])]));
    this.u = { uVP, uB: { value: this.mats }, uKind: { value: 0 }, uKind2: { value: 0 }, uVD, uWarp: { value: 0 }, uSize: { value: 1 } };
    this.mesh = new T.Mesh((shape ??= body()).clone(), new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, side: T.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.visible = false;
    // the fishing line: a thin ribbon hanging from the rod's tip to its float
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(12 * 6 * 3), 3)); this.line = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { uVP }, side: T.DoubleSide, vertexShader: `uniform mat4 uVP; void main(){ gl_Position=uVP*vec4(position,1.); }`, fragmentShader: `precision highp float; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; void main(){ o0=vec4(.30,.22,.48,1.); o1=vec4(.5,1.,.5,1.); o2=vec4(.3,.7,.6,1.); }` })); this.line.frustumCulled = false; this.line.visible = false;
  }
  put(b, p, q, s = ONE) { this.at[b].copy(p); this.q[b].copy(q); this.w[b].compose(p, q, s); }
  /** Where the chest is for a pose: hands are placed from it, so they go where he goes */
  trunk(P) {
    const q = this.q.hips.setFromEuler(_e.set(P.hr[0], P.hr[1], P.hr[2])); this.put("hips", _a.set(...P.hip), q); _b.set(0, 11, 0).applyQuaternion(this.q.hips).add(this.at.hips); this.q.chest.setFromEuler(_e.set(P.cr[0], P.cr[1], P.cr[2])).premultiply(this.q.hips); this.put("chest", _b, this.q.chest);
  }
  /** Two bones reaching for a point, the joint between them pointing towards `pole`. Returns the shared hinge */
  reach(from, to, l1, l2, pole, up, low, hinge) {
    _c.subVectors(to, from); let L = _c.length(); const far = (l1 + l2) * 0.998; if (L > far) { _c.multiplyScalar(far / L); L = far; } if (L < 4) { _c.set(0, -4, 0); L = 4; } Y.copy(_c).normalize(); X.copy(pole).addScaledVector(Y, -pole.dot(Y)); if (X.lengthSq() < 1e-6) X.set(0, 0, 1); X.normalize();
    const c = max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), s = sqrt(1 - c * c), joint = _d.copy(from).addScaledVector(Y, l1 * c).addScaledVector(X, l1 * s), end = _c.add(from).clone(), side = v3().crossVectors(X, Y).multiplyScalar(hinge).normalize();
    const face = (b, a, z) => { Y.subVectors(a, z).normalize(); Z.crossVectors(side, Y).normalize(); X.crossVectors(Y, Z); this.put(b, a, _q.setFromRotationMatrix(_m.makeBasis(X, Y, Z))); }; const j = joint.clone(); face(up, from.clone(), j); face(low, j, end); return end;
  }
  /** Stand the skeleton in a pose (acts.js says what a pose is) */
  pose(P) {
    this.trunk(P); const chest = this.q.chest, C = this.at.chest;
    this.q.head.setFromEuler(_e.set(P.hd[0] - 0.13, P.hd[1], P.hd[2])); this.q.neck.copy(chest).slerp(this.q.head, 0.5); this.put("neck", _a.set(0, 17, -0.6).applyQuaternion(chest).add(C), this.q.neck); this.put("head", _b.set(0, 5, 0.8).applyQuaternion(this.q.neck).add(_a), this.q.head, BIG);
    const sub = (b, off, s) => { _a.set(...REST[b]).sub(_b.set(...REST.head)).add(off).multiplyScalar(HEAD).applyQuaternion(this.q.head).add(this.at.head); this.put(b, _a, this.q.head, s); }; sub("eyes", _d.set(P.ey[0], P.ey[1], 0), v3().set(HEAD, HEAD * max(0.12, P.ey[2]), HEAD)); const shut = P.ey[2] < 0.3 ? HEAD : 1e-4; sub("lids", _d.set(0, 0, 0), v3().set(shut, shut, shut)); sub("mouth", _d.set(0, 0, 0), v3().set(HEAD * P.mo[0], HEAD * P.mo[1], HEAD));
    for (const s of [1, -1]) { const k = s > 0 ? "L" : "R", H = s > 0 ? P.lh : P.rh, pole = s > 0 ? P.lp : P.rp, O = s > 0 ? P.lo : P.ro, F = s > 0 ? P.lc : P.rc;
      const lift = ramp(H[1], 4, 26); const from = v3().set((11 - 0.6 * lift) * s, 13.4 + 2 * lift, H[2] * 0.09).applyQuaternion(chest).add(C), to = v3().set(...H).applyQuaternion(chest).add(C), end = this.reach(from, to, UP_ARM, FORE, v3().set(...pole).applyQuaternion(chest), `arm${k}`, `fore${k}`, -1);
      const h = this.q[`hand${k}`].copy(this.q[`fore${k}`]); if (O[0] > 0.001) { Y.set(-O[1], -O[2], -O[3]).normalize(); X.set(O[4], O[5], O[6]).multiplyScalar(-s); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); _q.setFromRotationMatrix(_m.makeBasis(X, Y, Z)); h.slerp(_q, min(1, O[0])); } if (P.flop) h.multiply(_q.setFromEuler(_e.set(P.flop[s > 0 ? 0 : 1], 0, 0))); // loose wrists: the hand trails the arm
      this.put(`hand${k}`, end, h);
      for (const [f, c] of [["tip", F[0]], ["curl", F[1]]]) { const b = f + k, d = `${f}2${k}`; _a.set(...REST[b]).sub(_b.set(...REST[`hand${k}`])).applyQuaternion(h).add(end); this.put(b, _a, this.q[b].setFromEuler(_e.set(0, 0, -s * c * 0.8)).premultiply(h)); _a.set(...REST[d]).sub(_b.set(...REST[b])).applyQuaternion(this.q[b]).add(this.at[b]); this.put(d, _a, this.q[d].setFromEuler(_e.set(0, 0, -s * (0.12 + c * 0.95))).premultiply(this.q[b])); }
      const A = s > 0 ? P.lf : P.rf, W = s > 0 ? P.lw : P.rw, hip = v3().set(5 * s, 0, 0).applyQuaternion(this.q.hips).add(this.at.hips), foot = this.reach(hip, v3().set(...A), THIGH, SHIN, v3().set((s > 0 ? P.lk : P.rk) * s + sin(W[1]) * 0.6, 0.12, 1), `leg${k}`, `shin${k}`, 1); this.put(`foot${k}`, foot, this.q[`foot${k}`].setFromEuler(_e.set(W[0], W[1], 0)));
    }
    const K = P.prop; if (K) { const own = this.q[K.in], q = this.q.prop.setFromUnitVectors(_b.set(0, 1, 0), _c.set(...(K.aim ?? K.d)).normalize()); if (!K.aim) q.premultiply(own); const p = _a.set(...K.p).applyQuaternion(own).add(this.at[K.in]).add(_b.set(0, K.off ?? 0, 0).applyQuaternion(q)); this.put("prop", p, q); }
    if (P.ball) this.put("ball", _a.set(...P.ball.p), this.q.ball.setFromEuler(_e.set(P.ball.r ?? 0, 0, (P.ball.r ?? 0) * 0.4))); this.u.uKind.value = K?.kind ?? 0; this.u.uKind2.value = P.ball?.kind ?? 0; this.strung = K?.kind === 3 && P.ball?.kind === 6;
  }
  /** Put him in the scene */
  place(M, size, warp) {
    this.M ??= new T.Matrix4(); this.M.copy(M); BONES.forEach((b, i) => { const r = REST[b]; this.mats[i].multiplyMatrices(this.w[b], _m.makeTranslation(-r[0], -r[1], -r[2])).premultiply(M); }); this.u.uWarp.value = warp; this.u.uSize.value = size; this.line.visible = this.strung && this.mesh.visible && warp === 0; if (!this.line.visible) return;
    const A = this.spot("prop", [0, 58, 0]), B = this.spot("ball", [0, 4, 0]), a = this.line.geometry.attributes.position, L = A.distanceTo(B), n = 12, w = 0.011, f = (t) => A.clone().lerp(B, t).setY(A.y + (B.y - A.y) * t - sin(t * PI) * L * 0.05); let i = 0; for (let k = 0; k < n; k++) { const p = f(k / n), q = f((k + 1) / n); for (const [v, s] of [[p, -1], [p, 1], [q, 1], [p, -1], [q, 1], [q, -1]]) a.setXYZ(i++, v.x + s * w, v.y, v.z - s * w); } a.needsUpdate = true;
  }
  /** Where a point on him is in the scene */
  spot(b, p = [0, 0, 0]) { return v3().set(...p).applyMatrix4(this.w[b]).applyMatrix4(this.M ?? _m.identity()); }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.line.geometry.dispose(); this.line.material.dispose(); }
}
