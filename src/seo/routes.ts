// Every indexable route (docs/SEO.md §3, §8): one table feeds the sitemap, hreflang, JSON-LD,
// breadcrumbs and the OG image list, so they cannot disagree.
import {
  DEFAULT_LOCALE,
  LOCALES,
  SITE_NAME,
  type Locale,
} from "../site.config";
import { STRINGS } from "../i18n";
import { LANGUAGE_PAGES } from "../content/nav";
import { PAGES, languageMeta, modelMeta } from "../content/seo";
import { counts, shown } from "../content/data";
import { PDF_EN_PATH, PDF_PAGES, pdfAlternates } from "../content/pdf-pages";
import changelog from "../../data/changelog.json";

type RouteKind =
  "home" | "tool" | "model" | "language" | "voices" | "arena" | "data" | "info";

export interface Route {
  path: string;
  /** File name of the OG image (`/og/<slug>.png`). */
  slug: string;
  kind: RouteKind;
  locale: Locale;
  title: string;
  description: string;
  h1: string;
  /** Last real change of the content or its data, `YYYY-MM-DD`. */
  lastmod: string;
  /** Key figure drawn on the share image. */
  figure: { value: string; label: string };
}

/** Newest dated entry in `data/changelog.json`: the date the measured data last changed. */
export const DATA_DATE: string = [...changelog]
  .map((c) => c.date)
  .sort()
  .at(-1)!;
/** Last edit of the written pages: bump when their copy changes. */
const TERMS_DATE = "2026-12-14";
const ABOUT_DATE = "2026-12-23";
const PRIVACY_DATE = "2026-12-23";
/** Last edit of the task pages whose content does not follow the measured data. */
const TASK_DATE = "2026-12-14";

const slugOf = (path: string) =>
  path === "/" ? "home" : path.replace(/^\/|\/$/g, "").replaceAll("/", "-");

function make(
  path: string,
  kind: RouteKind,
  meta: { title: string; description: string; h1: string },
  figure: Route["figure"],
  lastmod: string,
  locale: Locale = DEFAULT_LOCALE,
): Route {
  return { path, slug: slugOf(path), kind, locale, ...meta, lastmod, figure };
}

export function indexableRoutes(): Route[] {
  const out: Route[] = [];
  const voices = { value: String(counts.n_voices), label: "voices" };
  out.push(make("/", "home", PAGES.home, voices, DATA_DATE));
  for (const l of LOCALES.filter((x) => x !== DEFAULT_LOCALE)) {
    const t = STRINGS[l];
    out.push(
      make(
        `/${l}/`,
        "home",
        {
          title: `${t.title} · ${SITE_NAME}`,
          description: t.description,
          h1: t.h1,
        },
        voices,
        DATA_DATE,
        l,
      ),
    );
  }
  for (const slug of new Set(
    shown.flatMap((m) => (m.pageSlug ? [m.pageSlug] : [])),
  )) {
    const n = shown
      .filter((m) => m.pageSlug === slug)
      .reduce((s, m) => s + (counts.perModel[m.id] ?? 0), 0);
    out.push(
      make(
        `/models/${slug}/`,
        "model",
        modelMeta(slug),
        { value: String(n), label: "voices" },
        DATA_DATE,
      ),
    );
  }
  out.push(make("/voices/", "voices", PAGES.voices, voices, DATA_DATE));
  for (const l of LANGUAGE_PAGES)
    out.push(
      make(
        l.href,
        "language",
        languageMeta(l.code),
        {
          value: String(counts.perLanguage[l.code] ?? 0),
          label: `${l.label} voices`,
        },
        DATA_DATE,
      ),
    );
  out.push(
    make(
      "/arena/",
      "arena",
      PAGES.arena,
      { value: String(counts.n_models), label: "models" },
      DATA_DATE,
    ),
    make(
      "/licenses/",
      "data",
      PAGES.licenses,
      { value: String(counts.n_models), label: "licences checked" },
      DATA_DATE,
    ),
    make("/robot-voice-generator/", "tool", PAGES.robot, voices, TASK_DATE),
    make(PDF_EN_PATH, "tool", PAGES.pdf, voices, DATA_DATE),
    make(
      "/pronunciation/",
      "tool",
      PAGES.pronunciation,
      { value: String(counts.n_languages), label: "languages" },
      TASK_DATE,
    ),
    make("/audiobook-maker/", "tool", PAGES.audiobook, voices, DATA_DATE),
    make("/voice-over-generator/", "tool", PAGES.voiceover, voices, TASK_DATE),
    make(
      "/methodology/",
      "data",
      PAGES.methodology,
      { value: String(counts.n_models), label: "models measured" },
      DATA_DATE,
    ),
    make(
      "/about/",
      "info",
      PAGES.about,
      { value: "GPL-3.0", label: "open source" },
      ABOUT_DATE,
    ),
    make(
      "/privacy/",
      "info",
      PAGES.privacy,
      { value: "0", label: "texts uploaded by us" },
      PRIVACY_DATE,
    ),
    make(
      "/terms/",
      "info",
      PAGES.terms,
      { value: "GPL-3.0", label: "open source" },
      TERMS_DATE,
    ),
  );
  for (const [l, p] of Object.entries(PDF_PAGES))
    out.push(make(p.path, "tool", p.meta, voices, DATA_DATE, l as Locale));
  return out;
}

const byPath = new Map<string, Route>();
export function routeFor(path: string): Route | undefined {
  if (byPath.size === 0)
    for (const r of indexableRoutes()) byPath.set(r.path, r);
  return byPath.get(path);
}

/** The pages in every language that are equivalents of `path` (hreflang group), or none. */
export function alternatesOf(path: string): { lang: Locale; path: string }[] {
  if (routeFor(path)?.kind === "home") return hreflangPaths();
  if (pdfAlternates().some((a) => a.path === path)) return pdfAlternates();
  return [];
}

/** Link to a page in the reader's language when a translation of it exists, else the English one. */
export function pageHref(href: string, locale: string): string {
  if (locale === "en") return href;
  return (
    pdfAlternates().find((a) => a.lang === locale && href === PDF_EN_PATH)
      ?.path ?? href
  );
}

/** The home pages in every language (docs/SEO.md §6). */
export const hreflangPaths = (): { lang: Locale; path: string }[] =>
  LOCALES.map((l) => ({
    lang: l,
    path: l === DEFAULT_LOCALE ? "/" : `/${l}/`,
  }));
