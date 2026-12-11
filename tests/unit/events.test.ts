import { beforeEach, describe, expect, it } from "vitest";
import {
  eventStats,
  handleApi,
  parseEvent,
  resetLimits,
} from "../../worker/api";
import { lengthBucket, optedOut } from "../../src/core/events";
import { BEACON_SRC, beaconAttrs } from "../../src/seo/analytics";
import { makeD1 } from "../helpers/d1";
import registry from "../../registry/models.json";

const m = (registry.models as { id: string; voices: { id: string }[] }[])[0]!;
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://opentts.test/api/event", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
let ctx: ReturnType<typeof makeD1>;
beforeEach(() => {
  ctx = makeD1();
  resetLimits();
});

describe("product events", () => {
  it("accepts only fixed names and labels from the registry", () => {
    expect(parseEvent({ name: "model_loaded", model: m.id })).toMatchObject({
      name: "model_loaded",
    });
    expect(
      parseEvent({
        name: "audio_generated",
        model: m.id,
        voice: m.voices[0]!.id,
        detail: "m",
      }),
    ).toMatchObject({ detail: "m" });
    expect(parseEvent({ name: "download", detail: "mp3" })).toMatchObject({
      detail: "mp3",
    });
    expect(parseEvent({ name: "download", detail: "flac" })).toBe(
      "invalid_detail",
    );
    expect(parseEvent({ name: "text", model: m.id })).toBe("invalid_name");
    expect(parseEvent({ name: "model_loaded", model: "nope" })).toBe(
      "invalid_model",
    );
    expect(
      parseEvent({
        name: "audio_generated",
        model: m.id,
        voice: "nope",
        detail: "m",
      }),
    ).toBe("invalid_voice");
    // Free text has no field to go in.
    expect(parseEvent({ name: "download", detail: "mp3", text: "hello" })).toBe(
      "unknown_field",
    );
    expect(
      parseEvent({
        name: "audio_generated",
        model: m.id,
        voice: m.voices[0]!.id,
        detail: "this is typed text",
      }),
    ).toBe("invalid_detail");
  });
  it("counts per day, stores nothing else, and refuses other origins", async () => {
    const e = { DB: ctx.db };
    const ev = {
      name: "audio_generated",
      model: m.id,
      voice: m.voices[0]!.id,
      detail: "s",
    };
    expect((await handleApi(post(ev), e))!.status).toBe(202);
    expect((await handleApi(post(ev), e))!.status).toBe(202);
    const stats = await eventStats(ctx.db);
    expect(stats.events).toEqual([
      { day: expect.any(String), name: "audio_generated", n: 2 },
    ]);
    const cols = (
      ctx.raw.prepare("PRAGMA table_info(events)").all() as { name: string }[]
    ).map((c) => c.name);
    expect(cols).toEqual(["day", "name", "model", "voice", "detail", "n"]);
    expect(
      (await handleApi(post(ev, { origin: "https://evil.test" }), e))!.status,
    ).toBe(403);
  });
});

describe("client rules", () => {
  it("buckets text length and respects Do Not Track and Global Privacy Control", () => {
    expect([0, 100, 101, 500, 2000, 5000, 5001].map(lengthBucket)).toEqual(
      ["xs", "xs", "s", "s", "m", "m", "xl"].map((x, i) => (i === 5 ? "l" : x)),
    );
    expect(optedOut({ doNotTrack: "1" })).toBe(true);
    expect(optedOut({ globalPrivacyControl: true })).toBe(true);
    expect(optedOut({ doNotTrack: "0" })).toBe(false);
  });
  it("renders the Cloudflare beacon only for a real token", () => {
    expect(beaconAttrs(undefined)).toBeNull();
    expect(beaconAttrs("not a token")).toBeNull();
    const t = "0123456789abcdef0123456789abcdef";
    expect(beaconAttrs(t)).toEqual({
      src: BEACON_SRC,
      "data-cf-beacon": JSON.stringify({ token: t }),
    });
  });
});
