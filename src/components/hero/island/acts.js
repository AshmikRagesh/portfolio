// How Ashmik moves: every act is a function of time that returns a pose for the skeleton in
// figure.js. Lengths are in his own pixels (he is 98 tall), he faces +z and his left is +x.
// Hands are placed from the middle of the chest, so they go where it goes; feet from the ground.
const { sin, cos, PI, max, min, abs, floor } = Math;
const TAU = 2 * PI, mix = (a, b, t) => a + (b - a) * t, clamp = (x) => min(1, max(0, x));
export const ease = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
/** Up between a and b, and back down between c and d */
const hump = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));
const wob = (t, s) => sin(t * 0.83 + s) * 0.5 + sin(t * 1.37 + s * 2.3) * 0.3 + sin(t * 2.31 + s * 4.1) * 0.2; // slow and never repeating

/** Standing easy. lh/rh: wrists. lp/rp: where elbows point. lo/ro: [how much, fingers' way, palm's way]. lc/rc: how curled the fingers are.
 *  lf/rf: ankles. lw/rw: foot pitch and turn. lk/rk: knees outward. ey: gaze and how open. mo: mouth. */
export const rest = () => ({
  hip: [0, 42.6, 0], hr: [0, 0, 0], cr: [0, 0, 0], hd: [0, 0, 0], lh: [13.8, -11.2, 2], rh: [-13.8, -11.2, 2], lp: [0.35, -0.1, -1], rp: [-0.35, -0.1, -1], lo: [0, 0, -1, 0, -1, 0, 0], ro: [0, 0, -1, 0, 1, 0, 0], lc: [0.35, 0.55], rc: [0.35, 0.55],
  lf: [6.4, 6, 0.6], rf: [-6.4, 6, -0.4], lw: [0, 0.2], rw: [0, -0.2], lk: [0.18], rk: [0.18], ey: [0, 0, 1], mo: [1, 1],
});
export const PARTS = Object.keys(rest());
/** a towards b */
export const blend = (a, b, t) => { if (t <= 0) return a; const o = {}; for (const k of PARTS) o[k] = a[k].map((x, i) => mix(x, b[k][i], t)); o.prop = t < 0.5 ? a.prop : b.prop; o.ball = t < 0.5 ? a.ball : b.ball; return o; };
const add = (a, d, k = 1) => { for (let i = 0; i < d.length; i++) a[i] += d[i] * k; }, to = (a, b, k) => { for (let i = 0; i < b.length; i++) a[i] = mix(a[i], b[i], k); };
const blink = (t) => { const u = t % 3.7, v = t % 8.3; return 1 - max(hump(u, 3.3, 3.37, 3.4, 3.5), hump(v, 5.1, 5.17, 5.2, 5.3)); };
/** Breath, and small shifts of balance, in everything he does while he stands or sits */
function alive(P, t, k = 1) { const b = sin(t * 1.9); add(P.cr, [-0.012 * b, 0.02 * wob(t, 1), 0.012 * wob(t, 5)], k); add(P.lh, [0.12 * b, 0.3 * b, 0.4 * wob(t, 2)], k); add(P.rh, [-0.12 * b, 0.3 * b, 0.4 * wob(t, 7)], k); add(P.hd, [0.02 * wob(t, 3), 0.05 * wob(t * 0.7, 9), 0.015 * wob(t, 4)], k); P.ey[2] *= blink(t); return P; }

