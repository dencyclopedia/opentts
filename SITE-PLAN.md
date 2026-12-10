# Site plan: pages, data and search strategy

**Companion to `PLAN.md`** (which covers engines, architecture and licensing). This file covers what pages the site has, what each page contains, where its data comes from, and which searches it targets.
**Written:** 2026-12-10. **Name:** undecided (see `PLAN.md` §12), so this file says "the site".

---

## 0. The idea in one paragraph

The site is **a tool first and a measurement lab second**. There is no blog. Every page is either something you *use* (the speech tool, set up for one job or one language) or something we *measured* (speed, accuracy, size, license, device support, listener preference), presented as tables, audio and short verdicts. Every number on the site comes from our own repeatable test harness, carries a "measured on" date and a method version, and can be downloaded as open data. A page that has nothing measured or built on it does not get published.

### Why this shape (evidence, not taste)

- **Tools win, articles don't.** ttsmaker.com earns about 9,800 of its roughly 9,950 estimated monthly US visits on its homepage tool; each of its blog posts earns under 5 (DataForSEO Labs, US). The competitor that matches our concept, offlinetts.com, ranks with **per-voice pages, per-language tool pages and per-engine app pages**, not its blog.
- **The head terms are out of reach at launch.** "text to speech" (301,000/month US, difficulty 79) and "text to speech free" (40,500, difficulty 54–64) are held by large brands. Our growth has to come from many mid-size, low-difficulty searches (below).
- **Non-English searches are easy and underserved.** Native-language searches have real volume and very low difficulty (2–8): "texto para voz" (Brazil, 5,400/month, difficulty 2), "text vorlesen lassen" (Germany, 6,600), "texto a voz" (Spain, 5,400), "text to speech hindi" (India, 9,900). In India and Brazil, small free tools (voicemaker.in, crikk.com, ttsmaker) rank in the top 3.
- **Our audience's own searches are growing fast.** "kokoro voices" +805% year on year, "local tts" +191%, "best open source tts" +180%, "kokoro tts" +89–190%, "text to speech no sign up" +143%.

All figures: DataForSEO, Google Ads and Labs data pulled 2026-12-10, US unless a country is named. Volumes are monthly averages over 12 months and are estimates. "Difficulty" is the DataForSEO Labs keyword difficulty (0–100). The full keyword table is in Appendix A.

---

## 1. The research programme (where all content comes from)

This is the core of the content strategy. Each programme produces a dataset; pages are generated from the datasets. We run them ourselves, publish the method, and publish the raw data under CC-BY-4.0 (a reason for others to cite and link to us).

### 1.1 Speed lab

- **What:** time to first audio, real-time factor (seconds of compute per second of audio), download size, peak memory, load time from cache.
- **How:** a fixed Playwright harness runs every model and every backend (WebGPU, WASM single-threaded) on a fixed passage set, on a fixed device panel. Panel (minimum): low-end Windows laptop (integrated GPU), mid-range Windows laptop with discrete GPU, Apple-silicon MacBook, mid-range Android phone, recent iPhone. Real devices, not emulators; report median of 5 runs.
- **Output:** `data/speed/<model>/<device>.json` → speed tables on model pages, the leaderboard, and "will this run on my device?" hints in the tool.
- **Unique because:** model cards quote speeds on server GPUs; nobody publishes the same browser models measured side by side on the same consumer devices.

### 1.2 Accuracy lab (does it say what you typed?)

- **What:** word error rate (WER) after transcribing our own output with an open speech-recognition model, per model and per language.
- **How:** a public test set per language of about 100 sentences, written by us, grouped by difficulty: plain sentences, numbers and currency (`$1,250.50`), dates (`03/04/2025`), abbreviations (`Dr.`, `St.`, `e.g.`), acronyms (`NASA`, `COVID-19`), names and places, URLs and email addresses, long sentences (60+ words), questions and exclamations.
- **Output:** WER per category per model. "Kokoro reads dates wrong 30% of the time" is a fact users care about; an average hides it.
- **Caveat to print on every table:** ASR round-trip measures intelligibility, not naturalness. It is a regression signal, not a quality verdict (the same caveat as `PLAN.md` §9.2).

