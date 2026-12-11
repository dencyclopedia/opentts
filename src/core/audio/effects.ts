// Simple sample-by-sample effects for the robot voice (docs/SITE-PLAN.md §3.8). Pure functions:
// they never touch the input array and return a new one, so they are easy to test.

export interface RobotEffects {
  /** Ring modulation frequency in Hz (0 = off). */
  ringHz: number;
  /** Bit depth for the crusher, 1-16 (16 = off). */
  bits: number;
  /** Sample-and-hold factor, 1 = off. */
  hold: number;
  /** Echo delay in seconds (0 = off). */
  echoSec: number;
  /** Echo feedback, 0 to 0.9. */
  echoFeedback: number;
}

export const NO_EFFECTS: RobotEffects = {
  ringHz: 0,
  bits: 16,
  hold: 1,
  echoSec: 0,
  echoFeedback: 0.4,
};

export function ringModulate(
  x: Float32Array,
  rate: number,
  hz: number,
): Float32Array {
  if (hz <= 0) return x.slice();
  const out = new Float32Array(x.length);
  const w = (2 * Math.PI * hz) / rate;
  for (let i = 0; i < x.length; i++) out[i] = x[i]! * Math.sin(w * i);
  return out;
}

export function bitCrush(
  x: Float32Array,
  bits: number,
  hold: number,
): Float32Array {
  const levels = 2 ** (Math.max(1, Math.min(16, Math.round(bits))) - 1);
  const h = Math.max(1, Math.round(hold));
  const out = new Float32Array(x.length);
  let held = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % h === 0) held = Math.round(x[i]! * levels) / levels;
    out[i] = held;
  }
  return out;
}

/** Feedback echo; the output is longer than the input so the tail is not cut. */
export function echo(
  x: Float32Array,
  rate: number,
  delaySec: number,
  feedback: number,
): Float32Array {
  const d = Math.round(delaySec * rate);
  if (d <= 0 || feedback <= 0) return x.slice();
  const fb = Math.min(0.9, feedback);
  // Run until the repeats fall below about -60 dB.
  const repeats = Math.min(20, Math.ceil(Math.log(0.001) / Math.log(fb)));
  const out = new Float32Array(x.length + d * repeats);
  out.set(x);
  for (let i = d; i < out.length; i++) out[i]! += out[i - d]! * fb;
  return out;
}

/** Scale so the loudest sample is at `peak` (never amplifies silence). */
export function normalizePeak(x: Float32Array, peak = 0.9): Float32Array {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]!));
  if (m < 1e-6) return x.slice();
  const g = peak / m;
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = x[i]! * g;
  return out;
}

export function applyRobot(
  x: Float32Array,
  rate: number,
  fx: RobotEffects,
): Float32Array {
  let y = ringModulate(x, rate, fx.ringHz);
  y = bitCrush(y, fx.bits, fx.hold);
  y = echo(y, rate, fx.echoSec, fx.echoFeedback);
  return normalizePeak(y);
}
