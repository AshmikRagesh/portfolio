// The guesthouse: a tiled house with a studio in it, a blossom tree, a phone box and a koi
// pond that runs over the edge. Finished on every side, because it can be turned.
import * as T from "three";
import { FISH, call, fish, nap, perch, recline, smoke, squat, work } from "./acts.js";
import { kit, GRASS, PINK, GREEN, VINE, ROCK, CLIFF } from "./kit.js";
const { sin, cos, PI, hypot, max, min, sqrt, abs } = Math;

// ── What Ashmik does here (character.js) ──
// Places are [x, y, z]. He is the same height everywhere, and so is everything made for him to use
const seen = (t, was, at) => was < at && t >= at, phone = (w) => w.parts.find((p) => p.act === "phone"), door = (w) => phone(w).kids.find((k) => k.act === "door");
const LIFE = {
  name: "big", tall: 2.6, start: "stone",
  places: {
    booth: [-6.86, 0.16, 3.2], step: [-5.55, 0.05, 3.2], stone: [-4.7, 0.05, 2.45], bend: [-3.6, 0.05, 1.75], mid: [-2.4, 0.05, 1.45], bell: [-0.6, 0.05, 1.45], turn: [0.35, 0.05, 1.05], corner: [1.15, 0.05, 0.35], porch: [1.6, 0.05, -0.45],
    desk: [-2.47, 0.05, 0.66], bedside: [-5.35, 0.05, 0.5], shade: [2.5, 0.05, -0.65], tree: [3.2, 0.05, -0.75], shore: [1.85, 0.05, 0.4], plank: [1.9, 0.1, 0.95], jetty: [1.9, 0.1, 2.3],
  },
  links: [["booth", "step"], ["step", "stone"], ["stone", "bend"], ["bend", "mid"], ["mid", "bell"], ["bell", "turn"], ["turn", "corner"], ["corner", "porch"], ["bend", "desk"], ["mid", "desk"], ["stone", "bedside"], ["bend", "bedside"], ["porch", "shade"], ["shade", "tree"], ["corner", "shore"], ["shore", "plank"], ["plank", "jetty"], ["porch", "shore"]],
  gate: { in: "booth", by: "step", stay: 1.5, open: (w) => door(w).to("ry", 1.7), shut: (w) => door(w).to("ry", 0) },
  job({ part: q, p }) {
    if (!q) return null; let top = q; while (top.parent && !["phone", "tree"].includes(top.act)) top = top.parent;
    if (top.act === "phone") return "call"; if (top.act === "tree" || q.o.group === "lanterns" || (p.x > 3 && p.x < 4.5 && p.z > -1.4 && p.z < -0.1 && p.y < 0.6 && q.act !== "grass")) return "smoke";
    if (q.o.group === "jetty") return "fish"; if (q.act === "bed" || (p.x < -3.9 && p.x > -7.35 && p.y > 0.4 && p.y < 1.6 && p.z > -1.75 && p.z < -0.3)) return "sleep"; return p.x > -3.8 && p.x < -1.0 && p.y > 0.38 && p.y < 2.3 && p.z > -1.7 && p.z < 0.2 && q.act !== "lamp" && q.act !== "floor" ? "work" : null;
  },
  jobs: {
    // sits down, wakes the computer up, and gets on with it
    work: { at: "desk", land: "bend", act: work, faces: [0, -1], seat: [-2.47, 0.36, -0.14], rest: 2, mount: { of: 1.5, out: [0, 1], by: perch, move: [0.05, 0.5], turn: [0.48, 0.98], ride: (w, a) => { const c = w.group("stool")[0]; c.set("ry", a); c.to("ry", a); } },
      start: (w) => { const c = w.parts.find((p) => p.act === "boot"); w.later(0.5, () => w.run(c, 1, null, true)); },
      step: (w, me, t, was) => { if (t % 12 < 5.4 && Math.floor(t * 7.5) !== Math.floor(was * 7.5)) { const k = w.group("keys"); k[(w.r() * k.length) | 0]?.push("y", -1.6); } } },
    // sits on the edge of the bed, swings his legs up and lies back
    sleep: { at: "bedside", land: "stone", act: nap, faces: [1, 0], seat: [-5.4, 0.36, -1.02], rest: 6, mount: { of: 2.4, out: [0, 1], by: recline, move: [0.02, 0.96], turn: [0.32, 0.72] } },
    // goes in, shuts the door, and talks. The glass on your side clears so you can see
    call: { at: "booth", land: "step", act: call, faces: [0.62, 0.78], seat: [-6.66, 0.16, 2.99], up: true, hold: 0.4, rest: 3, start: (w) => w.sound("ring"), end: (w) => w.group("panes").forEach((p) => p.to("air", 0)),
      step: (w) => { const y = PI / 4 + w.view.yaw; for (const p of w.group("panes")) p.to("air", sin(p.o.out) * sin(y) + cos(p.o.out) * cos(y) > 0.1 ? 1 : 0); } },
    // a slow breath, and the smoke drifts off
    smoke: { at: "tree", land: "porch", act: smoke, faces: [0.35, 0.94], seat: [3.1, 0.06, -1.42], hold: 0.35, mount: { of: 1.25, out: [0.35, 0.94], by: squat, move: [0.1, 0.8] }, rest: 1, start: (w, me) => w.shed(me.pos.clone().add(new T.Vector3(0, 3, -0.6)), 6),
      step: (w, me, t, was) => { const a = t % 9, b = was % 9; for (const s of [5.5, 5.75, 6, 6.3, 6.6]) if (seen(a, b, s)) w.steam(me.fig.spot("mouth", [0, 79, 12]).add(new T.Vector3(0, -0.3, 0))); if (t > 1 && Math.floor(t / 0.9) !== Math.floor(was / 0.9)) w.spawn("smoke", me.fig.spot("prop", [0, 7, 0]), [(w.r() - 0.5) * 0.12, 0.55, 0], 1.2, 0.05, { drag: 0.3, grow: 0.08 }); } },
    // casts, waits, and now and then something bites
    fish: { at: "jetty", land: "corner", act: fish, faces: [0.12, 1], float: [2.5, -0.1, 4.2], hold: 0.25, rest: 5,
      step: (w, me, t, was) => { const n = FISH.round, a = t % n, b = was % n, [x, y, z] = me.o.jobs.fish.float; if (seen(a, b, FISH.lands)) { w.ring(x, z, 1); w.drops(x, y, z, 5, 0.6); } for (const s of [3.4, 6.25, 8.6, FISH.bite]) if (seen(a, b, s)) w.ring(x, z, 0.45); if (seen(a, b, FISH.strike + 0.08)) w.splash(new T.Vector3(x, y, z)); } },
  },
};