### 1.3 Text-handling stress test (side-by-side audio)

- **What:** the same tricky inputs read by every model, as audio players in a grid: numbers, money, dates, times, units (`5 km`, `72°F`), abbreviations, heteronyms ("I *read* it yesterday" vs "I will *read*"), emoji, URLs, names from many cultures, all-caps, code-like text.
- **Output:** a "How each model reads tricky text" page plus a short section on each model page. Users hear the failure instead of reading about it.
- **Also used for:** our own normalization layer. Each failure we fix becomes a before/after example.

### 1.4 Listener preference (our own blind tests)

- **Seed panel (before launch):** the owner plus recruited native speakers run blind A/B tests per language with a fixed protocol: 20 sentence pairs, randomized order, loudness-matched audio, so the leaderboard is not empty on day one. Labelled with its panel size.
- **Public voting (from launch; backend decided 2026-12-10, `PLAN.md` §5.7):** an on-site "Which sounds better?" vote, the TTS-Arena approach but limited to browser-runnable models and broken down **per language**. Votes go to a Cloudflare Worker + D1 database; one vote per session; no text, no IP storage. TTS Arena (Hugging Face) is mainly English and includes cloud models, so a per-language, browser-only ranking does not exist yet.

### 1.5 License audit

- **What:** for every model and every voice: license, source dataset, attribution text, commercial use (yes/no/conditions), redistribution, use restrictions (OpenRAIL-M, gate terms), with a link to the primary source and the date we checked.
- **Output:** the "Can I use this voice commercially?" table, a license section on every voice and model page, and a CI check (`PLAN.md` §5.3).
- **Unique because:** this information is scattered across model cards, dataset licenses and voice folders (e.g. Pocket TTS mixes CC0, CC-BY and CC-BY-NC voices; Phonon mixes Apache-2.0 and CC-BY-NC models). Nobody presents it per voice.

### 1.6 Voice measurements

- **What:** per voice, computed by script from standard passages: speaking rate (words per minute at speed 1.0), median pitch and pitch range, loudness, plus the source's own labels (language, accent, gender as published). No invented adjectives ("warm", "deep") unless they come from a listener panel and are labelled as such.
- **Output:** voice directory filters ("slow speakers for learners", "low-pitched voices") and voice page stats.

### 1.7 Device compatibility (field data)

- **Lab devices** give the baseline before launch.
- **From launch (backend in `PLAN.md` §5.7):** opt-in anonymous reports from real visitors' runs: model, backend chosen, GPU self-check pass/fail, browser and OS family, measured real-time factor. Never text, never audio. This yields "WebGPU worked on 94% of Chrome-on-Windows runs" type facts that no one else has.

### 1.8 Freshness rules

- Every data block shows "Measured on <date> · method v<n> · raw data".
- Re-run the speed and accuracy labs when a model, runtime (ONNX Runtime, Transformers.js) or browser major version changes; at least every 3 months otherwise.
- A public `/changelog/` lists model additions, data refreshes and method changes. It is a release log, not a blog.

---

## 2. Site map

```
/                                   The tool (English). Homepage = product.
/es/  /pt/  /de/  /fr/  /hi/  /it/  /ja/ ...
                                    Localized tool (full UI translation, local default voices)
/voices/                            Voice directory (filters, play buttons)
/voices/<model>-<voice>/            One page per voice
/models/                            Model directory (cards + key measured numbers)
/models/<model>/                    One page per model (hub)
/languages/                         Coverage map: which models and voices per language
/languages/<language>/              English page about TTS in that language ("japanese text to speech")
/leaderboard/                       Measured ranking: speed, accuracy, size, listener preference
/leaderboard/<language>/            Same, per language
/tricky-text/                       Stress-test grid (1.3)
/vote/                              Blind "which sounds better?" listening test (1.4)
/devices/                           Device and browser compatibility from lab + opt-in reports (1.7)
/licenses/                          "Can I use it commercially?" table + per-license explainers
/tools/robot-voice/                 Task tools: same engine, a UI built for one job
/tools/pronunciation/               (+ /tools/pronunciation/<language>/)
/tools/read-pdf-aloud/
/tools/text-to-mp3/
/tools/audiobook/                   EPUB/long text → chaptered audio
/tools/voice-over/
/developers/                        How to run these models in your own web app (code, sizes)
/methodology/                       How every number was measured (versioned)
/data/                              Download raw datasets (CSV/JSON, CC-BY-4.0)
/changelog/   /about/   /privacy/   /terms/   /source/
```

