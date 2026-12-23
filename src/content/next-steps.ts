// "Where next?": the one block of links at the end of a page. Each line is a sentence for a visitor
// with that page's intent, and links the page that answers their likely next question. How many lines
// point at a page follows its search volume (link-plan.ts; checked by tests/seo/links.test.ts).
// Writing one: [link text](/path/) in the words people search for the target, a different text on every
// source page, never the same text for two targets, and only claims the target page backs up.
import { shown, speed } from "./data";

const fastest = [...speed.results]
  .filter((r) => r.model !== "espeak-ng")
  .sort((a, b) => a.medianRealTimeFactor - b.medianRealTimeFactor)[0]!;
const fastestModel = shown.find((m) => m.id === fastest.model)!;

export const NEXT_STEPS: Record<string, string[]> = {
  // Tools: finish the job, or the job next to it.
  "/voice-over-generator/": [
    "Going to publish it? Check that your voice allows [text to speech for commercial use](/licenses/).",
    "Not sure who should read it? Listen through the [free AI voices](/voices/) first; every one has a clip.",
    "One of the characters is a machine? Make that line with the [robot voice generator](/robot-voice-generator/).",
    "Dubbing into another language? We tested which voices get [Hindi](/hindi-text-to-speech/), [Spanish](/spanish-text-to-speech/) and [Japanese](/japanese-text-to-speech/) right.",
  ],
  "/robot-voice-generator/": [
    "Does the robot talk to people? Put both on one timeline with the [AI voice over generator](/voice-over-generator/).",
    "Want a voice that sounds human instead? Paste the same text into our [free text to speech online](/) tool.",
  ],
  "/read-pdf-aloud/": [
    "Is it a whole book? The [audiobook maker](/audiobook-maker/) turns an EPUB into one MP3 per chapter.",
    `Long file, slow computer? [${fastestModel.name.replace(/ \d.*/, "")}](/models/${fastestModel.pageSlug}/) was the fastest neural model in our test.`,
    "You will listen for a while, so [pick a reading voice](/voices/) you like before you start.",
  ],
  "/pronunciation/": [
    "Need whole sentences, not single words? Use [Spanish text to speech](/spanish-text-to-speech/) or [French text to speech](/french-text-to-speech/).",
    "An English sentence or a whole page? That is a job for [text to speech online](/).",
    "Japanese is not in this tool. For that there is [Japanese text to speech](/japanese-text-to-speech/), tested on kanji, dates and prices.",
  ],
  "/audiobook-maker/": [
    "Is your book a PDF? [Read the PDF aloud](/read-pdf-aloud/) and save it as MP3 instead.",
    "You will hear one narrator for hours: [listen to every voice](/voices/) before you choose.",
    "Want to sell or share the result? See which voices come with a [commercial use license](/licenses/).",
  ],

  // Languages: the voice we recommend, the same tool in that language, the job people do with it.
  "/hindi-text-to-speech/": [
    "Our first choice for Hindi is KittenTTS Nano: [KittenTTS voices](/models/kittentts/) in all their languages.",
    "For a second opinion on longer Hindi text, see what else [Kokoro](/models/kokoro/) can do.",
    "Is it for a video? Put your Hindi lines on a timeline with the [AI voiceover tool](/voice-over-generator/).",
  ],
  "/spanish-text-to-speech/": [
    "¿Prefieres la herramienta en español? Está en [texto a voz](/es/).",
    "Only want to hear one word? The [Spanish pronunciation generator](/pronunciation/) shows its IPA too.",
    "Is it for a video? The [voice over generator](/voice-over-generator/) takes several Spanish voices at once.",
    "The voice that opens here is [KittenTTS Nano](/models/kittentts/); its page has all the measurements.",
  ],
  "/japanese-text-to-speech/": [
    "All ten voices here belong to one model: [Supertonic 3](/models/supertonic/), with its speed and size.",
    "Recording Japanese lines for a video? Arrange them in the [voice-over maker](/voice-over-generator/).",
  ],
  "/french-text-to-speech/": [
    "Vous préférez l'outil en français ? Voici la [synthèse vocale](/fr/).",
    "Unsure about a single word? The [French pronunciation generator](/pronunciation/) plays it slowly and shows its IPA.",
    "Juliette, Gabriel and Nicolas belong to a small model that also speaks other languages: [KittenTTS 2 Nano](/models/kittentts/).",
  ],
  "/russian-text-to-speech/": [
    "Olga, Tatiana, Sergei and Alexei are [KittenTTS 2](/models/kittentts/) voices; see how fast they are and what else they speak.",
    "Reading a long Russian document? Open the file in the [PDF voice reader](/read-pdf-aloud/).",
  ],
  "/arabic-text-to-speech/": [
    "The only model here that speaks Arabic is [Supertonic](/models/supertonic/); its page has speed, size and license.",
  ],
  "/german-text-to-speech/": [
    "Lieber auf Deutsch? Hier kannst du deinen [Text vorlesen lassen](/de/).",
    "Ist es eine Datei? Dann kannst du dir auch die [PDF vorlesen lassen](/de/pdf-vorlesen-lassen/).",
    "Looking for Thorsten? He is one of the [Piper TTS voices](/models/piper/).",
  ],
  "/korean-text-to-speech/": [
    "Our pick for Korean is [Supertonic TTS](/models/supertonic/); its page has speed, size and license.",
  ],
  "/italian-text-to-speech/": [
    "Sara and Nicola are [Kokoro voices](/models/kokoro/); hear the others on the model's page.",
  ],
  "/portuguese-text-to-speech/": [
    "Prefere a ferramenta em português? Use [texto para voz](/pt/).",
    "É um arquivo? Você também pode [ouvir um PDF em voz alta](/pt/ler-pdf-em-voz-alta/).",
  ],

  // Models: people who judge software want to compare it, then try it on something real.
  "/models/kokoro/": [
    "Too slow on your computer? [Piper TTS](/models/piper/) needs less time on a plain processor.",
    "Kokoro's Hindi voices stand next to the others in our test of [Hindi text to speech](/hindi-text-to-speech/).",
    "Dora, Alex and Santa are its Spanish voices. Hear Dora on our hardest lines in [text to speech in Spanish](/spanish-text-to-speech/).",
    "Its Japanese voices are not offered here, because the browser version cannot read kanji reliably. We use another model for [Japanese TTS](/japanese-text-to-speech/).",
    "Try it on a script with more than one speaker in the [voiceover generator](/voice-over-generator/).",
  ],
  "/models/piper/": [
    "Prefer a wider choice to a quick start? [Kokoro TTS](/models/kokoro/) has many more voices.",
    "Its speed is useful on long documents: let it [read a PDF out loud](/read-pdf-aloud/).",
    "Davefx, its Spanish voice, is in our [Spanish TTS](/spanish-text-to-speech/) test.",
    "Denis, its Russian voice, reads our hard lines in [Russian text to speech](/russian-text-to-speech/).",
  ],
  "/models/pocket-tts/": [
    "Need more languages or more voices? Compare it with [Kokoro 82M](/models/kokoro/).",
    "Making a video? Give each speaker a Pocket TTS voice of their own in the [AI voice over](/voice-over-generator/) tool.",
  ],
  "/models/kittentts/": [
    "Nano is the voice we start with for [text to speech in Hindi](/hindi-text-to-speech/), [Spanish voices](/spanish-text-to-speech/), [French TTS](/french-text-to-speech/) and [Russian TTS](/russian-text-to-speech/): see how it did on hard lines.",
    "It was quick in our speed test, so it suits long files: [listen to a PDF](/read-pdf-aloud/) with it.",
  ],
  "/models/supertonic/": [
    "It is the only model here that speaks Japanese: hear it read kanji, dates and prices in [Japanese voices](/japanese-text-to-speech/).",
    "In Hindi it is the one for text with English words in it: [Hindi TTS](/hindi-text-to-speech/).",
    "It is also our pick for [Korean text to speech](/korean-text-to-speech/) and the only model for [Arabic text to speech](/arabic-text-to-speech/).",
    "Only need English? Compare it with [Kokoro TTS online](/models/kokoro/).",
  ],
  "/models/phonon/": [
    "Phonon speaks English only. [Kokoro-82M](/models/kokoro/) has American and British voices and several other languages.",
    "Want an even smaller download? See the [Piper voices](/models/piper/).",
    "It keeps up with long texts: make an English book with the [free audiobook maker](/audiobook-maker/).",
    "Or let it read a paper to you in the [PDF to audio](/read-pdf-aloud/) reader.",
  ],

  // Hubs list the others in their own sections; this is what they lead to.
  "/voices/": [
    "Found your voice? Give it a script in the [AI voice over maker](/voice-over-generator/).",
    "None of them mechanical enough? The [robot voice text to speech](/robot-voice-generator/) page has the old-school kind.",
  ],
  "/arena/": [
    "Rather decide by ear? [Hear all the TTS voices](/voices/), side by side.",
  ],

  // Support pages: only where the claim leads.
  "/licenses/": [
    "The robot voice is under the GPL: hear it in the [text to robot voice](/robot-voice-generator/) tool.",
    "Making something to publish? Start in the [free voice over tool](/voice-over-generator/).",
  ],
  "/methodology/": [
    "The results are in the [TTS leaderboard](/arena/).",
    "Every voice we measured can be heard in the [voice directory](/voices/).",
    "What we may and may not offer: [voice and model licenses](/licenses/).",
  ],
  "/about/": [
    "See what we measured: [open-source TTS models compared](/arena/).",
    "Or simply listen: [all voices](/voices/).",
    "Or start with your own text: [free text to speech](/).",
  ],
  "/sponsor/": [
    "How we work and who we are: [about this project](/about/).",
    "How the numbers are made: [methodology and open data](/methodology/).",
  ],
  "/privacy/": [
    "The rules for using the site are in the [terms of use](/terms/).",
  ],
  "/terms/": [
    "What stays on your device, and the little that does not: [privacy](/privacy/).",
  ],
};

export type Part = string | { text: string; href: string };
/** Splits "a [b](/c/) d" into text and links. */
export const parts = (sentence: string): Part[] =>
  sentence
    .split(/(\[[^\]]+\]\([^)]+\))/)
    .filter(Boolean)
    .map((s) => {
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(s);
      return m ? { text: m[1]!, href: m[2]! } : s;
    });
