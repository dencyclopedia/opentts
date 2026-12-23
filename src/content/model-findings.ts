// What we found when we tested each model: the notes of our own spikes (docs/spikes/*.md), turned into
// short findings a visitor can use. Every line is something we measured or decided; nothing here is the
// vendor's marketing. Each finding names the note it comes from so it can be checked.

export type FindingKind = "good" | "watch" | "decision";

export interface Finding {
  kind: FindingKind;
  title: string;
  /** What happened, with the number or file it rests on. */
  what: string;
  /** What it means for someone using the model. */
  means: string;
}

export interface ModelFindings {
  /** Path of the spike note in the repository. */
  note: string;
  findings: Finding[];
}

export const KIND_LABEL: Record<FindingKind, string> = {
  good: "Good news",
  watch: "Watch out",
  decision: "Our decision",
};

export const FINDINGS: Record<string, ModelFindings> = {
  kokoro: {
    note: "docs/spikes/kokoro.md",
    findings: [
      {
        kind: "watch",
        title: "On a plain CPU it is about as fast as speaking",
        what: "In a real browser, int8 on WebAssembly made 4.8 s of speech in 5.2 s (1.07 times real time). The first sentence is the slow part: about 75 ms per character, so a 150-character sentence takes roughly 10 s.",
        means:
          "On a slow laptop or phone expect gaps between sentences. WebGPU is the intended fast path, but we have not been able to test it.",
      },
      {
        kind: "good",
        title: "We made the first sound come sooner",
        what: "We cut only the first chunk at a clause (70 characters). The same 150-character sentence went from 10.7 s to 5.6 s before the first sound; total generation time did not change.",
        means: "Long texts start playing while the rest is still being made.",
      },
      {
        kind: "decision",
        title: "Japanese and Mandarin voices are hidden",
        what: "The author publishes 54 voices. Spanish, French, Hindi, Italian and Portuguese run through our own eSpeak NG front end and pass our audio check. Japanese and Mandarin need a separate text front end that we do not have.",
        means:
          "You see only voices we can actually run. No native speaker has listened to the non-English ones yet, so treat them as experimental.",
      },
      {
        kind: "watch",
        title: "The grades are the author's, not ours",
        what: "Each voice carries a grade (A to F) that the author gave from the amount and quality of its training data.",
        means:
          "A grade says how well-trained a voice is, not how it sounds to you. We show it labelled as the author's and do not rank by it.",
      },
    ],
  },

  piper: {
    note: "docs/spikes/piper.md",
    findings: [
      {
        kind: "decision",
        title: "We left out most of Piper's voices on license grounds",
        what: "Piper's code is MIT, but each voice carries the license of the dataset it was trained on. We read every voice's model card and kept only the nine whose data is CC0, CC BY or public domain. Left out: en_US-ryan and the Hindi and Turkish voices (CC BY-NC-SA, non-commercial), several with an unclear license, and the ones trained on share-alike data.",
        means:
          "Do not assume that a Piper voice you find elsewhere is free for commercial use. Every voice here has its license shown on the licenses page.",
      },
      {
        kind: "watch",
        title: "Each voice is its own 17 MB download",
        what: "The original file of a medium voice is 63 MB. We store its weights as 8-bit integers, which makes it 17 MB; in a listening test by machine (eight sentences per voice) the recogniser made about as many mistakes with either file. It is fetched the first time you use it. Only one voice is held in memory at a time.",
        means:
          "The first sentence with a new voice waits for the download; after that it is cached on your device.",
      },
      {
        kind: "good",
        title: "Fast, and every voice passes our audio check",
        what: "All nine voices speak in a real browser and pass the check. In our speed lab Piper runs at 0.41 times real time, the second fastest of the models here.",
        means: "A good choice for long texts on modest hardware.",
      },
      {
        kind: "watch",
        title: "No commercial-use Hindi voice exists",
        what: "Every Hindi Piper voice we checked is CC BY-NC-SA.",
        means:
          "For Hindi use Kokoro or KittenTTS instead; they are listed on the Hindi page.",
      },
    ],
  },

  kittentts: {
    note: "docs/spikes/kitten.md",
    findings: [
      {
        kind: "good",
        title: "The smallest download and the fastest model we tested",
        what: "The Nano model is 17.4 MB int8; with its English voices the first use is about 22.6 MB. In a real browser it made 5.1 s of speech in 1.7 s (0.34 times real time); our speed lab measures 0.30.",
        means:
          "It starts quickly even on weak devices and works with little data.",
      },
      {
        kind: "watch",
        title: "Our first version mispronounced Nano's English; it is fixed",
        what: 'Nano\'s English model expects one symbol for sounds such as the vowels in "day", "my" and "now". Until late December 2026 we sent it two, and words like "fox" and "lazy" came out wrong. With the right symbols its word error in our English test fell from 49% to 23%.',
        means:
          "If you tried Nano in English before that date, try it again. Unusual names can still differ from the vendor's own version, which uses a dictionary we do not have.",
      },
      {
        kind: "good",
        title: "Mini adds 15 languages in one 82 MB model",
        what: "Nano needs one model file per language (17.4 MB each). Mini is one int8 model of 82.7 MB for all languages, plus a voice pack of 1 to 7 MB per language.",
        means:
          "If you need several languages, Mini is one download. Japanese is not available: its front end needs software we cannot run in a browser.",
      },
      {
        kind: "decision",
        title: "We hide the voices nobody has checked",
        what: "The vendor says its English-named voices can also speak German, Spanish, Italian, Portuguese and Russian. We list only the voices made for each language until a listener has checked them.",
        means: "The voice list is shorter than the vendor's, on purpose.",
      },
    ],
  },

  supertonic: {
    note: "docs/spikes/supertonic-3.md",
    findings: [
      {
        kind: "watch",
        title: "The author has archived the project",
        what: "The upstream repository was archived on 2026-09-09, so there are no more fixes or support from the author.",
        means:
          "We pin one version and keep it as it is. It works today; do not expect upstream improvements.",
      },
      {
        kind: "watch",
        title: "We made the download four times smaller",
        what: "The author's files are 398 MB. We rounded the weights to 8 bits, which brings a first use to about 103 MB, and compared both on 58 sentences in ten languages: a speech recogniser made about as many mistakes with ours as with the original, at the same speed.",
        means:
          "It loads on an ordinary connection and stays on your device. Memory use on phones is still unmeasured.",
      },
      {
        kind: "good",
        title: "One setting trades speed for quality",
        what: "The number of quality steps changes speed a lot: 2 steps ran at 0.49 times real time, 4 at 0.81 and 8 at 1.46 on our test machine. The default here is 5.",
        means:
          "If it is too slow on your device, lower the quality steps in the tool's More panel.",
      },
      {
        kind: "decision",
        title: "The license passes on use restrictions",
        what: "The weights are OpenRAIL-M, which allows commercial use but forbids, among other things, impersonation or deepfakes without consent, and requires that anyone you pass the model on to is bound by the same restrictions.",
        means:
          "Fine for ordinary voice-over and narration. Read the restrictions on the licenses page before a product ships it.",
      },
    ],
  },

  phonon: {
    note: "docs/spikes/phonon.md",
    findings: [
      {
        kind: "decision",
        title: "Only the 31M English model is offered",
        what: "The larger 40M models are CC BY-NC (non-commercial), so we do not ship them. The 31M model is Apache-2.0.",
        means: "Everything here is free for commercial use.",
      },
      {
        kind: "good",
        title: "Twelve voices are invented characters, not real people",
        what: "Of the 37 English voices, 12 are characters generated from a text description (for example Captain Silas Blackwater), published in the same Apache-2.0 repository. We read each description: none is a real person.",
        means: "Character voices with no likeness or consent question.",
      },
      {
        kind: "watch",
        title: "No word timing",
        what: "The model does not report when each word is spoken, so the highlighted word in the tool is estimated from the text.",
        means: "The highlight can drift a little on long sentences.",
      },
      {
        kind: "good",
        title: "Small and fast",
        what: "The quantized model is 64.5 MB and made 4.3 s of speech in 2.0 s (0.47 times real time) in a real browser.",
        means: "Starts quickly. It speaks English only.",
      },
    ],
  },

  "pocket-tts": {
    note: "docs/spikes/pocket-tts.md",
    findings: [
      {
        kind: "decision",
        title: "No voice cloning, on purpose",
        what: "Kyutai's terms prohibit voice impersonation or cloning without consent. We use Kyutai's own build without cloning and do not offer an upload-a-voice feature. Two of its voice sets (Expresso and EARS) are non-commercial and are never shipped.",
        means:
          "You can pick from the listed voices but cannot copy a person's voice.",
      },
      {
        kind: "watch",
        title: "It speaks English well; other languages are limited",
        what: "German, Italian and Portuguese run with the model's default voice only. Its named voices came out unintelligible in German and Portuguese (word error 0.4 to 1.0), and in Italian and Spanish they never stopped speaking. Spanish is not offered at all: its default voice scored 0.5 to 0.8 word error against 0.05 to 0.12 for every other Spanish model here.",
        means:
          "For anything other than English, another model will serve you better. Each extra language is another 101 MB.",
      },
      {
        kind: "watch",
        title: "The slowest of the six on a CPU",
        what: "Our speed lab measures 1.44 times real time, with 7.1 s before the first audio.",
        means:
          "On a slow device expect a wait before and between sentences. It is not faster than speaking on our test machine.",
      },
      {
        kind: "watch",
        title: "Genders are our guess",
        what: "Kyutai does not publish voice genders. We took them from the VCTK speaker list or from measured pitch, and mark them as unverified.",
        means: "Use the gender filter as a rough guide only.",
      },
    ],
  },
};

/** What we have not been able to test, for every model (the registry's device fields and the spike notes). */
export const NOT_TESTED = [
  "Safari and Firefox",
  "Real phones and low-end laptops",
  "WebGPU (the container has no GPU)",
  "A listener's judgement of how the voices sound",
];
