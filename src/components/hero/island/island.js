// Ashmik's island: a 3D scene you can turn and touch, drawn one of three ways (pixel, ink,
// glow). The scene is in guesthouse.js, how things move is in motion.js.
import * as T from "three";
import { guesthouse } from "./guesthouse.js";
import { small } from "./small.js";
import { Motion, Part } from "./motion.js";
import { Character } from "./character.js";
T.ColorManagement.enabled = false; // the palettes are plain screen colours

// ── Colours: [pixel, ink, glow]. Ink is the site's own: grape, blackcurrant and lilac ───────────────────────────────────────────────
const PAL = {
  grass:   ["#7dbb4a", "#d0b8f0", "#3f8a4c"], grass2: ["#a6d65a", "#e2d2fa", "#62b05a"], grass3: ["#4f9447", "#aa8cd8", "#23603f"],
  soil:    ["#8a5a3c", "#d98a5e", "#4a3340"], soil2:  ["#6d4433", "#c06f4e", "#35263a"],
  // the cliffs under the lawn: darker and cooler than the lawn, so the two never blend
  cliff:   ["#8b8aa0", "#5e4688", "#4a4a70"], cliff2: ["#6c6a86", "#432b6a", "#333459"], cliff3: ["#b0aebd", "#8a74b6", "#6a6c9a"],
  rock:    ["#8b8aa0", "#b488c8", "#4a4a70"], rock2:  ["#6c6a86", "#8e5ea6", "#333459"], rock3: ["#b0aebd", "#d4b4e2", "#6a6c9a"],
  roof:    ["#d4573f", "#a02a70", "#84485e"], roof2:  ["#e8794c", "#b84684", "#985a68"], roof3: ["#b24040", "#7c0e54", "#6a3a56"],
  wall:    ["#f6ead4", "#f7e4dc", "#c7a9c0"], wall2:  ["#ead7b8", "#eccdc9", "#a88aa8"],
  wood:    ["#8c5636", "#b5573c", "#6b3d4c"], wood2:  ["#a96c42", "#d67a48", "#855060"], wood3: ["#63392c", "#6e2540", "#472a3c"],
  bark:    ["#7a4a34", "#8a4460", "#5a3448"], bark2: ["#96603f", "#b4687a", "#74465a"], bark3: ["#553026", "#561f42", "#3c2234"],
  trim:    ["#e8b04a", "#f2b04e", "#d8925a"],
  leaf:    ["#d85a9c", "#e2609c", "#e46a96"], leaf2:  ["#f08dbb", "#f794b8", "#f29ab4"], leaf3: ["#a83a86", "#b03a80", "#9c4276"], leaf4: ["#ffc2d9", "#ffc4d2", "#ffc4d4"],
  green:   ["#4c9a52", "#7d3f92", "#2f8060"], green2: ["#77bb55", "#a567b6", "#57a877"], green3: ["#2f7350", "#56246a", "#1c5550"],
  red:     ["#d5373a", "#d32f4c", "#c23350"], red2:   ["#a72435", "#9d2048", "#84264c"],
  booth:   ["#d5373a", "#e4203f", "#c23350"], booth2: ["#a72435", "#ae143c", "#84264c"],
  glass:   ["#cfeaf5", "#ffe3c4", "#ffd9a0"], lit:    ["#ffd98a", "#ffc46b", "#ffb45e"],
  screen:  ["#8fe3ee", "#ffd6ea", "#7fdcff"], dark:   ["#2f2a44", "#32073e", "#1c1830"],
  sand:    ["#f0dcae", "#ccb4ec", "#5e86a8"], white:  ["#ffffff", "#fff4ee", "#f3e6ff"],
  koi:     ["#ff6a2a", "#ff5630", "#ff7a3c"], brass:  ["#f0b93c", "#f4ae3e", "#ffc860"], path: ["#d6cfc6", "#f0d6e2", "#7d7aa6"],
  case:    ["#eae0c8", "#f6ddd0", "#a79cc0"], case2:  ["#d8cbb0", "#e6c3c4", "#8a80aa"], case3:  ["#b5a68e", "#b98cb4", "#625a86"], screenbg: ["#3b2a5c", "#4c125c", "#3a2a78"],
  lantern: ["#ffe08a", "#ffd27a", "#58c8ff"], spray: ["#e4fbff", "#dfeaff", "#a8eaff"], smoke: ["#e9e4ee", "#f2e2ee", "#8f7fb4"],
};

const STYLES = {
  pixel: { i: 0, sun: "#fff3dc", sky: "#a9a6e0", amb: 0.62, sunK: 0.78, water: "#4ccfe8", deep: "#1f8fd0", foam: "#f2fdff" },
  ink:   { i: 1, sun: "#fff0e0", sky: "#a052ac", amb: 0.55, sunK: 0.70, water: "#b4d2f6", deep: "#8a74d6", foam: "#fdeaf4" },
  glow:  { i: 2, sun: "#ffd2d2", sky: "#76609c", amb: 0.60, sunK: 0.42, water: "#3cc4ff", deep: "#1258c8", foam: "#d4f7ff" },
};

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ── Geometry kinds, each drawn as one instanced mesh ──────────────────────────
function shapes() {
  const tile = new T.Shape(); tile.moveTo(-0.5, 0); tile.lineTo(0.5, 0); tile.lineTo(0.5, -0.7); tile.absarc(0, -0.7, 0.5, 0, -Math.PI, true); tile.lineTo(-0.5, 0);
  const tileG = new T.ExtrudeGeometry(tile, { depth: 0.12, bevelEnabled: false, curveSegments: 5 });
  const leaf = new T.Shape(); leaf.moveTo(0, -0.5); leaf.quadraticCurveTo(0.42, -0.1, 0, 0.5); leaf.quadraticCurveTo(-0.42, -0.1, 0, -0.5);
  const blade = new T.BufferGeometry(); blade.setAttribute("position", new T.Float32BufferAttribute([-0.12, 0, 0, 0.12, 0, 0, 0.05, 0.6, 0.06, -0.12, 0, 0, 0.05, 0.6, 0.06, -0.05, 0.6, 0.06, -0.05, 0.6, 0.06, 0.05, 0.6, 0.06, 0, 1, 0.2], 3)); blade.computeVertexNormals();
  const tri = new T.Shape(); tri.moveTo(-0.5, 0); tri.lineTo(0.5, 0); tri.lineTo(0, 1); tri.lineTo(-0.5, 0);
  const rock = new T.IcosahedronGeometry(0.5, 1); { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.22 * Math.sin(x * 9 + y * 5) * Math.cos(z * 8 - y * 4); p.setXYZ(i, x * k, y * k, z * k); } rock.computeVertexNormals(); }
  const wing = new T.Shape(); wing.moveTo(0, 0); wing.lineTo(1, 0); wing.lineTo(0, 1); wing.lineTo(0, 0);
  // a tent's front with its way in, and its cloth: a roof with nothing under it
  const cut = (pts, depth = 1) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }); };
  const gable = cut([[-0.5, 0], [-0.226, 0], [0, 0.708], [0.226, 0], [0.5, 0], [0, 1]]), shell = cut([[-0.5, 0], [-0.46, 0], [0, 0.92], [0.46, 0], [0.5, 0], [0, 1]]);
  const g = { bead: new T.SphereGeometry(0.5, 8, 6), stick: new T.CylinderGeometry(0.5, 0.5, 1, 8), gable, shell, wing: new T.ExtrudeGeometry(wing, { depth: 1, bevelEnabled: false }), disc: new T.CylinderGeometry(0.5, 0.49, 1, 64), box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(0.5, 0.5, 1, 18), cone: new T.CylinderGeometry(0.32, 0.5, 1, 8), spike: new T.ConeGeometry(0.5, 1, 8), ball: new T.SphereGeometry(0.5, 16, 12), dome: new T.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), rock, tile: tileG, leaf: new T.ShapeGeometry(leaf, 3), blade, tri: new T.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false }), ring: new T.TorusGeometry(0.5, 0.08, 6, 18) };
  for (const k in g) if (g[k].index) g[k] = g[k].toNonIndexed();
  return g;
}

