// Copy of the five English task pages (robot voice, PDF, pronunciation, audiobook, voice-over).
// Every claim here is something the tool does or a number from the registry; nothing is invented.
import { counts, languageLabel } from "./data";
import { espeakVoices, taskVoices } from "./voices";

export interface TaskCopy {
  lead: string;
  /** Short reasons to use the page, shown as a row under the lead. */
  trust: string[];
  features: { title: string; text: string }[];
  steps: { title: string; text: string }[];
  uses: { title: string; text: string }[];
  faq: { q: string; a: string }[];
  /** Show the speed-per-model table (pages that make long audio). */
  speed?: boolean;
}

const NEVER = "Nothing you type or load is uploaded by us.";
const eVoices = espeakVoices();
const eLangs = [...new Set(eVoices.map((v) => v.lang))];
const commercial = taskVoices().filter((v) => v.commercial);

export const TASK_COPY: Record<
  "robot" | "pdf" | "pronunciation" | "audiobook" | "voiceover",
  TaskCopy
> = {
  robot: {
    lead: "Type a line and hear it as a robot. Change pitch, speed, ring modulation, bit depth and echo while it plays, then download MP3 or WAV.",
    trust: [
      "Free, no sign-up",
      "Effects change live",
      "MP3 and WAV download",
      "Runs on your device",
    ],
    features: [
      {
        title: "Real robot sound, not a filter on a person",
        text: "The base voice is eSpeak NG, a formant speech synthesizer. It sounds mechanical by design, which is what makes it a good starting point for a robot.",
      },
      {
        title: "Seven controls you can hear change",
        text: "Speed (words per minute), pitch, ring modulation, bit depth, sample hold, echo delay and echo feedback. The effects are applied to the sound you already made, so moving a slider changes it at once.",
      },
      {
        title: "Four presets to start from",
        text: "Clean, Dalek-style ring, Old computer and Cave robot. Pick one, then adjust it by ear.",
      },
      {
        title: `${eVoices.length} voices in ${eLangs.length} languages`,
        text: `A robot can speak ${eLangs.map((l) => languageLabel(l)).join(", ")}. Each is one eSpeak NG voice.`,
      },
    ],
    steps: [
      {
        title: "Type a line",
        text: "Write what the robot should say, pick a language and press Speak.",
      },
      {
        title: "Shape the sound",
        text: "Choose a preset or move the sliders: ring modulation for a metallic buzz, bit depth and sample hold for an old computer, echo for a big room.",
      },
      {
        title: "Download it",
        text: "Play it with the effects, then download WAV for editing or MP3 for sharing.",
      },
    ],
    uses: [
      {
        title: "Videos and games",
        text: "Robot dialogue, computer voices and announcements for a character who is not human.",
      },
      {
        title: "Streams and podcasts",
        text: "Intros, stingers and a recurring robot character.",
      },
      {
        title: "Presentations and school projects",
        text: "A robot narrator for a talk, a science fair or a short film.",
      },
      {
        title: "Ringtones and alerts",
        text: "Short spoken alerts with a machine feel, saved as MP3.",
      },
    ],
    faq: [
      {
        q: "How do I make a robot voice from text?",
        a: "Type your text, press Speak, then try a preset such as Dalek-style ring or Old computer. Adjust the sliders until it sounds right and download it as MP3 or WAV.",
      },
      {
        q: "Is the robot voice generator free?",
        a: `Yes. There is no sign-up and no daily limit. ${NEVER}`,
      },
      {
        q: "Why does it sound so robotic?",
        a: "The base voice is eSpeak NG, a formant synthesizer that builds speech from rules instead of recordings. That is the point here. For a natural human voice use the main text to speech page.",
      },
      {
        q: "Can I use the audio in a video or game?",
        a: `The eSpeak NG voices are listed with the license GPL-3.0-or-later and marked as allowing commercial use in our registry (${eVoices.length} voices). The details and the credit line are on the licenses page. This is a summary, not legal advice.`,
      },
      {
        q: "Is this a live voice changer?",
        a: "No. It does not use your microphone. It turns typed text into a robot voice; it does not change your own voice.",
      },
    ],
  },

  pdf: {
    lead: "Open a PDF and listen to it with the current sentence highlighted. Skip headers and footers, choose the pages, and download the audio as MP3 when it is done.",
    trust: [
      "Free, no sign-up",
      "Highlighted sentence",
      "Page range and header skip",
      "MP3 and WAV download",
    ],
    features: [
      {
        title: "Follow along",
        text: "The sentence being read is highlighted, so you can listen while you read or find your place again after a break.",
      },
      {
        title: "Skip headers and footers",
        text: "Lines that repeat on every page, such as page numbers and running titles, are left out by default so they are not read aloud. Switch it off if you want them.",
      },
      {
        title: "Choose the pages",
        text: "Read the whole file or only a page range, for example one chapter of a long report.",
      },
      {
        title: `${counts.n_voices} voices to choose from`,
        text: `Pick any of the ${counts.n_voices} voices in the text-to-speech tool under the PDF. The measured speed of each model is below, so you can choose one that keeps up with a long document.`,
      },
    ],
    steps: [
      {
        title: "Choose a PDF",
        text: "Pick a file. It is opened in your browser; the text is read from the file locally.",
      },
      {
        title: "Set the pages",
        text: "Choose the first and last page and decide whether to skip headers and footers. The text appears in the box below.",
      },
      {
        title: "Press Speak",
        text: "Listening starts after the first piece is ready. Long documents are made piece by piece on your device, and you can download the audio when it is finished.",
      },
    ],
    uses: [
      {
        title: "Papers and reports",
        text: "Listen to a paper or a long report while you walk or cook.",
      },
      {
        title: "Study notes and textbooks",
        text: "Hear a chapter once more after you have read it.",
      },
      {
        title: "Following long text",
        text: "Hearing text while the sentence is highlighted can make long documents easier to follow.",
      },
      {
        title: "PDF to MP3",
        text: "Turn a document into an audio file you can copy to a phone.",
      },
    ],
    faq: [
      {
        q: "Is my PDF uploaded?",
        a: "Not by us. The file is opened and read in your browser, and the speech is made on your device.",
      },
      {
        q: "Can it read scanned PDFs?",
        a: "No. A scan is a picture, and the reader has no OCR: it only reads text that is in the file.",
      },
      {
        q: "How do I turn a PDF into an MP3?",
        a: "Load the PDF, choose the pages, press Speak and wait until the audio is finished, then press MP3 under the text box. The file is made on your device.",
      },
      {
        q: "Are headers, footers and page numbers read aloud?",
        a: "Not by default. Lines that repeat on the pages are detected and skipped; the option can be switched off.",
      },
      {
        q: "How long a PDF can it read?",
        a: "Long documents are fine: the text is spoken piece by piece, so it does not need the whole file turned into audio first. The time depends on the voice and on your device; the speed of each model is measured below.",
      },
    ],
    speed: true,
  },

  pronunciation: {
    lead: `Type a word or a short phrase, see its sounds in IPA and hear it at normal and slow speed, in ${eVoices.length} voices across ${eLangs.length} languages.`,
    trust: [
      "IPA for every accent",
      "Normal and slow",
      "Free, no sign-up",
      "No microphone needed",
    ],
    features: [
      {
        title: "Hear it, slowly",
        text: "Each voice has a Normal and a Slow button, so you can catch the individual sounds of a long or unfamiliar word.",
      },
      {
        title: "IPA, not just audio",
        text: "The sounds are shown in the International Phonetic Alphabet (IPA), as produced by the same engine that speaks. Useful for dictionaries, language study and teaching.",
      },
      {
        title: "Compare accents",
        text: "American and British English side by side, and one voice for each of German, Spanish, French, Hindi, Italian, Portuguese (Brazil) and Russian.",
      },
      {
        title: "Phrases and names",
        text: "Not only single words: try a short phrase, a place name or a term from your field.",
      },
    ],
    steps: [
      {
        title: "Type a word",
        text: "A word or a short phrase, in the language you want to hear.",
      },
      {
        title: "Read the IPA",
        text: "Press Show pronunciation. Each accent shows its sounds between slashes.",
      },
      {
        title: "Listen",
        text: "Press Normal or Slow on any voice, as often as you like.",
      },
    ],
    uses: [
      {
        title: "Language learners",
        text: "Check how a word sounds before you say it, and compare it with your own.",
      },
      {
        title: "Teachers",
        text: "Show the IPA and play a word slowly for the class.",
      },
      {
        title: "Names and brands",
        text: "Hear a place, a product or a technical term.",
      },
      {
        title: "Writers and presenters",
        text: "Check a word you have only ever read.",
      },
    ],
    faq: [
      {
        q: "How do I use the pronunciation generator?",
        a: "Type a word, press Show pronunciation to see the IPA of each accent, then press Normal or Slow to hear it.",
      },
      {
        q: "Does it check how I pronounce a word?",
        a: "No. It does not use your microphone and it does not listen to you. It shows and plays how the word is spoken; you compare it with your own pronunciation.",
      },
      {
        q: "How accurate is the pronunciation?",
        a: "The voices follow eSpeak NG's pronunciation rules and dictionaries, which are good for common words and can be off for names, loanwords and unusual spellings. Treat it as a guide and confirm important words in a dictionary.",
      },
      {
        q: "Which languages and accents are there?",
        a: `${eVoices.length} voices: ${eVoices.map((v) => v.name).join(", ")}.`,
      },
      {
        q: "Is it free?",
        a: `Yes, with no sign-up and no limit. ${NEVER}`,
      },
    ],
  },

  audiobook: {
    lead: "Turn an EPUB or long text into an audiobook: one MP3 per chapter, made on your device. Finished chapters are kept, so a long job can be continued later.",
    trust: [
      "EPUB or pasted text",
      "One MP3 per chapter",
      "Resume where you stopped",
      "Nothing uploaded by us",
    ],
    features: [
      {
        title: "Chapters found for you",
        text: "An EPUB keeps its section titles. In plain text, a new chapter starts at a line beginning with Chapter, Part, Book, Prologue or Epilogue. Untick any you do not want.",
      },
      {
        title: "One MP3 per chapter",
        text: "Each chapter is its own file, numbered and named by title, so you can listen as you go and the files stay small. Download one, or all of them.",
      },
      {
        title: "Resume after a break",
        text: "Finished chapters are saved on this device. Close the page, come back, load the same book and press Continue to make only what is missing.",
      },
      {
        title:
          commercial.length === counts.n_voices
            ? `${counts.n_voices} voices, all with commercial-use licenses`
            : `${counts.n_voices} voices, ${commercial.length} marked for commercial use`,
        text: "Pick any voice. If you plan to publish the result, choose one marked for commercial use and read its license.",
      },
    ],
    steps: [
      {
        title: "Add your book",
        text: "Choose an EPUB or a text file, or paste text. Chapters are listed with their titles.",
      },
      {
        title: "Choose chapters and a voice",
        text: "Untick what you do not want and pick one voice for the whole book.",
      },
      {
        title: "Make the audiobook",
        text: "Press the button and watch the chapters finish. Download each MP3, or all of them.",
      },
    ],
    uses: [
      {
        title: "Your own writing",
        text: "Hear a draft or a novel as a listener would.",
      },
      {
        title: "Public-domain books",
        text: "Turn a free EPUB into something you can listen to on a walk.",
      },
      {
        title: "Study material",
        text: "Make audio of notes and long readings.",
      },
      {
        title: "Accessibility",
        text: "A listening copy of a text for someone who finds long reading hard.",
      },
    ],
    faq: [
      {
        q: "Is my book uploaded?",
        a: "Not by us. The EPUB or text is read and spoken in your browser, and the MP3 files are made on your device.",
      },
      {
        q: "What if I close the page halfway?",
        a: "Finished chapters are kept on this device. Open the page again, load the same book and press Continue to make only the chapters that are missing.",
      },
      {
        q: "Which EPUB files work?",
        a: "EPUB files that contain readable text. Files protected by DRM cannot be opened, because the page cannot decrypt them; the page then reports that no readable text was found.",
      },
      {
        q: "How long does it take?",
        a: "It depends on the voice and on your device. Each model's measured speed is in the table below and on the arena page.",
      },
      {
        q: "Can I sell or publish the audiobook?",
        a: "It depends on the voice you chose. Voices marked for commercial use have a license that allows it, and some need a credit line. Check the voice on the licenses page. This is a summary, not legal advice.",
      },
    ],
    speed: true,
  },

  voiceover: {
    lead: "Write your lines, give each a voice and a pause, see them on a timeline, and export MP3 or WAV with an SRT timing file for your video editor.",
    trust: [
      "Free, no sign-up",
      "A voice for each line",
      "MP3, WAV and SRT",
      "Commercial-use filter",
    ],
    features: [
      {
        title: "A different voice on every line",
        text: "Make a dialogue or a narrator plus a character. Each line has its own voice and its own pause after it.",
      },
      {
        title: "Timeline you can see",
        text: "After you generate, the lines are laid out on a timeline with their real lengths, so you know how long the voice-over runs.",
      },
      {
        title: "Timing file for your editor",
        text: "Download an SRT file with the start and end of every line, to use as subtitles or to place clips in your video editor.",
      },
      {
        title: "Commercial-use filter",
        text: `On by default, so you only see voices with a license that allows commercial use${commercial.length === counts.n_voices ? " (today that is all of them, because we do not offer non-commercial voices)" : ` (${commercial.length} of ${counts.n_voices})`}. Turn it off to see them all.`,
      },
    ],
    steps: [
      {
        title: "Write your lines",
        text: "One line per scene or sentence. Choose a voice and a pause for each; reorder them with the arrows.",
      },
      {
        title: "Generate",
        text: "Press Generate. Each line is made on your device, then play the whole timeline.",
      },
      {
        title: "Export",
        text: "Download one MP3 or WAV of the whole voice-over, and the SRT with the timing.",
      },
    ],
    uses: [
      {
        title: "YouTube and explainer videos",
        text: "A narrator for a video, with the script split into lines that match the scenes.",
      },
      {
        title: "Slides and training",
        text: "Voice a presentation or a course, slide by slide.",
      },
      {
        title: "Ads and social clips",
        text: "Short voice-overs where the timing matters.",
      },
      {
        title: "Games and animation",
        text: "Placeholder or final lines for characters, with a different voice for each.",
      },
    ],
    faq: [
      {
        q: "Is this AI voice over generator free?",
        a: `Yes. There is no sign-up and no limit. ${NEVER}`,
      },
      {
        q: "Can I use the voice-over commercially, for example on YouTube?",
        a: "It depends on the voice. The checkbox at the top limits the list to voices whose license allows commercial use. Some of those need a credit line, which the licenses page gives for each voice. This is a summary, not legal advice.",
      },
      {
        q: "What is the SRT file for?",
        a: "It lists when each line starts and ends. Video editors can import it as subtitles, or you can use the times to place the audio and clips.",
      },
      {
        q: "Can I use more than one voice?",
        a: "Yes. Every line has its own voice, so you can alternate between a narrator and characters.",
      },
      {
        q: "Does it clone voices?",
        a: "No. It only uses the listed voices; it does not copy a person's voice.",
      },
    ],
    speed: true,
  },
};