// ── Waiting: feet apart, shoulders square, his weight easing from one foot to the other ──
/** The same pose the other way round */
const mirror = (P) => { const o = rest(), n = (v) => v.map((x, i) => (i % 3 === 0 ? -x : x)), e = ([x, y, z]) => [x, -y, -z], w = ([q, ...d]) => [q, -d[0], d[1], d[2], -d[3], d[4], d[5]]; o.hip = n(P.hip); for (const k of ["hr", "cr", "hd"]) o[k] = e(P[k]); for (const [l, r] of [["lh", "rh"], ["lp", "rp"], ["lf", "rf"]]) { o[l] = n(P[r]); o[r] = n(P[l]); } o.lo = w(P.ro); o.ro = w(P.lo); [o.lc, o.rc, o.lk, o.rk] = [P.rc, P.lc, P.rk, P.lk]; o.lw = [P.rw[0], -P.rw[1]]; o.rw = [P.lw[0], -P.lw[1]]; o.ey = [-P.ey[0], P.ey[1], P.ey[2]]; o.mo = [...P.mo]; return o; };
const plant = () => ({ ...rest(), hip: [1.5, 41.4, 0], hr: [0.01, -0.03, 0.02], cr: [-0.03, 0.04, -0.03], hd: [0.02, 0.05, 0], lf: [8, 6, -1], lw: [0, 0.3], lk: [0.12], rf: [-8.8, 6, 2.2], rw: [0, -0.36], rk: [0.2], lh: [13.8, -11.3, 1.8], lp: [0.4, 0, -1], rh: [-14, -11, 2.8], rp: [-0.45, 0, -1], lc: [0.45, 0.7], rc: [0.5, 0.76] });
const STANCE = {
  left: plant, right: () => mirror(plant()),
  folded: () => ({ ...plant(), hip: [0.4, 41.4, 0], cr: [-0.07, 0.02, -0.01], hd: [0, 0.02, 0], lh: [-5.6, 4.6, 10.8], lp: [1, -0.6, 0.1], lo: [1, -0.95, 0.12, -0.05, 0, 0.1, -1], lc: [0.7, 0.8], rh: [5.2, 1.8, 12.2], rp: [-1, -0.6, 0.1], ro: [1, 0.85, 0.35, -0.35, 0.3, -0.1, -1], rc: [0.5, 0.6] }),
}, TURNS = [[0, "left"], [8, "right"], [15, "folded"], [24, "right"], [30.5, "left"]], LOOP = 37;
/** Hips lead, then the chest, the head, and last the hands: nothing on him moves all at once */
const LAG = { hip: 0, hr: 0, lf: 0.06, lw: 0.06, lk: 0.06, rf: 0.3, rw: 0.3, rk: 0.3, cr: 0.12, hd: 0.02, ey: 0, mo: 0, lh: 0.2, lp: 0.2, lo: 0.24, lc: 0.32, rh: 0.28, rp: 0.28, ro: 0.32, rc: 0.4 };
export function idle(t) {
  const u = ((t % LOOP) + LOOP) % LOOP; let n = 0; while (n < TURNS.length - 1 && TURNS[n + 1][0] <= u) n++; const A = STANCE[TURNS[(n || TURNS.length) - 1][1]](), B = STANCE[TURNS[n][1]](), s = u - TURNS[n][0], P = rest();
  const k = (p) => (n || t > LOOP ? ease(s - LAG[p], 0, 1.15) : 1); for (const p of PARTS) P[p] = A[p].map((x, i) => mix(x, B[p][i], k(p)));
  for (const f of ["lf", "rf"]) { const d = Math.hypot(A[f][0] - B[f][0], A[f][2] - B[f][2]); P[f][1] += min(3, d * 0.45) * sin(PI * k(f)); }  // small steps as he shifts over
  const b = sin(t * 1.75), y = (g) => wob(t * 0.8, g), look = 0.42 * Math.tanh(2.2 * wob(t * 0.42, 1)); // breath, and a slow look around: eyes first, then the head, then a little of the chest
  add(P.hip, [0.25 * y(3), 0.12 * b, 0.2 * y(6)]); add(P.cr, [-0.014 * b, 0.22 * 0.42 * Math.tanh(2.2 * wob((t - 0.25) * 0.42, 1)), 0.014 * y(5)]); add(P.hd, [0.05 * y(8), 0.42 * Math.tanh(2.2 * wob((t - 0.12) * 0.42, 1)), 0.03 * y(4)]); P.ey[0] += 1.1 * look; const loose = (i) => (TURNS[(i + TURNS.length) % TURNS.length][1] === "folded" ? 0.2 : 1), free = mix(loose(n - 1), loose(n), k("lh")); add(P.lh, [0.3 * y(2), 0.35 * b + 0.3 * y(6), 0.9 * y(12)], free); add(P.rh, [0.3 * y(7), 0.35 * b + 0.3 * y(9), 0.9 * y(11)], free); add(P.lc, [0.14 * y(21), 0.1 * y(22)]); add(P.rc, [0.14 * y(25), 0.1 * y(26)]);
  let g;
  if ((g = hump(u, 2.2, 2.9, 4.4, 5.2))) { const f = hump(u, 2.3, 3, 4.4, 5.2), v = sin((u - 2.9) * 7) * hump(u, 2.8, 3.1, 3.9, 4.3); to(P.rh, [-18.5 + 1.5 * v, 19.5, 8], g); to(P.rp, [-0.9, -1, -0.2], g); to(P.ro, [1, -0.08 + 0.14 * v, 1, 0.1, 0, 0, 1], f); to(P.rc, [0.12, 0.18], f); to(P.hd, [0.02 - 0.09 * hump(u, 3, 3.3, 3.4, 3.8), 0.04, 0], f); to(P.ey, [0, 0, 1], g); P.mo[0] = 1 + 0.25 * f; } // raises a hand, with a short nod
  if ((g = hump(u, 9, 9.85, 10.7, 11.7))) { const p = hump(u, 9.9, 10.1, 10.2, 10.6), f = hump(u, 9.2, 10, 10.6, 11.6); to(P.rh, [-6.2, 27.4 + 0.5 * p, 12.8], g); to(P.rp, [-0.9, -0.85, 0.1], g); to(P.ro, [1, 0.62, 0.72, -0.3, 0.75, -0.3, -0.6], f); to(P.rc, [0.25 - 0.15 * p, 1.5], f); to(P.hd, [0.16 - 0.16 * p, 0, 0.02], f); } // pushes his glasses up
  if ((g = hump(u, 26, 26.9, 28.6, 29.6))) { const c = sin((u - 26.4) * 2.9), d = cos((u - 26.4) * 2.9); to(P.lh, [16.4, -8.6 + 1.2 * c, -2 + 1.6 * d], g); to(P.rh, [-16.4, -8.6 + 1.2 * c, -2 + 1.6 * d], g); to(P.lp, [1, 0, -0.8], g); to(P.rp, [-1, 0, -0.8], g); to(P.lc, [1.3, 1.5], g); to(P.rc, [1.3, 1.5], g); add(P.cr, [-0.09, 0, 0], g); to(P.hd, [-0.02, 0, 0.2 * sin((u - 26.6) * 2.1)], g); } // rolls his shoulders and neck loose
  if ((g = hump(u, 33, 33.9, 35.2, 36.2))) { const f = hump(u, 33.2, 34.1, 35.1, 36); to(P.lh, [7.4, 5, 13.5], g); to(P.lp, [1, -0.7, -0.2], g); to(P.lo, [0.9, -0.75, 0.25, 0.6, 0, -1, 0.1], f); to(P.hd, [0.34, 0.2, 0.03], f); P.cr[0] += 0.05 * f; } // looks at his watch
  P.ey[2] *= blink(t); return P;
}

