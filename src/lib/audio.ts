"use client";

import { getSettings } from "./settings";

/*
 * Interface sounds are synthesized with the Web Audio API; the background music is the track in
 * public/audio. Browsers only allow audio after a user gesture: AudioController calls
 * unlockAudio() on the first one.
 */
const MUSIC_SRC = "/audio/algodatmusik.mp3";
/** The track is mastered loud: keep it below the interface sounds. */
const MUSIC_LEVEL = 0.45;
const POSITION_KEY = "avl-music-position";

let context: AudioContext | undefined;
let master: GainNode | undefined;
/** `gain` is missing when the music cannot run through Web Audio (see `musicThroughWebAudio`). */
let music: { element: HTMLAudioElement; gain?: GainNode } | undefined;
/** The music level the track is fading to, as a share of the master volume. */
let musicTarget = 0;
let fadeTimer: number | undefined;
let musicOn = false;
let narrationActive = false;
let pauseTimer: number | undefined;

const volume = () => getSettings().volume / 100;
/**
 * Opened as a file (the double-click version of the hand-in), browsers mute a media element that
 * runs through Web Audio. There the music keeps its own element volume instead of a gain node.
 */
const musicThroughWebAudio = () => window.location.protocol !== "file:";

/** Without Web Audio: fade the element itself; its volume then includes the master volume. */
function fadeElement(element: HTMLAudioElement, seconds: number) {
  window.clearInterval(fadeTimer);
  const start = element.volume, end = Math.min(1, musicTarget * volume() * 0.8), steps = Math.max(1, Math.round(seconds * 20));
  let step = 0;
  fadeTimer = window.setInterval(() => {
    step++;
    element.volume = start + (end - start) * step / steps;
    if (step >= steps) window.clearInterval(fadeTimer);
  }, 50);
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!context) {
    const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = volume() * 0.8;
    master.connect(context.destination);
  }
  if (context.state === "suspended") void context.resume();
}

export function applyVolume() {
  if (context && master) master.gain.setTargetAtTime(volume() * 0.8, context.currentTime, 0.05);
  if (music && !music.gain) fadeElement(music.element, 0.05);
}

function tone(frequency: number, start: number, duration: number, options: { type?: OscillatorType; gain?: number; attack?: number } = {}) {
  if (!context || !master) return;
  const { type = "triangle", gain = 0.15, attack = 0.012 } = options;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(gain, start + attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope).connect(master);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

/** Short, quiet interface sounds. */
export function playSound(kind: "click" | "error" | "complete") {
  if (!context || !master || context.state !== "running" || volume() === 0) return;
  const now = context.currentTime;
  if (kind === "click") tone(1046.5, now, 0.07, { type: "sine", gain: 0.05, attack: 0.004 });
  else if (kind === "error") { tone(392, now, 0.16, { gain: 0.09 }); tone(311.1, now + 0.11, 0.26, { gain: 0.09 }); }
  else [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => tone(frequency, now + index * 0.09, 0.55, { gain: 0.1 }));
}

/** A soft landing and a bright reward chime; the second star resolves higher. */
export function playStarSound(star: 1 | 2) {
  if (!context || !master || context.state !== "running" || volume() === 0) return;
  const now = context.currentTime;
  const root = star === 1 ? 783.99 : 1046.5;
  tone(130.81, now, .11, { type: "sine", gain: .1, attack: .003 });
  [1, 1.25, 1.5].forEach((ratio, i) => tone(root * ratio, now + i * .035, .34 + i * .035, { type: "sine", gain: .105 - i * .025, attack: .004 }));
  tone(root * 2, now + .055, .38, { type: "triangle", gain: .025, attack: .004 });
}

/** The music element, routed through the master volume. Created on first use. */
function musicTrack() {
  if (music || !context || !master) return music;
  const element = new Audio(MUSIC_SRC);
  element.loop = true;
  element.preload = "auto";
  // After a reload the music continues where it was instead of starting over.
  try {
    const position = Number(window.sessionStorage.getItem(POSITION_KEY));
    if (position > 0) element.addEventListener("loadedmetadata", () => { element.currentTime = position % element.duration; }, { once: true });
  } catch { /* no session storage: start from the beginning */ }
  window.addEventListener("pagehide", () => {
    try { window.sessionStorage.setItem(POSITION_KEY, String(element.currentTime)); } catch { /* ignore */ }
  });
  if (!musicThroughWebAudio()) {
    element.volume = 0;
    music = { element };
    return music;
  }
  const gain = context.createGain();
  gain.gain.value = 0.0001;
  context.createMediaElementSource(element).connect(gain).connect(master);
  music = { element, gain };
  return music;
}

/** Fades the background music in or out. */
export function setMusic(on: boolean) {
  musicOn = on;
  const track = on ? musicTrack() : music;
  if (!track || !context) return;
  musicTarget = on ? narrationActive ? MUSIC_LEVEL * 0.2 : MUSIC_LEVEL : 0;
  if (!track.gain) {
    window.clearTimeout(pauseTimer);
    if (on) void track.element.play().catch(() => { /* blocked until the next gesture */ });
    else pauseTimer = window.setTimeout(() => { if (!musicOn) track.element.pause(); }, 900);
    fadeElement(track.element, on ? 1.5 : 0.8);
    return;
  }
  const now = context.currentTime;
  const level = track.gain.gain;
  level.cancelScheduledValues(now);
  level.setValueAtTime(Math.max(level.value, 0.0001), now);
  window.clearTimeout(pauseTimer);
  if (on) {
    void track.element.play().catch(() => { /* blocked until the next gesture */ });
    level.exponentialRampToValueAtTime(narrationActive ? MUSIC_LEVEL * 0.2 : MUSIC_LEVEL, now + 1.5);
  } else {
    level.exponentialRampToValueAtTime(0.0001, now + 0.8);
    pauseTimer = window.setTimeout(() => { if (!musicOn) track.element.pause(); }, 900);
  }
}

/** Pause everything while the tab is hidden. */
export function suspendAudio(hidden: boolean) {
  if (!context) return;
  if (hidden) {
    music?.element.pause();
    if (context.state === "running") void context.suspend();
  } else {
    if (context.state === "suspended") void context.resume();
    if (musicOn) void music?.element.play().catch(() => {});
  }
}

/** Keep the mentor intelligible and restore music on pause, end or dialog close. */
export function setNarrationActive(active: boolean) {
  narrationActive = active;
  if (!music || !context || !musicOn) return;
  musicTarget = active ? MUSIC_LEVEL * 0.2 : MUSIC_LEVEL;
  if (!music.gain) { fadeElement(music.element, 0.3); return; }
  music.gain.gain.cancelScheduledValues(context.currentTime);
  music.gain.gain.setTargetAtTime(active ? MUSIC_LEVEL * 0.2 : MUSIC_LEVEL, context.currentTime, 0.12);
}
