// Navigation data shared by the header and footer (docs/DESIGN.md §9, SITE-PLAN.md §2).
import { counts } from "./data";

export interface NavLink {
  href: string;
  label: string;
}

export const MODELS: NavLink[] = [
  { href: "/models/kokoro/", label: "Kokoro" },
  { href: "/models/piper/", label: "Piper" },
  { href: "/models/pocket-tts/", label: "Pocket TTS" },
  { href: "/models/kittentts/", label: "KittenTTS" },
  { href: "/models/supertonic/", label: "Supertonic" },
  { href: "/models/phonon/", label: "Phonon" },
];

export const TOOLS: NavLink[] = [
  { href: "/robot-voice-generator/", label: "Robot voice generator" },
  { href: "/read-pdf-aloud/", label: "Read PDF aloud" },
  { href: "/pronunciation/", label: "Pronunciation" },
  { href: "/audiobook-maker/", label: "Audiobook maker" },
  { href: "/voice-over-generator/", label: "Voice-over generator" },
];

/** The five English language pages. A page is only built when a shipped voice speaks the language. */
export const LANGUAGE_PAGES: (NavLink & { code: string })[] = [
  { code: "es", href: "/spanish-text-to-speech/", label: "Spanish" },
  { code: "ja", href: "/japanese-text-to-speech/", label: "Japanese" },
  { code: "zh", href: "/chinese-text-to-speech/", label: "Chinese" },
  { code: "fr", href: "/french-text-to-speech/", label: "French" },
  { code: "hi", href: "/hindi-text-to-speech/", label: "Hindi" },
].filter((l) => (counts.perLanguage[l.code] ?? 0) > 0);

export const LANGUAGES: NavLink[] = LANGUAGE_PAGES;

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
];