class Builder {
  constructor(si) { this.si = si; this.lists = {}; this.r = rng(7); this.id = 1; this.lights = []; this.ticks = []; this.pools = {}; this.solid = []; this.X = new T.Matrix4(); this.parts = []; this.cur = new Part(0, null, { act: "dip", at: [0, -2, 0], spring: { y: [6, 0.35], rx: [5, 0.28], rz: [5, 0.28] } }, new T.Matrix4()); this.parts.push(this.cur); }
  /** Everything put down inside `fn` belongs to one moving part. o: act, at (its pivot), and options for the act */
  part(act, at, fn, o = {}) { const up = this.cur, p = new Part(this.parts.length, up, { act, at, ...o }, this.X.clone()); this.parts.push(p); this.cur = p; fn?.(p); this.cur = up; return p; }
  /** Draw `fn` moved and turned: used to repeat a wall on another side */
  at(x, y, z, ry, fn) { const X = this.X; this.X = X.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(); this.X = X; }
  /** Something floating beside the island: u across and v up from the middle of the picture, d
   *  towards the viewer. It keeps that place as the island turns. rad: the room it needs.
   *  near: its [u, v] on a screen too narrow for the first; without one it stays away */
  air(act, u, v, d, rad, fn, { near, ...o } = {}) {
    const F = this.frame, k = Math.SQRT1_2, up = this.cur; this.cur = this.sky ??= this.part("still", [0, 0, 0], null, { follows: true });
    this.at((F.cx ?? 0) + (u + d) * k, F.cy + (v + d / 2) / 0.8660254, (d - u) * k, Math.PI / 4, () => this.part(act, [0, 0, 0], fn, { air: { u, v, rad, near }, side: Math.sign(u), ...o })); this.cur = up;
  }
  /** An invisible box that can be touched, for things too fine to hit */
  grab(x, y, z, w, h, d) { this.solid.push({ kind: "box", m: this.X.clone().multiply(this.m(x, y, z, w, h, d)), part: this.cur }); }
  /** Loose bits that fly about: petals, drops, smoke */
  pool(name, kind, n, colors, o = {}) { const list = Array.from({ length: n }, () => ({ p: new T.Vector3(), v: new T.Vector3(), life: 0, of: 1, size: 0.1, seed: 0, g: 0, drag: 0, grow: 0, floor: -99 })); this.pools[name] = { list }; const e = new T.Euler(), q = new T.Quaternion(), sc = new T.Vector3(), gone = new T.Matrix4().makeScale(1e-4, 1e-4, 1e-4);
    list.forEach((b, i) => this.put(kind, gone, colors[i % colors.length], { ...o, solid: false, move: (t) => { if (b.life <= 0) return gone; const k = b.life / b.of, s = (b.size + b.grow * (b.of - b.life)) * Math.min(1, k * 3.5) * Math.min(1, (b.of - b.life) * 9 + 0.2); if (kind === "leaf") e.set(b.seed + t * 3, b.seed * 2 + t * 2, t); else e.set(0, b.seed, 0); return new T.Matrix4().compose(b.p, q.setFromEuler(e), sc.set(s, s * (kind === "leaf" ? 1.25 : 1), s)); } })); }
  col(name, jitter = 0) { const c = new T.Color(name[0] === "#" ? name : PAL[name][this.si]); if (jitter) { const h = {}; c.getHSL(h); c.setHSL(h.h + (this.r() - 0.5) * 0.02 * jitter, h.s, Math.min(1, Math.max(0, h.l + (this.r() - 0.5) * 0.1 * jitter))); } return c; }
  /** Small round things get fewer sides: nobody can see the difference, and there are over a thousand of them */
  lite(kind, m) { const limit = { ball: 0.34, cyl: 0.2 }[kind]; if (!limit) return kind; const e = m.elements, w = (i) => Math.hypot(e[i], e[i + 1], e[i + 2]) * (this.frame?.carried ? 3 : 1); return Math.max(w(0), w(8), kind === "ball" ? w(4) : 0) < limit ? { ball: "bead", cyl: "stick" }[kind] : kind; }
  // plain: takes no random number, so adding it leaves every rock and leaf after it as it was
  put(shape, m0, color, o = {}) { const kind = this.lite(shape, m0), m = o.move ? m0 : this.X.clone().multiply(m0), key = o.move ? "~" + kind : kind, L = (this.lists[key] ||= []), part = this.cur; const n = o.n ? new T.Vector3(...o.n).applyMatrix4(this.X).toArray() : null; if (o.solid !== false && !["leaf", "blade", "tile"].includes(kind)) this.solid.push({ kind, m, part, list: key, i: L.length, live: !!o.move }); L.push({ move: o.move, part: part.i, wave: o.wave ?? part.o.wave ?? 0, m, c: this.col(color, o.j ?? 0), emit: o.emit ?? 0, sway: o.sway ?? 0, id: o.id ?? this.id++, ph: o.plain ? 0 : this.r() * 6.28, n, fol: o.fol ?? this.form ?? 0 }); }
  m(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), new T.Vector3(sx, sy, sz)); }
  // box by its corners. Each is a hair bigger than the last few, so two that meet never share
  // a face: faces in exactly the same place flicker as the island turns
  b(x0, y0, z0, x1, y1, z1, color, o) { const e = 0.008 * ((this.boxes = (this.boxes ?? 0) + 0.618034) % 1); this.put("box", this.m((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0 + e, y1 - y0 + e, z1 - z0 + e), color, o); }
  beam(a, b, w0, color, o = {}, kind = "cone") { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); this.put(kind, new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new T.Vector3(w0, L * 1.04, w0)), color, o); }
  // a slope of roof tiles: from the ridge corner, along `u`, down `v`
  slope(o, u, v, rows, cols, cs, k = 1) {
    const O = new T.Vector3(...o), U = new T.Vector3(...u), V = new T.Vector3(...v), ul = U.length() / cols, vl = V.length() / rows, un = U.clone().normalize(), vn = V.clone().normalize(), n = new T.Vector3().crossVectors(vn, un); if (n.y < 0) n.negate();
    const id = this.id++;
    { const c = O.clone().addScaledVector(U, 0.5).addScaledVector(V, 0.5).addScaledVector(n, -0.1); const m = new T.Matrix4().makeBasis(un.clone().multiplyScalar(U.length()), n.clone().multiplyScalar(0.14), vn.clone().multiplyScalar(V.length())); m.setPosition(c); this.put("box", m, cs[2], { id }); }
    for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) { const off = r % 2 ? 0 : 0.5; if (c + off > cols) continue; const w = (c + off === 0 || c + off === cols) ? 0.5 : 1; const p = O.clone().addScaledVector(un, (c + off + (w < 1 ? (c + off === 0 ? 0.25 : -0.25) : 0)) * ul).addScaledVector(vn, r * vl).addScaledVector(n, 0.03 + 0.03 * k);
      const y = vn.clone().multiplyScalar(-1).addScaledVector(n, -0.10).normalize(); const z = new T.Vector3().crossVectors(un, y).normalize(); const x = un.clone(); if (z.dot(n) < 0) { z.negate(); x.negate(); }
      const m = new T.Matrix4().makeBasis(x.multiplyScalar(ul * 0.96 * w), y.multiplyScalar(vl * 1.18), z.multiplyScalar(0.5)); m.setPosition(p); const t = this.r(); this.put("tile", m, t < 0.62 ? cs[0] : t < 0.84 ? cs[1] : cs[2], { j: 0.7 }); }
  }
  clump(x, y, z, rad, n, cs, size = 0.24, o = {}) {
    if (this.si === 1) { n = Math.round(n * 0.62); size *= 1.32; }
    const id = this.id++, q = new T.Quaternion(); const sq = o.sq ?? 0.82;
    this.put("ball", this.m(x, y, z, rad * 1.66, rad * 1.66 * sq, rad * 1.66), cs[2], { id, n: [x, y, z], fol: 1, sway: o.sway ?? 0.03 });
    for (let i = 0; i < n; i++) { const a = this.r() * 6.283, cz = this.r() * 1.7 - 0.7, s = Math.sqrt(Math.max(0, 1 - cz * cz)); const bump = 1 + 0.14 * Math.sin(a * 5 + cz * 6); const R = rad * (0.82 + this.r() * 0.26) * bump; const nx = Math.cos(a) * s, ny = cz, nz = Math.sin(a) * s;
      const e = new T.Euler(this.r() * 6, this.r() * 6, this.r() * 6); q.setFromEuler(e); const sc = size * (0.7 + this.r() * 0.7); const lum = ny * 0.85 + nz * 0.4 + 0.1 + (this.r() - 0.5) * 0.45; const c = lum > 0.72 ? cs[3] ?? cs[1] : lum > 0.28 ? cs[1] : lum > -0.25 ? cs[0] : cs[2];
      this.put("leaf", new T.Matrix4().compose(new T.Vector3(x + nx * R, y + ny * R * sq, z + nz * R), q, new T.Vector3(sc, sc * 1.25, sc)), c, { id, n: [x, y, z], fol: 1, sway: o.sway ?? 0.05, j: 0.5 }); }
  }
  tuft(x, y, z, n, h, cs, spread = 0.16) { const id = this.id++; for (let i = 0; i < n; i++) { const a = this.r() * 6.283; this.put("blade", this.m(x + Math.cos(a) * spread * this.r(), y, z + Math.sin(a) * spread * this.r(), 0.3, h * (0.6 + this.r() * 0.6), 0.5 * h, (this.r()) * 0.5, a, 0), cs[(this.r() * cs.length) | 0], { id, fol: 1, sway: 0.05, j: 0.5, n: [x, y - 0.5, z] }); } }
  strand(x, y, z, len, cs, s = 0.13) { const id = this.id++; const n = Math.round(len / 0.085); for (let i = 0; i < n; i++) { const t = i / n, w = 0.13 * Math.sin(Math.min(1, t * 1.6 + 0.25) * 3.0) + 0.02; for (let k = 0; k < 3; k++) this.put("leaf", this.m(x + (this.r() - 0.5) * w * 2, y - t * len, z + (this.r() - 0.5) * w * 2, s, s * 1.3, s, this.r() * 6, this.r() * 6, 0), cs[(this.r() * cs.length) | 0], { id, fol: 1, sway: 0.04 + t * 0.12, n: [x - 0.1, y - t * len - 0.15, z - 0.1] }); } }
  light(x, y, z, color, k, rad) { this.lights.push({ p: new T.Vector3(x, y, z).applyMatrix4(this.X), c: this.col(color), k, rad, part: this.cur }); }
}

