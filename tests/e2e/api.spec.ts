// Votes and run reports against the real Worker with a local D1 (wrangler dev --local).
// Skipped unless API_BASE is set; scripts/e2e-api.sh starts the Worker and sets it.
import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import registry from "../../registry/models.json" with { type: "json" };

const base = process.env["API_BASE"];
test.skip(!base, "API_BASE not set (run scripts/e2e-api.sh)");

const models = registry.models as { id: string; voices: { id: string }[] }[];
const [m1, m2] = [models[0]!, models[1]!];
const vote = (over: Record<string, unknown> = {}) => ({
  pairId: `pair-${Math.random().toString(36).slice(2)}`,
  sentenceId: "s-en-01",
  language: "en",
  winner: "b",
  modelA: m1.id,
  modelB: m2.id,
  voiceA: m1.voices[0]!.id,
  voiceB: m2.voices[0]!.id,
  context: "arena-quick",
  textLenBucket: null,
  session: "e2esessione2esession1",
  turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
  ...over,
});
const sql = (q: string) =>
  JSON.parse(
    execFileSync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "d1",
        "execute",
        "opentts-db",
        "--local",
        "--json",
        "--command",
        q,
      ],
      { encoding: "utf8" },
    ),
  )[0].results as Record<string, unknown>[];

test("casts a vote and a report; rows hold only the allowed fields", async ({
  request,
}) => {
  const v = vote();
  expect((await request.post(`${base}/api/vote`, { data: v })).status()).toBe(
    201,
  );
  expect((await request.post(`${base}/api/vote`, { data: v })).status()).toBe(
    409,
  );
  const rep = await request.post(`${base}/api/run-report`, {
    data: {
      model: m1.id,
      revision: "0a1604157a6c",
      backend: "wasm",
      selfcheckPassed: true,
      timeToFirstAudioMs: 900,
      realTimeFactor: 0.5,
      browserFamily: "Chrome",
      osFamily: "Linux",
      deviceClass: "desktop",
    },
  });
  expect(rep.status()).toBe(201);
  const row = sql(`SELECT * FROM votes WHERE pair_id = '${v.pairId}'`)[0]!;
  expect(Object.keys(row).sort()).toEqual(
    [
      "context",
      "day",
      "id",
      "language",
      "model_a",
      "model_b",
      "pair_id",
      "sentence_id",
      "session",
      "text_len_bucket",
      "voice_a",
      "voice_b",
      "winner",
    ].sort(),
  );
  expect(
    Object.keys(sql("SELECT * FROM run_reports LIMIT 1")[0]!).sort(),
  ).toEqual(
    [
      "backend",
      "browser_family",
      "day",
      "device_class",
      "id",
      "model",
      "os_family",
      "real_time_factor",
      "revision",
      "selfcheck_passed",
      "time_to_first_audio_ms",
    ].sort(),
  );
  const stats = await (await request.get(`${base}/api/stats/votes`)).json();
  expect(stats.cells[0]).toMatchObject({ published: false });
});

test("rejects invalid input, a missing Turnstile token and other origins", async ({
  request,
}) => {
  expect(
    (
      await request.post(`${base}/api/vote`, { data: vote({ winner: "z" }) })
    ).status(),
  ).toBe(400);
  const noToken: Record<string, unknown> = vote();
  delete noToken["turnstileToken"];
  expect(
    (await request.post(`${base}/api/vote`, { data: noToken })).status(),
  ).toBe(403);
  expect(
    (
      await request.post(`${base}/api/vote`, {
        data: vote(),
        headers: { origin: "https://evil.test" },
      })
    ).status(),
  ).toBe(403);
});

test("product events add to a daily counter and expose only counts", async ({
  request,
}) => {
  const ev = {
    name: "audio_generated",
    model: m1.id,
    voice: m1.voices[0]!.id,
    detail: "m",
  };
  const before = sql(
    "SELECT COALESCE(SUM(n),0) AS n FROM events WHERE name='audio_generated'",
  )[0]!["n"] as number;
  expect((await request.post(`${base}/api/event`, { data: ev })).status()).toBe(
    202,
  );
  expect((await request.post(`${base}/api/event`, { data: ev })).status()).toBe(
    202,
  );
  expect(
    sql(
      "SELECT COALESCE(SUM(n),0) AS n FROM events WHERE name='audio_generated'",
    )[0]!["n"],
  ).toBe(before + 2);
  expect(
    (
      await request.post(`${base}/api/event`, {
        data: { ...ev, detail: "some typed text" },
      })
    ).status(),
  ).toBe(400);
  const stats = await (await request.get(`${base}/api/stats/events`)).json();
  expect(stats.events[0]).toEqual({
    day: expect.any(String),
    name: expect.any(String),
    n: expect.any(Number),
  });
});

test("Worker responses carry the security headers; the API cannot be framed or sniffed", async ({
  request,
}) => {
  const res = await request.get(`${base}/api/stats/events`);
  const h = res.headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["permissions-policy"]).toContain("microphone=()");
  expect(h["content-security-policy"]).toContain("default-src 'none'");
  // Model files are bytes loaded by the engine; a response CSP would bind the engine's own workers.
  const model = await request.get(`${base}/models/nothing-here.bin`);
  expect(model.headers()["x-content-type-options"]).toBe("nosniff");
  expect(model.headers()["content-security-policy"]).toBeUndefined();
});

test("the Worker serves the static site: pages, 404 status, headers, noindex off production", async ({
  request,
}) => {
  const home = await request.get(`${base}/`);
  expect(home.status()).toBe(200);
  expect(await home.text()).toContain("content-security-policy");
  expect(home.headers()["x-robots-tag"]).toBe("noindex, nofollow"); // localhost is not production
  expect(home.headers()["x-frame-options"]).toBe("DENY");
  expect(home.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  const arena = await request.get(`${base}/arena/`);
  expect(arena.status()).toBe(200);
  const missing = await request.get(`${base}/no-such-page/`);
  expect(missing.status()).toBe(404);
  const robots = await request.get(`${base}/robots.txt`);
  expect(robots.status()).toBe(200);
  const model = await request.get(`${base}/models/kokoro/`);
  expect(model.status()).toBe(200);
  expect(await model.text()).toContain("<h1");
});
