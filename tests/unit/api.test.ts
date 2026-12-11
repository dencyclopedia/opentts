import { beforeEach, describe, expect, it } from "vitest";
import {
  handleApi,
  parseReport,
  parseVote,
  resetLimits,
  voteStats,
  MIN_VOTES_PER_CELL,
} from "../../worker/api";
import { makeD1 } from "../helpers/d1";
import registry from "../../registry/models.json";

const models = registry.models as { id: string; voices: { id: string }[] }[];
const [m1, m2] = [models[0]!, models[1]!];
const vote = (over: Record<string, unknown> = {}) => ({
  pairId: "pair-1",
  sentenceId: "s-en-01",
  language: "en",
  winner: "a",
  modelA: m1.id,
  modelB: m2.id,
  voiceA: m1.voices[0]!.id,
  voiceB: m2.voices[0]!.id,
  context: "arena-quick",
  textLenBucket: null,
  session: "sessionsessionsession1",
  turnstileToken: "token-token-token",
  ...over,
});
const report = (over: Record<string, unknown> = {}) => ({
  model: m1.id,
  revision: "0a1604157a6c",
  backend: "wasm",
  selfcheckPassed: true,
  timeToFirstAudioMs: 1200,
  realTimeFactor: 0.47,
  browserFamily: "Chrome",
  osFamily: "Linux",
  deviceClass: "desktop",
  ...over,
});
const post = (
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
) =>
  new Request(`https://opentts.test${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
const okFetch = (async () =>
  new Response(JSON.stringify({ success: true }))) as typeof fetch;
const noFetch = (async () =>
  new Response(JSON.stringify({ success: false }))) as typeof fetch;

let ctx: ReturnType<typeof makeD1>;
const env = () => ({ DB: ctx.db, TURNSTILE_SECRET: "secret" });
beforeEach(() => {
  ctx = makeD1();
  resetLimits();
});

describe("validation", () => {
  it("accepts a good vote and rejects unknown fields, models and voices", () => {
    expect(typeof parseVote(vote())).toBe("object");
    expect(parseVote({ ...vote(), text: "hello" })).toBe("unknown_field");
    expect(parseVote(vote({ modelA: "nope" }))).toBe("invalid_modelA");
    expect(parseVote(vote({ voiceA: "nope" }))).toBe("invalid_voiceA");
    expect(parseVote(vote({ winner: "c" }))).toBe("invalid_winner");
    expect(parseVote(vote({ session: "x" }))).toBe("invalid_session");
  });
  it("ties sentence ids and length buckets to the context", () => {
    expect(parseVote(vote({ context: "match-own" }))).toBe(
      "invalid_sentenceId",
    );
    expect(parseVote(vote({ context: "match-own", sentenceId: null }))).toBe(
      "invalid_textLenBucket",
    );
    expect(
      typeof parseVote(
        vote({ context: "match-own", sentenceId: null, textLenBucket: "m" }),
      ),
    ).toBe("object");
    expect(parseVote(vote({ textLenBucket: "m" }))).toBe(
      "invalid_textLenBucket",
    );
  });
  it("validates reports", () => {
    expect(typeof parseReport(report())).toBe("object");
    expect(parseReport(report({ realTimeFactor: -1 }))).toBe(
      "invalid_realTimeFactor",
    );
    expect(parseReport(report({ backend: "gpu" }))).toBe("invalid_backend");
    expect(parseReport({ ...report(), text: "hi" })).toBe("invalid_fields");
    expect(parseReport(report({ browserFamily: "<script>" }))).toBe(
      "invalid_browserFamily",
    );
  });
});

describe("POST /api/vote", () => {
  it("stores a vote with only the allowed columns", async () => {
    const res = await handleApi(post("/api/vote", vote()), env(), {
      fetcher: okFetch,
    });
    expect(res!.status).toBe(201);
    const cols = Object.keys(
      ctx.raw.prepare("SELECT * FROM votes").get()!,
    ).sort();
    expect(cols).toEqual(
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
  });
  it("rejects a missing or failed Turnstile token and a missing secret", async () => {
    expect(
      (await handleApi(
        post("/api/vote", vote({ turnstileToken: undefined })),
        env(),
        { fetcher: okFetch },
      ))!.status,
    ).toBe(403);
    expect(
      (await handleApi(post("/api/vote", vote()), env(), { fetcher: noFetch }))!
        .status,
    ).toBe(403);
    expect(
      (await handleApi(
        post("/api/vote", vote()),
        { DB: ctx.db },
        { fetcher: okFetch },
      ))!.status,
    ).toBe(403);
    expect(ctx.raw.prepare("SELECT COUNT(*) c FROM votes").get()).toEqual({
      c: 0,
    });
  });
  it("allows one vote per pair per session", async () => {
    await handleApi(post("/api/vote", vote()), env(), { fetcher: okFetch });
    expect(
      (await handleApi(post("/api/vote", vote()), env(), { fetcher: okFetch }))!
        .status,
    ).toBe(409);
    expect(
      (await handleApi(post("/api/vote", vote({ pairId: "pair-2" })), env(), {
        fetcher: okFetch,
      }))!.status,
    ).toBe(201);
  });
  it("rejects invalid input, other origins, wrong methods and big bodies", async () => {
    expect(
      (await handleApi(post("/api/vote", vote({ winner: "x" })), env(), {
        fetcher: okFetch,
      }))!.status,
    ).toBe(400);
    expect(
      (await handleApi(
        post("/api/vote", vote(), { origin: "https://evil.test" }),
        env(),
        { fetcher: okFetch },
      ))!.status,
    ).toBe(403);
    expect(
      (await handleApi(new Request("https://opentts.test/api/vote"), env()))!
        .status,
    ).toBe(405);
    expect(
      (await handleApi(post("/api/vote", { pad: "x".repeat(5000) }), env()))!
        .status,
    ).toBe(400);
  });
  it("rate-limits per address", async () => {
    let last = 0;
    for (let i = 0; i < 12; i++)
      last = (await handleApi(
        post("/api/run-report", report(), { "cf-connecting-ip": "1.2.3.4" }),
        env(),
      ))!.status;
    expect(last).toBe(429);
  });
  it("sends no CORS headers", async () => {
    const res = await handleApi(post("/api/vote", vote()), env(), {
      fetcher: okFetch,
    });
    expect(res!.headers.get("access-control-allow-origin")).toBeNull();
  });
});

describe("POST /api/run-report", () => {
  it("stores only the allowed columns", async () => {
    expect(
      (await handleApi(post("/api/run-report", report()), env()))!.status,
    ).toBe(201);
    const cols = Object.keys(
      ctx.raw.prepare("SELECT * FROM run_reports").get()!,
    ).sort();
    expect(cols).toEqual(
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
    expect(
      (await handleApi(post("/api/run-report", report({ text: "hi" })), env()))!
        .status,
    ).toBe(400);
  });
});

describe("stats", () => {
  it("withholds a cell below the minimum and drops always-A sessions", async () => {
    const ins = ctx.raw.prepare(
      "INSERT INTO votes (day,pair_id,sentence_id,language,winner,model_a,model_b,voice_a,voice_b,context,session) VALUES ('2026-12-11',?,'s','en',?,?,?,'v1','v2','arena-quick',?)",
    );
    for (let i = 0; i < 12; i++)
      ins.run(`p${i}`, "a", m1.id, m2.id, "bot-session-always-a");
    for (let i = 0; i < MIN_VOTES_PER_CELL - 1; i++)
      ins.run(
        `q${i}`,
        i % 2 ? "a" : "b",
        m1.id,
        m2.id,
        `human-session-${i}-aaaaaaaa`,
      );
    let s = await voteStats(ctx.db);
    expect(s.cells).toHaveLength(1);
    expect(s.cells[0]).toMatchObject({
      n: MIN_VOTES_PER_CELL - 1,
      published: false,
    });
    ins.run("last", "a", m1.id, m2.id, "human-session-last-aaaaaaaa");
    s = await voteStats(ctx.db);
    expect(s.cells[0]).toMatchObject({
      n: MIN_VOTES_PER_CELL,
      published: true,
    });
    const res = await handleApi(
      new Request("https://opentts.test/api/stats/votes"),
      env(),
    );
    expect(res!.headers.get("cache-control")).toContain("max-age");
  });
  it("returns device aggregates", async () => {
    await handleApi(post("/api/run-report", report()), env());
    const res = await handleApi(
      new Request("https://opentts.test/api/stats/devices"),
      env(),
    );
    const body = (await res!.json()) as {
      cells: { n: number; published: boolean }[];
    };
    expect(body.cells[0]).toMatchObject({ n: 1, published: false });
  });
});