// ── Walking, and walking fast. p: how far round the step is. v: speed in his own lengths a second. dir: which way, seen from him.
// One foot is always on the ground, heel first and off the toe. In a hurry the steps come quicker, the elbows bend and he leans in ──
export const pace = (v) => mix(0.72, 1.1, clamp(v / 0.56)) + 0.4 * clamp((v - 0.56) / 0.25); // steps no longer than his legs reach, so each foot really lands
export function stride(p, v, dir, turn = 0) {
  const P = rest(), r = ease(v, 0.6, 0.82), go = clamp(v / 0.45), duty = mix(0.62, 0.56, r), S = min(38, (v * 98 * duty) / pace(v)), c = cos(TAU * p), s = sin(TAU * p), F = dir[1] * go;
  const foot = (u, side) => { u -= floor(u); let z, y, pitch;
    if (u < duty) { const k = u / duty, land = 1 - ease(k, 0, 0.18), off = ease(k, 0.6, 1); z = S * (0.5 - k); pitch = -0.4 * land + 0.8 * off; y = 6 + 5.4 * off + 0.7 * land; }
    else { const k = (u - duty) / (1 - duty), e = k * k * (3 - 2 * k); z = S * (e - 0.5); y = 6 + 5.4 * (1 - ease(k, 0, 0.5)) + 0.7 * ease(k, 0.7, 1) + mix(4.6, 5.4, r) * sin(PI * min(1, k * 1.08)) ** 1.3 * (1 - 0.35 * k); pitch = mix(0.8, -0.4, ease(k, 0.08, 0.85)); }
    return [[6.1 * side + dir[0] * z, 6 + (y - 6) * go, dir[1] * z + 0.6], [pitch * F, 0.16 * side]]; };
  [P.lf, P.lw] = foot(p, 1); [P.rf, P.rw] = foot(p + 0.5, -1); const bob = cos(2 * TAU * p - 0.5), c2 = cos(TAU * (p - 0.04)), s2 = sin(TAU * (p - 0.05));
  P.hip = [0.8 * go * s, 41.8 - 0.8 * go - mix(1.3, 1.4, r) * go * bob, 0.5 * go * sin(2 * TAU * p)]; P.hr = [mix(0.05, 0.09, r) * F, -0.12 * go * c, 0.022 * go * s - 0.12 * turn * go];
  P.cr = [(mix(0.03, 0.06, r) + 0.028 * cos(2 * TAU * (p - 0.09))) * F, mix(0.24, 0.27, r) * go * c2, -0.03 * go * s2]; P.hd = [0.05 - 0.035 * cos(2 * TAU * (p - 0.13)) * go, 0.3 * turn + 0.02 * c2 * go, -0.05 * turn]; P.lk = P.rk = [0.1];
  // arms swing from the shoulder, clear of the body, and the elbow bends as they come forward
  const arm = (ph, side, big) => { const q = -cos(TAU * ph) * side * go * big, e = -cos(TAU * (ph - 0.09)) * side * go * big, a = mix(0.03 + 0.34 * q, -0.1 + 0.44 * q, r), w = a + mix(0.2 + 0.23 * (e + 1) * go, 0.95 + 0.24 * e, r); return [side * (14.2 - mix(1.4, 2, r) * max(0, e)), 13.4 - 13.4 * cos(a) - 12.2 * cos(w), 13.4 * sin(a) + 12.2 * sin(w)]; };
  P.lh = arm(p, 1, 0.95); P.rh = arm(p, -1, 1.04); P.lp = [0.6, -0.1, -1]; P.rp = [-0.6, -0.1, -1]; P.lc = [mix(0.45, 0.8, r), mix(0.75, 1, r)]; P.rc = [...P.lc]; return P;
}

