// Votes and opt-in run reports (PLAN.md 5.7). Hand-written validation: every field is checked
// against a fixed list or range, nothing free-form is stored, and unknown fields are rejected.
import registry from "../registry/models.json";

export interface ApiEnv {
  DB: D1Database;
  /** Turnstile secret key. Without it votes are refused (fail closed). */
  TURNSTILE_SECRET?: string;
}

export const MIN_VOTES_PER_CELL = 200;
export const MIN_RUNS_PER_CELL = 50;

const MODELS = new Map(
  (
    registry.models as {
      id: string;
      weights: unknown[];
      voices: { id: string }[];
      source: { revision: string | null };
    }[]
  ).map((m) => [m.id, m]),
);
const LANG = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;
const ID = /^[A-Za-z0-9._:-]{1,80}$/;
const CONTEXTS = ["arena-quick", "arena-own", "match-recorded", "match-own"];
const BUCKETS = ["xs", "s", "m", "l", "xl"];
const BACKENDS = ["webgpu", "wasm"];
const DEVICES = ["phone", "tablet", "laptop", "desktop", "unknown"];
const FAMILY = /^[A-Za-z0-9 ._-]{1,24}$/;

const json = (
  body: unknown,
  status = 200,
  extra: Record<string, string> = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...extra },
  });
const bad = (error: string, status = 400) => json({ error }, status);

type Obj = Record<string, unknown>;
const exact = (o: Obj, keys: string[]) =>
  Object.keys(o).every((k) => keys.includes(k)) && keys.every((k) => k in o);
const str = (v: unknown, re: RegExp): v is string =>
  typeof v === "string" && re.test(v);

const today = () => new Date().toISOString().slice(0, 10);

/** In-memory limiter: counts per key in a sliding window. Keys are never stored or logged. */
const hits = new Map<string, number[]>();
export function limited(
  key: string,
  max: number,
  windowMs: number,
  now = Date.now(),
): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000)
    for (const k of hits.keys()) {
      hits.delete(k);
      if (hits.size < 2500) break;
    }
  return false;
}
export const resetLimits = () => hits.clear();

export const EVENT_NAMES = [
  "model_loaded",
  "audio_generated",
  "download",
  "vote",
];
const FORMATS = ["mp3", "wav"];

export interface EventInput {
  name: string;
  model: string;
  voice: string;
  /** Text-length bucket for audio_generated, export format for download, empty otherwise. */
  detail: string;
}

/** Product event: a fixed name plus labels from fixed lists. Anything else is rejected. */
export function parseEvent(o: unknown): EventInput | string {
  if (typeof o !== "object" || o === null || Array.isArray(o))
    return "invalid_body";
  const b = o as Obj;
  const keys = ["name", "model", "voice", "detail"];
  if (!Object.keys(b).every((k) => keys.includes(k))) return "unknown_field";
  const name = b["name"];
  if (typeof name !== "string" || !EVENT_NAMES.includes(name))
    return "invalid_name";
  const model = b["model"] ?? "";
  const voice = b["voice"] ?? "";
  const detail = b["detail"] ?? "";
  if (
    typeof model !== "string" ||
    typeof voice !== "string" ||
    typeof detail !== "string"
  )
    return "invalid_field";
  if (model !== "" && !MODELS.has(model)) return "invalid_model";
  if (
    voice !== "" &&
    (model === "" || !MODELS.get(model)!.voices.some((x) => x.id === voice))
  )
    return "invalid_voice";
  if (name === "audio_generated") {
    if (model === "" || voice === "") return "invalid_model";
    if (!BUCKETS.includes(detail)) return "invalid_detail";
  } else if (name === "download") {
    if (!FORMATS.includes(detail)) return "invalid_detail";
  } else if (detail !== "") return "invalid_detail";
  return { name, model, voice, detail };
}

export interface VoteInput {
  pairId: string;
  sentenceId: string | null;
  language: string;
  winner: "a" | "b";
  modelA: string;
  modelB: string;
  voiceA: string;
  voiceB: string;
  context: string;
  textLenBucket: string | null;
  session: string;
}

