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
        title: `Kokoro TTS Online – All ${s.voices} Voices, Tested · ${B}`,
        description: `Try Kokoro TTS (82M) in your browser. Hear all ${s.voices} voices, compare speed on real devices, accuracy scores and the license for commercial use.`,
        h1: "Kokoro TTS: every voice, measured",
      };
    case "piper":
      return {
        title: `Piper TTS Online – ${s.voices} Voices · ${B}`,
        description: `Run Piper TTS voices in your browser. Listen to ${s.voices} voices, see speed and accuracy data and each voice's license.`,
        h1: "Piper TTS: voices, speed and licenses",
      };
    case "kittentts":
      return {
        title: `KittenTTS Online – Tiny TTS Model, ${s.voices} Voices · ${B}`,
        description: `Try KittenTTS in your browser: a tiny model with ${s.voices} voices. Measured speed on real devices, accuracy, languages and license.`,
        h1: "KittenTTS: tiny model, measured",
      };
    case "supertonic":
      return {
        title: `Supertonic TTS Online – ${s.voices} Voices, Tested · ${B}`,
        description: `Try Supertonic 3 text to speech in your browser: ${s.voices} voices, measured speed and accuracy, and license details.`,
        h1: "Supertonic TTS, tested",
      };
    case "phonon":
      return {
        title: `Phonon TTS Online – ${s.voices} English Voices · ${B}`,
        description: `Try the Phonon 31M text-to-speech model in your browser. ${s.voices} English voices with speed, accuracy and license data.`,
        h1: "Phonon TTS: voices and measurements",
      };
    case "pocket-tts":
      return {
        title: `Pocket TTS Online – ${s.voices} English Voices · ${B}`,
        description: `Try Kyutai's Pocket TTS (100M) in your browser. ${s.voices} English voices with speed, accuracy and license data.`,
        h1: "Pocket TTS: voices and measurements",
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
  if (lang === "hi")
    return {
      title: `Text to Speech Hindi – Free Hindi Voice Generator · ${B}`,
      description: `Free Hindi text to speech in your browser: ${k} Hindi voices, Devanagari input, MP3 download, no sign-up.`,
      h1: "Hindi text to speech",
    };
  return {
    title: `${L} Text to Speech – Free, Natural Voices · ${B}`,
    description: `Free ${L} text to speech in your browser. ${k} ${L} voices compared on our measurements, with MP3 download and no sign-up.`,
    h1: `${L} text to speech`,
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
    title: `Robot Voice Generator – Free Text to Robot Speech · ${B}`,
    description:
      "Make a robot voice from text, free and online. Tune pitch, speed and effects, hear it live and download MP3. No sign-up.",
    h1: "Robot voice generator",
  },
  pdf: {
    title: `Read PDF Aloud – Free PDF to Audio, Private · ${B}`,
    description:
      "Open a PDF and have it read aloud with natural voices. Follow the highlighted text, skip around, export to MP3. The file stays on your device.",
    h1: "Read a PDF aloud",
  },
  pronunciation: {
    title: `Pronunciation Generator – Hear Any Word Spoken · ${B}`,
    description:
      "Hear how to pronounce any word, slowed down, with IPA and several voices to compare. Free, no sign-up.",
    h1: "Pronunciation generator",
  },
  audiobook: {
    title: `Free Audiobook Maker – EPUB & Text to MP3 · ${B}`,
    description:
      "Turn an EPUB or long text into an audiobook in your browser: chapters, natural voices, MP3 per chapter. Nothing is uploaded by us.",
    h1: "Audiobook maker",
  },
  voiceover: {
    title: `Free Voice Over Generator – AI Narrator · ${B}`,
    description:
      "Free AI voice-over for videos: write lines, pick voices, set pauses on a timeline and export MP3 or WAV. Commercial-use voices marked.",
    h1: "Voice-over generator",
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
} satisfies Record<string, Meta>;
