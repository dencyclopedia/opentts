// Navigation data shared by the header and footer (docs/DESIGN.md §9, SITE-PLAN.md §2).
import { counts, shown } from "./data";
import { byDemand } from "./link-plan";

export interface NavLink {
  href: string;
  label: string;
}

const MODEL_LABELS: Record<string, string> = {
  kokoro: "Kokoro",
  piper: "Piper",
  "pocket-tts": "Pocket TTS",
  kittentts: "KittenTTS",
  supertonic: "Supertonic",
  phonon: "Phonon",
};
/** One link per model page that exists (a model appears here when it is shown in the registry). */
export const MODELS: NavLink[] = byDemand(
  Object.entries(MODEL_LABELS)
    .filter(([slug]) => shown.some((m) => m.pageSlug === slug))
    .map(([slug, label]) => ({ href: `/models/${slug}/`, label })),
);

export const TOOLS: NavLink[] = byDemand([
  { href: "/robot-voice-generator/", label: "Robot voice generator" },
  { href: "/read-pdf-aloud/", label: "Read PDF aloud" },
  { href: "/pronunciation/", label: "Pronunciation" },
  { href: "/audiobook-maker/", label: "Audiobook maker" },
  { href: "/voice-over-generator/", label: "Voice-over generator" },
]);

/** The English language pages. A page is only built when a shipped voice speaks the language. */
export const LANGUAGE_PAGES: (NavLink & { code: string })[] = byDemand(
  [
    { code: "es", href: "/spanish-text-to-speech/", label: "Spanish" },
    { code: "ja", href: "/japanese-text-to-speech/", label: "Japanese" },
    { code: "zh", href: "/chinese-text-to-speech/", label: "Chinese" },
    { code: "fr", href: "/french-text-to-speech/", label: "French" },
    { code: "hi", href: "/hindi-text-to-speech/", label: "Hindi" },
    { code: "ko", href: "/korean-text-to-speech/", label: "Korean" },
    { code: "ar", href: "/arabic-text-to-speech/", label: "Arabic" },
    { code: "it", href: "/italian-text-to-speech/", label: "Italian" },
    { code: "de", href: "/german-text-to-speech/", label: "German" },
    { code: "pt", href: "/portuguese-text-to-speech/", label: "Portuguese" },
    { code: "ru", href: "/russian-text-to-speech/", label: "Russian" },
  ].filter((l) => (counts.perLanguage[l.code] ?? 0) > 0),
);

/** Localized tool pages (language switcher links only to these). */
export const LOCALE_LINKS: (NavLink & { lang: string })[] = [
  { href: "/", label: "English", lang: "en" },
  { href: "/de/", label: "Deutsch", lang: "de" },
  { href: "/es/", label: "Español", lang: "es" },
  { href: "/pt/", label: "Português", lang: "pt" },
  { href: "/fr/", label: "Français", lang: "fr" },
];

export const DATA_LINKS: NavLink[] = [
  { href: "/arena/", label: "Arena" },
  { href: "/licenses/", label: "Licenses" },
  { href: "/methodology/", label: "Methodology" },
];

export const ABOUT_LINKS: NavLink[] = [
  { href: "/about/", label: "About" },
  { href: "/privacy/", label: "Privacy" },
  { href: "/terms/", label: "Terms" },
  { href: "/sponsor/", label: "Sponsor" },
];
