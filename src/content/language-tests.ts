// Build-time loader for the language tests (data/language-tests, docs/SITE-PLAN.md §3.5): what our
// recogniser heard when one voice per model read a language's own lines and ten everyday sentences.
import { shown } from "./data";

export interface TestLine {
  id: string;
  topic: string;
  text: string;
  /** English meaning. */
  gloss: string;
  /** Accepted spoken forms. */
  say: string[];
  /** The same sentence written so that more voices read it right. */
  fix?: string;
  /** The recogniser cannot tell the right reading from the wrong one: listen, no verdict. */
  ear?: boolean;
}
export interface Cell {
  /** null: the model stopped with an error on this text. */
  heard?: string | null;
  err?: number;
  ok?: boolean;
  fixHeard?: string | null;
  fixErr?: number;
  fixOk?: boolean;
}
export interface TestModel {
  model: string;
  voice: string;
  /** Mean share of words (or characters) heard differently on the everyday sentences. */
  everyday: number;
  right: number;
  judged: number;
  /** Lines read wrong as typed and right after the rewrite. */
  fixed: number;
  /** Seconds of work per second of speech. */
  rtf: number | null;
}
export interface Results {
  measured: string;
  asr: string;
  unit: "words" | "characters";
  human: { everyday: number; sentences: number };
  models: TestModel[];
  lines: { id: string; models: Record<string, Cell> }[];
}

const pick = <T>(files: Record<string, unknown>): Record<string, T> =>
  Object.fromEntries(
    Object.entries(files).map(([p, v]) => [p.split(".").at(-2)!, v as T]),
  );
const results = pick<Results>(
  import.meta.glob("../../data/language-tests/results.*.json", {
    eager: true,
    import: "default",
  }),
);
const lines = pick<{ lines: TestLine[] }>(
  import.meta.glob("../../data/language-tests/lines.*.json", {
    eager: true,
    import: "default",
  }),
);

export interface LanguageTests extends Omit<Results, "lines" | "models"> {
  code: string;
  /** Best reader first: lines read right, then everyday error. */
  models: (TestModel & { name: string; voiceName: string; slug?: string })[];
  lines: (TestLine & { cells: Record<string, Cell> })[];
}

export function languageTests(code: string): LanguageTests {
  const r = results[code];
  const src = lines[code]?.lines;
  if (!r || !src) throw new Error(`No language tests for ${code}`);
  const models = r.models
    .flatMap((m) => {
      const reg = shown.find((x) => x.id === m.model);
      if (!reg) return [];
      const v = reg.voices.find((x) => x.id === m.voice);
      return [
        {
          ...m,
          name: reg.name,
          voiceName: v?.name ?? m.voice,
          ...(reg.pageSlug ? { slug: reg.pageSlug } : {}),
        },
      ];
    })
    .sort((a, b) => b.right - a.right || a.everyday - b.everyday);
  return {
    ...r,
    code,
    models,
    lines: src.map((l) => ({
      ...l,
      cells: r.lines.find((x) => x.id === l.id)?.models ?? {},
    })),
  };
}
export const testedLanguages = Object.keys(results);

/** "4 in 100", the way the pages say an error rate. */
export const per100 = (x: number): string =>
  x > 0 && x < 0.005 ? "fewer than 1 in 100" : `${Math.round(x * 100)} in 100`;
