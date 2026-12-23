// Titles, descriptions and H1 for every route (docs/SEO.md §3). Counts come from the registry.
import { SITE_NAME as B } from "../site.config";
import {
  counts,
  shown,
  languageLabel,
  visibleVoices,
  testedLanguagesOf,
} from "./data";

export interface Meta {
  title: string;
  description: string;
  h1: string;
  /** One answer-first line under the H1 (model pages). */
  sub?: string;
}

const n = counts;
const modelStats = (slug: string) => {
  const ms = shown.filter((m) => m.pageSlug === slug);
  const voices = ms.flatMap((m) => visibleVoices(m));
  const langs = new Set(
    ms.flatMap((m) =>
      visibleVoices(m).flatMap((v) => testedLanguagesOf(m.id, v.id)),
    ),
  );
  return { voices: voices.length, languages: langs.size };
};

export function modelMeta(slug: string): Meta {
  const s = modelStats(slug);
  const name = shown.find((m) => m.pageSlug === slug)?.family ?? slug;
  const label: Record<string, string> = {
    kokoro: "Kokoro",
    piper: "Piper",
    kitten: "KittenTTS",
    supertonic: "Supertonic",
    phonon: "Phonon",
    pocket: "Pocket TTS",
  };
  const L = label[name] ?? name;
  switch (slug) {
    case "kokoro":
      return {
        title: `Kokoro TTS Online: Try All ${s.voices} Voices Free (82M) · ${B}`,
        description: `Kokoro TTS demo in your browser: hear all ${s.voices} Kokoro voices, see measured speed, accuracy and the Apache-2.0 license for commercial use. No sign-up.`,
        h1: `Kokoro TTS online: try all ${s.voices} voices free`,
        sub: `Type text, pick a Kokoro voice and listen. Runs on your device; nothing is uploaded by us.`,
      };
    case "piper":
      return {
        title: `Piper TTS Voices: Listen to ${s.voices} Voices Online · ${B}`,
        description: `Piper TTS in your browser: play ${s.voices} Piper voices, with measured speed and accuracy and each voice's license for commercial use. No install.`,
        h1: `Piper TTS voices: listen to all ${s.voices} online`,
        sub: `Try Piper without installing anything. Each voice is a download once, then it runs on your device.`,
      };
    case "kittentts":
      return {
        title: `KittenTTS Online: Tiny TTS Model, ${s.voices} Voices · ${B}`,
        description: `Try KittenTTS in your browser: a tiny open model with ${s.voices} voices in ${s.languages} languages. Measured speed, accuracy and the Apache-2.0 license.`,
        h1: `KittenTTS online: try the tiny model, ${s.voices} voices`,
        sub: `One of the smallest open TTS models: type text and hear it in seconds on your own device.`,
      };
    case "supertonic":
      return {
        title: `Supertonic 3 TTS Online: Try ${s.voices} Voices Free · ${B}`,
        description: `Try Supertonic 3 text to speech in your browser: ${s.voices} voice styles, measured speed and accuracy, and the OpenRAIL-M license terms for commercial use.`,
        h1: `Supertonic 3 TTS online: try ${s.voices} voices`,
        sub: `Supertonic 3 in your browser, with the license terms and measured numbers next to each voice.`,
      };
    case "phonon":
      return {
        title: `Phonon TTS Online: Try the 31M Model, ${s.voices} Voices · ${B}`,
        description: `Try the Phonon 31M text-to-speech model in your browser: ${s.voices} English voices with measured speed, accuracy and the Apache-2.0 license.`,
        h1: `Phonon TTS online: try the 31M model, ${s.voices} voices`,
        sub: `A small English model with named character voices. Runs on your device; nothing is uploaded by us.`,
      };
    case "pocket-tts":
      return {
        title: `Pocket TTS Demo: Try Kyutai's ${s.voices} Voices Online · ${B}`,
        description: `Pocket TTS demo in your browser: ${s.voices} English voices from Kyutai, with measured speed, accuracy and CC BY or CC0 license terms. No sign-up.`,
        h1: `Pocket TTS demo: try Kyutai's ${s.voices} voices online`,
        sub: `Kyutai's Pocket TTS on your CPU, with every voice playable and its license shown.`,
      };
    default:
      return {
        title: `${L} TTS Online · ${B}`,
        description: `Try ${L} text to speech in your browser, with measured speed, accuracy and license data.`,
        h1: `${L} TTS`,
      };
  }
}