export function parseVote(o: unknown): VoteInput | string {
  if (typeof o !== "object" || o === null || Array.isArray(o))
    return "invalid_body";
  const b = o as Obj;
  const keys = [
    "pairId",
    "sentenceId",
    "language",
    "winner",
    "modelA",
    "modelB",
    "voiceA",
    "voiceB",
    "context",
    "textLenBucket",
    "session",
    "turnstileToken",
  ];
  if (!Object.keys(b).every((k) => keys.includes(k))) return "unknown_field";
  if (!str(b["pairId"], ID)) return "invalid_pairId";
  if (b["sentenceId"] != null && !str(b["sentenceId"], ID))
    return "invalid_sentenceId";
  if (!str(b["language"], LANG)) return "invalid_language";
  if (b["winner"] !== "a" && b["winner"] !== "b") return "invalid_winner";
  if (typeof b["modelA"] !== "string" || !MODELS.has(b["modelA"]))
    return "invalid_modelA";
  if (typeof b["modelB"] !== "string" || !MODELS.has(b["modelB"]))
    return "invalid_modelB";
  const voiceOk = (m: string, v: unknown) =>
    typeof v === "string" && MODELS.get(m)!.voices.some((x) => x.id === v);
  if (!voiceOk(b["modelA"], b["voiceA"])) return "invalid_voiceA";
  if (!voiceOk(b["modelB"], b["voiceB"])) return "invalid_voiceB";
  if (b["modelA"] === b["modelB"] && b["voiceA"] === b["voiceB"])
    return "same_voice";
  if (typeof b["context"] !== "string" || !CONTEXTS.includes(b["context"]))
    return "invalid_context";
  const own = b["context"] === "arena-own" || b["context"] === "match-own";
  if (own) {
    if (b["sentenceId"] != null) return "invalid_sentenceId";
    if (
      typeof b["textLenBucket"] !== "string" ||
      !BUCKETS.includes(b["textLenBucket"])
    )
      return "invalid_textLenBucket";
  } else {
    if (b["sentenceId"] == null) return "invalid_sentenceId";
    if (b["textLenBucket"] != null) return "invalid_textLenBucket";
  }
  if (!str(b["session"], TOKEN)) return "invalid_session";
  return {
    pairId: b["pairId"],
    sentenceId: (b["sentenceId"] as string | null) ?? null,
    language: b["language"],
    winner: b["winner"],
    modelA: b["modelA"],
    modelB: b["modelB"],
    voiceA: b["voiceA"] as string,
    voiceB: b["voiceB"] as string,
    context: b["context"],
    textLenBucket: (b["textLenBucket"] as string | null) ?? null,
    session: b["session"],
  };
}

export interface ReportInput {
  model: string;
  revision: string;
  backend: string;
  selfcheckPassed: boolean;
  timeToFirstAudioMs: number;
  realTimeFactor: number;
  browserFamily: string;
  osFamily: string;
  deviceClass: string;
}

export function parseReport(o: unknown): ReportInput | string {
  if (typeof o !== "object" || o === null || Array.isArray(o))
    return "invalid_body";
  const b = o as Obj;
  const keys = [
    "model",
    "revision",
    "backend",
    "selfcheckPassed",
    "timeToFirstAudioMs",
    "realTimeFactor",
    "browserFamily",
    "osFamily",
    "deviceClass",
  ];
  if (!exact(b, keys)) return "invalid_fields";
  if (typeof b["model"] !== "string" || !MODELS.has(b["model"]))
    return "invalid_model";
  if (!str(b["revision"], /^[0-9a-f]{7,40}$/)) return "invalid_revision";
  if (typeof b["backend"] !== "string" || !BACKENDS.includes(b["backend"]))
    return "invalid_backend";
  if (typeof b["selfcheckPassed"] !== "boolean")
    return "invalid_selfcheckPassed";
  const t = b["timeToFirstAudioMs"],
    r = b["realTimeFactor"];
  if (typeof t !== "number" || !Number.isFinite(t) || t < 0 || t > 600_000)
    return "invalid_timeToFirstAudioMs";
  if (typeof r !== "number" || !Number.isFinite(r) || r <= 0 || r > 1000)
    return "invalid_realTimeFactor";
  if (!str(b["browserFamily"], FAMILY)) return "invalid_browserFamily";
  if (!str(b["osFamily"], FAMILY)) return "invalid_osFamily";
  if (
    typeof b["deviceClass"] !== "string" ||
    !DEVICES.includes(b["deviceClass"])
  )
    return "invalid_deviceClass";
  return {
    model: b["model"],
    revision: b["revision"],
    backend: b["backend"],
    selfcheckPassed: b["selfcheckPassed"],
    timeToFirstAudioMs: Math.round(t),
    realTimeFactor: Math.round(r * 1000) / 1000,
    browserFamily: b["browserFamily"],
    osFamily: b["osFamily"],
    deviceClass: b["deviceClass"],
  };
}

