import { describe, expect, it } from "vitest";
import {
  NO_EFFECTS,
  applyRobot,
  bitCrush,
  echo,
  normalizePeak,
  ringModulate,
} from "../../src/core/audio/effects";

const tone = (n: number, rate = 8000, hz = 440) =>
  Float32Array.from(
    { length: n },
    (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / rate),
  );

describe("robot effects", () => {
  it("do not change or mutate the input when off", () => {
    const x = tone(800);
    const copy = x.slice();
    expect(Array.from(ringModulate(x, 8000, 0))).toEqual(Array.from(x));
    expect(Array.from(echo(x, 8000, 0, 0.5))).toEqual(Array.from(x));
    expect(
      Array.from(bitCrush(x, 16, 1)).every(
        (v, i) => Math.abs(v - x[i]!) < 1e-4,
      ),
    ).toBe(true);
    expect(Array.from(x)).toEqual(Array.from(copy));
  });

  it("ring modulation multiplies by a sine", () => {
    const x = new Float32Array(100).fill(1);
    const y = ringModulate(x, 1000, 50);
    expect(y[0]).toBe(0);
    expect(y[5]).toBeCloseTo(1, 5); // quarter period of 50 Hz at 1 kHz
    expect(y[10]).toBeCloseTo(0, 5);
  });

  it("bit crushing reduces the number of distinct levels", () => {
    const y = bitCrush(tone(2000), 3, 1);
    expect(new Set(y).size).toBeLessThanOrEqual(2 ** 3);
  });

  it("sample and hold repeats values", () => {
    const y = bitCrush(tone(100), 16, 4);
    expect(y[1]).toBe(y[0]);
    expect(y[2]).toBe(y[0]);
    expect(y[3]).toBe(y[0]);
  });

  it("echo lengthens the signal and repeats the start", () => {
    const x = new Float32Array(100);
    x[0] = 1;
    const y = echo(x, 1000, 0.05, 0.5);
    expect(y.length).toBeGreaterThan(x.length);
    expect(y[50]).toBeCloseTo(0.5, 5);
    expect(y[100]).toBeCloseTo(0.25, 5);
  });

  it("normalises to the requested peak and leaves silence alone", () => {
    const y = normalizePeak(tone(100), 0.8);
    expect(Math.max(...Array.from(y).map(Math.abs))).toBeCloseTo(0.8, 4);
    expect(Array.from(normalizePeak(new Float32Array(10)))).toEqual(
      new Array(10).fill(0),
    );
  });

  it("applyRobot with no effects only normalises", () => {
    const y = applyRobot(tone(400), 8000, NO_EFFECTS);
    expect(y.length).toBe(400);
    expect(Math.max(...Array.from(y).map(Math.abs))).toBeLessThanOrEqual(
      0.9001,
    );
  });
});
