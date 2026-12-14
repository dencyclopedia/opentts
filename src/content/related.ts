// Contextual internal links, built from the registry so a link exists exactly when its target page does.
import { MODELS, LANGUAGE_PAGES, TOOLS, type NavLink } from "./nav";
import { languageLabel, shown, voicesForLanguage } from "./data";

export interface LinkGroup {
  label: string;
  links: NavLink[];
}

/** Model pages whose voices speak this language (tested), anchored with what the visitor gets. */
export function modelsForLanguage(code: string): NavLink[] {
  const L = languageLabel(code);
  const slugs = new Set(
    voicesForLanguage(code)
      .map(({ model }) => model.pageSlug)
      .filter((s): s is string => Boolean(s)),
  );
  return MODELS.filter((m) => slugs.has(m.href.split("/")[2]!)).map((m) => ({
    href: m.href,
    label: `${m.label} ${L} voices`,
  }));
}

/** English language pages for languages this model speaks. */
export function languagesOfModel(slug: string): NavLink[] {
  return LANGUAGE_PAGES.filter((l) =>
    voicesForLanguage(l.code).some(({ model }) => model.pageSlug === slug),
  ).map((l) => ({ href: l.href, label: `${l.label} text to speech` }));
}

export const modelLinks = (suffix = "TTS"): NavLink[] =>
  MODELS.map((m) => ({ href: m.href, label: `${m.label} ${suffix}` }));
export const toolLinks = (except?: string): NavLink[] =>
  TOOLS.filter((t) => t.href !== except);
export const languageLinks = (): NavLink[] =>
  LANGUAGE_PAGES.map((l) => ({
    href: l.href,
    label: `${l.label} text to speech`,
  }));
export const modelCount = shown.length;
