// The four small islands that float round the big one in the hero, side by side in
// one drawing (SmallIslands.tsx cuts it into four). Each has something to do on it: a
// vegetable garden to water, a tent and its fire, a telescope, a football.
import { POUR, camp, juggle, kicked, look, pour } from "./acts.js";
import { kit } from "./kit.js";

const { sin, cos, PI, floor } = Math;
/** Left to right in the drawing, one to a cell */
export const SMALL = ["garden", "camp", "lookout", "pitch"];
export const CELL = { w: 4, up: 3.5, down: 2.6, s: 2.1 }; // in scene units; s: the size of each island

// ── What Ashmik does on each (character.js). He only gets here by vanishing from somewhere else ──
const SHOWN = 1.9, BIG = 2.6; // how large the hero shows them (SmallIslands.tsx), and his height on the big island: together they keep him one size
const U = 1.34, TOP = 0.24 * CELL.s, isle = (w, name) => w.group("isles")[SMALL.indexOf(name)], EYE = [0.555 * U, TOP + 1.3 * U, 0.195 * U]; // U: the size of the things on them
const LIFE = {
  name: "small", tall: (BIG * CELL.s) / SHOWN,
  places: { garden: [1.02, TOP - 0.05, 0.24], camp: [1.08, TOP - 0.06, 0.02], lookout: [1.08, TOP - 0.05, 0.34], pitch: [0.02, TOP - 0.04, 0.4] },
  on: (at) => LIFE.isles?.[SMALL.indexOf(at)],
  job({ part: q }) { let p = q; while (p && p.o.group !== "isles") p = p.parent; const i = LIFE.isles?.indexOf(p) ?? -1; return i < 0 ? null : SMALL[i]; },
  jobs: {
    garden: { at: "garden", apart: true, act: pour, faces: [-1, 0.12], roam: (t) => [0, 0.3 * sin(t * 0.75)], rest: 2, start: (w) => w.group("can")[0].to("k", 0), end: (w) => w.group("can")[0].to("k", 1),
      step: (w, me, t, was) => { if (POUR(t) < 0.75) return; if (floor(t * 9) !== floor(was * 9)) { const p = me.fig.spot("prop", [0, -1.4, 19]); w.spawn("drop", p, [(w.r() - 0.5) * 0.3, -0.3, (w.r() - 0.5) * 0.3], 0.45, 0.07, { g: 7 }); } if (floor(t * 1.6) !== floor(was * 1.6)) { const v = w.group("veg"); w.run(v[(w.r() * v.length) | 0], 0.4, null, false); } } },
    camp: { at: "camp", apart: true, act: camp, faces: [-0.62, 0.78], seat: [1.08, TOP - 0.06, 0.02], rest: 1, start: (w) => w.run(w.parts.find((p) => p.act === "fire"), 1, null, true) },
    lookout: { at: "lookout", apart: true, act: look, faces: [-1, -0.28], eye: EYE, rest: 1 },
    pitch: { at: "pitch", apart: true, act: juggle, faces: [0.4, 0.92], hold: 0, rest: 2, start: (w) => { const b = w.group("football")[0]; b.set("k", 0); b.to("k", 0); }, end: (w) => { const b = w.group("football")[0]; b.to("k", 1); b.push("y", 3); }, step: (w, me, t, was) => { if (kicked(t) !== kicked(was)) isle(w, "pitch").push("y", -0.25); } },
  },
};

