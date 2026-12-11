// A D1-shaped wrapper over node:sqlite so the worker's SQL runs against the real schema.sql.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function makeD1(): { db: D1Database; raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  raw.exec(readFileSync("schema.sql", "utf8"));
  const prep = (sql: string, values: unknown[] = []): D1PreparedStatement => ({
    bind: (...v) => prep(sql, v),
    run: async () => {
      const r = raw.prepare(sql).run(...(values as never[]));
      return {
        results: [],
        success: true,
        meta: { changes: Number(r.changes) },
      };
    },
    all: async <T>() => ({
      results: raw.prepare(sql).all(...(values as never[])) as T[],
      success: true,
      meta: {},
    }),
    first: async <T>() =>
      (raw.prepare(sql).get(...(values as never[])) as T) ?? null,
  });
  return { db: { prepare: (s) => prep(s) }, raw };
}
