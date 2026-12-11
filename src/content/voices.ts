// Voice lists for the task pages, built from the registry.
import {
  allVoices,
  languageLabel,
  testedLanguagesOf,
  shown,
  visibleVoices,
  baseLanguage,
} from "./data";
import type { TaskVoice } from "../islands/tasks/types";

export function taskVoices(): TaskVoice[] {
  return allVoices().flatMap(({ model, voice }) => {
    const langs = testedLanguagesOf(model.id, voice.id);
    return langs.length
      ? [
          {
            modelId: model.id,
            modelName: model.name,
            voiceId: voice.id,
            voiceName: voice.name,
            language: languageLabel(langs[0]!),
            commercial: voice.license.commercialUse,
          },
        ]
      : [];
  });
}

/** eSpeak NG voices (robot voice and pronunciation tools). */
export function espeakVoices() {
  const m = shown.find((x) => x.id === "espeak-ng");
  return (m ? visibleVoices(m) : []).map((v) => {
    const lang = baseLanguage(v.languages[0] ?? v.id);
    return {
      id: v.id,
      name: v.name,
      lang,
      langName: languageLabel(lang),
      accent: v.accent,
    };
  });
}
