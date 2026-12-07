import type { ReactElement } from 'react';

/**
 * Frame-driven animation of a card. The card is a pure function of a state,
 * and the state is a pure function of the time. The exporter captures a new
 * image only when the state changes, so a still hold costs no extra capture.
 */
export type SlideMotion<S = unknown> = {
  durationMs: number;
  fps: number;
  /** The state at time `t` (ms). Equal states must serialize equally. */
  stateAt: (t: number) => S;
  render: (state: S) => ReactElement;
};

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** 0 before `start`, 1 after `start + length`, linear between. */
export function progress(t: number, start: number, length: number): number {
  return length <= 0 ? (t >= start ? 1 : 0) : clamp01((t - start) / length);
}

export const easeOutCubic = (x: number) => 1 - (1 - x) ** 3;

/** An overshoot ease for a pop: goes past 1, then settles on 1. */
export function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;

  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}

/** Rounds to 2 decimals, so near-equal states serialize equally. */
export const quantize = (value: number) => Math.round(value * 100) / 100;

/**
 * A deterministic number in [min, max] with one decimal, for a rolling
 * counter. The same seed and step always give the same number, so an export
 * is repeatable.
 */
export function rollValue(
  seed: number,
  step: number,
  min: number,
  max: number,
): number {
  let hash = (seed * 374761393 + step * 668265263) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0;
  hash = (hash ^ (hash >>> 16)) >>> 0;
  const fraction = hash / 0xffffffff;

  return Math.round((min + fraction * (max - min)) * 10) / 10;
}

/** The time of each frame in ms, frame 0 first. */
export function frameTimes(motion: { durationMs: number; fps: number }) {
  const count = Math.round((motion.durationMs / 1000) * motion.fps);

  return Array.from(
    { length: count },
    (_, index) => (index * 1000) / motion.fps,
  );
}
