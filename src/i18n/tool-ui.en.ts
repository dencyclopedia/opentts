// Text of the tool island (the speak box, voice picker, settings). English is the source and is
// bundled with the island; the other languages live in tool-ui.ts and are passed in as a prop by
// the localized pages, so a visitor only loads one language.
export interface ToolUi {
  /** BCP 47 code used for number and language-name formatting. */
  locale: string;
  closeLabel: string;
  dismissLabel: string;
  changeVoice: string;
  /** Short visible label on the voice button. */
  voiceLabel: string;
  offline: string;
  /** {size}: what the first run downloads. */
  firstUse: string;
  textLabel: string;
  placeholder: string;
  /** One-click starter texts for an empty box (a short natural sentence in the page language). */
  examples: { label: string; items: { label: string; text: string }[] };
  more: string;
  speak: string;
  speakAgain: string;
  pause: string;
  play: string;
  stop: string;
  cancel: string;
  privateLine: string;
  readyAria: string;
  gpuFallback: string;
  status: {
    gettingReady: string;
    preparing: string;
    starting: string;
    playing: string;
    /** {i} and {n}. */
    playingParts: string;
    paused: string;
    /** {audio}, {gen}, {device}. */
    generated: string;
    done: string;
    /** {pct}. */
    liveReady: string;
  };
  device: { webgpu: string; cpu: string; cpuShort: string };
  errors: Record<
    "oom" | "download" | "unsupported" | "offline" | "storage" | "other",
    { title: string; body: string }
  >;
  /** Long texts: {audio} {need} {free} {limit} {pct} {elapsed} {eta} {done} {total}. */
  long: {
    estimate: string;
    need: string;
    low: string;
    trimmed: string;
    progress: string;
    progressNoEta: string;
    exporting: string;
    resumeTitle: string;
    resumeBody: string;
    resumeDone: string;
    continue: string;
    open: string;
    discard: string;
  };
  tryAgain: string;
  freeSpace: string;
  useAnother: string;
  /** {code}. */
  errorCode: string;
  slow: string;
  /** {name}. */
  slowTry: string;
  /** {name}. */
  switchTo: string;
  /** {labels} and {model}. */
  settingDropped: string;
  playback: string;
  playbackPosition: string;
  shortcuts: {
    title: string;
    speak: string;
    speakFromCursor: string;
    clickSentence: string;
    replay: string;
    playPause: string;
    thisList: string;
  };
  morePanel: {
    aria: string;
    /** {model}. */
    modelSettings: string;
    reset: string;
    general: string;
    forEvery: string;
    format: string;
    mp3: string;
    wav: string;
    pauseBetween: string;
    /** {device}. */
    using: string;
    chosenLater: string;
    noWebgpu: string;
    cpuToggle: string;
    downloaded: string;
  };
  settings: Record<string, { label: string; help?: string }>;
  picker: {
    /** {name}. */
    preview: string;
    title: string;
    search: string;
    searchPlaceholder: string;
    language: string;
    allLanguages: string;
    model: string;
    all: string;
    filters: string;
    commercial: string;
    small: string;
    recent: string;
    noMatch: string;
    downloaded: string;
    female: string;
    male: string;
    accents: Record<string, string>;
  };
  manager: {
    title: string;
    help: string;
    loading: string;
    empty: string;
    /** {name}. */
    deleteAria: string;
    delete: string;
    /** {size}. */
    total: string;
  };
}

