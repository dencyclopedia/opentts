import { describe, expect, it } from "vitest";
import { catalogFromRegistry } from "../../src/tool/catalog";

describe("picker sample URLs", () => {
  it("point at the Worker's /models/samples path, never a bare relative path", () => {
    const voices = catalogFromRegistry().flatMap((m) => m.voices);
    const withSample = voices.filter((v) => v.sample);
    expect(withSample.length).toBeGreaterThan(100);
    for (const v of withSample)
      expect(v.sample, v.id).toMatch(/^\/models\/samples\/[^/]+\/.+\.mp3$/);
  });
});
