// Ashmik, living on the island. Click something and he goes there and uses it: he walks, and
// faster when it is far, along the paths in guesthouse.js. To reach another island he puts two
// fingers to his forehead and is gone. This file decides where he is and what he is doing;
// his body is in figure.js and his movements in acts.js.
import * as T from "three";
import { Figure, TALL } from "./figure.js";
import { PARTS, blend, ease, idle, pace, send, stride } from "./acts.js";

const WALK = { speed: 1.42, up: 2.2, down: 1.8 }, HURRY = { speed: 1.95, up: 2.5, down: 2.1 }, FAR = 4; // units a second, and how hard he speeds up and slows down
const LOOSE = { lh: [17, 0.62], rh: [16, 0.6], cr: [17, 0.68], hd: [13, 0.72] }; // how quickly each part follows, and how much it swings past
const { abs, atan2, cos, exp, hypot, max, min, PI, sin, sqrt } = Math;
const near = (a) => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x) => min(1, max(0, x));

/** He is in one place at a time: on the big island, or on one of the small ones in the other drawing */
const stages = {};

export class Character {
  /** o.name: which drawing. o.tall: his height in scene units. o.start: the place he begins, if he begins here
   *  o.places: { name: [x, y, z, scale] }, o.links: [name, name][], o.jobs: { name: { at, land, act, faces, seat, ... } }, o.job(hit): what a touch asks for */
  constructor(o, { uVP, uVD, scene, move, ready }) {
    this.o = o; this.move = move; this.calm = move.calm; this.ready = ready; this.fig = new Figure(uVP, uVD); scene.add(this.fig.mesh, this.fig.line);
    this.pos = new T.Vector3(); this.k = 1; this.yaw = 0.62; this.here = false; this.job = null; this.path = null; this.t = 0; this.life = 0; this.wait = 0; this.warp = 0; this.speed = 0; this.walk = 0; this.phase = 0; this.go = new T.Vector2(0, 1); this.pace = 0; this.spin = 0; this.gaze = 0; this.off = null; this.offT = 9; this.yv = 0; this.lead = 0; this.push = 0; this.soft = null; this.mount = null; this.after = null; this.M = new T.Matrix4();
    this.help = { toChest: (P, p) => { this.fig.trunk(P); return new T.Vector3(...p).sub(this.fig.at.chest).applyQuaternion(this.fig.q.chest.clone().invert()).toArray(); }, chest: (P) => { this.fig.trunk(P); const q = this.fig.q.chest.clone(); return (d) => new T.Vector3(...d).applyQuaternion(q).toArray(); }, tip: (P) => { this.fig.trunk(P); return new T.Vector3(P.rh[0] + P.ro[1] * 4, P.rh[1] + P.ro[2] * 4, P.rh[2] + P.ro[3] * 4).applyQuaternion(this.fig.q.chest).add(this.fig.at.chest).addScaledVector(new T.Vector3(...P.prop.aim), 58).toArray(); } };
    stages[o.name] = this;
    if (o.start && !Object.values(stages).some((s) => s !== this && s.here)) { this.here = true; this.stand(o.start); this.pose(0); }
  }

