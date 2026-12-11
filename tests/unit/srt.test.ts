import { describe, expect, it } from "vitest";
import { layout, srtTime, toSrt } from "../../src/core/srt";

describe("srt", () => {
  it("formats time as HH:MM:SS,mmm", () => {
    expect(srtTime(0)).toBe("00:00:00,000");
    expect(srtTime(61.5)).toBe("00:01:01,500");
    expect(srtTime(3723.007)).toBe("01:02:03,007");
  });
  it("lays lines out one after another with their pauses", () => {
    expect(
      layout([
        { seconds: 2, pause: 0.5 },
        { seconds: 1, pause: 0 },
      ]),
    ).toEqual([
      { start: 0, end: 2 },
      { start: 2.5, end: 3.5 },
    ]);
  });
  it("writes numbered cues", () => {
    const s = toSrt([
      { text: "Hi", start: 0, end: 1.2 },
      { text: "There", start: 2, end: 3 },
    ]);
    expect(s).toBe(
      "1\n00:00:00,000 --> 00:00:01,200\nHi\n\n2\n00:00:02,000 --> 00:00:03,000\nThere\n",
    );
  });
});