export const TOOL_UI_EN: ToolUi = {
  locale: "en-US",
  closeLabel: "Close",
  dismissLabel: "Dismiss",
  changeVoice: "Change voice",
  voiceLabel: "Voice",
  offline: "Offline",
  firstUse:
    "The first time, this voice downloads about {size}. After that it starts from your device.",
  textLabel: "Text to speak",
  placeholder: "Type or paste the text you want to hear.",
  examples: {
    label: "Try one:",
    items: [
      {
        label: "A greeting",
        text: "Hello! This voice is running right here in your browser, and nothing you type leaves your device.",
      },
      {
        label: "A story opening",
        text: "The lighthouse keeper climbed the last step, lit the lamp, and watched the fog roll slowly out to sea.",
      },
      {
        label: "A tongue twister",
        text: "She sells seashells by the seashore, and the shells she sells are surely seashells.",
      },
    ],
  },
  more: "More",
  speak: "Speak",
  speakAgain: "Speak again",
  pause: "Pause",
  play: "Play",
  stop: "Stop",
  cancel: "Cancel",
  privateLine: "Runs on your device",
  readyAria: "Getting the voice ready",
  gpuFallback:
    "Your graphics card produced noise with this model, switched to the processor. Slower, but it works.",
  status: {
    gettingReady: "Getting the voice ready for the first time…",
    preparing: "Loading the voice from this device, nothing is downloaded…",
    starting: "Making the first words…",
    playing: "Playing",
    playingParts: "Playing · generated {i} of {n} parts",
    paused: "Paused",
    generated: "Generated {audio} s of audio in {gen} s ({device})",
    done: "Done",
    liveReady: "Getting the voice ready, {pct}%",
  },
  device: { webgpu: "WebGPU", cpu: "the processor", cpuShort: "processor" },
  errors: {
    oom: {
      title: "Not enough memory or storage",
      body: "This voice needs more memory or storage than is free right now. Free up space, or try a smaller voice.",
    },
    download: {
      title: "The download did not finish",
      body: "Check your connection and try again. A download that stopped halfway is not kept.",
    },
    unsupported: {
      title: "This voice cannot run in this browser",
      body: "Your browser has neither WebGPU nor WebAssembly support for this voice. Try another voice or a current browser.",
    },
    offline: {
      title: "You are offline",
      body: "Connect to download this voice once. After that it works without a connection.",
    },
    storage: {
      title: "This device ran out of storage",
      body: "The audio of this long text no longer fits in this browser's storage. What was finished is kept: download it, or free up space and run the rest again.",
    },
    other: {
      title: "Something went wrong",
      body: "The voice stopped unexpectedly. You can try again or use another voice.",
    },
  },
  long: {
    estimate:
      "A long text: about {audio} of audio. You can listen while it is made; keep this tab open until it finishes.",
    need: " It needs about {need} of free space on this device.",
    low: " It needs about {need}, but only {free} is free: free up space or shorten the text.",
    trimmed: "The text was cut at {limit} characters.",
    progress: "Generated {pct}% · {elapsed} so far · about {eta} left",
    progressNoEta: "Generated {pct}% · {elapsed} so far",
    exporting: "Preparing the file… {pct}%",
    resumeTitle: "A long run is still on this device",
    resumeBody: "{done} of {total} characters were spoken.",
    resumeDone: "{total} characters, audio ready to play or download.",
    continue: "Continue",
    open: "Play",
    discard: "Delete it",
  },
  tryAgain: "Try again",
  freeSpace: "Free up space",
  useAnother: "Use another voice",
  errorCode: "Error code: {code}",
  slow: "This voice is slow on your device.",
  slowTry: " Try {name}, a smaller download.",
  switchTo: "Switch to {name}",
  settingDropped: "Not available for {model}: {labels}.",
  playback: "Playback",
  playbackPosition: "Playback position",
  shortcuts: {
    title: "Keyboard shortcuts",
    speak: "Speak",
    speakFromCursor: "Speak from the sentence at the cursor",
    clickSentence: "Click a sentence",
    replay: "Replay from there (while it has audio)",
    playPause: "Play or pause (when not typing)",
    thisList: "This list",
  },
  morePanel: {
    aria: "More settings",
    modelSettings: "{model} settings",
    reset: "Reset to defaults",
    general: "General",
    forEvery: "For every voice",
    format: "Download format",
    mp3: "MP3 (small)",
    wav: "WAV (lossless)",
    pauseBetween: "Pause between sentences",
    using: "Using {device}.",
    chosenLater: "The device is chosen when you first speak.",
    noWebgpu: "This browser has no WebGPU.",
    cpuToggle: "Use the processor instead of the graphics card",
    downloaded: "Downloaded voices",
  },
  settings: {},
  picker: {
    preview: "Preview {name}",
    title: "Choose a voice",
    search: "Search voices",
    searchPlaceholder: "Name, model, language, accent",
    language: "Language",
    allLanguages: "All languages",
    model: "Model",
    all: "All",
    filters: "Filters",
    commercial: "Commercial use OK",
    small: "Small download",
    recent: "Recently used",
    noMatch: "No voice matches. Try another language or clear the filters.",
    downloaded: "Downloaded ✓",
    female: "female",
    male: "male",
    accents: {},
  },
  manager: {
    title: "Downloaded voices",
    help: "Voices are stored in this browser, on this device only. Deleting one frees the space; it downloads again when you next use it.",
    loading: "Loading…",
    empty: "Nothing is downloaded.",
    deleteAria: "Delete {name}",
    delete: "Delete",
    total: "Total {size}",
  },
};
