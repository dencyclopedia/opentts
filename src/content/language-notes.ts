// The words on the ten English language pages (docs/SITE-PLAN.md §3.5). Each language says what our own
// test of it showed, so no two pages read alike. Numbers come from data/language-tests and the
// registry; claims about single lines are checked against the results in tests/unit/language-notes.
import { SITE_NAME } from "../site.config";
import { modelBytes, shown, sizeRange, voicesForLanguage } from "./data";
import { ABOUT, type Note } from "./languages/about";
import { languageTests, type TestModel } from "./language-tests";

interface Block {
  title: string;
  text: string[];
}
export interface LanguageNotes {
  title: string;
  description: string;
  h1: string;
  sub: string;
  points: string[];
  /** The model the tool opens with: small, and as good as any in our test. */
  start: string;
  pick: Block;
  lines: Block;
  clarity: Block;
  about: { title: string; items: Note[] };
  voices: string;
  faq: { q: string; a: string }[];
}

const WORDS =
  "no one two three four five six seven eight nine ten eleven twelve".split(
    " ",
  );
const num = (n: number): string => WORDS[n] ?? String(n);

export function languageFacts(code: string) {
  const t = languageTests(code);
  const voices = voicesForLanguage(code);
  /** First download for this language: only the files this language needs. */
  const bytes = (id: string): { min: number; max: number } => {
    const m = shown.find((x) => x.id === id)!;
    const own =
      m.family === "espeak"
        ? m.weights.filter(
            (w) =>
              ["runtime", "data"].includes(w.variant) ||
              w.file === `${code}_dict`,
          )
        : m.family === "kitten"
          ? m.weights.filter((w) =>
              [
                "config",
                "wasm-int8",
                `wasm-int8-${code}`,
                `voices-${code}`,
              ].includes(w.variant),
            )
          : m.weights.filter((w) => w.file.startsWith(`${code}/`));
    if (!own.length) return modelBytes(m);
    const sum = own.reduce((n, w) => n + w.bytes, 0);
    return { min: sum, max: sum };
  };
  return {
    t,
    bytes,
    voices: voices.length,
    models: new Set(voices.map((v) => v.model.id)).size,
  };
}

interface Ctx {
  /** Voices and models with a tested clip in this language. */
  V: number;
  M: number;
  of: (id: string) => TestModel & { name: string };
  /** First download, e.g. "20 MB". */
  size: (id: string) => string;
  pct: (x: number) => string;
  n: (id: string) => number;
  human: string;
}

const NOTES: Record<
  string,
  (c: Ctx) => Omit<LanguageNotes, "about" | "title"> & { title: string }