// ── Sitting down, and the same backwards to get up. u: how far along. h.stand: where he stood, from his feet ──
const planted = (P, h, a, b) => { const [x, y, z] = h.stand; P.lf = [x + 6.6, y + 6, z + 0.6]; P.rf = [x - 6.6, y + 6, z - 0.4]; for (const [f, g, k] of [["lf", a[0], a[1]], ["rf", b[0], b[1]]]) { to(P[f], g, k); P[f][1] += 5 * sin(PI * k); } };
/** On to the stool: bends, backs up to it, and lifts his feet as it swings round to the desk */
export function perch(u, h) {
  const P = rest(), k = ease(u, 0.04, 0.5), bend = hump(u, 0, 0.24, 0.3, 0.56), a = ease(u, 0.22, 0.52), b = ease(u, 0.34, 0.64), hold = hump(u, 0.12, 0.36, 0.78, 1), swing = hump(u, 0.46, 0.58, 0.82, 1);
  P.hip = [0, mix(42.2, 27, k), 0]; P.hr = [0.05 * k + 0.2 * bend, 0, 0]; P.cr = [0.08 * k + 0.26 * bend, 0.16 * swing, 0]; P.hd = [0.1 + 0.1 * bend, 0.42 * swing, 0]; planted(P, h, [[7, 6, 15], a], [[-7, 6, 13], b]); P.lf[1] += 2.4 * swing; P.rf[1] += 2.4 * swing; P.lw = [0.2 * swing, 0.15]; P.rw = [0.2 * swing, -0.15]; P.lk = P.rk = [0.18 + 0.17 * k];
  to(P.lh, h.toChest(P, [10.5, 31, 7]), hold); to(P.rh, h.toChest(P, [-10.5, 31, 7]), hold); to(P.lp, [1, 0, -0.5], hold); to(P.rp, [-1, 0, -0.5], hold); return P;
}
/** On to the bed: sits on its edge, swings one leg up and then the other, and lies back */
export function recline(u, h) {
  const P = rest(), sit = ease(u, 0.02, 0.4), back = ease(u, 0.4, 0.94), a = ease(u, 0.4, 0.74), b = ease(u, 0.5, 0.84), bend = hump(u, 0, 0.2, 0.28, 0.46), prop = hump(u, 0.24, 0.42, 0.62, 0.86), L = nap(0, h); // he is already leaning back as he turns, so his head stays under the roof
  P.hip = [0, mix(42.2, L.hip[1], sit), 0]; P.hr = [0.22 * bend + L.hr[0] * back, 0, 0]; P.cr = [0.2 * bend + 0.12 * prop + L.cr[0] * back, 0, 0]; P.hd = [0.12 * prop + L.hd[0] * back, 0.3 * prop, 0];
  planted(P, h, [L.lf, a], [L.rf, b]); P.lf[1] += 3 * sin(PI * a); P.rf[1] += 3 * sin(PI * b); P.lw = [L.lw[0] * a, mix(0.15, L.lw[1], a)]; P.rw = [L.rw[0] * b, mix(-0.15, L.rw[1], b)]; P.lk = [mix(0.18, L.lk[0], a)]; P.rk = [mix(0.18, L.rk[0], b)];
  for (const [k, s] of [["lh", 1], ["rh", -1]]) { to(P[k], h.toChest(P, [15 * s, 23, -5]), prop * (1 - back)); to(P[k], L[k], back); } for (const k of ["lp", "rp", "lo", "ro", "lc", "rc"]) to(P[k], L[k], back); return P;
}
/** Down to the ground: folds at the knees, one hand back to find it, then lets a leg slide out */
export function squat(u, h) {
  const P = rest(), k = ease(u, 0.06, 0.8), bend = hump(u, 0, 0.35, 0.5, 0.95), out = ease(u, 0.68, 1), hand = hump(u, 0.25, 0.6, 0.78, 1), front = hump(u, 0.1, 0.4, 0.62, 0.9);
  P.hip = [0, mix(42.2, 7.6, k), 0]; P.hr = [0.28 * bend - 0.2 * k, 0.06 * k, 0]; P.cr = [0.34 * bend, -0.14 * hand, -0.06 * hand]; P.hd = [0.16 * bend, -0.2 * hand, 0]; planted(P, h, [[6.5, 6, 20], ease(u, 0.7, 0.9)], [[-8.5, 6.2, 34.2], out]); P.rf[1] -= 3 * sin(PI * out); P.rw = [-1.2 * out, -0.35]; P.lw = [0, 0.2]; P.lk = [0.3]; P.rk = [0.3 - 0.2 * out];
  to(P.rh, h.toChest(P, [-15, 5, -5]), hand); to(P.rp, [-0.9, 0, -0.7], hand); to(P.ro, [1, -0.3, -0.9, -0.3, 1, -0.3, 0], hand); to(P.lh, [9, -1, 15], front); to(P.lp, [0.9, -0.4, -0.4], front); return P;
}

// ── What he does. Each: (t: seconds he has been at it, h: help) ──
const sit = (P, y, z = 0) => { P.hip = [0, y, z]; return P; };
/** A point given from his feet, as seen from his chest: for hands on things that don't move with him */
const reach = (h, P, hand, p, k = 1) => to(P[hand], h.toChest(P, p), k);

