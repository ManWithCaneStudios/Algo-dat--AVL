"use client";

import { useSyncExternalStore } from "react";
import { createStore } from "./store";

export type Settings = {
  /** Master volume for music and sounds, 0–100 */
  volume: number;
  music: boolean;
  /** Spoken mentor recordings; independent of background music. */
  voice: boolean;
  /** Balance factors are calculated and shown automatically from level 5 on */
  showBalance: boolean;
  /** The mentor cat opens her explanation automatically at the start of each part */
  hints: boolean;
  /** Development only: buttons in the levels to jump to the previous or next part */
  devNavigation: boolean;
};

export const DEFAULT_SETTINGS: Settings = { volume: 70, music: true, voice: true, showBalance: true, hints: true, devNavigation: false };
const store = createStore<Settings>("avl-settings-v1", DEFAULT_SETTINGS);

export function useSettings(): Settings {
  return useSyncExternalStore(store.subscribe, store.get, store.getServer);
}
export function getSettings(): Settings { return store.get(); }
export function updateSettings(change: Partial<Settings>) { store.set({ ...store.get(), ...change }); }
export function resetSettings() { store.set(DEFAULT_SETTINGS); }
export const subscribeSettings = store.subscribe;