export function guesthouse(B) {
  const K = kit(B), { r, pick } = K;
  B.frame = { VW: 20.8, cx: -2.3, cy: 1.3, up: 10.6, down: 13 }; B.water = true; B.foot = [5.36, -8.1, 2.75]; B.person = LIFE; B.form = 0.1; // form: solid things turn gently through the light, so round is round (LIGHT in island.js)
  const PX = 0.9, PZ = 1.0; // the pond starts here
  const W0 = -9.6; // the island's left edge
  const X0 = -7.4, X1 = 0.2, XM = (X0 + X1) / 2, Z0 = -4.1, Z1 = -0.5, F1 = 0.36, F2 = 2.5, EAVE = 4.3; // the house
  const inPond = (x, z, m = 0.2) => x > PX - m && z > PZ - m, inHouse = (x, z, m = 0) => x > X0 - 0.2 - m && x < X1 + 0.3 + m && z > Z0 - 0.2 - m && z < Z1 + 0.68 + m;

  // The path joins every place on the island: phone box, studio, bell, front door, tree, jetty
  const path = [], lay = (pts, gap) => { let left = 0; for (let k = 0; k < pts.length - 1; k++) { const [a, b] = [pts[k], pts[k + 1]], L = hypot(b[0] - a[0], b[1] - a[1]); let d = left; for (; d <= L; d += gap) { const x = a[0] + ((b[0] - a[0]) * d) / L, z = a[1] + ((b[1] - a[1]) * d) / L; if (!path.some(([c, e]) => hypot(c - x, e - z) < gap * 0.93)) path.push([x, z]); } left = d - L; } };
  lay([[-5.75, 3.2], [-4.7, 2.45], [-3.6, 1.75], [-2.4, 1.45], [-0.6, 1.45], [0.35, 1.05], [1.15, 0.35], [1.6, -0.45], [1.6, -1.25]], 0.84); lay([[1.6, -0.45], [2.9, -0.75]], 0.84); lay([[-4.7, 2.45], [-5.15, 0.8]], 0.84);
  const toPath = (x, z) => min(...path.map(([a, b]) => hypot(a - x, b - z))), toEdge = (x, z) => min(x - W0, 5 - x, 5 - z, z + 5);

  // ── the ground ──
  B.part("grass", [0, 0, 0], () => {
    const gid = B.id++, sid = B.id++; for (const [x0, z0, x1, z1] of [[W0, -5, PX, 5], [PX, -5, 5, PZ]]) { B.b(x0, -0.3, z0, x1, 0, z1, "grass", { id: gid }); B.b(x0 + 0.06, -1.7, z0 + 0.06, x1 - 0.06, -0.3, z1 - 0.06, "soil", { id: sid }); B.b(x0 + 0.03, -0.52, z0 + 0.03, x1 - 0.03, -0.28, z1 - 0.03, "soil2", { id: sid }); }
    // a few soft patches that never touch, then blades: thick at the edges, thin on the open lawn
    const patches = []; for (let i = 0; i < 700 && patches.length < 46; i++) { const x = W0 + 0.6 + r() * (4.0 - W0), z = -4.4 + r() * 8.8, R = 0.24 + r() * 0.3; if (inPond(x, z, 0.7) || inHouse(x, z, R) || toPath(x, z) < R + 0.4 || patches.some(([a, b, q]) => hypot(a - x, b - z) < q + R + 0.12)) continue; patches.push([x, z, R]); B.put("cyl", B.m(x, 0.006, z, R * 2, 0.02, R * 1.6, 0, r() * 6), "grass2", { id: gid, solid: false }); }
    for (let i = 0; i < 1000; i++) { const x = W0 + 0.1 + r() * (4.8 - W0), z = -4.9 + r() * 9.8, e = toEdge(x, z); if (inPond(x, z) || inHouse(x, z) || toPath(x, z) < 0.66 || (e > 0.8 && r() < 0.86)) continue; B.tuft(x, 0, z, 5, e > 0.8 ? 0.2 + r() * 0.08 : 0.3 + r() * 0.14, GRASS); }
    // fuller grass in soft drifts, clear of the stones. It uses its own random numbers, so nothing else on the island moves when this changes
    { const keep = B.r; let n = 0; const q = (B.r = () => { const v = sin(++n * 12.9898) * 43758.5453; return v - Math.floor(v); });
      for (let i = 0; i < 1000; i++) { const x = W0 + 0.2 + q() * (4.7 - W0), z = -4.8 + q() * 9.6, drift = 0.5 + 0.5 * sin(x * 1.7 + sin(z * 1.3) * 1.4) * cos(z * 1.5 + x * 0.4), h = q(); if (inPond(x, z, 0.35) || inHouse(x, z, 0.1) || toPath(x, z) < 0.62 || hypot(x - 3.9, z - 0.3) < 0.8 || q() > 0.2 + drift * 0.75) continue; B.tuft(x, 0, z, 6, 0.24 + h * 0.1 + drift * 0.1, GRASS, 0.2); }
      B.r = keep; }
    const drip = (x, z, ax) => { for (let k = 0; k < 4; k++) { const w = 0.16 + r() * 0.2, h = 0.14 + r() * 0.36; B.put("ball", B.m(x + (ax ? 0 : (r() - 0.5) * 0.3), -0.26 - h * 0.3, z + (ax ? (r() - 0.5) * 0.3 : 0), ax ? 0.14 : w, h * 1.5, ax ? w : 0.14), pick(GRASS), { id: gid, fol: 1, solid: false }); } B.tuft(x, -0.04, z, 5, 0.28, GRASS, 0.1); };
    for (let t = W0 + 0.1; t < 5; t += 0.22) { if (t < PX) drip(t, 5, 0); drip(t, -5, 0); } for (let t = -4.9; t < 5; t += 0.22) { if (t < PZ) drip(5, t, 1); drip(W0, t, 1); }
  }, { wave: 1 });
  B.b(PX - 0.2, -1.9, PZ - 0.2, 5, -1.5, 5, "sand"); B.b(PX - 0.02, -1.6, PZ, PX + 0.05, -0.16, 5, "sand"); B.b(PX, -1.6, PZ - 0.02, 5, -0.16, PZ + 0.05, "sand");
  // stones and roots in the soil, then rock tapering to a few points
  for (let i = 0; i < 230; i++) { const side = i % 4, back = side > 1, t = side % 2 ? -4.9 + r() * (back ? 9.8 : 5.8) : W0 + 0.1 + r() * (back ? 4.8 - W0 : 0.7 - W0), e = side === 3 ? W0 + 0.04 : back ? -4.96 : 4.96, y = -0.6 - r() * 1.05, s = 0.12 + r() * 0.34; B.put("rock", side % 2 ? B.m(e, y, t, s * 1.3, s * 0.8, s * 1.3, r(), r() * 6) : B.m(t, y, e, s * 1.3, s * 0.8, s * 1.3, r(), r() * 6), r() < 0.35 ? "soil2" : pick(CLIFF), { j: 0.6 }); }
  for (let i = 0; i < 1150; i++) { const t = Math.pow(r(), 0.8), y = -1.55 - t * 4.9, lim = 4.9 * Math.pow(1 - t, 0.62) + 0.15, a = r() * 6.283, f = sqrt(0.5 + r() * 0.5), x = -2.3 + 1.38 * max(-lim, min(lim, cos(a) * 1.4 * lim * f)), z = max(-lim, min(lim, sin(a) * 1.4 * lim * f)), s = 0.6 + r() * 1.05 * (1 - t * 0.45); if (x > 0.2 && z > 0.2 && max(x, z) > 2.6 && y + s * 0.8 > -1.8) continue; B.put("rock", B.m(x, y - 0.1 * r(), z * 0.97, s, s * (1 + r() * 1.1), s, (r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5), t > 0.55 ? (r() < 0.7 ? "cliff2" : "cliff") : pick(["cliff", "cliff2", "cliff", "cliff3"]), { j: 0.8 }); }
  for (let i = 0; i < 38; i++) { const side = i % 4, t = side % 2 ? -4.6 + r() * (side > 1 ? 9.2 : 5.2) : W0 + 0.4 + r() * (side > 1 ? 4.2 - W0 : 0.2 - W0), e = side === 3 ? W0 - 0.02 : side > 1 ? -5.02 : 5.02; K.strand(side % 2 ? e : t, -0.35, side % 2 ? t : e, 0.7 + r() * 1.5, VINE, 0.12); }

  // ── the house ──
  B.part("house", [XM, 0, -2.3], () => {
    B.b(X0 - 0.2, 0, Z0 - 0.2, X1 + 0.2, 0.3, Z1 + 0.6, "path");
    for (let x = X0 - 0.1; x < X1 + 0.2; x += 0.42) { B.b(x, 0.03, Z1 + 0.57, x + 0.38, 0.26, Z1 + 0.65, r() < 0.5 ? "rock3" : "path", { j: 1 }); B.b(x, 0.03, Z0 - 0.26, x + 0.38, 0.26, Z0 - 0.18, r() < 0.5 ? "rock3" : "path", { j: 1 }); } for (let z = Z0; z < Z1 + 0.5; z += 0.42) { B.b(X1 + 0.18, 0.03, z, X1 + 0.26, 0.26, z + 0.38, r() < 0.5 ? "rock3" : "path", { j: 1 }); B.b(X0 - 0.26, 0.03, z, X0 - 0.18, 0.26, z + 0.38, r() < 0.5 ? "rock3" : "path", { j: 1 }); }
    B.part("floor", [XM, 0.3, -1.4], () => { const id = B.id++; for (let x = X0; x < X1 - 0.05; x += 0.34) B.b(x, 0.3, -2.5, x + 0.325, F1, Z1 + 0.54, "wood2", { j: 0.6, id }); }, { wave: 3 });
    // ground floor walls: the studio is open at the front, the rest is closed in
    B.b(X0, F1, -2.7, X1, F2, -2.5, "wall2"); B.b(X0, F1, Z0, X0 + 0.15, F2, Z1, "wall"); B.b(X1 - 0.16, F1, Z0, X1, F2, Z1 - 0.1, "wall"); B.b(X0, F1, Z0, X1, F2, Z0 + 0.15, "wall");
    for (const x of [X0, X1 - 0.2]) { B.b(x, F1, Z1 - 0.2, x + 0.2, F2, Z1, "wood3"); B.b(x, F1, Z0 - 0.05, x + 0.2, F2, Z0 + 0.1, "wood3"); } B.b(X0 - 0.05, F1, -2.7, X0 + 0.1, F2, -2.52, "wood3");
    B.b(X0 - 0.1, F2 - 0.16, Z1 - 0.18, X1 + 0.1, F2 + 0.08, Z1 + 0.08, "wood"); B.b(X1 - 0.12, F2 - 0.16, Z0, X1 + 0.08, F2 + 0.08, Z1 + 0.08, "wood"); B.b(X0 - 0.1, F2 - 0.16, Z0 - 0.08, X1 + 0.1, F2 + 0.08, Z0 + 0.1, "wood"); B.b(X0 - 0.08, F2 - 0.16, Z0, X0 + 0.12, F2 + 0.08, Z1 + 0.08, "wood");
    for (const x of [-5.4, -1.8]) B.b(x, F1, Z0 - 0.05, x + 0.18, F2, Z0 + 0.1, "wood3"); B.at(XM, 0, Z0, PI, () => { for (const x of [-3.1, -0.36, 2.4]) K.window(x, 1.05, 0, 0.72, 0.86); }); B.at(X0, 0, -3.2, -PI / 2, () => K.window(-0.3, 1.05, 0, 0.6, 0.86)); B.at(X0, 0, -1.4, -PI / 2, () => K.roundWindow(0, 1.5, 0, 0.62));

    // the studio
    B.at(-0.15, 0, 0.42, 0, () => { const X = B.X; B.X = X.clone().multiply(new T.Matrix4().makeTranslation(-2.32, F1, -0.56)).scale(new T.Vector3(1.1, 1.1, 1.1)).multiply(new T.Matrix4().makeTranslation(2.32, -F1, 0.56)); B.part("hop", [-2.25, F1, -1.27], () => { B.b(-3.3, 1.0, -1.62, -1.2, 1.09, -0.92, "wood2"); for (const x of [-3.24, -1.34]) for (const z of [-1.56, -1.04]) B.b(x, F1, z, x + 0.08, 1.0, z + 0.08, "wood3");
      K.screen(-2.86, 1.24, -1.74, 1.86, -1.36, [[0, 0.62, 0.3, 1, "leaf2"], [0.36, 0.8, 0.95, 0.96, "white"], [0.36, 0.56, 0.7, 0.7, "white"], [0.05, 0.08, 0.6, 0.44, "leaf4"], [0.68, 0.08, 0.96, 0.44, "brass"]]);
      K.keys(-2.66, -1.98, 1.09, -1.24, -1.02, 8); B.part("slide", [-1.84, 1.09, -1.12], () => B.put("ball", B.m(-1.84, 1.12, -1.12, 0.11, 0.08, 0.16), "dark"), { dir: [0.4, 0, 0.4] }); K.mug(-3.08, 1.09, -1.12, "leaf2");
      B.part("lamp", [-1.45, 1.09, -1.4], () => { B.beam([-1.45, 1.09, -1.4], [-1.38, 1.5, -1.4], 0.05, "brass", {}, "cyl"); B.put("cyl", B.m(-1.45, 1.11, -1.4, 0.2, 0.04, 0.2), "brass"); B.put("cone", B.m(-1.45, 1.58, -1.34, 0.26, 0.18, 0.26), "brass"); B.put("ball", B.m(-1.45, 1.5, -1.32, 0.14, 0.12, 0.14), "lit", { emit: 1 }); B.light(-1.6, 1.5, -1.0, "lit", 1.1, 2.4); }, { spring: { rz: [14, 0.2] } }); });
    K.chair(-2.32, F1, -0.56, 1, "red", false, { group: "stool" }); B.X = X; });
    B.b(-0.98, F1, -2.5, -0.2, 2.2, -2.42, "wood3"); for (const x of [-0.98, -0.24]) B.b(x, F1, -2.46, x + 0.05, 2.2, -2.08, "wood3"); for (let s = 0; s < 4; s++) { const y = 0.46 + s * 0.44; B.b(-0.94, y, -2.44, -0.24, y + 0.05, -2.08, "wood2"); K.books(-0.92, -0.28, y + 0.05, -2.4, 0.3); }
    K.picture(-5.9, 1.55, -2.49, 0.8, 0.52, "leaf2", () => B.b(-6.12, 1.65, -2.45, -5.85, 1.93, -2.43, "brass")); K.picture(-4.25, 1.5, -2.49, 0.5, 0.6, "screen"); K.picture(-3.6, 1.66, -2.49, 0.36, 0.44, "leaf4");
    // the other end of the studio: a bed, near the front so he can be seen in it, on a rug
    B.part("nod", [-5.4, F1, -0.36], () => { B.put("cyl", B.m(-5.4, F1 + 0.02, -0.36, 2.4, 0.03, 0.74), "leaf3"); B.put("cyl", B.m(-5.4, F1 + 0.03, -0.36, 2.1, 0.03, 0.54), "leaf4"); }, { spring: { rz: [22, 0.3] } }); K.bed(-7.22, -4.02, -1.66, -0.4, F1); K.pot(-6.9, F1, -2.1, 1.0, GREEN); K.pot(-3.95, F1, -2.15, 0.8, PINK);

    // upstairs
    const y1 = F2 + 0.06, zf = Z1 + 0.12, xf = X1 + 0.12, zb = Z0 - 0.12, xb = X0 - 0.12; B.b(xb, y1, zb, xf, EAVE, zf, "wall");
    for (const x of [xb, -5.94, -4.3, -2.66, -1.2, X1 - 0.06]) { B.b(x, y1, zf, x + 0.18, EAVE, zf + 0.07, "wood"); B.b(x, y1, zb - 0.07, x + 0.18, EAVE, zb, "wood"); } for (const y of [y1, EAVE - 0.24]) { B.b(xb, y, zf, xf, y + 0.16, zf + 0.09, "wood2"); B.b(xb, y, zb - 0.09, xf, y + 0.16, zb, "wood2"); }
    for (const z of [Z0 - 0.1, -2.9, -1.84, zf - 0.18]) { B.b(xf, y1, z, xf + 0.07, EAVE, z + 0.18, "wood"); B.b(xb - 0.07, y1, z, xb, EAVE, z + 0.18, "wood"); } for (const y of [y1, EAVE - 0.24]) { B.b(xf, y, Z0 - 0.1, xf + 0.09, y + 0.16, zf, "wood2"); B.b(xb - 0.09, y, Z0 - 0.1, xb, y + 0.16, zf, "wood2"); }
    for (const [x, w] of [[-6.98, 0.6], [-5.36, 0.62], [-3.76, 0.66], [-2.12, 0.5], [-0.8, 0.54]]) K.window(x, 3.05, zf, w, 0.86); B.light(-3.4, 3.4, 0.6, "lit", 0.6, 2.2);
    B.at(XM, 0, zb, PI, () => { for (const [x, w] of [[-3.1, 0.6], [-0.86, 0.6], [0.92, 0.6], [2.6, 0.6]]) K.window(x, 3.05, 0, w, 0.86); }); B.at(xb, 0, -2.3, -PI / 2, () => K.window(-0.38, 3.05, 0, 0.76, 0.86));
    // the balcony and its glass door
    B.part("toggle", [xf, 3.2, -2.26], () => { B.b(xf - 0.02, F2 + 0.2, -2.6, xf + 0.03, 4.0, -1.92, "lit", { emit: 0.7 }); B.b(xf, F2 + 0.2, -2.28, xf + 0.07, 4.0, -2.23, "wood3"); B.b(xf, 3.3, -2.6, xf + 0.07, 3.35, -1.92, "wood3"); });
    B.b(xf, F2 + 0.02, -3.3, xf + 0.9, F2 + 0.16, -1.2, "wood2"); const rail = (x, z) => B.part("nod", [x, F2 + 0.16, z], () => B.b(x - 0.025, F2 + 0.16, z - 0.025, x + 0.025, 3.14, z + 0.025, "wood"), { group: "rail", chorus: 1.6, spring: { rz: [18, 0.2] } }); for (let z = -3.22; z <= -1.2; z += 0.2) rail(xf + 0.85, z); for (const zz of [-1.23, -3.26]) for (let x = xf + 0.12; x < xf + 0.8; x += 0.2) rail(x, zz);
    B.b(xf + 0.78, 3.12, -3.34, xf + 0.92, 3.2, -1.16, "wood3"); B.b(xf, 3.12, -1.3, xf + 0.92, 3.2, -1.16, "wood3"); B.b(xf, 3.12, -3.34, xf + 0.92, 3.2, -3.2, "wood3"); for (const z of [-3.2, -1.3]) B.beam([xf + 0.8, F2 + 0.02, z], [xf, 1.8, z], 0.12, "wood3", {}, "cyl"); for (let i = 0; i < 5; i++) K.strand(xf + 0.94, 3.05, -3.1 + i * 0.44, 0.4 + r() * 0.5, PINK.slice(0, 2), 0.12);
    // the front door: opens outwards onto the steps
    B.b(X1 - 0.02, F1, -2.5, X1 + 0.012, 1.86, -1.76, "lit", { emit: 0.8 }); B.b(X1, F1, -2.6, X1 + 0.1, 1.96, -2.5, "wood3"); B.b(X1, F1, -1.76, X1 + 0.1, 1.96, -1.66, "wood3"); B.b(X1, 1.86, -2.6, X1 + 0.12, 1.98, -1.66, "wood3");
    B.part("door", [X1 + 0.04, F1, -2.5], () => { B.b(X1 + 0.02, F1, -2.5, X1 + 0.07, 1.86, -1.76, "red"); for (let z = -2.44; z < -1.8; z += 0.17) B.b(X1 + 0.07, F1 + 0.04, z, X1 + 0.09, 1.8, z + 0.13, "red2"); B.put("ball", B.m(X1 + 0.12, 1.06, -1.9, 0.09, 0.09, 0.09), "brass"); }, { angle: 1.9, spring: { ry: [6, 0.8] } });
    B.at(X1, 0, -1.06, PI / 2, () => K.roundWindow(0, 1.4, 0, 0.54)); for (const [x, y] of [[0.94, 0.1], [0.62, 0.2]]) B.part("press", [X1 + x - 0.2, 0, -2.13], () => B.b(X1 + 0.2, 0, y < 0.15 ? -2.8 : -2.7, X1 + x, y, y < 0.15 ? -1.46 : -1.56, y < 0.15 ? "path" : "rock3"));

    // ── the roof ──
    const RY = 6.75, RZ = (Z0 + Z1) / 2, ex = 0.62, E = 0.75, xe = X1 + ex + 0.02, xw = X0 - ex;
    B.part("roof", [XM, 5.5, RZ], () => { const c = ["roof", "roof2", "roof3"]; B.slope([xw, RY, RZ], [X1 - X0 + ex * 2, 0, 0], [0, EAVE - 0.22 - RY, Z1 + E - RZ], 12, 31, c); B.slope([xw, RY, RZ], [X1 - X0 + ex * 2, 0, 0], [0, EAVE - 0.22 - RY, Z0 - E - RZ], 12, 31, c); }, { wave: 2 });
    for (const [x, d] of [[xf + 0.04, 1], [xb - 0.04, -1]]) { const w = Z1 - Z0 + 0.9, m = new T.Matrix4().makeBasis(new T.Vector3(0, 0, w), new T.Vector3(0, RY - EAVE - 0.16, 0), new T.Vector3(-0.2 * d, 0, 0)); m.setPosition(x, EAVE, RZ); B.put("tri", m, "wall2"); B.at(x, 0, RZ, (d * PI) / 2, () => { B.b(-2, EAVE + 0.02, 0, 2, EAVE + 0.16, 0.1, "wood2"); B.b(-0.72, EAVE + 1.5, 0, 0.72, EAVE + 1.62, 0.1, "wood"); B.b(-0.06, EAVE + 1.6, 0, 0.06, RY - 0.3, 0.09, "wood"); K.roundWindow(0, EAVE + 0.84, 0.02, 0.92); }); }
    B.light(xf + 1.0, EAVE + 0.6, RZ, "lit", 0.6, 2);
    for (const [x, d] of [[xe, 1], [xw, -1]]) for (const s of [-1, 1]) { const ze = s > 0 ? Z1 + E : Z0 - E; B.beam([x, EAVE - 0.24, ze + s * 0.05], [x, RY + 0.1, RZ], 0.2, "trim", {}, "cyl"); for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9; B.put("spike", B.m(x + 0.02 * d, EAVE - 0.24 + (RY - EAVE + 0.34) * t + 0.14, ze + (RZ - ze) * t + s * 0.1, 0.13, 0.26, 0.13, s * 0.75), "trim"); } B.beam([x, EAVE - 0.24, ze], [x + 0.06 * d, EAVE + 0.22, ze + s * 0.42], 0.13, "trim"); }
    B.beam([xw, RY + 0.08, RZ], [xe, RY + 0.08, RZ], 0.24, "trim", {}, "cyl"); for (const x of [xw, xe]) B.beam([x, RY + 0.05, RZ], [x + (x < -1 ? -0.2 : 0.2), RY + 0.72, RZ], 0.14, "trim"); for (let x = xw + 0.1; x < xe; x += 0.24) for (const z of [Z1 + E + 0.05, Z0 - E - 0.05]) B.put("ball", B.m(x, EAVE - 0.26, z, 0.18, 0.24, 0.08), "trim");
    // two dormers
    for (const x of [-5.5, -2.1]) B.part("toggle", [x, 5.02, -0.16], () => { const z = -0.16, y = 5.02; B.b(x - 0.5, y - 0.4, z - 1.1, x + 0.5, y + 0.55, z, "wall"); B.b(x - 0.26, y - 0.2, z, x + 0.26, y + 0.42, z + 0.03, "lit", { emit: 0.8 }); B.b(x - 0.32, y - 0.26, z, x - 0.26, y + 0.46, z + 0.07, "wood3"); B.b(x + 0.26, y - 0.26, z, x + 0.32, y + 0.46, z + 0.07, "wood3"); B.b(x - 0.03, y - 0.2, z, x + 0.03, y + 0.42, z + 0.05, "wood3"); B.b(x - 0.32, y + 0.4, z, x + 0.32, y + 0.47, z + 0.07, "wood3"); B.b(x - 0.36, y - 0.32, z, x + 0.36, y - 0.22, z + 0.12, "wood2"); const m = new T.Matrix4().makeBasis(new T.Vector3(1, 0, 0), new T.Vector3(0, 0.6, 0), new T.Vector3(0, 0, 1)); m.setPosition(x, y + 0.54, z - 1.02); B.put("tri", m, "wall2"); for (const s of [-1, 1]) { B.slope([x, y + 1.24, z - 1.6], [0, 0, 1.8], [s * 0.74, -0.86, 0], 5, 7, ["roof2", "roof", "roof3"]); B.beam([x, y + 1.3, z + 0.22], [x + s * 0.78, y + 0.36, z + 0.22], 0.12, "trim", {}, "cyl"); } B.beam([x, y + 1.3, z - 1.5], [x, y + 1.3, z + 0.26], 0.14, "trim", {}, "cyl"); });
    // the chimney, always smoking a little
    B.part("smoke", [-6.1, 5.6, -3.0], () => { for (let k = 0; k < 7; k++) for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) B.b(-6.1 + a - 0.19, 5.3 + k * 0.27, -3 + b - 0.19, -6.1 + a + 0.19, 5.55 + k * 0.27, -3 + b + 0.19, pick(["roof3", "roof", "wall2"]), { j: 1 }); B.b(-6.56, 7.18, -3.46, -5.64, 7.32, -2.54, "rock3"); B.put("cyl", B.m(-6.1, 7.42, -3, 0.4, 0.3, 0.4), "roof2"); }); B.chimney = [-6.1, 7.6, -3.0];
    K.cat(-3.7, RY + 0.18, RZ);
    // wisteria over the eaves
    for (let i = 0; i < 6; i++) K.strand(X1 + 0.5 - i * 0.17, EAVE - 0.24, Z1 + E + 0.04, 0.3 + r() * 0.5 * (1 - i / 7), PINK, 0.15); B.part("rustle", [-0.1, EAVE, Z1 + E], () => { for (let i = 0; i < 4; i++) B.clump(X1 + 0.5 - i * 0.24, EAVE - 0.06 + r() * 0.12, Z1 + E - 0.04, 0.24, 34, i % 3 ? PINK : GREEN, 0.18); }, { sheds: 9 });
    for (let i = 0; i < 12; i++) K.strand(X0 - 0.5 + i * 0.2, EAVE - 0.24, Z0 - E - 0.04, 0.4 + r() * 1.3 * (1 - i / 14), i % 3 ? VINE : PINK, 0.15); B.part("rustle", [-7.1, EAVE, Z0 - E], () => { for (let i = 0; i < 8; i++) B.clump(X0 - 0.5 + i * 0.24, EAVE - 0.04 + r() * 0.12, Z0 - E + 0.04, 0.25, 34, i % 3 ? GREEN : PINK, 0.18); }, { sheds: 9, shed: "green" });
    // ivy up the back corner
    B.part("rustle", [X0 - 0.1, 0, Z0 - 0.1], () => { for (let i = 0; i < 15; i++) { const y = 0.3 + i * 0.27; B.clump(X0 - 0.16 + sin(i * 1.7) * 0.12, y, Z0 - 0.16 + cos(i * 2.1) * 0.14, 0.26 - i * 0.006, 34, i % 5 === 3 ? PINK : GREEN, 0.19); } }, { sheds: 9, shed: "green" });
  });

  // ── the blossom tree ──
  B.part("tree", [2.9, 0, -2.7], (tree) => {
    const id = K.limb([[2.9, -0.1, -2.7], [2.78, 1.1, -2.82], [3.0, 2.2, -3.0], [2.74, 3.3, -3.2], [2.7, 4.6, -3.6], [2.6, 5.8, -3.9]], 0.86, 0.32, { flare: 0.62, grooves: 9 });
    for (const [pts, w0, w1] of [[[[2.95, 2.0, -3], [3.5, 2.75, -2.6], [4.3, 3.7, -2.1], [4.8, 4.3, -1.6]], 0.42, 0.18], [[[2.76, 3.0, -3.15], [3.2, 4.0, -3.5], [3.9, 4.9, -4.0]], 0.38, 0.2], [[[2.7, 3.6, -3.3], [2.72, 4.5, -3.1], [2.9, 5.4, -2.9]], 0.34, 0.18], [[[2.7, 4.3, -3.5], [1.9, 5.6, -4.1], [0.6, 7.0, -4.8]], 0.34, 0.16]]) K.limb(pts, w0, w1, { id, grooves: 3 });
    const cl = [[2.7, 7.0, -3.9, 1.6], [4.5, 5.7, -3.5, 1.3], [4.9, 4.4, -1.9, 1.05], [1.0, 7.7, -4.9, 1.35], [3.7, 5.0, -2.2, 1.05], [-0.7, 7.5, -5.5, 1.1], [4.2, 7.2, -4.7, 1.1], [5.9, 4.7, -3.7, 0.95], [2.4, 8.4, -4.7, 1.05], [2.9, 5.8, -3.0, 0.9]];
    for (const [x, y, z, R] of cl) B.part("tree", [x, y, z], () => { B.clump(x, y, z, R, Math.round((B.si ? 620 : 520) * R * R), PINK, B.si ? 0.27 : 0.34); for (let i = 0; i < 4; i++) { const a = r() * 6.28; B.strand(x + cos(a) * R * 0.72, y - R * 0.5, z + sin(a) * R * 0.72, 0.4 + r() * 0.9, PINK, 0.14); } }, { tree });
    for (const [x, y, z, L] of [[4.7, 3.3, -1.3, 0.7], [3.3, 3.9, -1.3, 0.8], [5.2, 3.7, -2.9, 0.6], [5.9, 4.2, -3.4, 0.9]]) K.lantern(x, y, z, L);
  }, { spring: { rx: [5, 0.16], rz: [5.4, 0.16] } });
  // its roots: they leave the trunk low, bend over and go under
  { const id = B.id++; for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + 0.35, L = 0.95 + 0.4 * r(), b = a + (r() - 0.5) * 0.7, on = (d, h, q = a) => [2.9 + cos(q) * d, h, -2.7 + sin(q) * d]; K.limb([on(0.22, 0.62), on(0.52, 0.24), on(L * 0.8, 0.07, (a + b) / 2), on(L + 0.2, -0.14, b)], 0.4, 0.14, { id, grooves: 2 }); } }

  // ── the garden ──
  for (const [x, z] of path) B.part("stone", [x, 0.03, z], () => B.put("cyl", B.m(x, 0.03, z, 0.7 + r() * 0.06, 0.1, 0.58 + r() * 0.05, 0, r() * 3), "path", { j: 0.4 }), { group: "stones", chorus: 1.8, spring: { y: [13, 1] } });
  for (const [x, z, R] of [[-9.1, 0.2, 0.5], [-9.0, 1.05, 0.4], [-9.0, 4.4, 0.54], [-8.9, -3.9, 0.5], [-8.6, -1.6, 0.42], [-4.2, 4.55, 0.46], [-3.3, 4.6, 0.34], [-1.1, 4.5, 0.5], [4.7, 0.55, 0.3], [1.35, -3.9, 0.5], [0.2, 3.7, 0.4], [4.4, -4.5, 0.5], [-5.4, -4.7, 0.4], [0.75, -4.7, 0.42]]) K.bush(x, z, R); K.bush(-1.75, 4.55, 0.34, PINK); K.bush(-8.3, 4.6, 0.36, PINK); K.bush(-9.1, -2.7, 0.4, PINK); K.bush(-3.75, 4.5, 0.3, PINK); K.bush(4.7, -3.7, 0.36, PINK); K.bush(0.1, 4.65, 0.34, PINK); K.bush(1.9, -4.6, 0.36, PINK);
  const free = (x, z) => !inPond(x, z, 0.4) && !inHouse(x, z, 0.12) && hypot(x + 6.9, z - 3.2) > 1.15 && hypot(x - 2.9, z + 2.7) > 1.0 && hypot(x + 0.3, z - 0.55) > 0.5 && !(x > 0.2 && x < 1.3 && z > -2.9 && z < -1.3) && toPath(x, z) > 0.75 && toEdge(x, z) < 1.25;
  for (let i = 0, n = 0; i < 420 && n < 46; i++) { const x = W0 + 0.25 + r() * (4.5 - W0), z = -4.8 + r() * 9.6; if (!free(x, z)) continue; n++; const t = r(); if (t < 0.45) K.lily(x, z, 0.9 + r() * 0.35); else K.flower(x, z, 0.24 + r() * 0.24, t < 0.65 ? "white" : t < 0.84 ? "leaf2" : "brass"); }
  // a rug and books under the tree, for reading
  B.part("nod", [3.75, 0, -0.75], () => { B.b(3.05, 0.02, -1.3, 4.45, 0.07, -0.2, "leaf2"); B.b(3.17, 0.03, -1.18, 4.33, 0.085, -0.32, "leaf4"); }, { spring: { rz: [22, 0.3] } }); B.part("hop", [4.2, 0.09, -1.0], () => { B.b(4.0, 0.09, -1.16, 4.38, 0.17, -0.88, "screen"); B.b(4.03, 0.17, -1.13, 4.36, 0.24, -0.9, "red"); }); B.part("hop", [3.45, 0.09, -0.6], () => { for (const k of [-1, 1]) B.put("box", B.m(3.45 + k * 0.13, 0.13, -0.6, 0.26, 0.03, 0.34, 0, 0, k * 0.16), "white"); });
  // the desk bell, on a stand by the studio
  B.part("hop", [-0.3, 0, 0.55], () => { B.put("cyl", B.m(-0.3, 0.36, 0.55, 0.5, 0.72, 0.5), "wood"); B.put("cyl", B.m(-0.3, 0.75, 0.55, 0.68, 0.08, 0.68), "wood2"); K.deskBell(-0.3, 0.79, 0.55); });
  B.part("lamp", [0.35, 0, 4.4], () => { B.beam([0.35, 0, 4.4], [0.35, 1.9, 4.4], 0.1, "dark", {}, "cyl"); B.b(0.2, 1.88, 4.25, 0.5, 2.26, 4.55, "lit", { emit: 1 }); B.put("spike", B.m(0.35, 2.4, 4.4, 0.6, 0.3, 0.6), "dark"); B.light(0.35, 1.9, 4.4, "lit", 1.0, 2.4); }, { spring: { rz: [11, 0.16] } });

  // ── the phone box: rings, then its door swings open ──
  B.part("phone", [-6.9, 0, 3.2], () => {
    const x = -6.9, z = 3.2, w = 0.66, h = 3.36; B.b(x - w - 0.08, 0, z - w - 0.08, x + w + 0.08, 0.16, z + w + 0.08, "rock3"); for (const a of [-1, 1]) for (const b of [-1, 1]) B.b(x + a * w - 0.08, 0.16, z + b * w - 0.08, x + a * w + 0.08, h, z + b * w + 0.08, "booth"); B.b(x - w, h - 0.06, z - w, x + w, h, z + w, "wall", { emit: 0.5 });
    const panel = (o, out) => { const q = o ? 0.58 : 0.64; B.part("still", [0, 1.4, 0], () => { B.b(-q, 0.2, -0.05, q, h - 0.1, -0.02, "glass", { emit: 0.35 }); for (let k = 1; k < 6; k++) B.b(-q, 0.5 + k * 0.392, -0.06, q, 0.545 + k * 0.392, 0.015, "booth"); for (const s of [-0.2, 0.2]) B.b(s - 0.022, 0.5, -0.06, s + 0.022, h - 0.1, 0.015, "booth"); }, { group: "panes", ofParent: true, out }); B.b(-q, 0.18, -0.06, q, 0.52, 0.02, "booth"); B.b(-q, h - 0.26, -0.06, q, h - 0.06, 0.02, "booth"); for (const s of [-1, 1]) B.b(s * q - 0.05, 0.18, -0.06, s * q + 0.05, h - 0.06, 0.02, "booth"); };
    for (const a of [0, PI, -PI / 2]) B.at(x + sin(a) * w, 0, z + cos(a) * w, a, () => panel(false, a));
    B.at(x + w, 0, z, PI / 2, () => B.part("door", [0.58, 0, 0], () => { panel(true, PI / 2); B.b(-0.5, 1.25, 0.02, -0.44, 1.5, 0.08, "brass"); }, { angle: 1.7, stay: 4 }));
    B.b(x - w - 0.1, h + 0.08, z - w - 0.1, x + w + 0.1, h + 0.42, z + w + 0.1, "booth"); B.b(x - w - 0.02, h, z - w - 0.02, x + w + 0.02, h + 0.1, z + w + 0.02, "booth2"); for (let s = 0; s < 4; s++) B.at(x, 0, z, (s * PI) / 2, () => { const d = w + 0.1; B.b(-0.46, h + 0.16, d, 0.46, h + 0.34, d + 0.03, "white", { emit: 0.4 }); for (let k = 0; k < 8; k++) B.b(-0.38 + k * 0.1, h + 0.21, d + 0.03, -0.32 + k * 0.1, h + 0.29, d + 0.04, "dark"); });
    B.b(x - w - 0.02, h + 0.42, z - w - 0.02, x + w + 0.02, h + 0.5, z + w + 0.02, "booth2"); B.put("dome", B.m(x, h + 0.48, z, 1.2, 0.5, 1.2), "booth"); B.b(x - 0.5, 1.0, z - 0.2, x - 0.28, 1.75, z + 0.2, "dark"); B.b(x - 0.29, 1.1, z + 0.02, x - 0.2, 1.65, z + 0.12, "brass"); B.light(x + 0.8, 1.6, z + 0.9, "lit", 0.6, 1.8);
    B.part("rustle", [x, h + 0.6, z], () => { for (let i = 0; i < 7; i++) { B.clump(x - w + 0.1 + i * 0.13, h + 0.66 + 0.1 * sin(i * 2), z + w * (0.3 + 0.1 * i) - 0.2, 0.22, 30, i % 2 ? GREEN : PINK, 0.17); B.strand(x - w - 0.06 + i * 0.14, h + 0.56, z + w + 0.12, 0.3 + (6 - i) * 0.17 * (0.6 + r() * 0.6), i % 3 ? PINK : ["green", "green2"], 0.13); } }, { sheds: 9 });
  }, { spring: { rz: [44, 0.12], sq: [22, 0.3] } });

  // ── the pond ──
  for (let t = 0; t < 4.2; t += 0.3) for (const along of [true, false]) { const s = 0.34 + r() * 0.3, j = (r() - 0.5) * 0.24; if (along && abs(t + PX - 2.0) <= 0.7) continue; const x = along ? PX + t : PX + j, z = along ? PZ + j : PZ + t; B.part("hop", [x, -0.02, z], () => B.put("rock", along ? B.m(x, -0.02, z, s * 1.2, s * 0.8, s, 0, r() * 6) : B.m(x, -0.02, z, s, s * 0.8, s * 1.2, 0, r() * 6), pick(CLIFF), { j: 1 }), { group: "banks", chorus: 1.1 }); }
  for (let i = 0; i < 46; i++) { const e = r() < 0.5, x = e ? PX + 0.1 + r() * 4 : 4.4 + r() * 0.5, z = e ? 4.4 + r() * 0.5 : PZ + 0.1 + r() * 3.9, s = 0.16 + r() * 0.34; B.put("rock", B.m(x, -1.46, z, s * 1.2, s * 0.8, s, 0, r() * 6), pick(ROCK), { j: 1 }); }
  for (let i = 0; i < 22; i++) { const e = i % 2, x = e ? PX + 0.3 + r() * 3.6 : 4.8, z = e ? 4.8 : PZ + 0.3 + r() * 3.4; B.tuft(x, -1.5, z, 6, 0.7 + r() * 0.5, VINE, 0.12); }
  for (const [x, z, R, lotus] of [[3.6, 1.9, 0.5, 1], [4.2, 2.2, 0.36], [3.9, 1.5, 0.3], [1.5, 3.8, 0.46, 1], [2.0, 4.2, 0.34], [1.5, 4.4, 0.3], [4.4, 4.4, 0.38]]) B.part("press", [x, -0.13, z], () => { B.put("cyl", B.m(x, -0.1, z, R, 0.04, R), r() < 0.5 ? "green" : "green2"); if (lotus) for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28; B.put("ball", B.m(x + cos(a) * 0.12, 0.02, z + sin(a) * 0.12, 0.1, 0.26, 0.12, 0.5, -a + PI / 2, 0), k % 2 ? "leaf2" : "leaf4"); } }, { float: 0.012, spring: { y: [6, 0.18] }, group: "pads", chorus: 1.4 });
  for (let z = 0.75; z < 2.9; z += 0.2) { const z0 = z; B.part("press", [1.9, 0.02, z0], () => B.b(1.45, 0.02, z0, 2.35, 0.1, z0 + 0.17, r() < 0.5 ? "wood2" : "wood", { j: 1 }), { group: "jetty", chorus: 2.4, spring: { y: [16, 0.3] } }); } for (const x of [1.45, 2.35]) for (const z of [1.5, 2.8]) B.put("cyl", B.m(x, -0.3, z, 0.15, 1.3, 0.15), "wood3");
  B.part("lamp", [2.35, 0.36, 2.8], () => { B.put("ball", B.m(2.35, 0.52, 2.8, 0.26, 0.3, 0.26), "lit", { emit: 1 }); B.light(2.35, 0.6, 2.8, "lit", 0.9, 2); });

  // koi: swim in loops, dart off when the water is touched, and the nearest one jumps
  B.koi = []; for (let i = 0; i < 8; i++) {
    const deep = [0, 1, 0, 2, 0, 1, 0, 2][i], R = deep === 0 ? 0.55 + i * 0.13 : 0.6 + r() * 0.5, cx = deep === 1 ? 4.7 : 3.1, cz = deep === 2 ? 4.7 : 3.2, y0 = deep === 0 ? -0.2 : -0.55 - r() * 0.5, fl = deep === 1 ? [0.12, 1.5] : deep === 2 ? [1.5, 0.12] : [1.3, 1.2], c = i % 4 === 1 ? "white" : "koi", id = B.id++;
    const k = { a: r() * 6.28, sp: 0.25 + r() * 0.2, fear: 0, jump: 0, top: deep === 0, pos: new T.Vector3(), wig: r() * 6, tip: 0 }; B.koi.push(k); const h = () => -Math.atan2(cos(k.a) * fl[1], -sin(k.a) * fl[0]);
    const place = () => { const j = 1 - k.jump; k.pos.set(min(4.8, cx + cos(k.a) * R * fl[0]), y0 + (k.jump > 0 ? sin(PI * j) * 1.5 : 0), min(4.8, cz + sin(k.a) * R * fl[1])); k.tip = k.jump > 0 ? cos(PI * j) * 1.05 : 0; }; place();
    B.ticks.push((dt, t, w) => { const was = k.jump; k.fear *= Math.exp(-dt / 0.8); k.a += dt * k.sp * (1 + 5 * k.fear + (k.jump > 0 ? 2.5 : 0)); k.wig += dt * (6 + 12 * k.fear); if (k.jump > 0) { k.jump = max(0, k.jump - dt / 0.95); if (was > 0.9 && k.jump <= 0.9) w.drops(k.pos.x, -0.1, k.pos.z, 6, 0.8); if (k.jump === 0) { w.ring(k.pos.x, k.pos.z, 1); w.drops(k.pos.x, -0.1, k.pos.z, 9); } } place(); });
    const body = () => B.m(k.pos.x, k.pos.y, k.pos.z, 0.62, 0.2, 0.2, 0, h() + 0.15 * sin(k.wig), k.tip), tail = () => { const hh = h(); return B.m(k.pos.x - cos(hh) * 0.37 * cos(k.tip), k.pos.y - 0.37 * sin(k.tip), k.pos.z + sin(hh) * 0.37 * cos(k.tip), 0.27, 0.24, 0.07, 0, hh - 0.35 * sin(k.wig), k.tip); };
    B.put("ball", body(), c, { id, emit: 0.6, move: body, solid: false }); B.put("ball", tail(), c === "white" ? "koi" : "white", { id, move: tail, solid: false });
  }
  K.air(30, 6.5); for (const [x, y, z, s] of [[-8.6, -4.2, 4.6, 0.9], [5.2, -4.6, -2.8, 0.8], [-9.6, -4.4, -3.4, 0.7]])K.islet(x, y, z, s);
  // one small island that stays; the four others leave with the scroll (small.js)
  K.isle(-6.5, 5.5, -6, 1.1);
}