/** At the computer: typing in bursts, the mouse, then a lean back to think */
export function work(t, h) {
  const P = sit(rest(), 27), u = t % 12, think = hump(u, 8.6, 9.3, 11, 11.7), mouse = hump(u, 5.4, 5.9, 7.7, 8.3), type = (1 - think) * (1 - mouse), n = floor(t * 7.5), glance = hump(t % 5.7, 3.2, 3.6, 4.3, 4.8);
  P.hr = [0.06 - 0.16 * think, 0.04 * wob(t, 1), 0]; P.cr = [0.12 - 0.22 * think, -0.08 * mouse + 0.03 * wob(t, 4), 0.02 * wob(t, 2)]; P.hd = [0.1 + 0.12 * glance * type - 0.14 * think, -0.1 * mouse + 0.1 * wob(t * 0.8, 6) + 0.24 * think, 0.06 * think];
  P.lf = [7, 6, 15]; P.rf = [-7, 6 + 2 * think, 13]; P.lw = [0, 0.15]; P.rw = [0.3 * abs(sin(t * 5)) * think, -0.15]; P.lk = P.rk = [0.35]; P.lp = [0.8, -0.8, -0.4]; P.rp = [-0.8, -0.8, -0.4];
  const key = (m, k) => sin(m * 12.9898 + k * 78.2) * 0.5, j = (k) => mix(key(n, k), key(n + 1, k), ease(t * 7.5 - n)), tapL = max(0, sin(t * 23.5)), tapR = max(0, sin(t * 23.5 + 2.4)); reach(h, P, "lh", [6.5 + 2.6 * j(1), 37.5 + 0.9 * tapL, 18]); reach(h, P, "rh", [mix(-6.5 + 2.6 * j(2), -16.5 + sin(t * 2.7) * 1.2, mouse), 37.5 + 0.9 * tapR * type, mix(18, 17.5 + cos(t * 2.1), mouse)]);
  P.lo = [1, -0.15, -0.28, 1, 0, -1, -0.28]; P.ro = [1, 0.15 * type, -0.28, 1, 0, -1, -0.28]; P.lc = [0.4 + 0.5 * tapL, 0.5 + 0.4 * tapR]; P.rc = [0.4 + 0.5 * tapR * type, 0.5 + 0.4 * tapL * type];
  if (think) { to(P.rh, [-5, 18.5, 11.5], think); to(P.rp, [-0.9, -1, 0.2], think); to(P.ro, [1, 0.6, 0.75, 0.1, 0.4, -0.1, -0.9], think); to(P.rc, [0.9, 1.4], think); reach(h, P, "lh", [8, 33, 13], think * 0.8); }
  return alive(P, t);
}
/** On the bed: one arm behind his head, a knee up, and soon asleep. Lengths up are from the floor he stood on */
export function nap(t) {
  const P = rest(), b = sin(t * 1.25), deep = ease(t, 0.9, 1.9), stir = hump(t % 19, 12, 13, 15.5, 16.5); // slow breaths, and now and then he shifts
  P.hip = [0, 24.6, 0]; P.hr = [-1.56, 0, 0]; P.cr = [0.05 - 0.012 * b, 0, 0]; P.hd = [0.18 - 0.012 * b, 0.32 * deep * (1 - stir), 0.04];
  P.lf = [6, 24.8, 40.5]; P.lw = [-1.35, 0.3]; P.lk = [0.1]; P.rf = [-6.4, 25.6, mix(22, 26, stir)]; P.rw = [0.05, -0.05]; P.rk = [0.02];
  P.rh = [-6.5, 23.5, -7]; P.rp = [-1, -0.1, -0.7]; P.ro = [1, 0.85, 0.4, 0, 0, 0.1, 1]; P.rc = [0.3, 0.4]; P.lh = [3.4, -6.2, 8.4 + 0.4 * b]; P.lp = [1, -0.35, -0.3]; P.lo = [1, -0.92, -0.3, -0.1, 0, 0, -1]; P.lc = [0.2, 0.3];
  P.ey[2] = mix(blink(t), 0.04, deep); P.mo = [1 - 0.1 * deep, 1]; return mirror(P); // the arm behind his head and the raised knee are on the far side, his face on yours
}
/** On the phone: listens, talks with his free hand, laughs, shifts about */
export function call(t) {
  const P = rest(), u = t % 14, talk = hump(u, 1, 1.5, 5.6, 6.2) + hump(u, 8.6, 9, 11.8, 12.4), laugh = hump(u, 6.4, 6.7, 7.8, 8.3), s = sin(t * 0.7); P.hip = [0.9 * s, 41.5, 0]; P.hr = [0, -0.03 * s, 0.015 * s]; P.lf = [7.8, 6, 0.6]; P.rf = [-8.4, 6, -0.6]; P.lw = [0, 0.28]; P.rw = [0, -0.34]; P.cr = [0.05 * laugh * sin(t * 16), 0.08 * s, -0.02 * s - 0.01];
  P.hd = [0.05 + 0.06 * sin(t * 2.6) * talk - 0.16 * laugh + 0.02 * sin(t * 16) * laugh, 0.16 * s, -0.08]; P.rh = [-11.6, 23.6, 4.6]; P.rp = [-0.75, -1, 0.35]; P.ro = [1, 0.3, 0.95, -0.1, 1, -0.25, 0.15]; P.rc = [1.15, 1.35];
  const g = [sin(t * 3.1), sin(t * 4.3 + 1), sin(t * 2.3 + 2)]; to(P.lh, [13.5 + 2.6 * g[0], 1 + 3.6 * g[1], 13 + 2 * g[2]], min(1, talk)); to(P.lp, [0.7, -1, -0.3], min(1, talk)); to(P.lo, [0.9, 0.15 + 0.3 * g[0], 0.3 + 0.4 * g[1], 1, -0.5, 0.8, 0.1], min(1, talk)); to(P.lc, [0.2 + 0.2 * g[1], 0.35 + 0.3 * g[2]], min(1, talk));
  const down = 1 - min(1, talk); to(P.lh, [15.2, -10.8, 1.8], down); to(P.lp, [0.75, 0, -1], down); to(P.lc, [0.85, 1.05], down); P.mo = [1 + 0.4 * laugh, 1 + min(1, talk) * (1.2 + 1.4 * sin(t * 13) * sin(t * 5.1)) + 2 * laugh]; P.ey[2] = blink(t) * (1 - 0.6 * laugh);
  P.prop = { kind: 1, in: "handR", p: [2.4, -4.4, 0.4], d: [0.05, -0.95, 0.3] }; return P;
}
/** Under the tree: one knee up, a slow smoke */
export function smoke(t, h) {
  const P = sit(rest(), 7.6, 0), u = t % 9, drag = hump(u, 2, 3, 4.4, 5.3), out = hump(u, 5.2, 5.6, 7.2, 8), flick = hump(u, 8.1, 8.25, 8.3, 8.5);
  P.hr = [-0.2, 0.06, 0]; P.cr = [-0.02 + 0.05 * drag - 0.08 * out - 0.04 * hump(u, 3.2, 4.2, 5, 6), 0.05 * wob(t, 2), 0.02 * wob(t, 6)]; P.hd = [0.12 * drag - 0.3 * out + 0.04 * wob(t * 0.7, 3), 0.3 * wob(t * 0.5, 5) * (1 - drag), 0.05 * out];
  P.lf = [6.5, 6, 20]; P.lw = [0, 0.2]; P.lk = [0.22]; P.rf = [-8.5, 6.2, 34.2]; P.rw = [-1.25 + 0.12 * sin(t * 1.6), -0.35 + 0.14 * sin(t * 0.9)]; P.rk = [0.1];
  reach(h, P, "lh", [7.6, 26, 17 + 0.6 * wob(t, 1)]); P.lp = [0.9, -0.5, -0.3]; P.lo = [1, -0.1, -0.75, 0.6, 0, -0.6, -0.75]; P.lc = [0.5 + 0.2 * wob(t * 1.4, 2), 0.7];
  reach(h, P, "rh", [-11.5, 16 + 1.2 * flick, 13.5]); P.rp = [-0.9, -0.6, -0.4]; P.ro = [1, 0.15, -0.25 + 0.5 * flick, 1, 0.85, -0.5, 0]; P.rc = [0.15, 0.9]; to(P.rh, [-3.6, 17.2, 13.6], drag); to(P.rp, [-0.9, -0.9, 0.1], drag); to(P.ro, [1, 0.3, 0.92, -0.35, 0.35, -0.3, -0.9], drag);
  P.ey[2] = 1 - 0.55 * hump(u, 2.8, 3.2, 6.4, 7.4); P.mo = [1 - 0.35 * drag - 0.3 * out, 1 + 1.1 * out]; P.ey[2] *= blink(t); P.prop = { kind: 2, in: "handR", p: [-0.2, -8.2, 0.9], d: [-0.85, -0.45, 0.2] }; const b = sin(t * 1.9); P.cr[0] -= 0.012 * b; return P;
}
/** Fishing: a full swing of the rod, a wait, a bite. h.float: where the float lands, from his feet */
export const FISH = { round: 14, lands: 1.72, bite: 10.6, strike: 11 };
export function fish(t, h) {
  const P = rest(), u = t % FISH.round, back = hump(u, 0.35, 1, 1.02, 1.3), swing = hump(u, 1.02, 1.32, 1.5, 2.3), strike = hump(u, 10.98, 11.2, 12.3, 13.3), nib = hump(u, 10.55, 10.7, 10.9, 11) + 0.4 * hump(u, 6.2, 6.3, 6.4, 6.6), reel = hump(u, 11.3, 11.6, 12.6, 13);
  P.lf = [8, 6, 7]; P.rf = [-8, 6, -6]; P.lw = [0, 0.15]; P.rw = [0.35 * swing, -0.5]; P.lk = P.rk = [0.2]; P.hip = [0.8 * wob(t * 0.8, 2), 41.2 - 1.6 * back - 1.8 * strike + 0.2 * sin(t * 1.9), -2.6 * back + 3 * swing - 4 * strike]; P.hr = [-0.05 * back + 0.08 * swing - 0.12 * strike, -0.3 * back + 0.05 * swing - 0.12, 0]; P.cr = [-0.12 * back + 0.2 * swing - 0.18 * strike + 0.05, -0.3 * back + 0.12 * swing - 0.06, 0.03 * wob(t, 3)]; P.hd = [0.12 + 0.05 * wob(t * 0.6, 4) - 0.08 * back + 0.06 * strike, 0.1 * wob(t * 0.45, 7), 0.02];
  const a = 0.62 - 1.5 * back * -1 - 0.34 * swing + 0.75 * strike - 0.05 * nib + 0.025 * wob(t * 1.3, 2) + 0.03 * reel * sin(t * 14); // how upright the rod is held: 0 is level, over PI/2 is behind him
  const g = [mix(-3.5, -9, back), mix(-0.5, 21, back) + 3 * strike + 0.3 * wob(t, 1), mix(14.5, 6, back) + 3 * swing - 3 * strike]; P.rh = g; const d = [0.1 - 0.06 * back, sin(a), cos(a)]; P.lh = [g[0] + 2.4 - d[0] * 6, g[1] - d[1] * 8, g[2] - d[2] * 8 + 1]; P.rp = [-0.9, -0.7, -0.3]; P.lp = [0.9, -0.8, -0.3];
  const n = [0.75, -0.35 * d[2], 0.35 * d[1]]; P.ro = [1, 0.55, -0.55 * d[2], 0.75 * d[1], n[0], n[1], n[2]]; P.lo = [1, -0.6, -0.55 * d[2], 0.7 * d[1], -0.75, n[1], n[2]]; P.rc = [1.5, 1.6]; P.lc = [1.5, 1.6 + 0.3 * reel * sin(t * 14)]; P.ey[2] = blink(t); P.mo = [1 + 0.5 * strike, 1 + 1.4 * strike];
  const c = h.chest(P); P.prop = { kind: 3, in: "handR", p: [1.6, -3.6, 0.6], aim: c(d) }; const F = h.float, tip = h.tip(P), fly = clamp((u - 1.2) / (FISH.lands - 1.2)), home = ease(u, 11.05, 11.7), hang = [tip[0], tip[1] - 9 - 2 * sin(u * 5), tip[2] + 2];
  P.ball = { kind: 6, p: u < 1.2 ? hang : u < FISH.lands ? [mix(tip[0], F[0], fly), mix(tip[1], F[1], fly) + 34 * sin(PI * fly) * (1 - fly * 0.4), mix(tip[2], F[2], fly)] : [mix(F[0] + wob(t, 3), hang[0], home), mix(F[1] + 0.8 * sin(t * 2.2) - 4 * nib, hang[1], home), mix(F[2] + wob(t, 8), hang[2], home)] }; return P;
}
/** By the fire: legs crossed, warming his hands */
export function camp(t) {
  const P = sit(rest(), 7.4), u = t % 11, rub = hump(u, 4, 4.5, 6.4, 7), look = hump(u, 7.6, 8.4, 10, 10.8); P.hr = [0.02, 0, 0]; P.cr = [0.16 - 0.22 * look, 0.05 * wob(t, 2), 0.03 * wob(t, 4)]; P.hd = [0.16 - 0.5 * look, 0.2 * wob(t * 0.5, 3), 0.05 * look]; P.lf = [-6.5, 5, 14]; P.rf = [6.5, 5, 10.5]; P.lw = [0.3, -1]; P.rw = [0.3, 1]; P.lk = P.rk = [2.6]; const r = sin(t * 15) * rub;
  P.lh = [mix(6.6 + 0.8 * wob(t, 1), 3, rub), 1 + 0.6 * wob(t, 5) + r * 1.2, 17.5 - 3 * look]; P.rh = [mix(-6.6 + 0.8 * wob(t, 7), -3, rub), 1 + 0.6 * wob(t, 9) - r * 1.2, 17.5 - 3 * look]; P.lp = [0.8, -0.8, -0.2]; P.rp = [-0.8, -0.8, -0.2]; P.lo = [1, mix(0, -0.35, rub), 0.55, 0.8, mix(0, -1, rub), -0.65, mix(0.7, 0, rub)]; P.ro = [1, mix(0, 0.35, rub), 0.55, 0.8, mix(0, 1, rub), -0.65, mix(0.7, 0, rub)]; P.lc = [0.12 + 0.1 * wob(t * 2, 1), 0.15]; P.rc = [0.12 + 0.1 * wob(t * 2, 4), 0.15]; P.ey[2] = blink(t); P.mo = [1 + 0.25 * look, 1]; return P;
}
/** At the telescope: bends to the eyepiece, turns the focus, straightens to look with his own eyes. h.eye: the eyepiece, from his feet */
export function look(t, h) {
  const P = rest(), u = t % 12, up = hump(u, 7.4, 8.4, 10.4, 11.5), k = 1 - up; P.lf = [7, 6, 6]; P.rf = [-7, 6, -5]; P.lk = P.rk = [0.25]; P.hip = [0.6 * wob(t * 0.8, 1), 42 - 4.4 * k, -8.5 * k]; P.hr = [0.42 * k, 0, 0]; P.cr = [0.36 * k - 0.06 * up, 0.05 * wob(t, 3), 0.02 * wob(t, 5)]; P.hd = [0.02 * k - 0.32 * up, 0.35 * up * sin(u * 1.3) - 0.03, 0.05 * k]; P.ey[2] = blink(t);
  reach(h, P, "rh", [-4.5, h.eye[1] + 2 + 0.5 * sin(t * 3), h.eye[2] + 6]); P.rp = [-1, -0.7, 0]; P.ro = [1, 0.5, 0.2, 0.8, 0.7, -0.6, 0]; P.rc = [0.8 + 0.2 * sin(t * 3), 1]; reach(h, P, "lh", [8.5, 31, 5.5], k); P.lp = [1, -0.2, -0.6]; to(P.lo, [1, -0.4, -0.8, 0.4, 0, -0.5, -1], k);
  if (up) { to(P.rh, [-5.5, 30.5, 13], up); to(P.rp, [-1, -0.5, 0.1], up); to(P.ro, [1, 0.95, 0.1, 0.05, 0, -1, -0.2], up); to(P.rc, [0.05, 0.1], up); P.mo[1] = 1 + 0.9 * hump(u, 8.8, 9, 9.6, 10); } return P;
}
/** Watering the beds: tips the can, moves along, tips it again */
export const POUR = (t) => hump(t % 4.2, 0.9, 1.4, 3, 3.5);
export function pour(t) {
  const P = rest(), k = POUR(t); P.hip = [0.8 * wob(t, 1), 41.4 - 0.8 * k, 0]; P.hr = [0.08 + 0.05 * k, 0.05, 0]; P.cr = [0.14 + 0.08 * k, 0.1, 0.05 + 0.04 * k]; P.hd = [0.3, 0.06 * wob(t * 0.7, 2), 0]; P.lf = [6.6, 6, 4]; P.rf = [-6.6, 6, -3]; const s = sin(t * 2.6) * k;
  P.rh = [-7 + 1.4 * s, -3.5 + 5.5 * k, 16.5]; P.rp = [-0.9, -0.5, -0.5]; P.ro = [1, 0.1, -0.7, 0.35, 0.95, 0, 0]; P.rc = [1.5, 1.6]; P.lh = [mix(14, 5.5, k) + s, mix(-9, -6.5, k), mix(4, 16, k)]; P.lp = [0.8, -0.6, -0.5]; P.lo = [0.9 * k, -0.3, -0.35, 0.9, -0.6, 0.6, 0]; P.lc = [0.6, 0.8]; P.prop = { kind: 4, in: "handR", p: [0.8, -4.6, 0.4], off: -1.6, aim: [0.1 * s, cos(0.75 * k), sin(0.75 * k)] }; P.ey[2] = blink(t); return P;
}