export function languageMeta(lang: string): Meta {
  const L = languageLabel(lang);
  const k = voicesN(lang);
  const m = shown.filter((md) =>
    visibleVoices(md).some((v) =>
      testedLanguagesOf(md.id, v.id).includes(lang),
    ),
  ).length;
  const models = `${m} ${m === 1 ? "model" : "models"}`;
  return {
    title: `${L} Text to Speech: Free AI Voices Online · ${B}`,
    description:
      lang === "hi"
        ? `Free Hindi text to speech online: ${k} Hindi voices from ${models}, Devanagari input, MP3 download, no sign-up. Runs in your browser.`
        : `Free ${L} text to speech online: hear and compare ${k} ${L} voices from ${models}, download MP3, no sign-up. Runs in your browser.`,
    h1: `${L} text to speech: free AI voices online`,
    sub: `Type or paste text, pick ${/^[AEIOU]/.test(L) ? "an" : "a"} ${L} voice and listen. ${k} voices, MP3 download, and your text is never uploaded by us.`,
  };
}
function voicesN(lang: string): number {
  return n.perLanguage[lang] ?? 0;
}

export const PAGES = {
  home: {
    title: `Free Text to Speech Online – ${n.n_voices} AI Voices, MP3 · ${B}`,
    description: `Free text to speech online: ${n.n_voices} natural AI voices in ${n.n_languages} languages. MP3/WAV download, no sign-up, no limit. Runs in your browser; your text is never uploaded by us.`,
    h1: "Free text to speech online, right in your browser",
  },
  voices: {
    title: `TTS Voices – Listen to ${n.n_voices} Free AI Voices · ${B}`,
    description: `Browse ${n.n_voices} free text to speech voices in ${n.n_languages} languages. Play every voice, filter by gender, accent and model, then use it in your browser and download MP3.`,
    h1: `TTS voices: play all ${n.n_voices} free AI voices`,
  },
  arena: {
    title: `Best Open-Source TTS Models – Arena & Leaderboard · ${B}`,
    description: `Compare ${n.n_models} open-source text to speech models on speed, accuracy, size and license, and vote in blind voice battles. Raw data free to download.`,
    h1: "Open-source TTS arena: compare the best text to speech models",
  },
  licenses: {
    title: `Text to Speech Commercial Use – License Checker · ${B}`,
    description: `Can you use these free AI voices commercially, on YouTube or in a game? License, credit line and conditions for all ${n.n_voices} voices, checked from each source.`,
    h1: "Text to speech commercial use: can you use these voices?",
  },
  robot: {
    title: `Robot Voice Generator: Text to Robot Voice, Free · ${B}`,
    description:
      "Robot voice generator: turn text into a robot voice online. Dalek-style, old computer and cave presets, live pitch and echo effects, MP3 and WAV download. No sign-up.",
    h1: "Robot voice generator: turn text into a robot voice",
  },
  pdf: {
    title: `Read PDF Aloud: Free PDF to Audio Reader (MP3) · ${B}`,
    description:
      "Read a PDF aloud with natural AI voices: the sentence is highlighted, headers and footers are skipped, and you can save an MP3. The file stays on your device.",
    h1: "Read PDF aloud: free PDF to audio, on your device",
  },
  pronunciation: {
    title: `Pronunciation Generator: Hear Any Word + IPA · ${B}`,
    description:
      "Pronunciation generator: type a word, see the IPA and hear it at normal and slow speed in American and British English, German, Spanish, French and more. Free.",
    h1: "Pronunciation generator: hear any word, with IPA",
  },
  audiobook: {
    title: `Audiobook Maker: Turn an EPUB or Text into MP3 · ${B}`,
    description:
      "Free audiobook maker: turn an EPUB or long text into one MP3 per chapter with AI voices, on your device. Resume a long job later. Nothing is uploaded by us.",
    h1: "Free audiobook maker: turn an EPUB or text into MP3",
  },
  voiceover: {
    title: `AI Voice Over Generator: Free Text to Voice Over · ${B}`,
    description:
      "Free AI voice over generator: write lines, choose a voice for each, set pauses on a timeline and export MP3, WAV and an SRT file. Commercial-use voices marked.",
    h1: "Free AI voice over generator for videos",
  },
  methodology: {
    title: `How We Test TTS Models: Method, Data & Code · ${B}`,
    description: `How ${B} measures speed, accuracy and licenses of open-source text to speech models: protocols, stated limits, raw data (CC BY 4.0) and the scripts to reproduce it.`,
    h1: "How we test text to speech models",
  },
  about: {
    title: `About ${B}`,
    description: `${B} is an open-source (GPL-3.0) site that runs text-to-speech models on your own device. Who builds it and why.`,
    h1: `About ${B}`,
  },
  privacy: {
    title: `Privacy · ${B}`,
    description: `What ${B} stores (very little), what it never stores (your text and audio), and how ads and consent work.`,
    h1: "Privacy",
  },
  terms: {
    title: `Terms of Use · ${B}`,
    description: `Terms for using ${B} and the voices it offers, including model licenses and responsible use.`,
    h1: "Terms of use",
  },
  // noindex, nofollow: not in `indexableRoutes()`, so not in the sitemap either.
  sponsor: {
    title: `Sponsor ${B}`,
    description: `Sponsor ${B}: a labelled card on a language page, a sponsored article or affiliate links. What we offer, the rules, and how to start.`,
    h1: `Sponsor ${B}`,
  },
} satisfies Record<string, Meta>;