/** Fill a scene. Exported so its motion can be tested without drawing it */
export function build(si, scene) { const B = new Builder(si); (scene === "small" ? small : guesthouse)(B); return B; }

// ── Shaders ───────────────────────────────────────────────────────────────────
const VERT = `
in vec3 iCol; in vec4 iDat; in vec4 iCen; in vec2 iPart; uniform float uT,uB; uniform mat4 uVP; uniform highp sampler2D uPT; uniform vec4 uWv[6]; uniform vec2 uWg[6]; uniform vec4 uH; uniform vec2 uHv; out vec3 vC; out vec3 vN; out vec3 vP; flat out vec4 vD;
void main(){ int r=int(iPart.x+.5); mat4 P=mat4(texelFetch(uPT,ivec2(0,r),0),texelFetch(uPT,ivec2(1,r),0),texelFetch(uPT,ivec2(2,r),0),texelFetch(uPT,ivec2(3,r),0)); vec4 ex=texelFetch(uPT,ivec2(4,r),0);
 mat4 M=P*instanceMatrix; vec4 p=M*vec4(position,1.); vec3 mid=M[3].xyz; float tip=uB>.5?position.y:1.;
 float s=iDat.y*tip*(uB>.5?1.9:1.); float a=uT*1.3+p.x*.55+p.z*.4; p.x+=s*(sin(a)+.5*sin(a*2.3+iDat.w)); p.z+=s*.6*cos(a*.9+iDat.w*.3);
 // touch: grass leans out of the way; grass, roof tiles and floorboards carry a wave outwards
 if(iPart.y>.5){ bool soft=iPart.y<1.5; float h=soft?(uB>.5?position.y:clamp(p.y*2.2,0.,1.)):1.;
  for(int i=0;i<6;i++){ if(abs(uWg[i].x-iPart.y)>.5||uWv[i].w>3.) continue; vec3 d=mid-uWv[i].xyz; float L=length(d), age=uWv[i].w, f=L-age*(soft?4.2:5.2); float w=uWg[i].y*exp(-f*f*(soft?3.2:4.))*exp(-age*1.5)*smoothstep(0.,.1,age); if(soft){ p.xz+=d.xz/max(L,.25)*w*.58*h; p.y-=w*.14*h; } else p.y+=w*(iPart.y<2.5?.26:-.04); }
  if(soft){ vec2 d=mid.xz-uH.xz; float L=length(d), k=uH.w*smoothstep(1.5,0.,L)*smoothstep(1.6,.4,abs(mid.y-uH.y)); p.xz+=(d/max(L,.2)*.36+uHv*.42)*k*h; p.y-=.12*k*h; } }
 mat3 nm=mat3(M); nm[0]/=dot(nm[0],nm[0]); nm[1]/=dot(nm[1],nm[1]); nm[2]/=dot(nm[2],nm[2]); vN=normalize(nm*normal); vD=vec4(iDat.x*clamp(ex.x,0.,1.3),iDat.z,iCen.w,ex.z); vP=p.xyz;
 if(iCen.w>.5&&length(iCen.xyz)>0.) vN=normalize(mix(vN,normalize(p.xyz-(P*vec4(iCen.xyz,1.)).xyz),.86));
 vC=iCol*(1.+.07*ex.y); if(iDat.x>.01) vC*=mix(vec3(.42,.42,.62),vec3(1.),clamp(ex.x,0.,1.)); gl_Position=uVP*p; }`;
const GFRAG = `precision highp float; in vec3 vC; in vec3 vN; in vec3 vP; flat in vec4 vD; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void main(){ if(vD.w>.01&&fract((vP.x-vP.z)*.45+vP.y*.31)<vD.w*1.02) discard; // a window someone is behind clears, in one sweep
 vec3 n=normalize(vN); if(vD.z<.5&&!gl_FrontFacing) n=-n; o0=vec4(vC,vD.x); o1=vec4(n*.5+.5,1.); o2=vec4(fract(vD.y*.0390625),fract(vD.y/256./2.),vD.z,1.); }`;
