// Pairwise ratings for the arena (docs/SITE-PLAN.md §3.6): Bradley-Terry strengths fitted from
// head-to-head win counts, with 95% intervals from a parametric bootstrap. Pure functions, no I/O.

export interface PairCount {
  a: string;
  b: string;
  /** Votes for this pair (both orders folded together). */
  n: number;
  /** Votes won by `a`. */
  aWins: number;
}

export interface Rating {
  model: string;
  /** Elo-style scale: 1000 is average, 400 points is ten times the odds. */
  rating: number;
  low: number;
  high: number;
  /** Votes involving this model. */
  n: number;
}

const LOG_TO_ELO = 400 / Math.LN10;

/** Hunter's minorisation-maximisation for Bradley-Terry; returns log-strength, mean zero. */
export function fitStrengths(
  pairs: PairCount[],
  iterations = 300,
): Map<string, number> {
  const models = [...new Set(pairs.flatMap((p) => [p.a, p.b]))].sort();
  const idx = new Map(models.map((m, i) => [m, i]));
  const k = models.length;
  // Half a win per pair keeps undefeated models finite.
  const wins = new Array<number>(k).fill(0);
  const games: Map<number, number>[] = models.map(
    () => new Map<number, number>(),
  );
  for (const p of pairs) {
    if (p.n <= 0 || p.a === p.b) continue;
    const a = idx.get(p.a)!;
    const b = idx.get(p.b)!;
    const aw = Math.min(Math.max(p.aWins, 0), p.n);
    wins[a]! += aw + 0.25;
    wins[b]! += p.n - aw + 0.25;
    games[a]!.set(b, (games[a]!.get(b) ?? 0) + p.n);
    games[b]!.set(a, (games[b]!.get(a) ?? 0) + p.n);
  }
  let s = new Array<number>(k).fill(1);
  for (let it = 0; it < iterations; it++) {
    const next = s.map((si, i) => {
      let d = 0;
      for (const [j, n] of games[i]!) d += n / (si + s[j]!);
      return d > 0 ? wins[i]! / d : si;
    });
    const gm = Math.exp(next.reduce((t, x) => t + Math.log(x), 0) / k);
    s = next.map((x) => x / gm);
  }
  return new Map(models.map((m, i) => [m, Math.log(s[i]!)]));
}

/** Deterministic PRNG (mulberry32) so the same votes always give the same interval. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function binomial(n: number, p: number, r: () => number): number {
  if (n > 200) {
    // Normal approximation for large pairs: fast and accurate enough for an interval.
    const sd = Math.sqrt(n * p * (1 - p));
    const u1 = Math.max(r(), 1e-12);
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * r());
    return Math.min(n, Math.max(0, Math.round(n * p + sd * z)));
  }
  let x = 0;
  for (let i = 0; i < n; i++) if (r() < p) x++;
  return x;
}

/** Ratings with 95% intervals (bootstrap over the pairs' win counts). */
export function ratings(
  pairs: PairCount[],
  resamples = 300,
  seed = 20261211,
): Rating[] {
  const point = fitStrengths(pairs);
  const models = [...point.keys()].sort();
  const centre =
    models.reduce((t, m) => t + point.get(m)!, 0) / Math.max(1, models.length);
  const games = new Map<string, number>(models.map((m) => [m, 0]));
  for (const p of pairs) {
    games.set(p.a, (games.get(p.a) ?? 0) + p.n);
    games.set(p.b, (games.get(p.b) ?? 0) + p.n);
  }
  const r = rng(seed);
  const draws = new Map<string, number[]>(models.map((m) => [m, []]));
  for (let b = 0; b < resamples; b++) {
    const resampled = pairs.map((p) => {
      const q = p.n > 0 ? p.aWins / p.n : 0.5;
      const aWins = binomial(p.n, q, r);
      return { ...p, aWins };
    });
    const s = fitStrengths(resampled, 120);
    for (const m of models) draws.get(m)!.push(s.get(m)! - centre);
  }
  const pct = (xs: number[], q: number) => {
    const sorted = [...xs].sort((x, y) => x - y);
    return (
      sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0
    );
  };
  return models
    .map((m) => {
      const x = point.get(m)! - centre;
      const d = draws.get(m)!;
      return {
        model: m,
        rating: Math.round(1000 + x * LOG_TO_ELO),
        low: Math.round(1000 + pct(d, 0.025) * LOG_TO_ELO),
        high: Math.round(1000 + pct(d, 0.975) * LOG_TO_ELO),
        n: games.get(m) ?? 0,
      };
    })
    .sort((x, y) => y.rating - x.rating);
}

/** Which models may be published: each needs `min` votes in the language (rows below show "n/min"). */
export function publishable(rows: Rating[], min: number): Rating[] {
  return rows.filter((r) => r.n >= min);
}
