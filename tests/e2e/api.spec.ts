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
