import { describe, expect, it } from "vitest";
import {
  errorText,
  eta,
  liveText,
  speakLabel,
  statusText,
} from "../../src/islands/tool/format";

import { makeRig } from "../helpers/tool";

const base = () => ({ ...makeRig().controller.state });

describe("tool text", () => {
  it("the Speak label never mentions a download or a size", () => {
    expect(speakLabel({ ...base(), cached: false })).toBe("Speak");
    expect(speakLabel({ ...base(), cached: true })).toBe("Speak");
    expect(speakLabel({ ...base(), cached: true, phase: "done" })).toBe(
      "Speak again",
    );
    expect(speakLabel({ ...base(), cached: false, phase: "done" })).toBe(
      "Speak again",
    );
  });
  it("status lines", () => {
    expect(
      statusText({
        ...base(),
        phase: "downloading",
        loadedBytes: 41_000_000,
        totalBytes: 82_000_000,
      }),
    ).toBe("Getting the voice ready for the first time…");
    const stored = { ...base(), cached: true };
    expect(statusText({ ...stored, phase: "preparing" })).toBe(
      "Loading the voice from this device, nothing is downloaded…",
    );
    expect(statusText({ ...stored, phase: "starting" })).toBe(
      "Making the first words…",
    );
    // Not stored yet: files may still be arriving, so neither line would be true.
    for (const phase of ["preparing", "starting"] as const)
      expect(statusText({ ...base(), cached: false, phase })).toBe(
        "Getting the voice ready for the first time…",
      );
    expect(
      statusText({
        ...base(),
        phase: "done",
        stats: { audioSeconds: 12.4, generationSeconds: 2.1, device: "webgpu" },
      }),
    ).toBe("Generated 12.4 s of audio in 2.1 s (WebGPU)");
    expect(statusText({ ...base(), phase: "idle" })).toBe("");
  });
  it("screen-reader text moves in 10% steps", () => {
    expect(
      liveText({
        ...base(),
        phase: "downloading",
        loadedBytes: 49,
        totalBytes: 100,
      }),
    ).toBe("Getting the voice ready, 40%");
    expect(
      liveText({
        ...base(),
        phase: "downloading",
        loadedBytes: 50,
        totalBytes: 100,
      }),
    ).toBe("Getting the voice ready, 50%");
    expect(
      liveText({ ...base(), phase: "playing", chunkIndex: 2, chunkTotal: 5 }),
    ).toBe("Playing");
  });
  it("ETA wording", () => {
    expect(eta(null)).toBe("");
    expect(eta(2)).toBe("a few seconds left");
    expect(eta(42)).toBe("about 40 s left");
    expect(eta(200)).toBe("about 4 min left");
  });
  it("every error kind has a title, a body and at least one action", () => {
    for (const kind of [
      "oom",
      "download",
      "unsupported",
      "offline",
      "unknown",
    ] as const) {
      const t = errorText({ kind, code: "X" });
      expect(t.title && t.body).toBeTruthy();
      expect(t.actions.length).toBeGreaterThan(0);
    }
    expect(errorText({ kind: "oom", code: "X" }).actions).toContain("space");
  });
});
