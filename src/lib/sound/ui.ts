// ── Interface sounds (DS) ─────────────────────────────────────────────────────
// The site speaks with two sounds, after d-s.me: a tiny tick when the mouse moves onto
// something you can use, and a brighter, louder snap when you click it. Both are over in
// about 5ms, so they read as touch, not as notifications. They are synthesised with the Web
// Audio API (no files to load), tuned to the pitch, length and loudness of that site's own.
//
// Components name the sound by its role; the roles share the two sounds:
//   tick, whisper      → HOVER   a link or button; media and diagrams
//   click, toggle, pop → CLICK   any click; switching a tab or option; opening something
//
// Three sounds stand outside the pair, because they say something hover and click can't:
//   note     a bar or chart point, pitched by its value (data-pitch), so sweeping across a
//            chart plays its shape
//   press    the guestbook stamp landing
//   done     a small success (a note or comment sent)
//
// The visitor can mute them all from the navbar; the choice is kept in localStorage and
// the other synthesised sounds (Bella's bell, the marker, the paper) follow it too.
// The page-wide wiring is in components/SoundLayer.tsx.

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

type Layer =
  | { kind: "noise"; filter: BiquadFilterType; freq: number; q?: number; offset?: number; attack: number; decay: number; peak: number }
  | { kind: "tone"; wave: OscillatorType; freq: number; offset?: number; attack: number; decay: number; peak: number };
type Recipe = { gain: number; layers: Layer[] };

// One damped ring at 1.9kHz, gone in 5ms
const HOVER: Recipe = {
  gain: 0.08,
  layers: [{ kind: "tone", wave: "sine", freq: 1880, attack: 0.0003, decay: 0.0065, peak: 1 }],
};

// Two strikes a millisecond apart, like a key going down: a short knock, then a brighter ring
const CLICK: Recipe = {
  gain: 0.35,
  layers: [
    { kind: "tone", wave: "sine", freq: 3200, attack: 0.0002, decay: 0.003, peak: 0.9 },
    { kind: "tone", wave: "sine", freq: 4150, offset: 0.001, attack: 0.0001, decay: 0.0072, peak: 1 },
  ],
};

const RECIPES = {
  tick: HOVER,
  whisper: HOVER,
  click: CLICK,
  toggle: CLICK,
  pop: CLICK,
  note: {
    gain: 0.2,
    layers: [
      { kind: "tone", wave: "sine", freq: 523.25, attack: 0.003, decay: 0.11, peak: 0.05 },
      { kind: "tone", wave: "sine", freq: 1046.5, attack: 0.003, decay: 0.05, peak: 0.008 },
    ],
  },
  press: {
    gain: 0.3,
    layers: [{ kind: "noise", filter: "bandpass", freq: 1500, q: 1.3, attack: 0.001, decay: 0.02, peak: 0.12 }],
  },
  done: {
    gain: 0.16,
    layers: [
      { kind: "tone", wave: "sine", freq: 784, attack: 0.003, decay: 0.09, peak: 0.04 },
      { kind: "tone", wave: "sine", freq: 1175, offset: 0.09, attack: 0.003, decay: 0.16, peak: 0.04 },
    ],
  },
} satisfies Record<string, Recipe>;

export type SoundName = keyof typeof RECIPES;
export const isSoundName = (s: string): s is SoundName => s in RECIPES;

const MASTER = 1.2;
const ONE_CLICK_MS = 60;
const KEY = "ashmik:sounds";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let muted: boolean | null = null;
let unlocked = false;
let lastClick = -Infinity;
const listeners = new Set<(muted: boolean) => void>();

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

// One shared 0.3s of white noise; every noise layer filters a slice of it
function noiseBuffer(c: AudioContext) {
  if (noise) return noise;
  const n = Math.floor(c.sampleRate * 0.3);
  noise = c.createBuffer(1, n, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

function render(c: AudioContext, r: Recipe, volume: number, pitch: number) {
  const t0 = c.currentTime + 0.005;
  const out = c.createGain();
  out.gain.value = r.gain * volume * MASTER;
  out.connect(c.destination);
  for (const l of r.layers) {
    const at = t0 + (l.offset ?? 0);
    const end = at + l.attack + l.decay;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(l.peak, at + l.attack);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    env.connect(out);
    if (l.kind === "noise") {
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(c);
      const f = c.createBiquadFilter();
      f.type = l.filter;
      f.frequency.value = l.freq;
      f.Q.value = l.q ?? 1;
      src.connect(f).connect(env);
      src.start(at, Math.random() * 0.2); // a different slice each time, so repeats never sound identical
      src.stop(end + 0.02);
    } else {
      const o = c.createOscillator();
      o.type = l.wave;
      // Set now, not scheduled for `at`: scheduled, the first fraction of a millisecond plays
      // at the oscillator's default 440Hz, which is half of a click this short
      o.frequency.value = l.freq * pitch;
      o.connect(env);
      o.start(at);
      o.stop(end + 0.02);
    }
  }
}

/** Whether the visitor has muted the site's sounds (read once from localStorage). */
export function soundsMuted() {
  if (muted === null) {
    try {
      muted = localStorage.getItem(KEY) === "off";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setSoundsMuted(m: boolean) {
  muted = m;
  try {
    localStorage.setItem(KEY, m ? "off" : "on");
  } catch {}
  listeners.forEach((fn) => fn(m));
}

export function onSoundsMuted(fn: (muted: boolean) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Browsers keep audio off until the first click, tap or key press; call this then. */
export function unlockSounds() {
  unlocked = true;
  audio()?.resume().catch(() => {});
}

/** Play one interface sound. `pitch` scales the tones (1 = as written). */
export function playSound(name: SoundName, { volume = 1, pitch = 1 }: { volume?: number; pitch?: number } = {}) {
  if (!unlocked || soundsMuted()) return;
  const c = audio();
  if (!c) return;
  const r: Recipe = RECIPES[name];
  // One press, one click: a component's own toggle or pop, or the second click a browser
  // sends from a label to its input, lands on top of the page-wide click
  if (r === CLICK) {
    const now = performance.now();
    if (now - lastClick < ONE_CLICK_MS) return;
    lastClick = now;
  }
  if (c.state === "running") render(c, r, volume, pitch);
  else c.resume().then(() => render(c, r, volume, pitch)).catch(() => {});
}

/** The pitch for a value on a chart: 0 → low, max → about two octaves up. */
export const pitchFor = (value: number, max: number) => (0.6 + 1.4 * (max > 0 ? Math.max(0, value) / max : 0)).toFixed(3);