const QUAD = `out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){return vn(p)*.55+vn(p*2.1)*.3+vn(p*4.3)*.15;}`;
const LIGHT = `precision highp float; in vec2 v; layout(location=0) out vec4 o; layout(location=1) out vec4 oe; uniform sampler2D g0,g1,g2,gd,sm; uniform mat4 uIVP,uSVP; uniform vec3 uSun,uSunC,uSkyC; uniform float uAmb,uSunK; uniform int uS; uniform vec3 lp[14]; uniform vec4 lc[14]; uniform vec2 uRes,uVW; uniform vec3 uVD;
${NOISE}
vec3 wp(vec2 u,float d){ vec4 p=uIVP*vec4(u*2.-1.,d*2.-1.,1.); return p.xyz; }
void main(){ vec4 a=texture(g0,v); float d=texture(gd,v).r; if(d>=1.){o=vec4(0.);oe=vec4(0.);return;} vec3 n=normalize(texture(g1,v).xyz*2.-1.); vec3 p=wp(v,d); float fol=texture(g2,v).z;
 vec4 s=uSVP*vec4(p+n*.07,1.); vec3 sc=s.xyz*.5+.5; float sh=0.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ sh+=step(sc.z-.0016,texture(sm,sc.xy+vec2(i,j)*(uS==2?.0012:.0005)).r);} sh/=9.;
 // soft contact shade
 float ao=0.; for(int i=0;i<12;i++){ float t=float(i)*2.4; float rr=(.25+float(i)*.075); vec2 off=vec2(cos(t),sin(t))*rr/uVW; float dd=texture(gd,v+off).r; vec3 q=wp(v+off,dd)-p; float l=length(q); ao+=dd<1.?max(0.,dot(n,q/max(l,.001))-.12)*smoothstep(1.4,.2,l):0.; } ao=clamp(1.-ao/12.*1.9,0.,1.);
 float nl=dot(n,uSun); if(fol>.5) nl=nl*.75+.18; float lam=max(0.,nl); vec3 c=a.rgb; vec3 pl=vec3(0.); for(int i=0;i<14;i++){ if(lc[i].w<=0.) continue; vec3 q=lp[i]-p; float l=length(q); float k=max(0.,1.-l/lc[i].w); pl+=lc[i].rgb*k*k*(.45+.55*max(0.,dot(n,q/max(l,.01)))); }
 vec3 res;
 if(uS==0){ float t=lam*sh; float st=smoothstep(.02,.1,t)*.55+smoothstep(.42,.55,t)*.3+smoothstep(.75,.85,t)*.15; vec3 shd=c*mix(vec3(1.),uSkyC*1.25,.75)*uAmb*(.62+.38*ao)*(.92+.16*n.y); vec3 lit=c*uSunC*(uAmb*.55+uSunK*.75); res=mix(shd,lit,st)+c*pl*.35; res*=mix(.8,1.,ao); }
 else if(uS==1){ float t=lam*sh*(.6+.4*ao); float st=smoothstep(.1,.14,t); vec3 shd=c*mix(vec3(1.),uSkyC*1.35,.72)*.78; vec3 lit=c*uSunC*1.04; 
  // things marked as having form (fol .1) also turn gently through the light, in a few soft steps, so round is round
  if(fol>.05&&fol<.15){ float face=clamp(dot(n,uVD),0.,1.); vec2 e=2./uRes; float bend=length(texture(g1,v+e).xyz-texture(g1,v-e).xyz), curved=step(.012,bend)*step(bend,.35); float q=clamp(mix(nl*1.05+.1,nl*.62+face*.46,curved),0.,1.)*4.; float b=(floor(q)+smoothstep(.3,.7,fract(q)))/4.; lit*=mix(vec3(.74,.66,.84),vec3(1.07,1.06,1.03),b); shd*=.86+.24*face; lit=mix(lit,vec3(1.,.97,.9),smoothstep(.955,.985,dot(n,normalize(uSun+uVD)))*curved*.4); }
  bool him=fol>.2&&fol<.28; // Ashmik: his face and hands read in the shade too
  res=mix(shd,lit,him?.45+.55*st:st); res*=mix(him?.92:.82,1.,smoothstep(.35,.8,ao)); res*=.94+.1*clamp((p.y+5.)/10.,0.,1.); res+=c*pl*.16; o=vec4(res,1.); }
 else { float br=(fbm(p.xz*3.+p.y*2.)-.5)*.35; float t=clamp(lam*sh+br*lam,0.,1.); vec3 amb=uSkyC*uAmb*(.55+.45*n.y)*ao*ao+vec3(.05,.03,.09); res=c*(amb*1.5+uSunC*uSunK*t*1.5+pl*1.35); float rim=pow(clamp(1.-dot(n,uVD),0.,1.),2.5); res+=c*vec3(.35,.45,1.)*rim*.5*step(-1.7,p.y); res*=mix(.35,1.,smoothstep(-9.5,-.6,p.y)); }
 res=mix(res,a.rgb*(uS==2?1.5:1.06),a.a*(uS==2?1.:.9)); o=vec4(res,1.); oe=uS==2?vec4(a.rgb*a.a*a.a,1.):vec4(0.,0.,0.,1.); }`;
const WVERT = `in float kind; in vec2 q; uniform mat4 uVP,uRoot; uniform float uSg; out vec3 p; out vec3 n; out vec2 fq; flat out float k; void main(){ p=position; n=normal; k=kind; fq=q; if(kind>1.5&&kind<2.5){ p.z+=q.x*.16*uSg*(.3+q.y); p.x+=.3*uSg*sqrt(q.y); } gl_Position=uVP*(uRoot*vec4(p,1.)); }`;
const WFRAG = `precision highp float; in vec3 p; in vec3 n; in vec2 fq; flat in float k; layout(location=0) out vec4 o; layout(location=1) out vec4 oe; uniform sampler2D gd; uniform vec2 uRes; uniform float uT,uFl,uSg; uniform vec3 uW,uD,uF,uVD; uniform vec4 uRg[5]; uniform int uS;
${NOISE}
void main(){ float d=texture(gd,gl_FragCoord.xy/uRes).r; if(gl_FragCoord.z>d) discard; vec3 c; float a; float e=0.;
 if(k<.5){ vec2 q=p.xz; float w=vn(q*2.2+vec2(uT*.25,uT*.18)+vn(q*3.-uT*.3)*.9); float li=smoothstep(.05,.0,abs(w-.5)-.012); float edge=smoothstep(.34,.08,min(p.x-.9,p.z-1.)+.12*vn(q*5.+uT*.4)); c=mix(uD,uW,.45+.5*vn(q*.9)); a=.52; c=mix(c,uF,li*.55); a=mix(a,.8,li*.5); c=mix(c,uF,edge*.7); a=mix(a,.85,edge*.6);
  for(int i=0;i<2;i++){ float r=length(q-(i==0?vec2(3.6,1.9):vec2(3.2,3.4))); float ph=fract(uT*.16+float(i)*.5); float g=smoothstep(.035,.0,abs(r-ph*1.1))*(1.-ph); c=mix(c,uF,g*.8); a=mix(a,.9,g*.6); }
  for(int i=0;i<5;i++){ float age=uRg[i].z; if(age>2.4) continue; float r=length(q-uRg[i].xy), f=1.-age/2.4; for(int j=0;j<3;j++){ float R=age*1.5-float(j)*.26; if(R<0.) continue; float g=smoothstep(.06,.015,abs(r-R))*f*f*uRg[i].w*(1.-.25*float(j)); c=mix(c,uF,g); a=mix(a,.95,g); } }
  e=.32; float rim=step(4.92,max(p.x,p.z)); c=mix(c,uF,rim*.85); a=mix(a,.95,rim); }
 else if(k<1.5){ bool far=dot(n,uVD)<0.; if(far!=(k>1.2)) discard; if(far){ float dp=clamp((-p.y-.12)/1.4,0.,1.); c=mix(uW,uD,.35+.6*dp); a=.9; if(uS==1) c=floor(c*9.+.5)/9.; o=vec4(c,a); oe=vec4(uS==2?c*.2:vec3(1.),a); return; } float dep=clamp((-p.y-.12)/1.4,0.,1.); c=mix(uW,uD,dep*.9); if(n.x>.5) c*=uS==1?.84:.9; a=mix(.42,.58,dep); float sh=smoothstep(.62,.7,sin((p.x-p.z+p.y*.9)*2.2+.6)*.5+.5)*(1.-dep*.7); c=mix(c,uF,sh*.35); float top=step(-.2,p.y); c=mix(c,uF,top*.8); a=mix(a,.95,top); e=.3*(1.-dep); }
 else if(k<2.5){ // the stream: long threads of water that part as they fall, then flare where they land
  float t=fq.y, u=fq.x; float y=sqrt(t)*9.; float s=vn(vec2(u*4.6+3.,y*.8-uFl)); float s2=vn(vec2(u*11.,y*1.5-uFl*1.45+7.)); c=mix(uW,uF,smoothstep(.42,.62,s)*.75+smoothstep(.58,.7,s2)*.45); c=mix(c,uD,smoothstep(.36,.2,s)*.4); float side=1.-abs(u); float thr=mix(-.3,.52-.2*uSg,smoothstep(.3,1.,t)); a=.95*smoothstep(thr,thr+.14,s*.65+s2*.35+.1)*smoothstep(0.,.05+.12*t,side+.1*(s2-.5)); a=max(a,.0); a*=1.-smoothstep(.95,1.,t)*.5; if(uS==1) c=mix(c,uD*.72,smoothstep(.1,.03,side)*.75); e=.34; if(a<.03) discard; }
 else { // where it lands: rings opening on nothing, and foam in the middle
  float r=length(vec2(fq.x,fq.y)); float nz=vn(p.xz*4.+uT*.6); c=mix(uW,uF,.55); a=0.; for(int i=0;i<3;i++){ float ph=fract(uT*.42+float(i)/3.); float g=smoothstep(.07,.02,abs(r-(.2+ph*.78))+.05*(nz-.5))*(1.-ph)*1.25; a=max(a,g); } float foam=smoothstep(.5+.2*uSg,.22,r+.25*(nz-.5)); c=mix(c,uS==1?mix(uW,vec3(1.),.55):uF,foam); a=max(a,foam*.92); a*=smoothstep(1.,.86,r); e=.4; if(a<.03) discard; }
 if(uS==2){c*=.96;} if(uS==1){ c=floor(c*9.+.5)/9.; a=min(1.,a*1.3); } o=vec4(c,a); oe=vec4(uS==2?c*e:vec3(1.),a); }`;