### 2.1 Page inventory and counts

Voice pages depend on which engines pass their spikes. "KittenTTS 2" means its 118-voice mini model works in a browser (`PLAN.md` §4.1, not yet confirmed).

| Section | Launch | Phase 2 adds | Phase 3 adds | Total |
|---|---|---|---|---|
| Home tool | 1 | | | 1 |
| Localized tool pages | | 4 (de, es, pt-BR, fr) | 3 (it, hi, ja) | 7 |
| Model directory + model pages | 1 + 5 (Kokoro, Supertonic 3, KittenTTS, Phonon, eSpeak NG) | | 2 (Piper, Pocket TTS) | 8 |
| Voice directory + voice pages | 1 + about 110 (Kokoro 54, Phonon 37, Supertonic presets about 10, KittenTTS 0.8: 8) | +118 if KittenTTS 2 works | about 65 (Piper about 50, Pocket permissive voices about 15) | 176, or 294 with KittenTTS 2 |
| Language directory + language pages | | 1 + 8 | 12 | 21 |
| Leaderboard (overall + per language) | 1 | 5 | 5 | 11 |
| Tricky-text grid | | 1 | | 1 |
| Listening test + device guide | 2 | | | 2 |
| Licenses (table + license explainers) | 1 + 6 | | | 7 |
| Task tools | 1 (robot voice) | 8 (read PDF aloud, text to MP3, pronunciation hub + 5 languages) | 5 (pronunciation +3, audiobook, voice-over) | 14 |
| Developers (hub + per model) | | | 1 + 8 | 9 |
| Trust and legal (methodology, data, about, privacy, terms, source, changelog) | 7 | | | 7 |
| **Total** | **136** | **+27** (163), or **+145** with KittenTTS 2 (281) | **+101** | **264**, or **382** with KittenTTS 2 |

Notes:
- **About two thirds of all pages are voice pages.** Each has its own pre-rendered audio and measurements, so they are not thin, but they are the section to watch in Search Console for indexing problems.
- **Only tool pages are translated.** Model, voice and data pages stay in English, at least until the localized tools prove themselves. Translating everything would multiply the site by 7 with mostly duplicated tables.
- Not counted: the 404 page, sitemaps, `/api/` endpoints, and per-page audio sample files (about 2,000 static MP3s, `§4`).

