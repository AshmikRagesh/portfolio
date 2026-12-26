// ── Interface sounds (DS) ─────────────────────────────────────────────────────
// The site speaks with two sounds, after d-s.me: a tiny tick when the mouse moves onto
// something you can use, and a brighter, louder snap when you click it. Both are over in
// about 5ms, so they read as touch, not as notifications. They are synthesised with the Web
// Audio API (no files to load), tuned to the pitch and length of that site's own, and built like a real contact
// rather than a beep: a burst of noise setting a few parts ringing, never twice the same.
//
// Components name the sound by its role; the roles share the two sounds:
//   tick, whisper, note → HOVER  a link or button; media and diagrams; a chart bar
//   click, toggle, pop  → CLICK  any click; switching a tab or option; opening something
//
// Two sounds stand outside the pair, because they say something hover and click can't:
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

// A real contact: one or more strikes, each a burst of contact noise that sets a few parts
// ringing at once. `rings` are [Hz, how long it rings in ms, strength]; `ease` is how softly
// it starts (ms), `cut` takes out the bass below that many Hz, and
// `seed` fixes the grain of the noise, so every take keeps the same colour.
type Strike = { at: number; noise: number; rings: [number, number, number][] };
type Contact = { seed: number; peak: number; ms: number; ease: number; cut: number; strikes: Strike[] };

// Both are fitted to measurements of d-s.me's recordings: pitch, bass, length and loudness.
// A fingertip on something small and hard: one light touch
const HOVER: Contact = {
  seed: 8164489,
  peak: 0.066,
  ms: 10,
  ease: 0.26,
  cut: 380,
  strikes: [{ at: 0, noise: 1.09, rings: [[1973, 0.74, 0.88], [2414, 0.79, 0.2], [2654, 0.42, 0.33], [4509, 0.18, 1.04]] }],
};

// A key going down: it gives, then lands just under a millisecond later
const CLICK: Contact = {
  seed: 18791787,
  peak: 0.263,
  ms: 24,
  ease: 0.06,
  cut: 1485,
  strikes: [
    { at: 0, noise: 0.77, rings: [[3376, 0.75, 0.4], [5207, 0.3, 0.05]] },
    { at: 0.83, noise: 0.12, rings: [[4178, 0.81, 0.93], [2853, 0.87, 0.66], [7131, 0.21, 0.55]] },
  ],
};

const RECIPES = {
  tick: HOVER,
  whisper: HOVER,
  note: HOVER,
  click: CLICK,
  toggle: CLICK,
  pop: CLICK,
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
} satisfies Record<string, Recipe | Contact>;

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

// Each contact is worked out once as a handful of takes, every one a hair different in pitch,
// strength and timing, because no two real clicks are the same
const TAKES = 8;
const takes = new Map<Contact, AudioBuffer[]>();
let lastTake = -1;

function strikeTake(c: AudioContext, k: Contact) {
  const sr = c.sampleRate;
  const buf = c.createBuffer(1, Math.ceil((k.ms / 1000) * sr), sr);
  const d = buf.getChannelData(0);
  let n = k.seed;
  const noiseAt = () => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0;
    return n / 2147483648;
  };
  const vary = (by: number) => 1 + (Math.random() * 2 - 1) * by;
  const lag = Math.max(1, Math.round(sr / 12000)); // keeps the noise around 6kHz: crisp, no hiss
  for (const s of k.strikes) {
    const from = Math.round(((s.at * vary(0.03)) / 1000) * sr);
    const grain = Array.from({ length: d.length + lag }, noiseAt);
    const rings = s.rings.map(([hz, ms, a]) => [hz * vary(0.006), ms * vary(0.03), a * vary(0.05)]);
    for (let i = from; i < d.length; i++) {
      const ms = ((i - from) / sr) * 1000;
      const ease = 1 - Math.exp(-ms / k.ease);
      let v = s.noise * 0.5 * (grain[i - from + lag] - grain[i - from]) * Math.exp(-ms / 0.18);
      for (const [hz, len, a] of rings) v += a * Math.sin((2 * Math.PI * hz * ms) / 1000) * Math.exp(-ms / len);
      d[i] += v * ease;
    }
  }
  // The low cut, twice over, so nothing thuds
  const keep = Math.exp((-2 * Math.PI * k.cut) / sr);
  for (let pass = 0; pass < 2; pass++) {
    let before = 0;
    let out = 0;
    for (let i = 0; i < d.length; i++) {
      out = keep * (out + d[i] - before);
      before = d[i];
      d[i] = out;
    }
  }
  const top = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const level = (k.peak * vary(0.03)) / top;
  for (let i = 0; i < d.length; i++) d[i] *= level;
  return buf;
}

function strike(c: AudioContext, k: Contact, volume: number) {
  let set = takes.get(k);
  if (!set) takes.set(k, (set = Array.from({ length: TAKES }, () => strikeTake(c, k))));
  lastTake = (lastTake + 1 + Math.floor(Math.random() * (TAKES - 1))) % TAKES; // never the same one twice running
  const src = c.createBufferSource();
  src.buffer = set[lastTake];
  const out = c.createGain();
  out.gain.value = volume;
  src.connect(out).connect(c.destination);
  src.start();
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

/** The press already clicked, so anything a component plays for the same click stays quiet. */
export const clickHeard = () => {
  lastClick = performance.now();
};

/** Play one interface sound. `pitch` scales the tones (1 = as written). */
export function playSound(name: SoundName, { volume = 1, pitch = 1 }: { volume?: number; pitch?: number } = {}) {
  if (!unlocked || soundsMuted()) return;
  const c = audio();
  if (!c) return;
  const r: Recipe | Contact = RECIPES[name];
  // One press, one click: a component's own toggle or pop, or the second click a browser
  // sends from a label to its input, lands on top of the page-wide click
  if (r === CLICK) {
    const now = performance.now();
    if (now - lastClick < ONE_CLICK_MS) return;
    lastClick = now;
  }
  const go = () => ("strikes" in r ? strike(c, r, volume) : render(c, r, volume, pitch));
  if (c.state === "running") go();
  else c.resume().then(go).catch(() => {});
}