const FINAL = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D tl,te,g0,g1,g2,gd; uniform mat4 uIVP; uniform vec2 uRes; uniform int uS; uniform float uT,uLine; uniform vec3 uVD;
${NOISE}
vec3 wp(vec2 u){ float d=texture(gd,u).r; vec4 p=uIVP*vec4(u*2.-1.,d*2.-1.,1.); return p.xyz; }
float bayer(vec2 p){ ivec2 q=ivec2(mod(p,4.)); int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[q.y*4+q.x])+.5)/16.; }
void main(){ vec2 px=1./uRes; vec4 c=texture(tl,v);
 if(uS==2){ // painted: a Kuwahara filter turns fine detail into dabs of paint
  vec3 m[4]; vec3 s2[4]; float w[4]; float al=0.; for(int k=0;k<4;k++){m[k]=vec3(0.);s2[k]=vec3(0.);w[k]=0.;} int R=int(max(2.,uLine*1.35)); for(int i=-R;i<=R;i++)for(int j=-R;j<=R;j++){ vec4 t=texture(tl,v+vec2(i,j)*px); al+=t.a; for(int k=0;k<4;k++){ bool ok=(k==0?i<=0&&j<=0:k==1?i>=0&&j<=0:k==2?i<=0&&j>=0:i>=0&&j>=0); if(ok&&t.a>.5){ m[k]+=t.rgb; s2[k]+=t.rgb*t.rgb; w[k]+=1.; } } } al/=float((2*R+1)*(2*R+1)); vec3 best=c.rgb; float mv=1e9; for(int k=0;k<4;k++) if(w[k]>0.){ m[k]/=w[k]; vec3 q=abs(s2[k]/w[k]-m[k]*m[k]); float t=q.r+q.g+q.b; if(t<mv){mv=t;best=m[k];} } vec3 col=c.a>.01?mix(best,c.rgb,.25):best; float cov=smoothstep(.35,.65,al);
  vec3 b=vec3(0.); for(int i=2;i<8;i++) b+=textureLod(te,v,float(i)).rgb*(i<4?.5:.62); col=col*cov; col=mix(col,col*col*(3.-2.*col),.35); col+=b*.8*vec3(.9,1.,1.15); float g=max(cov,clamp(max(b.r,max(b.g,b.b))*.9,0.,1.)); o=vec4(col,g); return; }
 float d=texture(gd,v).r; float fol=texture(g2,v).z; bool him=uS==1&&fol>.2&&fol<.28; vec2 st=px*(uS==0?1.:him?uLine*.8:uLine*(.7+.75*vn(v*uRes/uLine*.028))); vec3 p=d<1.?wp(v):vec3(0.); vec3 n=texture(g1,v).xyz*2.-1.; vec4 id=texture(g2,v); float own=0.,edge1=0.,de=0.,ie=0.,ne=0.,ext=0.,hi=0.;
 vec2 of[4]=vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1)); for(int i=0;i<4;i++){ vec2 u=v+of[i]*st; float dd=texture(gd,u).r; if(d>=1.){ if(dd<1.){ float zf=texture(g2,u).z; if(zf<.5||zf>.85) ext=1.; } continue; } if(dd>=1.){ if(fol<.5||fol>.85) ext=1.; continue; } vec3 q=wp(u); vec4 i2=texture(g2,u); vec3 n2=texture(g1,u).xyz*2.-1.; float dz=dot(p-q,uVD); float pd=abs(dot(n,q-p)); if(him){ bool self=i2.z>.2&&i2.z<.28, other=abs(i2.x-id.x)+abs(i2.y-id.y)>.004; if(!self){ if(dz>.03) edge1=1.; } else own=max(own,max(other?smoothstep(.01,.055,dz):0.,smoothstep(.12,.18,dz))); continue; } de=max(de,dz>.0?smoothstep(.16,.3,dz)*step(.06,pd):0.); if(abs(i2.x-id.x)+abs(i2.y-id.y)>.004&&i2.z+id.z<.5) ie=1.; float nd=1.-dot(n,n2); if(fol+i2.z<.5&&nd>.25){ ne=1.; if(dot(n2-n,vec3(-of[i].x*-.7,0.,0.))>=0.&&dz>-.05) hi=1.; } }
 float wet=1.-.88*smoothstep(.12,.42,texture(te,v).r)*float(uS!=2); de*=wet; ie*=wet; ne*=wet;
 if(uS==0){ if(d>=1.&&c.a<.05){ o=vec4(0.); return; } vec3 col=c.rgb/max(c.a,.001); if(d>=1.){ float b=bayer(gl_FragCoord.xy); if(c.a<b) {o=vec4(0.);return;} o=vec4(col,1.); return; }
  float edge=max(de*(fol>.5?.42:.62),ie*.16); if(ext>.5) edge=max(edge,fol>.5?.42:.6); vec3 dk=col*vec3(.36,.28,.5); col=mix(col,dk,edge); if(edge<.05&&ne>.5&&n.y>.6) col*=1.16; 
  float b=bayer(gl_FragCoord.xy)-.5; col=pow(max(col,0.),vec3(1.02)); col=mix(col,col*col*(3.-2.*col),.28); vec3 L=vec3(26.); col=floor(col*L+b*.3+.5)/L; o=vec4(clamp(col,0.,1.),1.); return; }
 // ink: flat colour, a line whose weight changes like a pen's, and hatching that thickens into the shade
 vec3 ink=vec3(.14,.025,.18); vec3 col=c.a>0.?c.rgb/c.a:vec3(0.); float al=c.a; vec2 h=v*uRes/uLine; bool leafy=fol>.5;
 float big=0.; for(int i=0;i<8;i++){ float a=float(i)*.7854; vec2 u=v+vec2(cos(a),sin(a))*st*2.1; float dd=texture(gd,u).r; float zf=texture(g2,u).z; if(d<1.){ if(dd>=1.){ if(fol<.5||fol>.85) big=1.; } else { float dz=dot(p-wp(u),uVD); if(dz>(leafy?.75:1.1)) big=max(big,wet); } } else if(dd<1.&&(zf<.5||zf>.85)&&i%2==0) big=max(big,.0); }
 if(d<1.){ vec4 g=texture(g0,v); vec3 W=vec3(.3,.55,.15); float lum=dot(c.rgb,W)/max(.01,dot(g.rgb,W)); float shade=smoothstep(.95,.6,lum)*step(g.a,.1);
  float wob=vn(h*.035)*5.; float q=abs(fract((h.x*.8+h.y+wob)/7.)-.5)*2.; float brk=smoothstep(.25,.45,vn(h*vec2(.035,.09)+7.)); float ln=smoothstep(.12+.3*shade,.02+.3*shade,q)*brk*shade; if(!leafy&&!him) col=mix(col,mix(col,ink,.55),ln*.34*wet);
  col=mix(col*vec3(1.02,.97,1.03),col*vec3(1.05,1.0,.94),clamp(v.y*1.2-.1,0.,1.));
  float e=leafy?de*step(.3,de)*.2:max(max(de*.9,ie*.55),ne*.42); if(leafy) e=max(e,0.); if(fol<.2||fol>.3) e=max(e,big); if(him){ // his outline is as strong as the furniture's. Inside it, ink on skin and shoes, but a pale line on dark cloth, where ink would not show
   float dark=(1.-smoothstep(.16,.3,dot(g.rgb,vec3(.3,.6,.1))))*step(fol,.24); e=max(edge1,big); col=mix(col,mix(ink,vec3(.66,.54,.82),dark),own*(1.-e)*mix(.8,.72,dark)); }
  col=mix(col,ink,clamp(e,0.,1.)*.94); }
 col+=(vn(h*1.4)-.5)*.014+(vn(h*.25)-.5)*.014; 
 // the last touch: the strongest colours are held back a little, then everything is made 10% more colourful
 col=clamp(col,0.,1.); float loud=max(col.r,max(col.g,col.b))-min(col.r,min(col.g,col.b)); col=mix(col,vec3(dot(col,vec3(.3,.59,.11))),.16*smoothstep(.1,.6,loud)); col=clamp(mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.1),0.,1.);
 o=vec4(col*al,al); }`;
const DOWN = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 uOut; uniform int uN; void main(){ if(uN==0){ o=texture(t,v); return; }
 // drawn finer than the screen, then brought down to exactly its pixels: averaged so lines are smooth, and a touch of contrast at edges so they are crisp
 vec4 s=vec4(0.), w=vec4(0.); vec2 p=1./uOut; for(int i=0;i<4;i++)for(int j=0;j<4;j++){ vec2 q=(vec2(i,j)-1.5)*.5; s+=texture(t,v+q*p)*(abs(q.x)<.5?.4:.1)*(abs(q.y)<.5?.4:.1); }
 for(int i=0;i<4;i++){ float a=float(i)*1.5708+.7854; w+=texture(t,v+vec2(cos(a),sin(a))*1.35*p); } vec4 c=s+(s-w*.25)*.3; c.a=clamp(c.a,0.,1.); o=vec4(clamp(c.rgb,0.,c.a),c.a); }`;