**Not in the site map on purpose:** blog, "best X" listicles, "what is TTS" explainers, celebrity or character voices (Microsoft Sam, Stephen Hawking, GoAnimate: trademark and impersonation risk, and against OpenRAIL-M terms), Discord and Twitch TTS guides (navigational searches for those platforms' own features).

---

## 3. Page types in detail

For each type: purpose, target searches with data, what is on the page, and where the data comes from. "Template" means the page is generated from the registry and datasets at build time (`getStaticPaths()`), so adding a model or voice adds its pages automatically.

### 3.1 Home (`/`): the tool

- **Targets:** "text to speech free online" (40,500, difficulty 54), "free tts" (40,500), "free text to speech" (18,100), "text to speech online" (5,400), "text to speech no sign up" (110, +143% yoy), "unlimited text to speech" (210), "text to speech mp3" (1,300), "text to speech download" (1,600). These are long-term targets; the homepage must be built for them from day one even if rankings come late.
- **Above the fold:** text box with sample text pre-filled, voice picker (defaults chosen by detected browser language), Play, Download MP3/WAV. No signup, no character limit beyond the v1 cap, stated in one line: "Runs on your device. Your text is never uploaded."
- **Below the tool (short, factual):** three measured facts from §1.1–1.2, for example "N voices tested across M languages; median time to first audio X s on a mid-range laptop" (fill in real numbers only; no placeholder numbers go live), links to voices, languages, leaderboard, licenses.
- **Ads:** below the tool and in the sidebar on desktop; never inside the text box or between the text box and the Play button.

### 3.2 Localized tool pages (`/es/`, `/pt/`, …): highest return on effort

- **Why first:** native searches combine real volume with very low difficulty:

| Market | Searches (monthly, that country) | Difficulty | Ad value (CPC) |
|---|---|---|---|
| Germany | text vorlesen lassen 6,600 · ki stimme generator 3,600 · text zu sprache 1,900 · text to speech deutsch 880 · sprachausgabe 590 · vorlesefunktion 590 (+175%) | 4–18 | about $1.40 |
| Brazil | texto para voz 5,400 · texto em voz 5,400 · gerador de voz ia 3,600 · texto para audio 1,900 · converter texto em audio 1,600 · narrador de texto 1,600 | 2–8 | about $0.50 |
| Spain | texto a voz 5,400 · texto a audio 1,300 · leer texto en voz alta 1,300 · generador de voz ia 1,000 · texto a voz gratis 880 · voz ia gratis 720 | 2–22 | about $0.80 |
| France | synthèse vocale 1,300 · générateur de voix ia 880 · texte en audio 590 · texte en voix 390 | 3–20 | about $1.20 |
| India | text to speech hindi 9,900 · hindi text to speech 5,400 · hindi voice generator 1,600 · ai voice generator hindi 1,000 | 3 (where known) | about $0.25 |

  Spanish figures are Spain only; Mexico, Argentina, Colombia and the US Hispanic market add more (not yet pulled). Low difficulty does not mean empty results pages: ElevenLabs, Canva and CapCut hold top spots in Brazil, but ttsmaker's localized page sits at #3, which shows a free localized tool can get there.
- **On the page:** the whole UI in that language (not just a translated intro), default voices that our listener panel rated best for that language, a coverage box ("4 models, 31 voices speak Portuguese; here is how they compare", from 1.2 and 1.4), and the language's tricky-text examples.
- **Rule:** only launch a language page when at least one engine passed that language's listen test. Native-speaker review of UI strings is required; machine translation is a draft only.
- **Technical:** `hreflang` between all localized homepages; each localized page targets its native query in title and H1 (e.g. Brazil: "Texto para voz grátis, sem cadastro, no seu navegador").
- **Priority order by revenue × ease:** German, Spanish, French, Portuguese (Brazil), Italian, then Hindi (high volume, low ad value), then Japanese (only Kokoro, Supertonic 3 and KittenTTS 2 mini cover it; quality unproven).

### 3.3 Voice pages (`/voices/<model>-<voice>/`) and directory (`/voices/`)

- **Targets:** "kokoro voices" (1,300, +805% yoy), "tts voices" (2,900, difficulty 63), and per-voice name searches. offlinetts ranks #4–#13 for "text to speech eric" (260), "adam voice" (720), "daniel uk tts" (90) with exactly this page type.
- **Caution on names:** some voice names collide with commercial voices (e.g. "Adam" is also an ElevenLabs voice). Title format "<Voice> — <Model> voice (<accent>)", never implying it is the commercial voice.
- **On each voice page:** play buttons for 3 standard passages and 3 tricky-text lines (pre-rendered files, no model download needed); measured stats (1.6); quality grade where the source publishes one (Kokoro's A–F grades, labelled as the author's); our listener-panel result where available; license block with commercial-use answer and attribution text to copy; "Use this voice" button that opens the tool preset; 4–6 similar voices (same language, nearby pitch and rate).
- **Directory:** filters for language, accent, gender (as published), model, commercial use allowed, download size, speaking rate, pitch. Sorting by listener preference once 1.4 has data.
- **Scale:** Kokoro 54 + KittenTTS 2 mini 118 + Phonon 37 + Supertonic 3 presets + curated Piper about 50 + Pocket (permissive voices only) ≈ 250–300 voice pages, each with unique audio and measurements, not thin boilerplate.

### 3.4 Model pages (`/models/<model>/`)

- **Targets (US):** kokoro tts 2,900 · piper tts 1,900 · chatterbox tts 1,300 · pocket tts 720 · kitten tts 390 · supertonic tts 140, plus the same searches in other countries (kokoro tts: 2,400 in India alone). GitHub, Hugging Face and Reddit hold #1–#4 for these, but third-party pages reach #4–#10 (offlinetts #5–#9, SourceForge #4–#8). A page with a working in-browser demo and measured data is a real reason to rank there.
- **On the page, in this order:**
  1. Try it: the tool, preset to this model.
  2. Verdict box (3 lines, measured): "Best for: … Not for: … Runs well on: …"
  3. Speed table by device and backend (1.1).
  4. Accuracy by category (1.2) and the tricky-text row (1.3).
  5. Languages and voices (links to voice pages).
  6. Size per variant, memory, browser support.
  7. License box (1.5).
  8. Status: upstream maintained or archived (Supertonic is archived), version we ship, pinned revision, date checked.
  9. For developers: how to run it yourself (links to `/developers/<model>/`).
- **Comparison pages:** only for pairs people actually search (check volume before building; "kokoro vs piper" style terms were not measured yet). Otherwise, the leaderboard covers comparison.

### 3.5 Language pages (`/languages/<language>/`, English)

- **Targets (US):** japanese text to speech 1,000 · spanish text to speech 1,300 / text to speech in spanish 880 (difficulty 5) · farsi text to speech 720 · chinese tts 720 · french text to speech 480 · french/spanish pronunciation generator 320/480. offlinetts ranks #9–#25 here with thin pages, so a page with real measurements should beat it.
- **On the page:** tool preset to the language; which models and voices cover it, ranked by our accuracy and listener data; known weaknesses ("numbers are read in English by model X"); tricky-text examples in that language; dialect and accent coverage.
- **Honesty rule:** if no model passes our listen test for a language, the page says so and offers the robotic eSpeak NG voice (see 3.7) as the fallback, labelled as robotic.
- **Coverage gap to note:** Tamil (1,600/month in India, difficulty 8), Telugu (1,900), Bengali (2,400), Marathi (1,300) have demand, but no Tier A model covers them (`PLAN.md` §4). Only eSpeak NG speaks them, robotically. Researching an Indic-capable, permissively licensed, browser-sized model is an open item (§8).

### 3.6 Leaderboard (`/leaderboard/` and `/leaderboard/<language>/`)

- **Targets:** tts leaderboard 210 (+86% yoy, CPC $29: advertisers value it), tts arena 320, best open source tts 90 (+180%), open source tts / open source text to speech 320 each, local tts 170 (+191%). Reddit and GitHub hold #1 for some; a regularly updated measured leaderboard is the asset that earns links from those threads.
- **On the page:** sortable table: model, languages, download size, time to first audio and real-time factor (on low-end and mid-range devices), WER overall and by category, listener preference (when available), license and commercial use. Filters: "runs on phones", "commercial use OK", language. Download the data (CSV).
- **Schema:** `Dataset` structured data pointing to `/data/`.

### 3.7 Task tools (`/tools/…`)

Each is the same engine with a UI built for one job. Each must do something the homepage does not, otherwise it is a doorway page and is not built.

| Tool | Target searches (US) | What makes it a real tool |
|---|---|---|
| **Robot voice** `/tools/robot-voice/` | robot voice generator 6,600 (difficulty **1**), text to speech robot voice 720 (8), robotic voice text to speech 1,300 (1), text to robot speech online 1,300 | **eSpeak NG** (GPL, tiny, 100+ languages) plus pitch, speed and simple effects (ring modulation, bit-crush) in Web Audio. Cheap to build, large demand, near-zero competition. Never named after a real person's voice |
| **Pronunciation** `/tools/pronunciation/<language>/` | pronunciation generator 2,900 (24), spanish 480, french 320 (9) | Type a word, hear it slowly and at normal speed, in several voices and accents; show the phonemes (IPA) our phonemizer produced; repeat and slow-down buttons |
| **Read PDF aloud** `/tools/read-pdf-aloud/` | read aloud pdf 3,600 (13), pdf to audio 1,000 (**2**), read pdf text to speech 1,000, text to speech pdf reader 720 | PDF text extraction in the browser (pdf.js, Apache-2.0); highlight the sentence being read; skip headers and footers; export MP3. The file never leaves the device: a real privacy advantage over upload-based competitors |
| **Text to MP3** `/tools/text-to-mp3/` | text to speech download 1,600, text to speech mp3 1,300, text to speech wav 90 | Batch: one line → one file, ZIP download; choose bitrate; silence between sentences |
| **Audiobook** `/tools/audiobook/` | audiobook maker 480 (6), ebook to audiobook 110 (11), epub to mp3 90 | EPUB import, chapter detection, one file per chapter, resumable long jobs. Needs the long-text work in `PLAN.md` §5.6; phase 3 |
| **Voice-over** `/tools/voice-over/` | free voice over 1,000 (40), voice over generator 880 (46) | Script with per-line voice and pause control, timing preview, export for video editors. Commercial-use filter on by default |

Also considered, lower priority: "british voice generator" (210, difficulty 1) and male/female voice landing pages, which can be filtered views of the voice directory rather than separate tools; "text to speech for dyslexia" (320), worth a page only with an accessibility feature set (sentence highlighting, dyslexia-friendly font, adjustable spacing).

### 3.8 Licenses (`/licenses/`)

- **Targets:** low direct volume ("text to speech commercial use" 10, but commercial-intent CPC), high value as a linkable reference and trust signal for creators asking "can I use this on YouTube?"
- **On the page:** one row per voice: commercial use yes/no/conditions, attribution text, source, date checked. Plain-language explainers per license (Apache-2.0, CC-BY-4.0, CC0, OpenRAIL-M, GPL for the code), each "not legal advice" and linking the primary text.

### 3.9 Developers (`/developers/` and `/developers/<model>/`)

- **Targets:** model-name searches with developer intent ("kokoro js", "piper wasm", "run tts in browser", not yet measured), backlinks from developers.
- **On the page:** minimal working code to run the model in a web page, exact package versions, file sizes, threading and WebGPU notes, common errors, our measured speeds. Since the site is GPL, link to our adapter source.

### 3.10 Trust pages

`/methodology/` (versioned, every lab's protocol, devices, test sets, scripts), `/data/` (downloads, CC-BY-4.0), `/about/` (who runs it, why, independence statement: no payment from model authors), `/privacy/` (on-device processing, what analytics exist, no text ever collected), `/source/` (GPL code), `/changelog/`.

---

## 4. How each page is built (no hand-written filler)

- **Generated from data:** model, voice, language, leaderboard and license pages render from `registry/models.json` plus `data/**.json` at build time. Adding a model or rerunning a lab updates every affected page.
- **Hand-written parts are short and specific:** the 3-line verdict per model and per language, written after looking at the data and listened to by a person; method notes; tool instructions. No intros, no "In today's world…", no padding to reach a word count.
- **Pre-rendered audio:** every sample on voice, model, language and tricky-text pages is a static MP3 rendered by a CI script (`scripts/render-samples.ts`), so pages are useful without downloading any model. Mind the 20,000-file limit on Cloudflare's free plan (`PLAN.md` §8.1): about 300 voices × 6 samples = 1,800 files; tricky-text grid adds about 30 lines × 10 models = 300; fine. Host samples on R2 if counts grow.
- **Quality gate per page (CI where possible):** at least one measured data block or one working tool; license block present where a model or voice appears; "measured on" date not older than the refresh rule (§1.8); no page without its own primary search target.

---

## 5. Launch sequence

### Launch (with `PLAN.md` Phase 5)

| Pages | Count | Main targets |
|---|---|---|
| Home tool (English) | 1 | free tts / text to speech free online (long term), text to speech mp3/download |
| Model pages | 4–6 | kokoro tts, supertonic tts, kitten tts, pocket tts, phonon |
| Voice directory + voice pages | 1 + about 150 | kokoro voices, voice-name searches |
| Leaderboard (all languages) | 1 | tts leaderboard, best open source tts, local tts |
| Licenses | 1 | trust, links |
| Robot voice tool | 1 | robot voice generator (6,600, difficulty 1) |
| Methodology, data, about, privacy, source | 5 | trust |

### Phase 2 (launch + 1–2 months)

- Localized tools: German, Spanish, Portuguese (Brazil), French (after native review).
- Language pages (English): Spanish, Japanese, French, German, Portuguese, Italian, Hindi, Chinese.
- Read PDF aloud, Text to MP3, Pronunciation (English plus the launched languages).
- Tricky-text grid.
- Per-language leaderboards for languages with listen-test data.

### Phase 3 (launch + 3–6 months)

- Piper voices (curated) → about 50 more voice pages, more languages.
- Italian, Hindi, Japanese localized tools.
- Audiobook and Voice-over tools.
- Developers section.

---

## 6. Technical SEO checklist

- Static HTML for every page; the tool island loads after first paint (`PLAN.md` §5.1). Largest Contentful Paint target under 2.0 s on mid-range mobile.
- One canonical per page; `hreflang` across localized tool pages (`x-default` → `/`).
- Structured data: `WebApplication` (tool pages), `Dataset` (leaderboard and `/data/`), `AudioObject` (samples). FAQ markup only for questions users actually ask (Search Console queries), never invented.
- Sitemaps split by type (tools, models, voices, languages, data) so indexing problems show per type.
- Titles state the concrete promise and the number: "Kokoro TTS: 54 voices, tested in your browser (speed, accuracy, license)".
- Internal links: every voice page → its model and language; every model page → its voices, languages and leaderboard row; tools → the voices best suited to them (e.g. pronunciation → slowest clear voices per language).
- Ads must not push the tool below the fold on mobile, and must not cause layout shift (reserve slot sizes).

---

## 7. Measurement

- Search Console from day one, with a property per localized folder for clean reporting. Track: impressions and clicks per page type; indexing per sitemap.
- Analytics (if any, `PLAN.md` §16.9): page views and tool events only (model loaded, audio generated, download), **never the text**. Checked by the privacy test in `PLAN.md` §9.4.
- 3-month targets (set after launch, from real baselines): voice and model pages indexed ≥ 90%; top-10 positions for at least 3 model-name searches; robot voice tool top-10; first localized page top-10 in its country.
- Monthly review: which page types earn impressions; double down on the type that works, prune pages with no impressions after 6 months (merge or improve, do not leave them).

---

## 8. Open items and decisions

1. **Name and domain** (`PLAN.md` §16.2). Localized pages, titles and the brand all depend on it.
2. ~~Small backend for votes and device reports?~~ **Decided: build from the start** (`PLAN.md` §5.7).
3. **eSpeak NG as an engine** (for the robot voice tool and as the labelled fallback for languages with no neural model). GPL-3.0, compatible with our license; tiny; 100+ languages. Recommendation: add to `PLAN.md` §4 Tier B.
4. **Indic languages beyond Hindi** (Tamil, Telugu, Bengali, Marathi: about 7,000 searches a month combined in India): research a permissively licensed, browser-sized model. Unknown whether one exists.
5. **Native reviewers** for German, Spanish, Portuguese, French UI and listen tests: who?
6. **Spanish markets:** pull Mexico, Argentina, Colombia and US-Spanish volumes before choosing a Spanish dialect for defaults.
7. **Not measured yet:** comparison searches ("kokoro vs piper"), developer searches ("kokoro js", "piper wasm"), Japanese and Italian native searches. Pull these before building those pages.

---

## Appendix A: Keyword data (DataForSEO, 2026-12-10)

Monthly search volume (12-month average), difficulty (Labs, 0–100; "–" = not reported), trend where notable. US / English unless noted.

**Head terms (long-term only)**

| Search | Volume | Difficulty |
|---|---|---|
| text to speech | 301,000 | 79 |
| speechify (brand) | 135,000 | 32 |
| ai voice generator | 60,500 | – |
| tts | 49,500 | – |
| read aloud | 49,500 | 47 |
| text to speech free online / free tts | 40,500 | 54 |
| natural reader (brand) | 27,100 | 21 |
| free text to speech | 18,100 | 63 |
| ai text to speech | 12,100 | 64 |
| text to speech app | 9,900 | 45 |
| ttsmaker (brand) | 8,100 | – |
| free ai voice generator | 8,100 | – |
| text to speech online | 5,400 | – |

**Our core audience (open source, local, models, voices)**

| Search | Volume | Difficulty | Trend |
|---|---|---|---|
| kokoro tts | 2,900 | 54 | +89% yoy (India +190%) |
| tts voices | 2,900 | 63 | flat |
| piper tts | 1,900 | 33 | +19% |
| kokoro voices | 1,300 | 40 | +805% |
| chatterbox tts | 1,300 | 27 | flat |
| coqui tts | 1,000 | 29 | −83% (project dead) |
| pocket tts | 720 | 32 | new in 2026 |
| xtts v2 | 720 | 11 | −56% |
| adam voice | 720 | – | +81% |
| kitten tts | 390 | 40 | +85% |
| orpheus tts | 390 | 20 | −64% |
| open source tts | 320 | 26 | +22% |
| open source text to speech | 320 | 18 | flat |
| tts arena | 320 | 40 | −19% |
| text to speech eric | 260 | – | |
| tts leaderboard | 210 | 51 | +86% (CPC $29) |
| local tts | 170 | 3 | +191% |
| supertonic tts | 140 | 19 | |
| best open source tts | 90 | 10 | +180% |
| offline tts | 40 | – | |

**Practical tasks**

| Search | Volume | Difficulty |
|---|---|---|
| robot voice generator | 6,600 | 1 |
| read aloud pdf | 3,600 | 13 |
| pronunciation generator | 2,900 | 24 |
| text to speech download | 1,600 | – |
| text to speech mp3 | 1,300 | – |
| robotic voice text to speech | 1,300 | 1 |
| text to robot speech online | 1,300 | 16 |
| pdf to audio | 1,000 | 2 |
| read pdf text to speech | 1,000 | 31 |
| free voice over | 1,000 | 40 |
| voice over generator | 880 | 46 |
| ssml | 880 | 64 |
| text to speech robot voice | 720 | 8 |
| text to speech pdf reader | 720 | 31 |
| audiobook maker | 480 | 6 |
| elevenlabs alternative | 480 | – |
| text to speech for dyslexia | 320 | – |
| british voice generator | 210 | 1 |
| unlimited text to speech | 210 | 35 |
| text to speech no limit | 140 | 25 |
| text to speech no sign up | 110 | 37 (+143% yoy) |
| ebook to audiobook | 110 | 11 |
| male voice text to speech | 110 | 36 |
| epub to mp3 | 90 | – |
| text to speech wav | 90 | 50 |

**Languages (US, English-language searches)**

spanish text to speech 1,300 · japanese text to speech 1,000 · text to speech in spanish 880 (5) · farsi text to speech 720 · chinese tts 720 · french text to speech 480 · spanish pronunciation generator 480 · french pronunciation generator 320 (9) · text to speech hindi 110 (12).

**India (English-language searches)**

text to speech 246,000 (75) · ai voice generator 110,000 (59) · text to speech free 60,500 (62) · text to speech hindi 9,900 · hindi text to speech 5,400 · kokoro tts 2,400 · text to speech bengali 2,400 · text to speech telugu 1,900 · hindi voice generator 1,600 (3) · text to speech tamil 1,600 (8) · text to speech marathi 1,300 · ai voice generator hindi 1,000. CPC about $0.25.

**Germany, Brazil, Spain, France:** see the table in §3.2. Each country's English "text to speech" is also searched (Germany 18,100, Brazil 12,100, France 9,900, Spain 5,400) but with difficulty 78–94.

**Competitor observations (DataForSEO Labs)**

- offlinetts.com (US): 446 ranking keywords, about 230 estimated visits a month; best pages are per-voice (`/voice/am-eric/` #4), per-language (`/tts/japanese/` #9), per-engine (`/app/piper/` #8, kitten #5, pocket #9) and a leaderboard post (#13–#16). Much of its other traffic comes from unrelated audio tools (BPM finder, bass boost).
- ttsmaker.com (US): homepage about 9,840 of about 9,950 visits; blog posts under 5 each.
- Model-name results (US): GitHub, Hugging Face and Reddit take #1–#4; Modal.com ranks #3–#5 for "open source" searches with a comparison article.
- India language results: voicemaker.in #1–#2, crikk.com #1–#3, ElevenLabs #2, sarvam.ai #4.
- Brazil: ElevenLabs #1, Canva #1–#2, ttsmaker #3.
- The live results-page API timed out (as in the first research pass); positions come from DataForSEO Labs' stored data.
