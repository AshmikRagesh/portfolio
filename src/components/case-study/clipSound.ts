"use client";

import { useSyncExternalStore } from "react";

/**
 * Sound for clips that play silently first (Media's `sound`). Browsers only let a page make
 * noise once the reader has asked for it, so these clips start muted, with the
 * volume button in their bar. One press covers the page: from then on the clip that comes into view is the one
 * heard, and only ever one at a time. Nothing is remembered between visits.
 */
let on = false;
let owner = "";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

/** This clip is the one to hear: pressed (`turnOn`), or scrolled to while sound is on */
export function claimClipSound(id: string, turnOn = false) {
  if (turnOn) on = true;
  if (!on || owner === id) return turnOn ? emit() : undefined;
  owner = id;
  emit();
}

export function stopClipSound() {
  on = false;
  emit();
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};

/** True while this clip is the one being heard */
export const useClipSound = (id: string) =>
  useSyncExternalStore(subscribe, () => on && owner === id, () => false);
