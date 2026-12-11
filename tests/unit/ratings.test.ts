import { describe, expect, it } from "vitest";
import { publishable, ratings } from "../../src/core/ratings";

describe("ratings", () => {
  it("ranks the model that wins more often higher, with an interval around the estimate", () => {
    const rows = ratings([{ a: "good", b: "bad", n: 400, aWins: 280 }]);
    expect(rows[0]!.model).toBe("good");
    expect(rows[0]!.rating).toBeGreaterThan(rows[1]!.rating);
    expect(rows[0]!.low).toBeLessThan(rows[0]!.rating);
    expect(rows[0]!.high).toBeGreaterThan(rows[0]!.rating);
    expect(rows[0]!.n).toBe(400);
  });

  it("centres the scale on 1000 when the models are equal", () => {
    const rows = ratings([
      { a: "x", b: "y", n: 300, aWins: 150 },
      { a: "y", b: "z", n: 300, aWins: 150 },
      { a: "z", b: "x", n: 300, aWins: 150 },
    ]);
    for (const r of rows)
      expect(Math.abs(r.rating - 1000)).toBeLessThanOrEqual(3);
  });

  it("a wider sample gives a narrower interval", () => {
    const small = ratings([{ a: "a", b: "b", n: 40, aWins: 26 }])[0]!;
    const big = ratings([{ a: "a", b: "b", n: 4000, aWins: 2600 }])[0]!;
    expect(big.high - big.low).toBeLessThan(small.high - small.low);
  });

  it("is deterministic for the same input", () => {
    const pairs = [{ a: "a", b: "b", n: 90, aWins: 50 }];
    expect(ratings(pairs)).toEqual(ratings(pairs));
  });

  it("publishes only models with enough votes", () => {
    const rows = ratings([{ a: "a", b: "b", n: 199, aWins: 120 }]);
    expect(publishable(rows, 200)).toEqual([]);
    expect(
      publishable(ratings([{ a: "a", b: "b", n: 200, aWins: 120 }]), 200),
    ).toHaveLength(2);
  });

  it("handles a model that never loses without infinity", () => {
    const rows = ratings([{ a: "a", b: "b", n: 50, aWins: 50 }]);
    for (const r of rows) expect(Number.isFinite(r.rating)).toBe(true);
  });
});