export async function verifyTurnstile(
  token: unknown,
  secret: string | undefined,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  if (
    !secret ||
    typeof token !== "string" ||
    token.length < 10 ||
    token.length > 4096
  )
    return false;
  const form = new FormData();
  form.set("secret", secret);
  form.set("response", token); // the visitor's address is deliberately not forwarded
  try {
    const res = await fetcher(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: form },
    );
    return ((await res.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

async function readJson(req: Request): Promise<unknown | undefined> {
  const text = await req.text();
  if (text.length > 4096) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Same-origin only: a cross-origin Origin header is refused; no CORS headers are ever sent. */
function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return origin === null || origin === new URL(req.url).origin;
}

export async function handleApi(
  req: Request,
  env: ApiEnv,
  deps: { fetcher?: typeof fetch; now?: number } = {},
): Promise<Response | null> {
  const url = new URL(req.url);
  const p = url.pathname;
  const isWrite =
    p === "/api/vote" || p === "/api/run-report" || p === "/api/event";
  if (!isWrite && !p.startsWith("/api/stats/")) return null;
  if (!sameOrigin(req)) return bad("forbidden", 403);
  // The address is only a rate-limit key held in memory; it is not stored or logged.
  const ip = req.headers.get("cf-connecting-ip") ?? "local";

  if (isWrite) {
    if (req.method !== "POST") return bad("method_not_allowed", 405);
    if (!(req.headers.get("content-type") ?? "").startsWith("application/json"))
      return bad("unsupported_media_type", 415);
    if (
      limited(
        `${p}:${ip}`,
        p === "/api/event" ? 120 : p === "/api/vote" ? 30 : 10,
        60_000,
        deps.now,
      )
    )
      return bad("rate_limited", 429);
    const body = await readJson(req);
    if (body === undefined) return bad("invalid_json");

    if (p === "/api/event") {
      const e = parseEvent(body);
      if (typeof e === "string") return bad(e);
      try {
        await env.DB.prepare(
          "INSERT INTO events (day, name, model, voice, detail, n) VALUES (?,?,?,?,?,1) ON CONFLICT (day, name, model, voice, detail) DO UPDATE SET n = n + 1",
        )
          .bind(today(), e.name, e.model, e.voice, e.detail)
          .run();
      } catch {
        return bad("storage_failed", 500);
      }
      return json({ ok: true }, 202);
    }

    if (p === "/api/vote") {
      const v = parseVote(body);
      if (typeof v === "string") return bad(v);
      if (limited(`session:${v.session}`, 60, 3_600_000, deps.now))
        return bad("rate_limited", 429);
      const ok = await verifyTurnstile(
        (body as Obj)["turnstileToken"],
        env.TURNSTILE_SECRET,
        deps.fetcher,
      );
      if (!ok) return bad("turnstile_failed", 403);
      try {
        await env.DB.prepare(
          "INSERT INTO votes (day, pair_id, sentence_id, language, winner, model_a, model_b, voice_a, voice_b, context, text_len_bucket, session) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        )
          .bind(
            today(),
            v.pairId,
            v.sentenceId,
            v.language,
            v.winner,
            v.modelA,
            v.modelB,
            v.voiceA,
            v.voiceB,
            v.context,
            v.textLenBucket,
            v.session,
          )
          .run();
      } catch (e) {
        if (/UNIQUE/i.test(String(e))) return bad("already_voted", 409);
        throw e;
      }
      return json({ ok: true }, 201);
    }

    const r = parseReport(body);
    if (typeof r === "string") return bad(r);
    await env.DB.prepare(
      "INSERT INTO run_reports (day, model, revision, backend, selfcheck_passed, time_to_first_audio_ms, real_time_factor, browser_family, os_family, device_class) VALUES (?,?,?,?,?,?,?,?,?,?)",
    )
      .bind(
        today(),
        r.model,
        r.revision,
        r.backend,
        r.selfcheckPassed ? 1 : 0,
        r.timeToFirstAudioMs,
        r.realTimeFactor,
        r.browserFamily,
        r.osFamily,
        r.deviceClass,
      )
      .run();
    return json({ ok: true }, 201);
  }

  if (req.method !== "GET") return bad("method_not_allowed", 405);
  const cache = { "cache-control": "public, max-age=300" };
  if (p === "/api/stats/votes")
    return json(await voteStats(env.DB), 200, cache);
  if (p === "/api/stats/devices")
    return json(await deviceStats(env.DB), 200, cache);
  if (p === "/api/stats/events")
    return json(await eventStats(env.DB), 200, { "cache-control": "no-store" });
  return bad("not_found", 404);
}

/** Sessions that picked position A every time (at least 10 votes) are dropped as outliers. */
const CLEAN_VOTES =
  "FROM votes WHERE session NOT IN (SELECT session FROM votes GROUP BY session HAVING COUNT(*) >= 10 AND SUM(winner = 'a') = COUNT(*))";

export async function voteStats(db: D1Database) {
  const { results } = await db
    .prepare(
      `SELECT language, model_a, model_b, COUNT(*) AS n, SUM(winner = 'a') AS a_wins ${CLEAN_VOTES} GROUP BY language, model_a, model_b`,
    )
    .all<{
      language: string;
      model_a: string;
      model_b: string;
      n: number;
      a_wins: number;
    }>();
  // Fold (A,B) and (B,A) into one cell per language and model pair.
  const cells = new Map<
    string,
    { language: string; models: [string, string]; n: number; firstWins: number }
  >();
  for (const r of results) {
    const [x, y] = [r.model_a, r.model_b].sort() as [string, string];
    const key = `${r.language}|${x}|${y}`;
    const c = cells.get(key) ?? {
      language: r.language,
      models: [x, y],
      n: 0,
      firstWins: 0,
    };
    c.n += r.n;
    c.firstWins += r.model_a === x ? r.a_wins : r.n - r.a_wins;
    cells.set(key, c);
  }
  return {
    minVotes: MIN_VOTES_PER_CELL,
    cells: [...cells.values()].map((c) =>
      c.n >= MIN_VOTES_PER_CELL
        ? {
            language: c.language,
            models: c.models,
            n: c.n,
            published: true,
            firstWinRate: Math.round((c.firstWins / c.n) * 1000) / 1000,
          }
        : { language: c.language, models: c.models, n: c.n, published: false },
    ),
  };
}

export async function deviceStats(db: D1Database) {
  const { results } = await db
    .prepare(
      "SELECT model, backend, browser_family, os_family, device_class, COUNT(*) AS n, SUM(selfcheck_passed) AS ok, AVG(real_time_factor) AS rtf, AVG(time_to_first_audio_ms) AS ttfa FROM run_reports GROUP BY model, backend, browser_family, os_family, device_class",
    )
    .all<{
      model: string;
      backend: string;
      browser_family: string;
      os_family: string;
      device_class: string;
      n: number;
      ok: number;
      rtf: number;
      ttfa: number;
    }>();
  return {
    minRuns: MIN_RUNS_PER_CELL,
    cells: results.map((r) => {
      const base = {
        model: r.model,
        backend: r.backend,
        browserFamily: r.browser_family,
        osFamily: r.os_family,
        deviceClass: r.device_class,
        n: r.n,
      };
      return r.n >= MIN_RUNS_PER_CELL
        ? {
            ...base,
            published: true,
            selfcheckPassRate: Math.round((r.ok / r.n) * 1000) / 1000,
            meanRealTimeFactor: Math.round(r.rtf * 1000) / 1000,
            meanTimeToFirstAudioMs: Math.round(r.ttfa),
          }
        : { ...base, published: false };
    }),
  };
}

/** Counts per day and event, for checking in a preview that events arrive. */
export async function eventStats(db: D1Database) {
  const rows = await db
    .prepare(
      "SELECT day, name, SUM(n) AS n FROM events GROUP BY day, name ORDER BY day DESC, name LIMIT 200",
    )
    .all<{ day: string; name: string; n: number }>();
  return { events: rows.results ?? [] };
}
