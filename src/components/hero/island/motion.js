// How things on the island move. Every object is a Part: a pivot, and a few springs that
// carry it away from rest and back. An action (ACTS) is a push on those springs, chosen to
// suit the object: a chair spins, a door swings, a bell dips. Hovering gives the same push,
// smaller.
import * as T from "three";

// [speed, damping]: how quickly each spring moves, and how soon it settles (1 = no overshoot)
const SPRING = { x: [12, 0.7], y: [15, 0.42], z: [12, 0.7], rx: [8, 0.2], ry: [7, 0.85], rz: [8, 0.2], sq: [16, 0.26], k: [15, 0.5], lit: [12, 1], hov: [14, 1], air: [3, 0.8] };
const REST = { k: 1, lit: 1 };
const CH = Object.keys(SPRING);
const SINKS = new Set(["press", "stone", "dip", "drift", "bell", "float", "fly", "balloon", "loop"]); // these dip below where they rest; the others land on it
const STEP = 1 / 240;
const NONE = [0, 0, 0, 0, 0, 0];
const { sin, cos, PI, max, min } = Math;

const _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, "YXZ"), _s = new T.Vector3(), _p = new T.Vector3(), _m = new T.Matrix4();

export class Part {
  constructor(i, parent, o, frame) {
    this.i = i; this.parent = parent; this.o = o; this.act = o.act ?? "hop"; o.sink ??= SINKS.has(this.act); this.at = new T.Vector3(...(o.at ?? [0, 0, 0]));
    this.frame = frame; this.inv = frame.clone().invert(); this.world = new T.Matrix4(); this.kids = []; this.open = false; this.on = true; this.last = -9; this.n = 0;
    this.v = {}; for (const c of CH) this.v[c] = { x: REST[c] ?? 0, v: 0, to: REST[c] ?? 0 };
    if (o.flame) this.set("k", this.v.k.to = 0); // unlit until it is asked for
    this.live = true; this.shift = [0, 0]; parent?.kids.push(this);
  }
  /** Where the pivot is in the scene, at rest */
  get spot() { return this.at.clone().applyMatrix4(this.frame); }
  push(c, v) { this.v[c].v += v; this.live = true; }
  to(c, x) { this.v[c].to = x; this.live = true; }
  set(c, x) { this.v[c].x = x; this.v[c].v = 0; this.live = true; }
  step(dt) {
    if (!this.live) return;
    let busy = false; const own = this.o.spring;
    for (const c of CH) {
      const s = this.v[c]; if (s.v === 0 && s.x === s.to) continue;
      const [w, z] = own?.[c] ?? SPRING[c];
      for (let t = dt; t > 1e-6; t -= STEP) { const h = min(t, STEP); s.v += (w * w * (s.to - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; }
      if (Math.abs(s.v) < 0.004 && Math.abs(s.x - s.to) < 0.0006) { s.x = s.to; s.v = 0; } else busy = true;
    }
    this.live = busy;
  }
  /** A small island (o.carried) keeps still in its own drawing; the page moves the drawing by this instead, so nothing can cross its edge. In scene units, softly limited however often it is pushed */
  carry(t) { const v = this.v, f = this.o.float, lim = (x, m) => m * Math.tanh(x / m); return { x: lim(v.x.x, 0.22), y: lim(v.y.x, 0.4) + (f ? f * sin(t * 0.8 + this.i * 1.7) : 0), rz: lim(v.rz.x, 0.24) }; }
  /** view: how far the island is turned, and the middle it turns about */
  matrix(t, view) {
    // what floats at the sides stays at the sides: it follows the view round, a little behind
    if (this.o.follows) return this.world.makeRotationY(view.yaw - 0.3 * sin(view.yaw)).setPosition(0, 0, 0).multiply(_m.makeTranslation(-view.cx, 0, 0)).premultiply(_m.makeTranslation(view.cx, 0, 0));
    const P = this.o.path?.(t) ?? NONE, [sx, sy] = this.shift;
    const v = this.v, still = this.o.carried ? 0 : 1, f = still * (this.o.float ?? 0), sq = max(-0.5, min(0.5, v.sq.x + (this.o.breath ? this.o.breath * sin(t * 1.7) : 0) + min(0, v.y.x) * (this.o.sink ? 0 : 1.1))), k = max(0.0001, v.k.x);
    // things that hop land on the floor and squash; things that sink go through it
    const y = still * (this.o.sink ? v.y.x : max(0, v.y.x)) + (f ? f * sin(t * 0.8 + this.i * 1.7) : 0);
    _e.set(v.rx.x + P[3], v.ry.x + P[4] + (this.o.whirl ? this.o.whirl * t : 0), still * v.rz.x + P[5] + (this.o.wag ? this.o.wag * sin(t * 1.3 + this.i) : 0)); _q.setFromEuler(_e);
    this.world.compose(_p.set(this.at.x + still * v.x.x + P[0] + sx, this.at.y + y + P[1] + sy, this.at.z + v.z.x + P[2]), _q, _s.set(k * (1 - sq * 0.5), k * (1 + sq), k * (1 - sq * 0.5)));
    this.world.multiply(_m.makeTranslation(-this.at.x, -this.at.y, -this.at.z)); this.world.premultiply(this.frame).multiply(this.inv);
    if (this.parent) this.world.premultiply(this.parent.world);
    return this.world;
  }
}

// Each action: (part, w = the world it lives in, p = power 0..1, hit = where it was touched, tap = clicked rather than hovered)
export const ACTS = {
  still() {},
  hop(q, w, p) { q.push("y", 5.4 * p); q.push("sq", 2.2 * p); q.push("rz", (w.r() - 0.5) * 2.4 * p); },
  press(q, w, p) { q.push("y", -3.8 * p); },
  stone(q, w, p) { q.push("y", -1.1 * p); }, // gives a little underfoot, and never goes under the grass
  nod(q, w, p) { q.push("rz", 2.6 * p * (q.n % 2 ? -1 : 1)); },
  spin(q, w, p, hit, tap) { if (tap) q.to("ry", q.v.ry.to + 2 * PI * (q.o.turns ?? 2)); else q.push("ry", 5 * p); },
  rustle(q, w, p, hit, tap) { q.push("sq", -4.2 * p); q.push("rx", 2.2 * p); q.push("rz", (w.r() < 0.5 ? -1 : 1) * 3 * p); if (tap && q.o.sheds) w.shed(hit, q.o.sheds, q.o.shed); },
  flower(q, w, p, hit, tap) { q.push("sq", 4 * p); q.push("rz", (w.r() < 0.5 ? -1 : 1) * 5 * p); q.push("rx", 3 * p); if (tap) { q.to("ry", q.v.ry.to + PI); w.shed(hit, 3); w.ripple(hit, 1, 0.5); } },
  // a lamp: swings if it hangs, and switches
  lamp(q, w, p, hit, tap) { q.push("rz", (q.o.hangs ? 3.4 : 0.9) * p * (w.r() < 0.5 ? -1 : 1)); q.push("rx", (q.o.hangs ? 2 : 0.4) * p); if (tap) w.toggle(q); },
  toggle(q, w, p, hit, tap) { if (tap) w.toggle(q); q.push("sq", 0.5 * p); },
  door(q, w, p, hit, tap) {
    const a = q.o.angle ?? 1.9;
    if (!tap) { if (!q.open) q.push("ry", Math.sign(a) * 3.2 * p); return; }
    q.open = !q.open; q.to("ry", q.open ? a : 0); const n = q.n;
    if (q.open) w.later(q.o.stay ?? 3.4, () => { if (q.open && q.n === n) { q.open = false; q.to("ry", 0); } });
  },
  // a window: the shutters close and the light goes out, and back
  window(q, w, p, hit, tap) {
    const sh = q.kids.filter((k) => k.o.shutter); if (!tap) { for (const s of sh) s.push("ry", s.o.shutter * (q.open ? -2.4 : 2.4) * p); return; }
    q.open = !q.open; sh.forEach((s, i) => w.later(i * 0.07, () => s.to("ry", q.open ? s.o.shutter * (PI - 0.04) : 0))); w.later(q.open ? 0.28 : 0, () => w.toggle(q, !q.open));
  },
  slide(q, w, p) { const d = q.o.dir ?? [0, 0, 1]; q.push("x", d[0] * 5 * p); q.push("z", d[2] * 5 * p); q.push("rx", 0.8 * p); },
  phone(q, w, p, hit, tap) { const n = tap ? 5 : 1; for (let i = 0; i < n; i++) w.later(i * 0.11 + (i > 2 ? 0.3 : 0), () => { q.push("rz", (i % 2 ? -2.6 : 2.6) * (tap ? 1 : 0.4)); q.push("sq", 0.8); }); if (tap) { w.sound("ring"); w.later(1.0, () => { const d = q.kids.find((k) => k.act === "door"); if (d && !d.open) w.run(d, 1, hit, true); }); } },
  bell(q, w, p, hit, tap) { q.push("y", -1.4 * p); q.push("sq", -3 * p); q.push("rz", 1.6 * p); if (tap) { w.sound("bell"); w.later(0.17, () => q.push("y", -1.2)); w.later(0.17, () => q.push("rz", -1.8)); } },
  // the computer: goes dark, comes back, and its windows open one after another
  boot(q, w, p, hit, tap) {
    const win = q.kids.filter((k) => k.o.win), keys = w.group("keys");
    keys.forEach((k, i) => w.later(i * 0.05, () => k.push("y", -1.8 * p)));
    if (!tap) { win.forEach((k, i) => w.later(i * 0.05, () => k.push("k", 1.6 * p))); return; }
    for (const k of win) { k.to("k", 0); k.v.k.v = 0; } w.toggle(q, false);
    w.later(0.45, () => w.toggle(q, true)); win.forEach((k, i) => w.later(0.65 + i * 0.13, () => k.to("k", 1)));
  },
  cat(q, w, p, hit, tap) { if (!tap) { q.push("sq", 1.8 * p); return; } q.push("sq", -3); w.later(0.12, () => { q.push("y", 7); q.push("sq", 4); q.to("ry", q.v.ry.to + PI); }); },
  tree(q, w, p, hit, tap) { const t = q.o.tree ?? q; t.push("rz", 0.32 * p * (t.n++ % 2 ? -1 : 1)); t.push("rx", 0.2 * p); if (q !== t) q.push("sq", -1.6 * p); for (const l of w.group("lanterns")) { l.push("rz", 1.6 * p); l.push("rx", 1.1 * p); } if (tap) w.shed(hit, 14); else w.shed(hit, 2); },
  roof(q, w, p, hit, tap) { if (tap) { w.ripple(hit, 2, 1); for (const c of w.group("cat")) w.later(0.35, () => { c.push("y", 3.4); c.push("sq", 2); }); } else w.ripple(hit, 2, 0.35); },
  floor(q, w, p, hit, tap) { w.ripple(hit, q.o.wave, tap ? 1 : 0.3); },
  grass(q, w, p, hit, tap) { if (tap) { w.ripple(hit, 1, 1.25); w.shed(hit, 3, "green"); } },
  smoke(q, w, p, hit, tap) { q.push("sq", 2.4 * p); if (tap) w.puff(7); else w.puff(1); },
  house(q, w, p, hit, tap) { if (!tap) return; q.push("sq", -0.75); w.puff(4); },
  dip(q, w, p, hit, tap) { if (!tap) return; const r = w.root; r.push("y", -2.2); r.push("rz", -(hit.x - (w.B.frame.cx ?? 0)) * 0.06); r.push("rx", hit.z * 0.075); },
  drift(q, w, p, hit, tap) { const d = q.spot; d.x -= w.B.frame.cx ?? 0; d.setY(0).normalize(); q.push("x", d.x * 5 * p); q.push("z", d.z * 5 * p); q.push("y", 2.4 * p); q.push("rz", 1.6 * p); if (tap && q.o.lamp) w.toggle(q); },
  // things in the air at the sides
  float(q, w, p) { q.push("x", (q.o.side ?? 1) * 2.4 * p); q.push("y", -2.6 * p); q.push("rz", (q.n % 2 ? -1.1 : 1.1) * p); q.kids.forEach((k, i) => w.later(0.06 + i * 0.05, () => { if (k.act === "rustle") ACTS.rustle(k, w, p * 0.5, null, false); })); },
  fly(q, w, p, hit, tap) { q.push("y", 3 * p); q.push("rx", 1.4 * p); if (tap) q.to("rz", q.v.rz.to - 2 * PI); },
  balloon(q, w, p, hit, tap) { q.push("rz", 0.7 * p * (q.n % 2 ? -1 : 1)); if (!tap) return; const f = q.kids.find((k) => k.o.flame); f?.to("k", 1); w.later(0.25, () => q.push("y", 3.6)); w.later(1.3, () => f?.to("k", 0)); },
  loop(q, w, p, hit, tap) { if (tap) q.to("rz", q.v.rz.to + 2 * PI); else q.push("rz", 1.2 * p); },
  // on the small islands: a watering can, a campfire
  pour(q, w, p, hit, tap) { q.push("rz", -3.6 * p); q.push("y", 3 * p); if (tap) for (let i = 0; i < 4; i++) w.later(0.12 + i * 0.09, () => { const a = _p.set(0.34, 0.3, 0).add(q.at).applyMatrix4(q.frame).applyMatrix4(q.parent.world); w.drops(a.x, a.y, a.z, 3, 0.45); }); },
  fire(q, w, p, hit, tap) { q.push("sq", 3.4 * p); if (tap) for (let i = 0; i < 6; i++) w.later(i * 0.12, () => w.steam(q.at.clone().add(_p.set(0, 0.4, 0)).applyMatrix4(q.frame).applyMatrix4(q.parent.world))); },
  bed(q, w, p) { q.push("sq", -3.2 * p); q.kids.forEach((k, i) => w.later(0.05 + i * 0.07, () => { k.push("y", 5 * p); k.push("rz", (i % 2 ? -2 : 2) * p); })); },
  pot(q, w, p, hit, tap) { q.push("rz", 2.2 * p); q.push("y", 2.6 * p); if (tap) for (let i = 0; i < 4; i++) w.later(i * 0.16, () => w.steam(q.spot)); },
};

// Acts that a passing pointer shouldn't set off
const TAP_ONLY = new Set(["still", "house", "dip", "grass"]);

/** Everything that moves on one island: its parts, plus loose petals, drops and smoke */
export class Motion {
  constructor(B, hooks = {}) {
    this.B = B; this.parts = B.parts; this.root = B.parts[0]; this.hooks = hooks; this.calm = !!hooks.calm; this.t = 0; this.queue = []; this.r = Math.random;
    this.waves = Array.from({ length: 6 }, () => ({ p: new T.Vector3(), age: 99, g: 0, a: 0 })); this.rings = Array.from({ length: 5 }, () => ({ x: 0, z: 0, age: 99, a: 0 })); this.wi = this.ri = 0;
    this.hot = null; this.touch = { p: new T.Vector3(), at: new T.Vector3(), k: 0, to: 0, vx: 0, vz: 0 }; this.surge = 0; this.busy = 0; this.puffAt = 0; this.spray = 0;
    this.view = { yaw: 0, cx: B.frame.cx ?? 0 };
    this.data = new Float32Array(this.parts.length * 20); this.tex = new T.DataTexture(this.data, 5, this.parts.length, T.RGBAFormat, T.FloatType); this.pose();
  }
  group(g) { return this.parts.filter((p) => p.o.group === g); }
  later(s, fn) { if (this.calm) fn(); else this.queue.push({ at: this.t + s, fn }); }
  sound(n) { this.hooks.sound?.(n); }
  toggle(q, on = !q.on) { q.on = on; q.to("lit", on ? 1 : 0); }
  ripple(p, g, a) { if (!p) return; Object.assign(this.waves[(this.wi = (this.wi + 1) % 6)], { age: 0, g, a }).p.copy(p); this.busy = max(this.busy, 2.2); }
  ring(x, z, a = 1) { Object.assign(this.rings[(this.ri = (this.ri + 1) % 5)], { x, z, age: 0, a }); }
  // ── loose bits ──
  spawn(kind, p, v, life, size, o = {}) { const L = this.B.pools[kind]; if (!L || this.calm) return; const b = L.list.find((x) => x.life <= 0) ?? L.list[0]; b.p.copy(p); b.v.set(...v); b.life = b.of = life; b.size = size; b.g = o.g ?? 0; b.drag = o.drag ?? 0; b.grow = o.grow ?? 0; b.seed = this.r() * 6.28; b.floor = o.floor ?? -99; }
  shed(p, n, kind = "petal") { if (!p) return; for (let i = 0; i < n; i++) this.spawn(kind, p, [(this.r() - 0.5) * 3.4, 0.8 + this.r() * 2.4, (this.r() - 0.5) * 3.4], 2 + this.r() * 1.6, 0.17 + this.r() * 0.09, { g: 2.2, drag: 1.7 }); }
  drops(x, y, z, n, k = 1) { const p = new T.Vector3(x, y, z); for (let i = 0; i < n; i++) { const a = this.r() * 6.28, s = 0.6 + this.r() * 1.1; this.spawn("drop", p, [cos(a) * s * k, (2.2 + this.r() * 2) * k, sin(a) * s * k], 0.75 + this.r() * 0.4, 0.09 + this.r() * 0.08, { g: 8.5, floor: y - 0.1 }); } }
  puff(n = 1) { const c = this.B.chimney; if (!c) return; for (let i = 0; i < n; i++) this.later(i * 0.13, () => this.spawn("smoke", new T.Vector3(c[0] + (this.r() - 0.5) * 0.16, c[1], c[2] + (this.r() - 0.5) * 0.16), [0.1 + this.r() * 0.3 + 0.14 * sin(this.t * 0.7), 0.8 + this.r() * 0.4, -0.12 - this.r() * 0.25], 2 + this.r() * 0.9, 0.2 + this.r() * 0.1, { drag: 0.22, grow: 0.17 + this.r() * 0.12 })); }
  steam(p) { this.spawn("smoke", p.clone().add(_p.set(0, 0.3, 0)), [(this.r() - 0.5) * 0.2, 0.7, 0], 1.1, 0.12, { drag: 0.4, grow: 0.16 }); }
  // ── touch ──
  run(q, p, hit, tap) { while (q?.o.ofParent) q = q.parent; if (!q) return; const now = this.t; if (!tap && now - q.last < 0.45) return; q.last = now; q.n++; if (this.calm && !["toggle", "lamp", "window", "door", "boot"].includes(q.act)) return; ACTS[q.act]?.(q, this, p, hit, tap); this.chorus(q, p, tap); }
  // neighbours join in, later the further away they are
  chorus(q, p, tap) { const g = q.o.group; if (!q.o.chorus || !g) return; const a = q.spot, reach = tap ? q.o.chorus : q.o.chorus * 0.3; for (const k of this.group(g)) { if (k === q) continue; const d = k.spot.distanceTo(a); if (d < reach) this.later(d * 0.11, () => ACTS[k.act](k, this, p * (1 - (d / reach) * 0.7), null, false)); } }
  tap(h) {
    if (!h) return null;
    if (h.water) { this.splash(h.p); return "water"; } if (h.fall) { this.surge = 1; this.drops(5.5, -0.2, 2.75, 10); return "fall"; }
    if (this.person?.tap(h)) { this.run(h.part, 0.5, h.p, false); return h.part.act; } // Ashmik goes and does it
    this.run(h.part, 1, h.p, true); return h.part.act;
  }
  splash(p) {
    this.ring(p.x, p.z, 1); let near = null, best = 1.1;
    for (const k of this.B.koi ?? []) { const d = Math.hypot(k.pos.x - p.x, k.pos.z - p.z); if (k.top && k.jump <= 0 && d < best) { best = d; near = k; } k.fear = 1; }
    if (near) { near.jump = 1; near.fear = 0.4; } this.drops(p.x, -0.1, p.z, near ? 9 : 5, near ? 1 : 0.7);
  }
  hover(h) {
    let q = h?.part ?? null; while (q?.o.ofParent) q = q.parent; const tc = this.touch;
    if (h) { if (tc.k < 0.02) tc.p.copy(h.p); tc.at.copy(h.p); tc.to = 1; } else tc.to = 0;
    if (h?.water && !this.calm && this.t - (this.trail ?? 0) > 0.28) { this.trail = this.t; this.ring(h.p.x, h.p.z, 0.45); }
    if (q !== this.hot) { this.hot?.to("hov", 0); this.hot = q; if (q && !TAP_ONLY.has(q.act)) { q.to("hov", 1); this.run(q, 0.34, h.p, false); } }
    return h && (h.water || h.fall || (q && q.act !== "still"));
  }
  // ── time ──
  step(dt) {
    this.t += dt; const t = this.t;
    if (this.calm) { for (const p of this.parts) for (const c of CH) { p.v[c].x = p.v[c].to; p.v[c].v = 0; } this.pose(); return; }
    for (let i = 0; i < this.queue.length; i++) if (this.queue[i].at <= t) { const [q] = this.queue.splice(i--, 1); q.fn(); }
    for (const p of this.parts) p.step(dt);
    for (const w of this.waves) w.age += dt; for (const w of this.rings) w.age += dt;
    const c = this.touch, k = 1 - Math.exp(-dt / 0.07), ox = c.p.x, oz = c.p.z; c.p.lerp(c.at, k); c.k += (c.to - c.k) * (1 - Math.exp(-dt / 0.14)); const e = 1 - Math.exp(-dt / 0.12); if (dt > 0) { c.vx += (max(-1, min(1, (c.p.x - ox) / dt / 5)) - c.vx) * e; c.vz += (max(-1, min(1, (c.p.z - oz) / dt / 5)) - c.vz) * e; } // a redraw passes no time
    this.surge *= Math.exp(-dt / 0.9);
    for (const f of this.B.ticks) f(dt, t, this);
    if (this.B.chimney && t > this.puffAt) { this.puffAt = t + 0.2; this.puff(); }
    const F = this.B.foot; if (F) { this.spray += dt * (15 + 34 * this.surge); while (this.spray > 1) { this.spray--; const a = this.r() * 6.28, s = 0.7 + this.r() * 1.3; this.spawn("drop", _p.set(F[0] + cos(a) * 0.4, F[1] + 0.05, F[2] + sin(a) * 0.5).clone(), [cos(a) * s, 1.1 + this.r() * 1.7, sin(a) * s], 0.5 + this.r() * 0.3, 0.07 + this.r() * 0.07, { g: 7 }); } }
    for (const L of Object.values(this.B.pools)) for (const b of L.list) { if (b.life <= 0) continue; b.life -= dt; b.v.y -= b.g * dt; b.v.multiplyScalar(Math.exp(-b.drag * dt)); b.p.addScaledVector(b.v, dt); if (b.p.y < b.floor) b.life = 0; }
    this.pose();
  }
  pose() {
    const D = this.data;
    this.parts.forEach((p, i) => { const o = i * 20; p.matrix(this.t, this.view).toArray(D, o); D[o + 16] = p.v.lit.x * (p.parent?.v.lit.x ?? 1); D[o + 17] = p.v.hov.x; D[o + 18] = p.v.air.x; D[o + 19] = 0; });
    this.tex.needsUpdate = true;
  }
  /** How lit a light is, following the part it belongs to */
  glow(l) { return l.part ? max(0, l.part.v.lit.x) : 1; }
}