// ── Keep-ups: the ball really flies from touch to touch, and he gets a foot, knee or head under it ──
const G = 540, TOUCH = { r: [-6, 15.5, 15], l: [6, 15.5, 15], R: [-6, 40, 15.5], L: [6, 40, 15.5], h: [0, 104.5, 2.5] }, GAME = [..."rlrlRLrrlhlrlrRrLlh"], HOP = GAME.map((a, i) => { const b = GAME[(i + 1) % GAME.length]; return b === "h" || a === "h" ? 0.78 : /[RL]/.test(a + b) ? 0.6 : 0.56; }), START = HOP.reduce((s, x) => [...s, s[s.length - 1] + x], [0]), ROUND = START[GAME.length];
const FIRST = 0.75; // the ball starts on the grass: he rolls it on to his toes and flicks it up
function touch(t) { t -= FIRST; if (t < 0) return { i: 0, a: null, b: "r", s: t, left: -t, n: 0 }; const n = floor(t / ROUND), u = t - n * ROUND; let i = 0; while (i < GAME.length - 1 && START[i + 1] <= u) i++; return { i: n * GAME.length + i, a: GAME[i], b: GAME[(i + 1) % GAME.length], s: u - START[i], left: START[i + 1] - u, of: HOP[i] }; }
const spotAt = (k, i) => { const p = TOUCH[k], j = (m) => sin(i * 12.99 + m * 4.1) * 1.3; return [p[0] + j(1), p[1] + j(2) * 0.5, p[2] + j(3)]; };
export const kicked = (t) => touch(t).i;
export function juggle(t) {
  const P = rest(), q = touch(t); let b, prev = q.a, dt = q.s; if (!q.a) { const k = ease(t, 0.3, FIRST); b = [mix(-3, -6, k), mix(7.6, 15.5, k * k), mix(19, 15, k)]; } else { const A = spotAt(q.a, q.i), Z = spotAt(q.b, q.i + 1), k = q.s / q.of; b = [mix(A[0], Z[0], k), A[1] + ((Z[1] - A[1]) / q.of + (G * q.of) / 2) * q.s - (G * q.s * q.s) / 2, mix(A[2], Z[2], k)]; }
  P.ball = { kind: 5, p: b, r: t * 5 }; // how far each limb is into its touch: 1 as it meets the ball
  const near = (keys) => { let k = 0; if (keys.includes(q.b)) k = ease(1 - q.left / 0.27); if (prev && keys.includes(prev)) k = max(k, 1 - ease(dt / 0.3)); return k; }, after = (keys) => (prev && keys.includes(prev) ? hump(dt, 0, 0.06, 0.08, 0.26) : 0), low = near("rl"), head = near("h"), dip = q.b === "h" ? hump(q.left, 0.06, 0.2, 0.26, 0.5) : 0, land = q.a ? 1 : ease(t, 0, 0.3);
  const r = near("rR"), l = near("lL"), lean = l - r, sway = wob(t, 2); P.hip = [-3.4 * lean + 0.6 * sway, 40.6 - 1.2 * (1 - max(r, l)) - 5 * dip + 1.6 * after("h") + 0.8 * after("rlRL"), -1.2 - 2 * low]; P.hr = [-0.06 * low, 0.14 * lean, 0.06 * lean]; P.cr = [0.12 + 0.05 * low - 0.16 * head + 0.1 * after("h"), -0.26 * lean, -0.1 * lean];
  for (const [s, f, k, F, K, W] of [[1, "l", "L", "lf", "lk", "lw"], [-1, "r", "R", "rf", "rk", "rw"]]) { const stand = [7 * s, 6, -1.5], a = near(f), z = near(k), g = after(f); to(P[F], stand, 1); if (a) { const at = prev === f && dt < 0.3 ? spotAt(f, q.i) : q.b === f ? spotAt(f, q.i + 1) : TOUCH[f]; to(P[F], [at[0], at[1] - 9.6 + 3.4 * g, at[2] - 6.6 + 2 * g], a); P[W] = [-0.12 * a - 0.2 * g, 0.12 * s]; } else P[W] = [0, 0.22 * s]; if (z) { to(P[F], [6 * s, 17 + 2 * after(k), 6], z); P[W] = [0.5 * z, 0]; } P[K] = [0.12]; }
  const b2 = max(-1, min(1, (b[0] + 0) / 8)), lift = 0.5 + 0.5 * max(low, near("RL")); P.lh = [19 + 3 * lift + 2 * lean, -3 + 6 * lift - 3 * lean + sway, 3 - 5 * l + 5 * r]; P.rh = [-19 - 3 * lift + 2 * lean, -3 + 6 * lift + 3 * lean + sway, 3 - 5 * r + 5 * l]; P.lp = [0.6, -0.5, -1]; P.rp = [-0.6, -0.5, -1]; P.lc = [0.2, 0.3]; P.rc = [0.2, 0.3]; P.lo = [0.5, 0.8, -0.5, 0.2, 0, -1, 0]; P.ro = [0.5, -0.8, -0.5, 0.2, 0, -1, 0];
  const pitch = Math.atan2(84 - b[1], max(9, b[2] - 1)); P.hd = [max(-0.62, min(0.3, pitch * 0.42) - 0.08), 0.22 * b2, -0.06 * lean]; P.ey = [0.5 * b2, 0, blink(t)]; P.hip[1] = mix(42.4, P.hip[1], land); return P;
}

// ── Instant Transmission: two fingers to the forehead, eyes shut, gone ──
export function send(t) {
  const P = rest(), k = ease(t, 0, 0.3); P.hip = [0, 42 - 2.2 * hump(t, 0, 0.16, 0.2, 0.42) - 0.5 * k, 0]; P.lf = [7.4, 6, 0]; P.rf = [-7.4, 6, 0]; P.cr = [0.02, 0.1 * k, 0]; P.hd = [0.1 * k, 0.04, 0]; to(P.rh, [-6.8, 29.8, 13.4], k); to(P.rp, [-1, -0.55, 0.15], k); to(P.ro, [1, 0.62, 0.62, -0.42, 0.5, 0.05, -0.85], k); to(P.rc, [0.02, 1.75], k); to(P.lc, [1.2, 1.4], k); to(P.lh, [15, -9.6, 2], k); P.ey[2] = 1 - 0.9 * ease(t, 0.12, 0.28); return P;
}
