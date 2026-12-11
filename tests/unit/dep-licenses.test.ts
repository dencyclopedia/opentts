import { describe, expect, it } from "vitest";
import { compatible } from "../../scripts/dep-licenses.ts";

describe("GPL-3.0 licence compatibility", () => {
  it("accepts permissive, weak-copyleft and GPL licences", () => {
    for (const l of [
      "MIT",
      "Apache-2.0",
      "MPL-2.0",
      "LGPL-3.0-or-later",
      "BSD-3-Clause",
      "GPL-3.0-or-later",
      "BlueOak-1.0.0",
    ])
      expect(compatible(l), l).toBe(true);
  });
  it("rejects non-commercial, proprietary and unknown licences", () => {
    for (const l of [
      "CC-BY-NC-4.0",
      "UNLICENSED",
      "SEE LICENSE IN LICENSE.txt",
      "Unknown",
      "GPL-2.0-only",
      "SSPL-1.0",
    ])
      expect(compatible(l), l).toBe(false);
  });
  it("reads OR and AND expressions", () => {
    expect(compatible("(MIT OR CC0-1.0)")).toBe(true);
    expect(compatible("MIT OR CC-BY-NC-4.0")).toBe(true);
    expect(compatible("MIT AND CC-BY-NC-4.0")).toBe(false);
    expect(compatible("(MIT AND (ISC OR Apache-2.0))")).toBe(true);
  });
});