const LOOK = { yaw: Math.PI / 4, tilt: Math.PI / 6 }; // the view it opens on
const c3 = (x) => new T.Color(x);

export class Island {
  /** width: how wide the island stands on the page, in CSS pixels. side: how much further the
   *  picture reaches on each side of that, for the things that float there. px: how many CSS pixels one drawn pixel covers */
  constructor(canvas, style, { scene = "guesthouse", width = 860, side = 0, px = 1, calm = false, sound } = {}) {
    this.canvas = canvas; this.style = style; const S = (this.S = { ...STYLES[style] }); this.B = build(S.i, scene); this.time = 3; this.width = width; this.side = side;
    this.yaw = this.toYaw = 0; this.tilt = this.toTilt = 0; this.spinV = 0; this.held = false; const F = this.B.frame; this.home = new T.Vector3(F.cx ?? 0, F.cy, 0); this.calm = calm;
    const R = (this.R = new T.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false })); R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = false; R.setPixelRatio(1);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 100); this.VP = new T.Matrix4(); this.IVP = new T.Matrix4(); this.SVP = new T.Matrix4(); this.VD = new T.Vector3(); this.sun = new T.Vector3(); this.sun0 = new T.Vector3(...(style === "glow" ? [0.1, 0.95, 0.55] : [0.22, 0.86, 0.66])).normalize(); const sr = F.sun ?? 13; this.sc = new T.OrthographicCamera(-sr, sr, sr, -sr, 1, 58);
    this.move = new Motion(this.B, { calm, sound });
    // meshes: one for each shape, holding every copy of it. Shapes marked ~ are moved from here
    // each frame; everything else is moved by its part, on the graphics card
    const geos = shapes(); this.scene = new T.Scene(); this.meshes = {}; const M0 = this.move, wv = Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 99)), wg = Array.from({ length: 6 }, () => new T.Vector2());
    const V = (this.V = { uT: { value: 0 }, uVP: { value: this.VP }, uPT: { value: M0.tex }, uWv: { value: wv }, uWg: { value: wg }, uH: { value: new T.Vector4() }, uHv: { value: new T.Vector2() } });
    const mat = (blade) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: GFRAG, uniforms: { ...V, uB: { value: blade } }, side: T.DoubleSide }); const solid = mat(0), grass = mat(1);
    this.movers = [];
    for (const k in this.B.lists) {
      const L = this.B.lists[k], n = L.length, g = geos[k.replace("~", "")].clone(), col = new Float32Array(n * 3), dat = new Float32Array(n * 4), cen = new Float32Array(n * 4), prt = new Float32Array(n * 2); const me = new T.InstancedMesh(g, k === "blade" ? grass : solid, n); me.frustumCulled = false;
      L.forEach((e, i) => { me.setMatrixAt(i, e.m); col.set([e.c.r, e.c.g, e.c.b], i * 3); dat.set([e.emit, e.sway, e.id, e.ph], i * 4); cen.set([...(e.n ?? [0, 0, 0]), e.fol], i * 4); prt.set([e.part, e.wave], i * 2); if (e.move) this.movers.push({ me, i, f: e.move, key: k }); });
      g.setAttribute("iCol", new T.InstancedBufferAttribute(col, 3)); g.setAttribute("iDat", new T.InstancedBufferAttribute(dat, 4)); g.setAttribute("iCen", new T.InstancedBufferAttribute(cen, 4)); g.setAttribute("iPart", new T.InstancedBufferAttribute(prt, 2)); this.scene.add(me); this.meshes[k] = me;
    }
    // what can be touched: each shape's box, tested against the pointer's line of sight
    this.solid = this.B.solid.map((e) => { const g = geos[e.kind]; if (!g.boundingBox) g.computeBoundingBox(); let air = e.part; while (air && !air.o.follows) air = air.parent; return { ...e, air: !!air, inv: e.m.clone().invert(), box: g.boundingBox }; });
    // passes
    this.qs = new T.Scene(); this.qm = new T.Mesh(new T.PlaneGeometry(2, 2)); this.qm.frustumCulled = false; this.qs.add(this.qm); this.qc = new T.Camera();
    const M = (f, u) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: QUAD, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, blending: T.NoBlending });
    const lp = [], lc = []; for (let i = 0; i < 14; i++) { const l = this.B.lights[i]; lp.push(l ? l.p : new T.Vector3()); lc.push(new T.Vector4()); }
    this.uL = { g0: { value: null }, g1: { value: null }, g2: { value: null }, gd: { value: null }, sm: { value: null }, uIVP: { value: this.IVP }, uSVP: { value: this.SVP }, uSun: { value: this.sun }, uSunC: { value: c3(S.sun) }, uSkyC: { value: c3(S.sky) }, uAmb: { value: S.amb }, uSunK: { value: S.sunK }, uS: { value: S.i }, lp: { value: lp }, lc: { value: lc }, uRes: { value: new T.Vector2() }, uVW: { value: new T.Vector2() }, uVD: { value: this.VD } }; this.mL = M(LIGHT, this.uL);
    this.uF = { tl: { value: null }, te: { value: null }, g0: this.uL.g0, g1: this.uL.g1, g2: this.uL.g2, gd: this.uL.gd, uIVP: this.uL.uIVP, uVD: this.uL.uVD, uRes: this.uL.uRes, uS: { value: S.i }, uT: V.uT, uLine: { value: 2 } }; this.mF = M(FINAL, this.uF); this.uDn = { t: { value: null }, uOut: { value: new T.Vector2() }, uN: { value: S.i === 1 ? 1 : 0 } }; this.mD = M(DOWN, this.uDn);
    if (this.B.water) this.water();
    if (this.B.person) this.person = this.move.person = new Character(this.B.person, { uVP: V.uVP, uVD: this.uL.uVD, scene: this.scene, move: this.move, ready: () => this.render() });
    this.draw(px); this.render();
  }
  // the pond, the stream over its edge, and where the stream lands
  water() {
    const S = this.S, V = this.V, pos = [], nor = [], kd = [], uv = [], q = (pts, n, k, uvs) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...pts[i]); nor.push(...n); kd.push(k); uv.push(...(uvs?.[i] ?? [0, 0])); } };
    const y = -0.12, yb = -1.52, X = 0.9, Z = 1.0; q([[X, y, 5], [5, y, 5], [5, yb, 5], [X, yb, 5]], [0, 0, 1], 1.4); q([[5, y, Z], [5, y, 5], [5, yb, 5], [5, yb, Z]], [1, 0, 0], 1.4); q([[X, y, Z], [5, y, Z], [5, y, 5], [X, y, 5]], [0, 1, 0], 0); q([[X, y, 5], [5, y, 5], [5, yb, 5], [X, yb, 5]], [0, 0, 1], 1); q([[5, y, Z], [5, y, 5], [5, yb, 5], [5, yb, Z]], [1, 0, 0], 1);
    const [fx, fy, fz] = this.B.foot, f = (t) => { const e = Math.max(0, (t - 0.88) / 0.12), w = 0.56 + 0.1 * t + 0.55 * e * e; return [5.02 + (fx - 5.02) * Math.sqrt(Math.min(1, t * 6)) + 0.12 * e * e, y + 0.02 + (fy - y) * (0.12 * t + 0.88 * t * t), w]; }, N = 36, W = 4;
    for (let i = 0; i < N; i++) for (let j = 0; j < W; j++) { const t0 = i / N, t1 = (i + 1) / N, a = f(t0), b = f(t1), u0 = -1 + (2 * j) / W, u1 = -1 + (2 * (j + 1)) / W; q([[a[0], a[1], fz + u0 * a[2]], [a[0], a[1], fz + u1 * a[2]], [b[0], b[1], fz + u1 * b[2]], [b[0], b[1], fz + u0 * b[2]]], [1, 0, 0], 2, [[u0, t0 * t0], [u1, t0 * t0], [u1, t1 * t1], [u0, t1 * t1]]); }
    const s = 1.5; q([[fx - s, fy, fz - s], [fx + s, fy, fz - s], [fx + s, fy, fz + s], [fx - s, fy, fz + s]], [0, 1, 0], 3, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("kind", new T.Float32BufferAttribute(kd, 1)); g.setAttribute("q", new T.Float32BufferAttribute(uv, 2));
    this.uW = { uVP: V.uVP, uRoot: { value: this.move.root.world }, gd: this.uL.gd, uRes: this.uL.uRes, uVD: this.uL.uVD, uT: V.uT, uFl: { value: 0 }, uSg: { value: 0 }, uRg: { value: this.move.rings.map(() => new T.Vector4(0, 0, 99, 0)) }, uW: { value: c3(S.water) }, uD: { value: c3(S.deep) }, uF: { value: c3(S.foam) }, uS: { value: S.i } };
    const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: WVERT, fragmentShader: WFRAG, uniforms: this.uW, transparent: true, side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor });
    this.ws = new T.Scene(); const me = new T.Mesh(g, m); me.frustumCulled = false; this.ws.add(me);
  }
  /** Set how fine to draw. Works out the canvas size and where it sits on the page */
  draw(px) {
    this.px = px; const S = this.S, F = this.B.frame, VW = F.VW * (1 + (2 * this.side) / this.width), w = Math.max(64, Math.floor((this.width + 2 * this.side) / px)), h = Math.round((w * (F.up + F.down)) / VW), n = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }; const down = (h / w) * VW - F.up;
    // ink is shown at the screen's own pixels, whatever it was drawn at
    const dpr = S.i === 1 ? this.dpr ?? Math.min(4, globalThis.devicePixelRatio || 1, 3200 / (w * px)) : 0, W = dpr ? Math.round(w * px * dpr) : w, H = dpr ? Math.round(h * px * dpr) : h, u = dpr ? 1 / dpr : px;
    this.css = { width: W * u, height: H * u, top: (-F.up / VW) * w * px }; Object.assign(this.canvas.style, { width: `${this.css.width}px`, height: `${this.css.height}px`, marginTop: `${this.css.top}px` });
    const c = this.cam; c.left = -VW / 2; c.right = VW / 2; c.top = F.up; c.bottom = -down; c.updateProjectionMatrix(); this.uL.uVW.value.set(VW, F.up + down);
    // what floats at the sides moves in, or stays away, where the screen has no room for it
    for (const p of this.B.parts) { const a = p.o.air; if (!a) continue; const fits = Math.abs(a.u) + a.rad <= VW / 2, k = fits || a.near ? 1 : 0; p.shift = fits || !a.near ? [0, 0] : [a.near[0] - a.u, (a.near[1] - a.v) / 0.8660254]; p.set("k", k); p.to("k", k); }
    for (const k of ["G", "L", "F", "SM"]) this[k]?.dispose(); this.G = new T.WebGLRenderTarget(w, h, { count: 3, ...n, depthTexture: new T.DepthTexture(w, h, T.FloatType) }); this.L = new T.WebGLRenderTarget(w, h, { count: 2, type: T.HalfFloatType, depthBuffer: false, ...n }); this.L.textures[1].minFilter = T.LinearMipmapLinearFilter; this.L.textures[1].magFilter = T.LinearFilter; this.L.textures[1].generateMipmaps = S.i === 2; this.F = new T.WebGLRenderTarget(w, h, { depthBuffer: false, ...(dpr ? {} : n) }); const sm = S.i === 1 && !F.sun ? 3072 : 2048; this.SM = new T.WebGLRenderTarget(sm, sm, { ...n, depthTexture: new T.DepthTexture(sm, sm, T.FloatType) });
    this.lit = null; const [a, b, g2] = this.G.textures; this.uL.g0.value = a; this.uL.g1.value = b; this.uL.g2.value = g2; this.uL.gd.value = this.G.depthTexture; this.uL.sm.value = this.SM.depthTexture; this.uL.uRes.value.set(w, h); this.uF.tl.value = this.L.textures[0]; this.uF.te.value = this.L.textures[1]; this.uDn.t.value = this.F.texture; this.uF.uLine.value = F.line ? Math.max(1, F.line / px) : Math.max(1, (w * F.VW) / VW / 860) * (S.i === 1 ? 0.84 : 1.05); this.uDn.uOut.value.set(W, H); this.R.setSize(W, H, false);
  }
  // ── turning ──
  /** Turn by a drag of dx, dy CSS pixels */
  drag(dx, dy) { this.held = true; const k = -3.8 / this.width; this.toYaw += dx * k; this.spinV = 0; this.toTilt = Math.max(-0.2, Math.min(0.3, this.toTilt + dy * 0.0022)); if (this.calm) { this.yaw = this.toYaw; this.tilt = this.toTilt; } }
  /** Let go, at vx CSS pixels a second: it keeps turning and eases to a stop */
  release(vx = 0) { this.held = false; this.spinV = this.calm ? 0 : Math.max(-7, Math.min(7, (-3.8 / this.width) * vx)); this.toTilt = 0; }
  /** A slow part-turn away and back, from where the still picture had it */
  arrive() { this.coming = 2.2; }
  turn(a) { this.toYaw += a; if (this.calm) this.yaw = this.toYaw; }
  look() {
    const y = LOOK.yaw + this.yaw, e = LOOK.tilt + this.tilt, c = this.cam,  d = this.VD.set(Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e));
    c.position.copy(d).multiplyScalar(45).add(this.home); c.lookAt(this.home); c.updateMatrixWorld(); this.VP.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.IVP.copy(this.VP).invert();
    // the light comes from the same side of the picture however the island is turned
    this.sun.copy(this.sun0).applyAxisAngle(T.Object3D.DEFAULT_UP, this.yaw); const s = this.sc; const cx = this.home.x; s.position.copy(this.sun).multiplyScalar(28); s.position.x += cx; s.lookAt(cx, 0, 0); s.updateMatrixWorld(); this.SVP.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
  }
  // ── touching ──
  /** What is under a point of the canvas (0 to 1 across and down) */
  hit(x, y) {
    const o = new T.Vector3(x * 2 - 1, 1 - y * 2, -1).applyMatrix4(this.IVP), d = this.VD.clone().negate(), O = new T.Vector3(), D = new T.Vector3(); let best = 1e9, found = null;
    for (const e of this.solid) {
      const m = e.live ? e.inv.copy(this.B.lists[e.list][e.i].move(this.time)).invert() : e.air ? e.inv.copy(e.part.world).multiply(e.m).invert() : e.inv; O.copy(o).applyMatrix4(m); D.copy(d).transformDirection(m); const L = Math.hypot(...[0, 1, 2].map((r) => m.elements[r] * d.x + m.elements[r + 4] * d.y + m.elements[r + 8] * d.z)); let a = -1e9, b = 1e9;
      for (const k of ["x", "y", "z"]) { const v = 1 / (D[k] * L || 1e-12), t0 = (e.box.min[k] - O[k]) * v, t1 = (e.box.max[k] - O[k]) * v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); if (a > b) break; }
      if (a <= b && a < best && b > 0) { best = a; found = e; }
    }
    const at = (t) => o.clone().addScaledVector(d, t);
    if (this.B.water) {
      const t = (-0.12 - o.y) / d.y, p = at(t); if (t < best && p.x > 0.9 && p.x < 5 && p.z > 1 && p.z < 5) return { water: true, p };
      const tf = (this.B.foot[0] - o.x) / (d.x || 1e-9), f = at(tf); if (tf > 0 && tf < best && Math.abs(f.z - this.B.foot[2]) < 0.75 && f.y < 0 && f.y > this.B.foot[1] - 0.4) return { fall: true, p: f };
      const side = Math.min(...[["x", "z"], ["z", "x"]].map(([k, l]) => { const s = (5 - o[k]) / (d[k] || 1e-9), g = at(s); return s > 0 && g.y < -0.1 && g.y > -1.5 && g[l] > 0.9 && g[l] < 5 ? s : 1e9; })); if (side < best) { const g = at(side); g.x = Math.min(4.6, g.x); g.z = Math.min(4.6, g.z); return { water: true, p: g }; }
    }
    return found ? { part: found.part, p: at(best) } : null;
  }
  // ── time ──
  /** Is something moving that wants every frame? */
  get lively() { const m = this.move; return this.person?.busyNow || this.held || this.coming > 0 || Math.abs(this.toYaw - this.yaw) > 0.0005 || Math.abs(this.spinV) > 0.01 || m.touch.k > 0.02 || m.queue.length > 0 || m.surge > 0.03 || m.waves.some((w) => w.age < 2.4) || m.rings.some((w) => w.age < 2.4) || m.parts.some((p) => p.live); }
  step(dt) {
    dt = Math.min(dt, 0.05); this.time += dt; const k = 1 - Math.exp(-dt / 0.055);
    if (this.coming > 0) { this.coming = this.held ? 0 : this.coming - dt; if (!this.held) { this.toYaw = -0.17 * (1 - Math.cos((2 * Math.PI * Math.max(0, this.coming)) / 2.2)); } }
    if (!this.held) { this.toYaw += this.spinV * dt; this.spinV *= Math.exp(-dt / 0.42); if (Math.abs(this.spinV) < 0.01) this.spinV = 0; }
    this.yaw += (this.toYaw - this.yaw) * k; this.tilt += (this.toTilt - this.tilt) * (this.held ? k : 1 - Math.exp(-dt / 0.25)); this.move.view.yaw = this.yaw; this.move.step(dt); this.person?.step(dt); if (this.uW) this.uW.uFl.value += dt * (3.0 + 4 * this.move.surge); this.render();
  }
  quad(m, target) { this.qm.material = m; this.R.setRenderTarget(target); this.R.render(this.qs, this.qc); }
  dispose() { this.person?.dispose(); for (const k of ["G", "L", "F", "SM"]) this[k].dispose(); this.move.tex.dispose(); this.R.dispose(); this.R.forceContextLoss(); }
  render() {
    const R = this.R, V = this.V, m = this.move, t = this.time; this.look(); V.uT.value = t; for (const q of this.movers) { q.me.setMatrixAt(q.i, q.f(t)); q.me.instanceMatrix.needsUpdate = true; }
    m.waves.forEach((w, i) => { V.uWv.value[i].set(w.p.x, w.p.y, w.p.z, w.age); V.uWg.value[i].set(w.g, w.a); }); const h = m.touch; V.uH.value.set(h.p.x, h.p.y, h.p.z, h.k); V.uHv.value.set(h.vx, h.vz);
    this.B.lights.slice(0, 14).forEach((l, i) => { const g = l.k * m.glow(l); this.uL.lc.value[i].set(l.c.r * g, l.c.g * g, l.c.b * g, l.rad); }); if (this.uW) { this.uW.uSg.value = m.surge; m.rings.forEach((r, i) => this.uW.uRg.value[i].set(r.x, r.z, r.age, r.a)); }
    R.setClearColor(0, 0);
    // shadows every other frame while the light stays put
    if (this.lit !== this.yaw || (this.odd = !this.odd) || this.calm) { this.lit = this.yaw; V.uVP.value = this.SVP; this.uL.uSVP.value.copy(this.SVP); R.setRenderTarget(this.SM); R.clear(); R.render(this.scene, this.cam); } V.uVP.value = this.VP; R.setRenderTarget(this.G); R.clear(); R.render(this.scene, this.cam);
    this.quad(this.mL, this.L); if (this.ws) { R.setRenderTarget(this.L); R.render(this.ws, this.cam); } this.quad(this.mF, this.F);
    this.quad(this.mD, null);
  }
}