export function small(B) {
  const K = kit(B), { s } = CELL, big = (k, fn) => { const X = B.X; B.X = X.clone(); B.X.multiply(B.m(0, 0, 0, k, k, k)); fn(); B.X = X; };
  B.frame = { VW: CELL.w * 4, cx: 0, cy: 0, up: CELL.up, down: CELL.down, line: 0.6, sun: 9, carried: true };
  K.air(0, 0);
  const tops = {
    garden: (y) => {
      for (const z of [-0.42, 0.1]) { B.b(-0.76, y - 0.14, z - 0.17, 0.28, y + 0.046, z + 0.17, "soil2"); for (const s of [-1, 1]) { B.b(-0.78, y - 0.14, z + s * 0.17 - 0.02, 0.3, y + 0.06, z + s * 0.17 + 0.02, "soil", { plain: true }); B.b(-0.24 + s * 0.52 - 0.02, y - 0.14, z - 0.19, -0.24 + s * 0.52 + 0.02, y + 0.06, z + 0.19, "soil", { plain: true }); } for (let k = 0; k < 3; k++) { const x = -0.6 + k * 0.36; B.part("hop", [x, y, z], () => { if (z > 0) { B.put("spike", B.m(x, y + 0.13, z, 0.24, 0.34, 0.24, PI), "trim"); B.put("cyl", B.m(x, y + 0.29, z, 0.23, 0.05, 0.23), "trim"); for (let i = 0; i < 5; i++) B.put("blade", B.m(x, y + 0.3, z, 0.5, 0.34, 0.5, 0.35, i * 1.26), "green2", { fol: 1, sway: 0.03, n: [x, y, z] }); } else B.clump(x, y + 0.2, z, 0.17, 26, ["green2", "green2", "green", "green2"], 0.2); }, { group: "veg", chorus: 1.2 }); } }
      B.part("hop", [0.62, y, -0.34], () => { for (let k = 0; k < 3; k++) B.put("ball", B.m(0.62, y + 0.17, -0.34, 0.56, 0.42, 0.34, 0, k * 1.05), "trim"); B.put("cyl", B.m(0.62, y + 0.42, -0.34, 0.08, 0.14, 0.08), "green"); });
      B.part("pour", [-0.1, y, 0.6], () => { B.put("cyl", B.m(-0.1, y + 0.16, 0.6, 0.36, 0.38, 0.36), "red"); B.put("ring", B.m(-0.1, y + 0.35, 0.6, 0.34, 0.34, 0.3, PI / 2), "red", { plain: true }); B.put("disc", B.m(-0.1, y + 0.345, 0.6, 0.31, 0.02, 0.31), "red2", { plain: true }); B.beam([0.04, y + 0.08, 0.6], [0.36, y + 0.42, 0.6], 0.09, "red", {}, "cyl"); B.put("ring", B.m(-0.26, y + 0.26, 0.6, 0.32, 0.34, 0.3), "red2"); }, { group: "can" });
    },
    camp: (y) => {
      B.part("nod", [-0.22, y, -0.2], () => { B.at(-0.22, y - 0.06, -0.2, 0.5, () => { B.put("shell", B.m(0, 0, -0.45, 1.06, 0.96, 0.93), "trim"); B.put("gable", B.m(0, 0, 0.42, 1.03, 0.94, 0.035), "trim", { plain: true }); B.put("tri", B.m(0, 0.005, -0.44, 0.97, 0.88, 0.72), "dark"); B.b(-0.02, 0.94, -0.52, 0.02, 1.02, 0.52, "wood3"); }); }, { spring: { rz: [14, 0.25] } });
      B.part("fire", [0.44, y, 0.36], () => { for (let k = 0; k < 4; k++) B.beam([0.44 + cos(k * 1.57) * 0.2, y, 0.36 + sin(k * 1.57) * 0.2], [0.44, y + 0.13, 0.36], 0.09, "wood3", {}, "cyl"); B.put("spike", B.m(0.44, y + 0.3, 0.36, 0.26, 0.46, 0.26), "roof2", { emit: 1 }); B.put("spike", B.m(0.44, y + 0.24, 0.42, 0.16, 0.3, 0.16), "lit", { emit: 1 }); }, { breath: 0.12 });
      B.part("hop", [0.62, y, -0.22], () => { B.put("cyl", B.m(0.62, y + 0.1, -0.22, 0.24, 0.24, 0.24), "wood"); B.put("disc", B.m(0.62, y + 0.222, -0.22, 0.19, 0.012, 0.19), "wood2", { plain: true }); });
    },
    lookout: (y) => B.at(0, y, 0, 0, () => big(1.5, () => {
      for (let k = 0; k < 3; k++) B.beam([cos(k * 2.1 + 0.5) * 0.26, -0.04, sin(k * 2.1 + 0.5) * 0.26], [0, 0.92, 0], 0.06, "wood3", {}, "cyl"); B.part("spin", [0, 0.92, 0], () => B.at(0, 0.527, 0, 0, () => { B.beam([0.26, 0.4, 0.1], [-0.42, 0.76, -0.12], 0.2, "brass", {}, "cyl"); B.beam([-0.38, 0.74, -0.107], [-0.48, 0.79, -0.14], 0.27, "dark", {}, "cyl"); B.beam([0.24, 0.41, 0.09], [0.37, 0.34, 0.13], 0.12, "dark", {}, "cyl"); }), { turns: 1, spring: { ry: [4, 0.8] } });
    })),
    // a goal, and a ball to keep up
    pitch: (y) => B.at(0, y, 0, 0, () => {
      B.part("nod", [0, 0, -0.5], () => B.at(0, 0, -0.42, 0.42, () => B.at(0, 0, 0.42, 0, () => { for (const x of [-0.62, 0.62]) { B.beam([x, -0.1, -0.42], [x, 0.86, -0.42], 0.08, "white", {}, "cyl"); B.beam([x, 0.84, -0.42], [x, -0.02, -0.78], 0.04, "white", {}, "cyl"); for (let k = 2; k < 4; k++) B.beam([x, 0.84 - k * 0.22, -0.42], [x, 0.84 - k * 0.22, -0.42 - k * 0.092], 0.022, "white", { plain: true }, "cyl"); } B.beam([-0.62, 0, -0.78], [0.62, 0, -0.78], 0.04, "white", { plain: true }, "cyl"); B.beam([-0.65, 0.86, -0.42], [0.65, 0.86, -0.42], 0.08, "white", {}, "cyl"); for (let k = 1; k < 6; k++) B.beam([-0.62 + k * 0.207, 0.84, -0.42], [-0.62 + k * 0.207, -0.02, -0.78], 0.022, "white", {}, "cyl"); for (let k = 1; k < 4; k++) B.beam([-0.62, 0.84 - k * 0.22, -0.42 - k * 0.092], [0.62, 0.84 - k * 0.22, -0.42 - k * 0.092], 0.022, "white", {}, "cyl"); })), { spring: { rz: [16, 0.2] } });
      B.part("hop", [0.1, 0.02, 0.42], () => { B.put("ball", B.m(0.1, 0.17, 0.42, 0.3, 0.3, 0.3), "white"); for (const [a, b] of [[0.8, 0.5], [2.2, 0.35], [0.1, 1.2], [1.5, -0.2], [-0.5, 0.1]]) B.put("ball", B.m(0.1 + cos(a) * cos(b) * 0.12, 0.17 + sin(b) * 0.12, 0.42 + sin(a) * cos(b) * 0.12, 0.11, 0.11, 0.11), "dark"); }, { group: "football" });
    }),
  };
  B.person = LIFE;
  SMALL.forEach((name, i) => K.isle((i - 1.5) * CELL.w, 0, 0, s, undefined, (y) => { const X = B.X; B.X = X.clone().multiply(B.m(0, y, 0, U, U, U)); B.form = 0.1; tops[name](0); B.form = 0; B.X = X; })); // form: these are shaded as solid things (LIGHT in island.js)
  LIFE.isles = B.parts.filter((p) => p.o.group === "isles");
}