  // ── places ──
  stand(name) { const [x, y, z, k = 1] = this.o.places[name]; this.pos.set(x, y, z); this.k = k; this.at = this.home = name; this.from = this.to = null; this.speed = this.yv = 0; }
  /** The shortest way from where he is, as a list of places */
  way(goal) {
    const P = this.o.places, d = {}, back = {}, open = new Set(), dist = (a, b) => hypot(P[a][0] - P[b][0], P[a][2] - P[b][2]), ends = this.to ? [this.from, this.to].filter(Boolean) : [this.at];
    for (const e of ends) { d[e] = hypot(P[e][0] - this.pos.x, P[e][2] - this.pos.z); open.add(e); }
    while (open.size) { const a = [...open].reduce((m, n) => (d[n] < d[m] ? n : m)); open.delete(a); if (a === goal) break; for (const l of this.o.links ?? []) { const b = l[0] === a ? l[1] : l[1] === a ? l[0] : null; if (b && d[a] + dist(a, b) < (d[b] ?? 1e9)) { d[b] = d[a] + dist(a, b); back[b] = a; open.add(b); } } }
    const r = []; for (let n = goal; n; n = back[n]) r.unshift(n); return r;
  }
  /** That way as one smooth line: corners are rounded, and each step of it knows how high the ground is */
  lay(route) {
    const P = this.o.places, pts = [{ x: this.pos.x, y: this.pos.y, z: this.pos.z, k: this.k, name: this.at ?? this.from }, ...route.map((n) => ({ x: P[n][0], y: P[n][1], z: P[n][2], k: P[n][3] ?? 1, name: n }))]; if (pts.length > 1 && this.at === route[0] && hypot(pts[1].x - pts[0].x, pts[1].z - pts[0].z) < 0.25) pts.splice(1, 1);
    const out = [], mark = {}; let s = 0; const put = (x, z, a, b, u) => { const e = out[out.length - 1]; if (e) { const L = hypot(x - e.x, z - e.z); if (L < 1e-4) return; s += L; } out.push({ s, x, z, y: a.y + (b.y - a.y) * clamp((u - 0.3) * 2.2), k: a.k + (b.k - a.k) * u, a: a.name, b: b.name }); };
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], c = pts[i + 2], L = hypot(b.x - a.x, b.z - a.z) || 1e-6, r = (p, q) => min(0.55, hypot(q.x - p.x, q.z - p.z) * 0.45), r0 = i ? r(a, b) : 0, r1 = c ? min(r(a, b), r(b, c)) : 0, prev = i ? min(r(pts[i - 1], a), r0) : 0, n = Math.ceil(L / 0.07); if (!i) mark[a.name] ??= 0;
      for (let j = 0; j <= n; j++) { const d = prev + ((L - r1 - prev) * j) / n, u = d / L; put(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, a, b, u); }
      if (c) { const M = hypot(c.x - b.x, c.z - b.z), p = [b.x - ((b.x - a.x) * r1) / L, b.z - ((b.z - a.z) * r1) / L], q = [b.x + ((c.x - b.x) * r1) / M, b.z + ((c.z - b.z) * r1) / M]; for (let j = 1; j < 8; j++) { const t = j / 8, w = (m, h, o) => (1 - t) * (1 - t) * m + 2 * t * (1 - t) * h + t * t * o; const x = w(p[0], b.x, q[0]), z = w(p[1], b.z, q[1]); if (t < 0.5) put(x, z, a, b, 1 - (r1 / L) * (1 - 2 * t)); else put(x, z, b, c, (r1 / M) * (2 * t - 1)); } } mark[b.name] ??= s; }
    return { pts: out, len: s, s: 0, mark, i: 0 };
  }
  along(p, s) { const L = p.pts; let i = p.i; while (i < L.length - 2 && L[i + 1].s < s) i++; const a = L[i], b = L[i + 1] ?? a, u = b === a ? 0 : clamp((s - a.s) / (b.s - a.s)); return { i, seg: a, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, k: a.k + (b.k - a.k) * u }; }

  // ── being asked ──
  /** Something was touched. True when it is a job for him */
  tap(hit) {
    const name = hit && this.o.job(hit), who = Object.values(stages).find((s) => s.here); if (!name || !who) return false;
    if (who.leaving) { who.leaving = { stage: this, name }; return true; } // already on his way: change where he comes out
    if (who === this && this.job === name) return true;
    const job = this.o.jobs[name];
    if (this.calm) { who.stop(); who.mount = who.after = null; who.here = false; this.here = true; this.mount = this.after = null; this.stand(job.at); if (job.seat) this.pos.set(...job.seat); this.yaw = atan2(...job.faces); this.job = name; this.begin(); this.jobT = job.rest ?? 3.2; job.step?.(this.move, this, this.jobT, this.jobT); this.pose(0); for (const s of new Set([who, this])) { s.move.step(0); s.set(); s.ready(); } window.dispatchEvent(new Event("ashmik-moved")); return true; }
    if (who === this && !job.apart) this.head(name); else who.leave(this, name);
    return true;
  }
  stop() { const j = this.job && this.o.jobs[this.job]; this.after = null; if (this.mount) { this.mount.up = true; this.mount.t = 0; } else if (j?.mount && this.busy) { j.end?.(this.move, this); this.mount = { j, u: 1, up: true, t: 0 }; this.cut(8); } else if (j && this.busy) { j.end?.(this.move, this); if (j.seat && !j.up) this.wait = 0.38; this.cut(j.seat && !j.up ? 8 : 10); } this.job = null; this.busy = false; this.settle = null; }
  head(name) { this.stop(); this.job = name; if (this.mount) { this.after = name; return; } // he gets up first
    const r = this.way(this.o.jobs[name].at); this.path = this.lay(r); if (this.path.pts.length < 2) { this.at = this.o.jobs[name].at; this.arrive(); return; } this.at = null; this.run = this.path.len > FAR; const g = this.o.gate; this.gate = g && this.path.mark[g.in] !== undefined ? (this.path.mark[g.in] === 0 ? 0 : max(0, this.path.mark[g.by] ?? 0)) : null; }
  /** He has got there: takes his place, turns the right way, then starts */
  arrive() { const j = this.o.jobs[this.job], faces = j.mount?.out ?? j.faces; this.path = null; this.speed = 0; const to = new T.Vector3(...((!j.mount && j.seat) || this.o.places[j.at])), L = to.distanceTo(this.pos), turn = abs(near(atan2(...faces) - this.yaw)); this.settle = { from: this.pos.clone(), to, faces, t: 0, of: max(0.05, L / 1.1, turn / 4) }; }
  begin() { this.settle = null; this.busy = true; this.jobT = 0; const j = this.o.jobs[this.job]; this.cut(j.seat ? 6.5 : 8.5); j.start?.(this.move, this); }
  // two fingers to the forehead, and gone; then the same on the other side
  leave(stage, name) { this.stop(); this.path = null; this.speed = 0; if (!this.at) this.lost = true; this.leaving = { stage, name }; this.t = 0; this.cut(11); }
  land(name, yaw) { const j = this.o.jobs[name]; this.here = true; this.stand(j.land ?? j.at); this.yaw = j.apart ? atan2(...j.faces) : yaw; this.warp = 1; this.t = 0; this.next = name; this.walk = this.pace = this.wait = 0; this.off = null; this.last = null; this.soft = null; this.push = this.lead = 0; }
  /** The next pose starts from the one he is in, and settles into its own at `rate` */
  cut(rate) { if (this.last && !this.calm) { this.off = this.last; this.fresh = true; this.rate = rate; this.offT = 0; } }

  // ── time ──
  get lively() { return this.here && !this.calm; }
  /** Moving enough to need every frame. Standing about and sleeping are slow, and look the same at half as many */
  get busyNow() { return this.lively && !!(this.path || this.mount || this.leaving || this.next || this.settle || this.off || (this.busy && this.job !== "sleep")); }
  step(dt) {
    if (!this.here || this.calm) return; this.t += dt; this.life += dt; const m = this.move, was = this.pos.clone(), yaw0 = this.yaw; let toYaw = null, quick = 9, ahead = 0;
    if (this.mount) { // on to the stool or down to the grass, or back up
      const M = this.mount, g = M.j.mount, a = this.o.places[M.j.at], b = M.j.seat; M.t += dt; const rate = min(1, 0.4 + M.t * 4) / g.of; M.u = M.up ? max(0, M.u - dt * rate * 1.25) : min(1, M.u + dt * rate); this.t = 0;
      const k = ease(M.u, ...g.move), w = g.turn ? ease(M.u, ...g.turn) : 0; this.pos.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); const y0 = atan2(...g.out), full = g.turn ? abs(near(atan2(...M.j.faces) - y0)) : 0; /* always round by the side you see */ this.yaw += near(y0 + full * w - this.yaw) * (1 - exp(-dt * 24)); this.yv = 0; g.ride?.(m, full * w);
      if (M.up && M.u <= 0) { this.mount = null; this.cut(9); if (this.after) { const n = this.after; this.after = null; this.head(n); } } else if (!M.up && M.u >= 1) { this.mount = null; this.begin(); }
    } else if (this.leaving) {
      if (this.wait > 0) { this.wait -= dt; this.t = 0; } else { this.warp = clamp((this.t - 0.6) / 0.28); if (this.t > 0.94) { const { stage, name } = this.leaving; this.leaving = null; this.here = false; this.warp = 0; this.set(); this.ready(); stage.land(name, this.yaw); return; } toYaw = PI / 4 + m.view.yaw; if (this.o.on) toYaw = 0; quick = 7; }
    } else if (this.next) { this.warp = 1 - clamp(this.t / 0.32); if (this.t > 0.62) { const n = this.next; this.next = null; this.warp = 0; this.cut(9); this.head(n); } }
    else if (this.wait > 0) this.wait -= dt;
    else if (this.path) {
      const p = this.path, G = this.run ? HURRY : WALK, size = this.k; let end = p.len;
      if (this.gate !== null) { if (p.s < this.gate - 0.02) end = this.gate; else { this.o.gate.open(m); this.gate = null; this.wait = 0.4; this.speed = 0; m.later(this.o.gate.stay ?? 1.5, () => this.o.gate.shut(m)); } }
      const a = this.along(p, min(p.len, p.s + 0.12 + this.speed * 0.09)), q = this.along(p, max(0, min(p.len, p.s + 0.12 + this.speed * 0.09) - 0.1)); toYaw = atan2(a.x - q.x, a.z - q.z); quick = 10; const far = this.along(p, min(p.len, p.s + 1.3)), nx = far.x - this.pos.x, nz = far.z - this.pos.z; ahead = hypot(nx, nz) > 0.3 ? max(-0.7, min(0.7, near(atan2(nx, nz) - this.yaw))) : 0;
      const turn = max(0, cos(near(toYaw - this.yaw))), top = min(G.speed * size * (0.12 + 0.88 * turn), sqrt(2 * G.down * max(0, end - p.s)) + 0.06); this.speed += max(-G.down * 1.6 * dt, min(G.up * dt, top - this.speed)); if (this.wait <= 0) p.s = min(end, p.s + this.speed * dt);
      const c = this.along(p, p.s); p.i = c.i; this.pos.set(c.x, c.y, c.z); this.k = c.k; this.from = c.seg.a; this.to = c.seg.b; if (p.len - p.s < 0.008) { this.at = this.o.jobs[this.job].at; this.from = this.to = null; this.arrive(); }
    } else if (this.settle) { const s = this.settle; s.t += dt; const u = min(1, s.t / s.of); this.pos.lerpVectors(s.from, s.to, u * u * (3 - 2 * u)); toYaw = atan2(...s.faces); if (u >= (this.o.jobs[this.job].mount ? 0.84 : 1)) { const j = this.o.jobs[this.job]; /* he is on his way down before the turn has quite ended */ if (j.mount) { this.settle = null; this.mount = { j, u: 0, up: false, t: 0 }; this.cut(9); } else this.begin(); } }
    else if (this.busy) { const j = this.o.jobs[this.job], w = this.jobT; this.jobT += dt; toYaw = atan2(...j.faces); if (j.roam) { const [x, , z] = j.seat ?? this.o.places[j.at], [dx, dz] = j.roam(this.jobT); this.pos.x += (x + dx - this.pos.x) * (1 - exp(-dt * 4)); this.pos.z += (z + dz - this.pos.z) * (1 - exp(-dt * 4)); } j.step?.(m, this, this.jobT, w); }
    if (toYaw !== null) { const d = near(toYaw - this.yaw), n = Math.ceil(dt / 0.012); for (let i = 0; i < n; i++) { const e = near(toYaw - this.yaw); this.yv = max(-6, min(6, this.yv + (e * quick * quick - 2 * quick * this.yv) * (dt / n))); this.yaw += this.yv * (dt / n); } if (abs(d) < 1e-4) this.yv = 0; } else this.yv = 0;
    // how fast he is really moving, which way as he sees it: the steps are made to fit
    const h = max(1e-4, dt), vx = (this.pos.x - was.x) / h, vz = (this.pos.z - was.z) / h, S = this.o.tall * this.k, fx = sin(this.yaw), fz = cos(this.yaw), f = (vx * fx + vz * fz) / S, l = (vx * fz - vz * fx) / S, v = hypot(f, l), e = 1 - exp(-dt * 16); const g = max(-2.4, min(2.4, (v - this.pace) * 16)); this.push += (g * (f < 0 ? -1 : 1) - this.push) * (1 - exp(-dt * 9)); this.lead += (ahead - this.lead) * (1 - exp(-dt * 6)); this.pace += (v - this.pace) * e; if (v > 0.03) this.go.lerp(new T.Vector2(l / v, f / v), e);
    this.spin += (near(this.yaw - yaw0) / h - this.spin) * (1 - exp(-dt * 10)); const w = clamp(max(this.pace / 0.22, abs(this.spin) / 2.6)) * (this.mount ? 0 : 1); this.walk += (w - this.walk) * (1 - exp(-dt * 13)); if (this.walk > 0.02) this.phase += pace(this.pace) * dt; else if (this.walk < 0.01) this.phase = 0.12; this.offT += dt;
    this.pose(dt);
  }
  pose(dt) {
    const job = this.busy && this.o.jobs[this.job], m = this.move; let P;
    if (this.mount) P = this.mount.j.mount.by(this.mount.u, this.helper(this.mount.j)); else if (this.leaving && this.wait <= 0) P = send(this.t); else if (this.next) { P = send(0.45); const d = ease(this.t, 0, 0.14) * (1 - ease(this.t, 0.16, 0.5)); P.hip[1] -= 3.4 * d; P.cr[0] += 0.1 * d; } else if (job) { P = job.act(this.jobT, this.helper(job)); if (this.jobT < (job.hold ?? 0.3) && !this.calm) P.prop = null; }
    else { P = idle(this.life); const t = m.touch; let g = 0; if (t.k > 0.3 && !this.o.on && !this.path) { g = near(atan2(t.p.x - this.pos.x, t.p.z - this.pos.z) - this.yaw); g = abs(g) > 2 ? 0 : max(-0.9, min(0.9, g)); } this.gaze += (g - this.gaze) * (1 - exp(-dt * 5)); P.hd[1] += this.gaze * 0.8; P.ey[0] = max(-0.7, min(0.7, P.ey[0] + this.gaze * 0.5)); } // he looks where you point
    if (this.walk > 0.01 && !this.calm) { const seated = job && job.seat ? 0 : 1, s = stride(this.phase, this.pace, [this.go.x, this.go.y], max(-1, min(1, this.spin / 5))), prop = P.prop, ball = P.ball; if (job) { P.lf = P.lf.map((x, i) => x + (s.lf[i] - x) * this.walk * seated); P.rf = P.rf.map((x, i) => x + (s.rf[i] - x) * this.walk * seated); } else P = blend(P, s, this.walk); P.prop = prop; P.ball = ball; }
    if (this.off) { if (this.fresh) { const o = {}; for (const c of PARTS) o[c] = this.off[c].map((x, i) => x - P[c][i]); this.off = o; this.fresh = false; } const x = this.rate * this.offT, k = (1 + x) * exp(-x); if (k < 0.002) this.off = null; else for (const c of PARTS) P[c] = P[c].map((v, i) => v + this.off[c][i] * k); }
    // Free of a job, his body has weight: he leans into speeding up and back to stop, looks round a corner
    // before he takes it, and his arms, chest and head arrive a little late and settle
    if (!job && !this.mount && !this.calm) { P.hr[0] += 0.045 * this.push; P.cr[0] += 0.035 * this.push; P.hd[1] += 0.7 * this.lead; P.cr[1] += 0.18 * this.lead; this.trail(P, dt); } else this.soft = null;
    this.last = P; this.fig.pose(P); this.set();
  }
  trail(P, dt) {
    const S = (this.soft ??= Object.fromEntries(Object.keys(LOOSE).map((k) => [k, { x: [...P[k]], v: P[k].map(() => 0) }]))), n = max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (const k in LOOSE) { const [w, z] = LOOSE[k], s = S[k]; for (let j = 0; j < n; j++) for (let i = 0; i < s.x.length; i++) { s.v[i] += ((P[k][i] - s.x[i]) * w * w - 2 * z * w * s.v[i]) * h; s.x[i] += s.v[i] * h; } P[k] = [...s.x]; }
    P.flop = [S.lh, S.rh].map((s) => max(-0.2, min(0.2, s.v[2] * 0.0025)));
  }
  /** Points on the island as he sees them, in his own measure */
  helper(job) { const s = (this.o.tall * this.k) / TALL, mine = (p) => { const x = p[0] - this.pos.x, z = p[2] - this.pos.z, c = cos(this.yaw), n = sin(this.yaw); return [(x * c - z * n) / s, (p[1] - this.pos.y) / s, (x * n + z * c) / s]; }; this.help.float = job.float && mine(job.float); this.help.eye = job.eye && mine(job.eye); this.help.stand = mine(this.o.places[job.at]); return this.help; }
  /** Into the scene, with whatever he stands on */
  set() {
    this.fig.mesh.visible = this.here; if (!this.here) { this.fig.line.visible = false; return; } const s = (this.o.tall * this.k) / TALL, own = this.o.on?.(this.home); this.M.makeRotationY(this.yaw).scale(new T.Vector3(s, s, s)).setPosition(this.pos); if (own) this.M.premultiply(own.frame).premultiply(own.world); else this.M.premultiply(this.move.root.world); this.fig.place(this.M, this.o.tall * this.k, this.warp);
  }
  dispose() { if (stages[this.o.name] === this) delete stages[this.o.name]; this.fig.dispose(); }
}