> = {
  es: ({ V, M, of, size, pct, n, human }) => ({
    title: `Spanish Text to Speech: ${V} Voices, Tested and Free`,
    description: `Free Spanish text to speech in your browser. Hear ${V} voices from ${M} models and see which ones read prices, kings and México right. MP3 download, no sign-up.`,
    h1: "Spanish text to speech, tested line by line",
    sub: `${V} free voices that read Spanish in your browser. We gave them prices, royal names and a trip to Oaxaca, and wrote down what came out.`,
    points: [
      `${V} voices, ${M} models`,
      "Prices, ordinals and place names tested",
      "MP3 and WAV, no account",
    ],
    start: "kitten-tts-2-nano",
    pick: {
      title: "Which Spanish voice to start with",
      text: [
        `KittenTTS Nano is selected when the page opens. It is only ${size("kitten-tts-2-nano")}, and on ordinary text it was as easy to understand as the big ones (${pct(of("kitten-tts-2-nano").everyday)} misheard, the same as Kokoro and Supertonic).`,
        `For a finished recording, switch to Supertonic (${size("supertonic-3")}) or KittenTTS Mini (${size("kitten-tts-2-mini")}). Those two read all ${num(of("supertonic-3").judged)} of our lines correctly, exactly as typed. Nano, Kokoro and Piper missed one each, the line with Oaxaca in it.`,
      ],
    },

    lines: {
      title: "Accents were never the problem. Prices were.",
      text: [
        "Papa and papá, perro and pero, the ü in pingüino: every neural voice gets those right without help. Prices were another story. When we first typed $1,250.50, in December 2026, no neural voice read the amount. One said dólar uno, doscientos cincuenta, cincuenta.",
        "So the site now writes such things out before a voice sees them: mil doscientos cincuenta pesos con cincuenta centavos, Felipe sexto, tercer piso. The rewritten text stands under each line below. With it, all six models read both prices.",
      ],
    },
    clarity: {
      title: "On ordinary sentences they keep up with people",
      text: [
        `Without numbers in the way, Spanish is close to solved. The recogniser misheard ${pct(of("supertonic-3").everyday)} of Supertonic's words and ${human} of the words in recordings of Spanish speakers.`,
      ],
    },
    voices: `Supertonic has ${num(n("supertonic-3"))} styles that also speak other languages; the KittenTTS and Kokoro voices were made for Spanish.`,
    faq: [
      {
        q: "Do the voices speak Mexican or Castilian Spanish?",
        a: "Mostly Castilian. Kokoro, KittenTTS, Piper and eSpeak turn your text into sounds with the rules of Spain, so the c in gracias is the th of think. Supertonic learned from recordings and has a single Spanish setting. None of the voices has a Mexican or Argentinian switch.",
      },
      {
        q: "Will it read a price correctly?",
        a: "Yes, in either style: all six models read $1,250.50 pesos and 1.250,50 €. A $ on its own is read as dollars, so add the word pesos when you mean pesos.",
      },
      {
        q: "Will it say México with a j sound?",
        a: "Yes. All six models said México with the j sound. Three of them stumbled over the start of Oaxaca. Typing Oajaca helped two of those; you can hear it in the line about the letter x above.",
      },
    ],
  }),

  ja: ({ V, of, size, pct, human }) => ({
    title: `Japanese Text to Speech: Reads Kanji and Kana, Free`,
    description: `Free Japanese text to speech in your browser: ${V} voices that read kanji, kana and even romaji. Tested on dates, prices and tricky readings. MP3, no sign-up.`,
    h1: "Japanese text to speech that reads kanji",
    sub: `Paste kanji, kana or romaji and listen. ${V} free voices, tested on dates, prices and words that have two readings.`,
    points: [
      `${V} voices for Japanese`,
      "Kanji, kana and romaji",
      `${size("supertonic-3")} once, then it works offline`,
    ],
    start: "supertonic-3",
    pick: {
      title: "One Japanese model, and why only one",
      text: [
        `Japanese here means Supertonic, in ten styles. It read ${num(of("supertonic-3").right)} of our ${of("supertonic-3").judged} test lines right as typed, and the last one after we wrote a single word in kana.`,
        `We also tried the five Japanese voices of Kokoro and left them out, because its browser version cannot read kanji reliably. In December 2026 we made Supertonic itself smaller instead: the first visit now loads ${size("supertonic-3")}, a quarter of what it was, with the same reading scores.`,
      ],
    },
    lines: {
      title: "The one reading that still goes wrong",
      text: [
        "大人, 今日 and 一日中 come out right, and so does counting: いっぽん, にほん, さんぼん. The first of the month and a price with a comma in it failed when we started. The site now hands the voice しがつついたち for 4月1日 and 千二百五十円 for 1,250円, and both are right. What is left is 人気 when it means nobody is around.",
        "For that one the cure is the one Japanese itself uses. Write the word in kana, as furigana would, and the voice has nothing left to guess.",
      ],
    },
    clarity: {
      title: "Clearer to a machine than people are",
      text: [
        `The recogniser got ${pct(of("supertonic-3").everyday)} of the characters wrong when Supertonic read, and ${human} when Japanese speakers read the same sentences. That shows clean pronunciation, not a natural melody: pitch accent does not appear in a transcript.`,
      ],
    },
    voices:
      "F1 to F5 are female, M1 to M5 male. Pick by ear; they share one engine, so a reading that one gets wrong is likely to be wrong in all.",
    faq: [
      {
        q: "Can I type romaji?",
        a: "For short phrases, yes. Konnichiwa, genki desu ka? came out as proper Japanese in our test. For anything longer use kana or kanji: romaji hides word borders and long vowels.",
      },
      {
        q: "How do I force a certain reading of a kanji?",
        a: "Replace the word with hiragana. 人気のない道 was read ninki; ひとけのない道 was read the way we meant it. The same works for names of people and places.",
      },
      {
        q: "Does it read numbers and dates?",
        a: "Yes. 4月1日, 5月5日, 9時4分 and 1,250円 were all read right. Dates and large amounts are rewritten for the voice first; small counts such as 3本 it knows by itself. A date without its month, 1日, can mean the first or one day, so write ついたち or いちにち there.",
      },
      {
        q: "May I use the audio in a video or an app?",
        a: "The model's license, OpenRAIL-M, allows commercial use but lists things you may not do with it, such as deceiving people. Read the short version on our licenses page before you publish.",
      },
    ],
  }),

  ko: ({ V, of, size, pct, human }) => ({
    title: `Korean Text to Speech: Free Voices That Read Hangul`,
    description: `Free Korean text to speech online with ${V} voices. We tested ages, prices, hours and sound changes such as 신라 and 같이. Runs in your browser, MP3 download.`,
    h1: "Korean text to speech for real Korean text",
    sub: `${V} free voices from two models. They know that 같이 is said 가치, and they are told that 20살 is 스무 살. Here is what we tested and what still slips.`,
    points: [
      `${V} Korean voices`,
      "Sound changes and both number systems tested",
      "Free MP3, no login",
    ],
    start: "supertonic-3",
    pick: {
      title: "Supertonic or KittenTTS Mini?",
      text: [
        `Supertonic. The two downloads are about the same size, ${size("supertonic-3")} and ${size("kitten-tts-2-mini")}, but Supertonic speaks more than twice as fast on a plain processor and read ${num(of("supertonic-3").right)} of ${num(of("supertonic-3").judged)} lines right against ${num(of("kitten-tts-2-mini").right)}.`,
        "Mini is worth a click for its sound: Seoyeon, Minjun and Jihoon were made for Korean only. It is less exact, though: October (시월) and the weight of a suitcase came out wrong even though both were written out for it.",
      ],
    },
    lines: {
      title: "세 시, not 삼 시: picking the right numbers",
      text: [
        "Both models pass the pronunciation classics. 독립문, 신라, 해돋이 and 꽃이 are all said the way people say them, not letter by letter.",
        "Counting is harder. Korean picks between two sets of numbers, and a digit does not say which one is meant. In our first run both models missed 사과 3개 and 20살. The site now looks at the word after the number and hands over 세 개 and 스무 살, and both models read them right.",
      ],
    },
    clarity: {
      title: "Nearly every syllable arrives",
      text: [
        `Korean gave one of the cleanest results of the ten languages we test. Out of a hundred characters, the recogniser missed fewer than one with Supertonic (${pct(of("supertonic-3").everyday)}) and between one and two with Mini (${pct(of("kitten-tts-2-mini").everyday)}). For recorded people it was ${human}.`,
      ],
    },
    voices:
      "Ten Supertonic styles and the three Korean KittenTTS Mini voices say the same sentence, so you can switch between them line by line.",
    faq: [
      {
        q: "How does it choose between 이십 and 스무?",
        a: "By the word after the number. 살, 시, 개, 명, 잔 and other common counters take native Korean numbers; 년, 월, 분 and 원 take the ones from Chinese. That happens before the voice starts. If a rarer counter comes out wrong, type the number in Hangul.",
      },
      {
        q: "How should I write a phone number?",
        a: "Any usual way; 010-1234-5678 is read digit by digit. It is still the hardest line on this page: Supertonic lost one digit of it, and our recogniser could not follow Mini at all. Listen to the result before you share it.",
      },
      {
        q: "Can it read Korean written in Latin letters?",
        a: "No, use Hangul. Romanised Korean such as annyeonghaseyo is read as if it were a foreign word. English names in a Korean sentence are safer in Hangul too: 유튜브 for YouTube.",
      },
    ],
  }),

  ar: ({ V, of, size, pct, human }) => ({
    title: `Arabic Text to Speech: Free Voices, No Harakat Needed`,
    description: `Free Arabic text to speech in your browser: ${V} voices for Modern Standard Arabic, with or without harakat. See what we tested, what fails and how to fix it.`,
    h1: "Arabic text to speech, with or without harakat",
    sub: `Paste ordinary Arabic, no vowel marks needed. ${V} free voices for Modern Standard Arabic, tested on digits, dates and the sounds learners fear.`,
    points: [
      `${V} voices for Standard Arabic`,
      "Works right to left, with or without harakat",
      "Your text is never uploaded by us",
    ],
    start: "supertonic-3",
    pick: {
      title: "What you get for Arabic, and what you do not",
      text: [
        `One model here speaks Arabic: Supertonic, in ten styles, ${size("supertonic-3")} on the first visit. It read ${num(of("supertonic-3").right)} of our ${of("supertonic-3").judged} lines right as typed. The two it missed are a greeting in Egyptian dialect and a line about YouTube, in which it shortened a vowel.`,
        "Use it for articles, lessons and messages in Standard Arabic. For a dialect, listen first: the voice does not know one.",
      ],
    },
    lines: {
      title: "The sounds were there. Now the digits are too.",
      text: [
        "The throat sounds, the emphatic letters and the silent l before sun letters all came through: الشمس is ash-shams, as it should be. Those are what a learner fears most.",
        "Digits are where it fell apart at first, and it made no difference whether we typed 25 or ٢٥. What we heard was closer to noise than to a wrong number. The site now writes them out as words before the voice starts, and both lines are read right, as are the date, the clock time and د. in front of a name.",
      ],
    },
    clarity: {
      title: "About as clear as the people we compared it with",
      text: [
        `Of the words Supertonic read, ${pct(of("supertonic-3").everyday)} were written down differently. For the Arabic speakers it was ${human}. Both numbers look high because Arabic can spell one sound in several ways and the recogniser does not always choose the one in the text.`,
      ],
    },
    voices:
      "Five female and five male styles. They share the same reading habits, so choose the one you like to listen to.",
    faq: [
      {
        q: "Do I need to add tashkeel (harakat)?",
        a: "No. The voice reads plain text. Add marks only to a word that comes out wrong; two lines above let you compare the same sentence with and without them.",
      },
      {
        q: "Is there an Egyptian, Gulf or Moroccan voice?",
        a: "No. The voice speaks Standard Arabic. In our Egyptian line it said إزيك and عامل إيه well, but not النهارده.",
      },
      {
        q: "Does it read numbers and dates?",
        a: "Yes, because it never sees them. 25 كتابا and ٢٥ كتابا both reach the voice as خمسة وعشرون كتابا, 8:30 as الثامنة والنصف, and د. as الدكتور. The number is matched to the gender of common nouns only, so check it in front of a rare one.",
      },
      {
        q: "Can I use it for the Quran?",
        a: "We advise against it. Recitation follows rules (tajwid) that this voice was not made for, and it can place a vowel wrongly without any sign that it did.",
      },
    ],
  }),

  hi: ({ V, M, of, size, pct, human }) => ({
    title: `Hindi Text to Speech: Free AI Voices for Devanagari`,
    description: `Free Hindi text to speech in your browser: ${V} voices from ${M} models. We tested lakhs, dates, Hinglish and Devanagari digits. Listen first, then save as MP3.`,
    h1: "Hindi text to speech for Devanagari text",
    sub: `Type or paste Hindi and pick one of ${V} free voices. Below: how they handle लाख, dates, डॉ. and a sentence with WhatsApp in it.`,
    points: [
      `${V} Hindi voices from ${M} models`,
      "२५ and 25 both accepted",
      "No sign-up, no limit",
    ],
    start: "kitten-tts-2-nano",
    pick: {
      title: "The small one, or the thorough one",
      text: [
        `KittenTTS Nano surprised us. At ${size("kitten-tts-2-nano")} it is the smallest neural model on this page and it still read ${num(of("kitten-tts-2-nano").right)} of ${of("kitten-tts-2-nano").judged} lines right. Priya, Ananya, Arjun and Vikram are its four voices. Supertonic managed ${num(of("supertonic-3").right)} and is the one to take for text with English words in it, if ${size("supertonic-3")} is not too much.`,
        "Nano's bigger sister Mini has the same four names and did worse here. Kokoro's four Hindi voices are a good second opinion on longer texts. We would not use eSpeak for Hindi at all: the recogniser hardly understood a line of it.",
      ],
    },
    lines: {
      title: "लाख, डॉ. and WhatsApp: a real message is harder than a textbook",
      text: [
        "Plain Hindi works. The dropped vowel in कमला, the breath in घोड़ा and घास and the joined letters of विद्यार्थी are read well by at least two voices each.",
        "Real messages mix in digits, short forms and English. The digits are taken care of: ₹12,50,000 defeated every voice at first, and is now written out as बारह लाख पचास हज़ार रुपये before any of them sees it. All four neural models read that. English is still open. Kokoro and KittenTTS leave English words out without a sound: कल की meeting का link lost both the meeting and the link, and only Supertonic said them. Write मीटिंग and लिंक, and Nano reads them too.",
      ],
    },
    clarity: {
      title: "Take these numbers with salt",
      text: [
        `Our recogniser is weak in Hindi. It misheard ${human} of the words when people spoke, partly because Hindi has several accepted spellings for one word (पांच, पाँच). The neural voices landed around ${pct(of("supertonic-3").everyday)}, below the people, but that says more about clean audio than about good Hindi. For this language your ears beat our chart.`,
      ],
    },
    voices:
      "Four voices each from Kokoro and the two KittenTTS sizes were made for Hindi. The ten Supertonic styles speak it as one of many languages.",
    faq: [
      {
        q: "Can I type Hindi in English letters (Hinglish)?",
        a: "No. Aap kaise hain came out as nonsense or silence with every voice. The same words in Devanagari, आप कैसे हैं, were read right by four of the five. Your phone keyboard or Google's Hindi input can convert them.",
      },
      {
        q: "Does it read numbers the Indian way, in lakh and crore?",
        a: "Yes. ₹12,50,000 is read बारह लाख पचास हज़ार रुपये, and ₹3,50,00,000 as तीन करोड़ पचास लाख रुपये. The rewriting happens on your device, so it works the same with every voice.",
      },
      {
        q: "Which voice should I use for a YouTube video?",
        a: "Listen to KittenTTS Nano and Kokoro first; both are under Apache 2.0, which allows monetised videos. Then write the English words in Devanagari, and listen to the whole file once before you upload.",
      },
    ],
  }),

  ru: ({ V, M, of, size, pct, n, human }) => ({
    title: `Russian Text to Speech: ${V} Free Voices Compared`,
    description: `Free Russian text to speech in your browser: ${V} voices compared on stress, ё, numbers and case endings. See which reads your text best and save it as MP3.`,
    h1: "Russian text to speech: stress, ё and case endings",
    sub: `${V} free voices for Russian text. All of them know that молоко is said malako. 1995 году is harder: a digit has no case ending, so we add one.`,
    points: [
      `${V} voices in ${M} models`,
      "Stress, ё and declined numbers tested",
      "MP3 or WAV, free",
    ],
    start: "kitten-tts-2-nano",
    pick: {
      title: "Our pick for Russian: KittenTTS",
      text: [
        `Both KittenTTS sizes speak very clear Russian. The recogniser misheard ${pct(of("kitten-tts-2-nano").everyday)} of what Nano said and ${pct(of("kitten-tts-2-mini").everyday)} for Mini, less than for recorded people. Nano is ${size("kitten-tts-2-nano")} and already selected above; move to Mini if you like its voices better.`,
        `Supertonic is the one to try if you want a wider choice of speakers (${num(n("supertonic-3"))} styles). Skip eSpeak: it is built from rules, and with Russian it lost whole words.`,
      ],
    },
    lines: {
      title: "Digits do not decline, so we do it for them",
      text: [
        "Vowel reduction, soft consonants and ы gave the KittenTTS voices and Supertonic no trouble. Nearly every number did, when we first ran this test. У меня 1 кошка was read один кошка, because the voice sees a digit and not the noun it belongs to.",
        "The site now reads the words around the number and writes out the ending: одна кошка, две собаки, на втором этаже, в пятой квартире. Every neural voice got those lines right. The rules go by prepositions and noun endings, so a long or unusual sentence can still get the wrong case. Then write the number in words yourself.",
      ],
    },
    clarity: {
      title: "Two voices clearer than recorded people",
      text: [
        `People recorded for the comparison set reached ${human} misheard words. The two KittenTTS voices stayed below that, Piper and Supertonic came to about twice that. eSpeak was at ${pct(of("espeak-ng").everyday)}: about one word in four gone.`,
      ],
    },
    voices:
      "Olga, Tatiana, Sergei and Alexei belong to KittenTTS Nano; Anastasia, Natasha, Dmitri and Ivan to Mini. Denis is Piper's.",
    faq: [
      {
        q: "Can I mark the stress in a word?",
        a: "You can type the mark (за́мок, замо́к), but do not count on it. A recogniser cannot tell the two words apart, so we put both versions up for you to compare in the line about замок. A synonym is the safe way out.",
      },
      {
        q: "Do I have to type ё?",
        a: "It is a good habit. Listen to все съела against всё съела in our second pair of clips: for a reader the dots are optional, for a voice they are the difference between two words.",
      },
      {
        q: "Does it read ул., д. and т. е.?",
        a: "Yes. In our address line they are written out as улица, дом and то есть before the voice starts, and every neural voice read it right. Only eSpeak did not.",
      },
    ],
  }),
  fr: ({ V, M, of, size, pct, n, human }) => ({
    title: `French Text to Speech: ${V} Free Voices, Tested`,
    description: `Free French text to speech online. ${V} voices tested on liaison, nasal vowels, 18h45, 91 and XVIIe siècle. Listen in your browser, save as MP3, no account.`,
    h1: "French text to speech that knows its liaisons",
    sub: `Les amis with a z, les héros without one: ${V} free French voices, checked on the things that give a machine away.`,
    points: [
      `${V} French voices, ${M} models`,
      "Liaison, silent letters and numbers tested",
      "MP3 and WAV download",
    ],
    start: "kitten-tts-2-nano",
    pick: {
      title: "A good French voice in one short download",
      text: [
        `The tool opens with KittenTTS Nano. It read ${num(of("kitten-tts-2-nano").right)} of ${num(of("kitten-tts-2-nano").judged)} lines right, as many as any other voice here, was misheard least on ordinary text (${pct(of("kitten-tts-2-nano").everyday)}) and needs only ${size("kitten-tts-2-nano")}. Juliette, Gabriel and Nicolas are its voices; KittenTTS Mini adds ${num(n("kitten-tts-2-mini"))} more.`,
        "Supertonic is better with the English that slips into French: it was the only model to say mail and week-end as words instead of spelling them out. It slipped on 18h45 and on a phone number, though. Kokoro has one French voice, Siwis.",
      ],
    },

    lines: {
      title: "Liaison works. Now 18h45 does too.",
      text: [
        "All five neural models linked les amis and États-Unis correctly, and left the gap in les héros. The old complaint that computers cannot do French liaison no longer holds.",
        "The weak spot was anything a French reader expands without thinking. XVIIe siècle, 2e étage and 18h45 went wrong with every voice in our first run, often as dix-huit h quarante-cinq, with the letter h spoken. The site now writes them out first. All five neural models read the century and the floor, and four of them the train times.",
      ],
    },
    clarity: {
      title: "How much of a French sentence gets through",
      text: [
        `French is full of words that sound alike, so even people do not score zero: ${human} of what French speakers said was written down differently, a verb ending here, a plural there. Supertonic stood at ${pct(of("supertonic-3").everyday)} and Kokoro at ${pct(of("kokoro-82m").everyday)}. The rule-based eSpeak, at ${pct(of("espeak-ng").everyday)}, is hard to follow in French.`,
      ],
    },
    voices:
      "The KittenTTS, Kokoro and Piper voices were made for French. Supertonic's ten styles speak French as one language among many.",
    faq: [
      {
        q: "Is there a Canadian French voice?",
        a: "No. Kokoro, KittenTTS, Piper and eSpeak use the pronunciation rules of France, and Supertonic has one French setting without a country. For Belgium and Switzerland, type septante and nonante as words, because 70 and 90 are read soixante-dix and quatre-vingt-dix.",
      },
      {
        q: "How do I write times, dates and ordinals for a voice?",
        a: "The usual way. 18h45, 2e étage, XVIIe siècle and 1er avril are turned into words before the voice starts. Phone numbers such as 01 42 68 53 00 are read in pairs; only Supertonic and eSpeak slipped on ours.",
      },
      {
        q: "Does it tell fils (sons) from fils (wires)?",
        a: "Judge for yourself: our test line has both in one sentence. A speech recogniser writes them the same way, so we give no verdict. Garçons and câbles avoid the question.",
      },
    ],
  }),

  de: ({ V, M, of, size, pct, human }) => ({
    title: `German Text to Speech: ${V} Free Voices, Tested`,
    description: `Free German text to speech in your browser with ${V} voices. Tested on umlauts, long compounds, z. B., 3. Oktober and 14:45 Uhr. Play every result, save yours as MP3.`,
    h1: "German text to speech, umlauts and all",
    sub: `${V} free German voices. Geschwindigkeitsbegrenzung was never much trouble for them. The 3. Oktober was.`,
    points: [
      `${V} voices, ${M} models`,
      "Compounds, ordinals and abbreviations tested",
      "Runs on your own computer",
    ],
    start: "kitten-tts-2-nano",
    pick: {
      title: "A quick German voice, and a careful one",
      text: [
        `The tool opens with KittenTTS Nano, because ${size("kitten-tts-2-nano")} is a small price for four clear voices: Anna, Mia, Lukas and Paul. It read ${num(of("kitten-tts-2-nano").right)} of our ${num(of("kitten-tts-2-nano").judged)} lines right as typed.`,
        `Supertonic is the careful one, at ${size("supertonic-3")}. It read ${num(of("supertonic-3").right)} lines right, was misheard less, and it is the one to use for a text full of English words: das Meeting ist gecancelt was no trouble. Its one slip was in a phone number, noll for the digit 0. Thorsten, an open German voice you may know from home assistants, is here through Piper, but it slurred consonants in several lines.`,
      ],
    },

    lines: {
      title: "Compounds pass, and now ordinals do too",
      text: [
        "In our first run, am 3. Oktober became am drei Oktober with four of the six models. z. B. was read as two letters. After 14:45 Uhr, three voices said Uhr a second time. German long words, on the other hand, were mostly fine.",
        "The site now writes these out before the voice starts: am dritten Oktober, zum Beispiel, vierzehn Uhr fünfundvierzig. All six models then read the price, five the date and the time. You see the text each voice was given under every line.",
      ],
    },

    clarity: {
      title: "Plain German, plainly spoken",
      text: [
        `On sentences without digits the recogniser misheard ${pct(of("supertonic-3").everyday)} of Supertonic's words and ${pct(of("kitten-tts-2-nano").everyday)} with KittenTTS Nano. German speakers recorded for the same test came to ${human}. Pocket TTS sounds lively, but now and then leaves out part of a sentence.`,
      ],
    },
    voices:
      "They all aim at the standard German of Germany. Same sentence for each, so differences in pace and tone stand out.",
    faq: [
      {
        q: "Are there Austrian or Swiss German voices?",
        a: "No. All voices speak standard German. For Swiss spelling, change ss back to ß where Germany writes it (Strasse to Straße), because the letter tells the voice how long the vowel is. Swiss German dialect is not supported.",
      },
      {
        q: "Can I use the voices for a German podcast or video?",
        a: "Yes, every German voice here has a license that allows commercial use. KittenTTS is Apache 2.0, Thorsten is public domain (CC0), Pocket TTS asks for credit, and Supertonic's license lists a few forbidden uses.",
      },
      {
        q: "What should I change in a text before I press Speak?",
        a: "Not much. Ordinals (3.), abbreviations (z. B., usw., d. h.), times and euro amounts are written out for you. English words are what is left: Team or gecancelt came out wrong with four of the six models, and the line was right once we typed Tiem, Miting and abgesagt.",
      },
    ],
  }),

  pt: ({ V, M, of, size, pct, human }) => ({
    title: `Portuguese Text to Speech: ${V} Free Voices`,
    description: `Free Portuguese text to speech, mostly Brazilian: ${V} voices tested on ão, the letter x, reais, 14h30 and autocarro. Plays in your browser, MP3 download.`,
    h1: "Portuguese text to speech, mostly Brazilian",
    sub: `${V} free voices for Portuguese. Most were made for Brazil, and we say which. All of them had to say xícara, pães and R$ 1.250,50.`,
    points: [
      `${V} voices from ${M} models`,
      "Brazilian accent, European words tested",
      "No account, no watermark",
    ],
    start: "kitten-tts-2-nano",
    pick: {
      title: "KittenTTS is ahead in Portuguese",
      text: [
        `Here the choice is easy. KittenTTS Nano read all ${num(of("kitten-tts-2-nano").judged)} of our lines right, as typed, and Mini ${num(of("kitten-tts-2-mini").right)}. Both were misheard least on normal text (${pct(of("kitten-tts-2-nano").everyday)}). The tool opens with Nano, ${size("kitten-tts-2-nano")}: Juliana, Larissa, Gustavo and Caio.`,
        `The gap to the others is wide. Kokoro blurred short words (Rio, mãe), and Piper's Faber was misheard on ${pct(of("piper").everyday)} of everyday words. If you know those two from English, do not expect the same here.`,
      ],
    },

    lines: {
      title: "From xícara to R$ 1.250,50",
      text: [
        "Táxi, próximo, exame, caixa and xícara in one breath: the KittenTTS voices and Kokoro got all five sounds of x. Avó and avô stayed apart, and every neural voice read 2º andar as segundo.",
        "R$ was the weak spot. In our first run it came out as real dólar, or as rubble, and 14h30 was read with a spoken h. The site now writes reais and horas before the voice starts. Six of the seven models then read the price right, and five both times.",
      ],
    },
    clarity: {
      title: "From very clear to hard to follow",
      text: [
        `From ${pct(of("kitten-tts-2-mini").everyday)} to ${pct(of("espeak-ng").everyday)}: that is how far apart the voices are in Portuguese, so the one you pick matters. The Brazilian speakers in the comparison set were at ${human}. KittenTTS and Supertonic stayed below that, the other four did not.`,
      ],
    },
    voices:
      "Kokoro, KittenTTS, Piper and eSpeak speak Brazilian Portuguese. Supertonic and Pocket TTS have one setting that is simply called Portuguese.",
    faq: [
      {
        q: "Is there a European Portuguese voice?",
        a: "Not a dedicated one. Four of the seven models read autocarro, telemóvel and comboio correctly, but most say them with a Brazilian accent. For an audience in Portugal, listen to Supertonic first.",
      },
      {
        q: "How do I write prices and times?",
        a: "The way you always do. R$ 1.250,50 is read mil duzentos e cinquenta reais e cinquenta centavos, and 14h30 quatorze horas e trinta minutos. If you prefer catorze, type it as a word.",
      },
      {
        q: "How are phone numbers read?",
        a: "Digit by digit, with a pause between the groups. Watch area codes with a double digit: in 11 3456-7890, five of the seven models lost one um or both. Supertonic and KittenTTS Nano said them all.",
      },
    ],
  }),

  it: ({ V, M, of, size, pct, human }) => ({
    title: `Italian Text to Speech Online: ${V} Free Voices`,
    description: `Free Italian text to speech: ${V} voices from ${M} models, tested on nonno and nono, gli and gnocchi, prìncipi and princìpi. Runs in your browser, MP3 download.`,
    h1: "Italian text to speech with proper double letters",
    sub: `Nonno or nono, palla or pala? ${V} free Italian voices, and our notes on who keeps them apart.`,
    points: [
      `${V} Italian voices to hear`,
      "Double letters, gli and accents tested",
      "Free download as MP3",
    ],
    start: "kitten-tts-2-nano",
    pick: {
      title: "Start with KittenTTS, step up to Kokoro",
      text: [
        `KittenTTS Nano is the voice you meet first here. It is ${size("kitten-tts-2-nano")}, and on ordinary Italian text it was misheard on only ${pct(of("kitten-tts-2-nano").everyday)} of the words, the lowest figure in this test.`,
        `Kokoro got further on the hard lines: ${num(of("kokoro-82m").right)} of ${num(of("kokoro-82m").judged)} right as typed, the same as KittenTTS Mini and Supertonic. Sara and Nicola are its Italian voices. We would leave Pocket TTS aside for Italian: it dropped or garbled words in most of our lines.`,
      ],
    },

    lines: {
      title: "Giovanni XXIII, 3º piano, 14:45: no trouble",
      text: [
        "Italian is kind to these voices. Even in our first run, at least four of the seven models read ventitreesimo from XXIII, terzo from 3º and quattordici e quarantacinque from 14:45.",
        "Two things failed across the board: the euro sign was read out as simbolo dell'euro, and phone numbers turned into thousands. The site now writes both out before the voice starts, and chili and centimetri for kg and cm. Every model reads the floor and the train time, five of the seven the price.",
      ],
    },
    clarity: {
      title: "Listening to ten everyday Italian sentences",
      text: [
        `Supertonic was misheard on ${pct(of("supertonic-3").everyday)} of the words, Kokoro on ${pct(of("kokoro-82m").everyday)}, and Italian speakers on ${human}. On paper that makes the voices clearer than people. Mostly it means that a machine listener likes clean audio with an even pace.`,
      ],
    },
    voices:
      "Francesca, Giulia, Chiara, Alessandro and the others with Italian names were made for Italian; F1 to M5 are Supertonic's shared styles.",
    faq: [
      {
        q: "How do I show the voice where the stress goes?",
        a: "Write the accent: prìncipi for princes, princìpi for principles. Our stress line lets you hear both spellings with every voice. Final accents (città, perché) should always be there.",
      },
      {
        q: "How are prices and phone numbers read?",
        a: "€ 1.250,50 becomes milleduecentocinquanta euro e cinquanta centesimi, so you no longer hear simbolo dell'euro. Phone numbers are read digit by digit, with a pause between the groups.",
      },
      {
        q: "Does it cope with English words in Italian text?",
        a: "Mostly. Download, file, link and weekend were fine. Team tripped every voice but Supertonic's, so squadra is safer.",
      },
    ],
  }),
};

export function languageNotes(code: string): LanguageNotes {
  const write = NOTES[code];
  const about = ABOUT[code];
  if (!write || !about) throw new Error(`No page text for ${code}`);
  const f = languageFacts(code);
  const pct = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`;
  const voices = voicesForLanguage(code);
  const c: Ctx = {
    V: f.voices,
    M: f.models,
    of: (id) => {
      const m = f.t.models.find((x) => x.model === id);
      if (!m) throw new Error(`${code}: ${id} was not tested`);
      return m;
    },
    size: (id) => sizeRange(f.bytes(id)),
    pct,
    n: (id) => voices.filter((v) => v.model.id === id).length,
    human: pct(f.t.human.everyday),
  };
  const w = write(c);
  return { ...w, title: `${w.title} · ${SITE_NAME}`, about };
}
