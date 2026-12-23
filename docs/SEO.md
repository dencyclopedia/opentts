# SEO specification

**Read with:** `SITE-PLAN.md` (pages, keyword data, research programme), `docs/DESIGN.md` (layout), `docs/ADS.md` (ad slots), `docs/BUILD.md` (where each item is built).
**Main goal of the site:** as much organic search traffic as possible, earned with useful tools and our own measured data, not with blog posts.
**Brand:** written as `{Brand}` / `{Domain}` below. In code these come from `src/site.config.ts` (`SITE_NAME`, `DOMAIN`). Decided values: `{Brand}` = OpenTTS, `{Domain}` = opentts.app (`PLAN.md` §12). Never target the brand searches of opentts.ai.

Facts about search engines that may have changed are marked [Verify]; check them against Google Search Central / Bing Webmaster docs when implementing.

---

## 1. Principles

1. **One search intent, one page** (`SITE-PLAN.md` §2.2). Never create two pages that compete for the same query; add a section or anchor instead.
2. **The answer is above the fold.** On tool pages the working tool is the first thing; on data pages the key number or table is the first thing. Explanations come below.
3. **Every claim has a number, every number has a method.** Data comes from our labs (`SITE-PLAN.md` §1) with a link to `/methodology/`. This is what makes the pages linkable and distinct from competitors.
4. **All indexable content is in the server-rendered HTML.** React islands enhance; they never hold the only copy of text, tables, voice names or links. Tabs keep their content in the DOM.
5. **Fast and stable:** Core Web Vitals budgets (§7) are build-blocking.
6. **No filler, no invented FAQs, no AI-padding.** Short pages with real data beat long generic pages.

---

## 2. URLs

- Lowercase, hyphenated, **trailing slash** on every page (`/models/kokoro/`). Requests without the slash redirect (301) to the slash version (Cloudflare `html_handling: auto-trailing-slash`, `PLAN.md` §5.1) [Verify the redirect is 301/307 and add a Worker rule for 301 if needed].
- English at the root; localized tool pages under `/de/ /es/ /pt/ /fr/`.
- Voice anchors use the voice's registry id: `/models/kokoro/#v-kokoro-82m-af_heart` (`v-<model id>-<voice id>`). The id is also the element `id` of the voice row.
- Filters on `/voices/` and `/arena/` use query parameters (`?lang=es&model=kokoro`). Filtered URLs carry `<link rel="canonical">` to the unfiltered page and are not in the sitemap.
- Never change a URL after launch. If unavoidable: 301 redirect in `public/_redirects` or the Worker, and update internal links.
- Only `https://{Domain}/` (no `www`). Redirect `www` and `http` to it (Cloudflare rules).

---

## 3. Page metadata (titles, descriptions, H1)

Rules:
- Title ≤ 60 characters where possible (Google truncates by pixel width, about 580 px [Verify]); primary keyword first; brand last after ` · `.
- Description 140–160 characters, a concrete promise with a number, no keyword lists.
- One H1 per page; it can differ from the title (more natural).
- Numbers (voice counts, languages) are **computed from the registry at build time**, never hard-coded. Placeholders: `{n_voices}`, `{n_languages}`, `{n_models}`, `{model.n_voices}`, `{lang.n_voices}`.
- Store all of this in `src/content/seo.ts` (one object per route; localized strings in `src/i18n/<lang>.json`), so a test can check length and uniqueness.

| Route | Title | Meta description | H1 |
|---|---|---|---|
| `/` | Free Text to Speech Online – {n_voices} AI Voices, MP3 · {Brand} | Free text to speech online: {n_voices} natural AI voices in {n_languages} languages. MP3/WAV download, no sign-up, no limit. Runs in your browser; your text is never uploaded by us. | Free text to speech online, right in your browser |
| `/de/` | Text vorlesen lassen – kostenlos, KI-Stimme, MP3 · {Brand} | Text vorlesen lassen und Text zu Sprache umwandeln: KI-Stimmen im Browser, kostenlos, ohne Anmeldung, MP3-Download. Ihr Text wird von uns nicht hochgeladen. | Text vorlesen lassen – kostenlos im Browser |
| `/es/` | Texto a voz gratis online – voces de IA y MP3 · {Brand} | Texto a voz online: pasa texto a audio o léelo en voz alta con voces de IA naturales. Gratis, sin registro, descarga MP3. Nunca subimos tu texto. | Texto a voz gratis, en tu navegador |
| `/pt/` | Texto para voz grátis – leitor de texto e voz IA · {Brand} | Converta texto em voz ou em áudio: leitor de texto com vozes de IA naturais no navegador. Grátis, sem cadastro, baixe em MP3. Nunca enviamos seu texto. | Texto para voz grátis, no seu navegador |
| `/fr/` | Synthèse vocale gratuite – voix IA en ligne, MP3 · {Brand} | Synthèse vocale gratuite : texte en voix avec des voix IA naturelles dans votre navigateur. Sans inscription, MP3, sans limite. Texte jamais envoyé par nous. | Synthèse vocale gratuite avec voix IA, dans votre navigateur |
| `/models/kokoro/` | Kokoro TTS Online: Try All {model.n_voices} Voices Free (82M) · {Brand} | Kokoro TTS demo in your browser: hear all {model.n_voices} Kokoro voices, see measured speed, accuracy and the Apache-2.0 license for commercial use. No sign-up. | Kokoro TTS online: try all {model.n_voices} voices free |
| `/models/piper/` | Piper TTS Voices: Listen to {model.n_voices} Voices Online · {Brand} | Piper TTS in your browser: play {model.n_voices} Piper voices, with measured speed and accuracy and each voice's license for commercial use. No install. | Piper TTS voices: listen to all {model.n_voices} online |
| `/models/pocket-tts/` | Pocket TTS Demo: Try Kyutai's {model.n_voices} Voices Online · {Brand} | Pocket TTS demo in your browser: {model.n_voices} English voices from Kyutai, with measured speed, accuracy and CC BY or CC0 license terms. No sign-up. | Pocket TTS demo: try Kyutai's {model.n_voices} voices online |
| `/models/kittentts/` | KittenTTS Online: Tiny TTS Model, {model.n_voices} Voices · {Brand} | Try KittenTTS in your browser: a tiny open model with {model.n_voices} voices in {model.n_languages} languages. Measured speed, accuracy and the Apache-2.0 license. | KittenTTS online: try the tiny model, {model.n_voices} voices |
| `/models/supertonic/` | Supertonic 3 TTS Online: Try {model.n_voices} Voices Free · {Brand} | Try Supertonic 3 text to speech in your browser: {model.n_voices} voice styles, measured speed and accuracy, and the OpenRAIL-M license terms for commercial use. | Supertonic 3 TTS online: try {model.n_voices} voices |
| `/models/phonon/` | Phonon TTS Online: Try the 31M Model, {model.n_voices} Voices · {Brand} | Try the Phonon 31M text-to-speech model in your browser: {model.n_voices} English voices with measured speed, accuracy and the Apache-2.0 license. | Phonon TTS online: try the 31M model, {model.n_voices} voices |
| `/voices/` | TTS Voices – Listen to {n_voices} Free AI Voices · {Brand} | Browse {n_voices} free text to speech voices in {n_languages} languages. Play every voice, filter by gender, accent and model, then use it in your browser and download MP3. | TTS voices: play all {n_voices} free AI voices |
| `/spanish-text-to-speech/` | Spanish Text to Speech: Free AI Voices Online · {Brand} | Free Spanish text to speech online: hear and compare {lang.n_voices} Spanish voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | Spanish text to speech: free AI voices online |
| `/japanese-text-to-speech/` | Japanese Text to Speech: Free AI Voices Online · {Brand} | Free Japanese text to speech online: hear and compare {lang.n_voices} Japanese voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | Japanese text to speech: free AI voices online |
| `/chinese-text-to-speech/` | Chinese Text to Speech – Free Mandarin TTS · {Brand} | Free Chinese (Mandarin) text to speech in your browser. {lang.n_voices} voices compared on accuracy and speed, with MP3 download. | Chinese text to speech |
| `/french-text-to-speech/` | French Text to Speech: Free AI Voices Online · {Brand} | Free French text to speech online: hear and compare {lang.n_voices} French voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | French text to speech: free AI voices online |
| `/hindi-text-to-speech/` | Hindi Text to Speech: Free AI Voices Online · {Brand} | Free Hindi text to speech online: {lang.n_voices} Hindi voices from {lang.n_models} models, Devanagari input, MP3 download, no sign-up. Runs in your browser. | Hindi text to speech: free AI voices online |
| `/korean-text-to-speech/` | Korean Text to Speech: Free AI Voices Online · {Brand} | Free Korean text to speech online: hear and compare {lang.n_voices} Korean voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | Korean text to speech: free AI voices online |
| `/arabic-text-to-speech/` | Arabic Text to Speech: Free AI Voices Online · {Brand} | Free Arabic text to speech online: hear and compare {lang.n_voices} Arabic voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | Arabic text to speech: free AI voices online |
| `/italian-text-to-speech/` | Italian Text to Speech: Free AI Voices Online · {Brand} | Free Italian text to speech online: hear and compare {lang.n_voices} Italian voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | Italian text to speech: free AI voices online |
| `/german-text-to-speech/` | German Text to Speech: Free AI Voices Online · {Brand} | Free German text to speech online: hear and compare {lang.n_voices} German voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | German text to speech: free AI voices online |
| `/portuguese-text-to-speech/` | Portuguese Text to Speech: Free AI Voices Online · {Brand} | Free Portuguese text to speech online: hear and compare {lang.n_voices} Portuguese voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | Portuguese text to speech: free AI voices online |
| `/russian-text-to-speech/` | Russian Text to Speech: Free AI Voices Online · {Brand} | Free Russian text to speech online: hear and compare {lang.n_voices} Russian voices from {lang.n_models} models, download MP3, no sign-up. Runs in your browser. | Russian text to speech: free AI voices online |
| `/arena/` | Best Open-Source TTS Models – Arena & Leaderboard · {Brand} | Compare {n_models} open-source text to speech models on speed, accuracy, size and license, and vote in blind voice battles. Raw data free to download. | Open-source TTS arena: compare the best text to speech models |
| `/licenses/` | Text to Speech Commercial Use – License Checker · {Brand} | Can you use these free AI voices commercially, on YouTube or in a game? License, credit line and conditions for all {n_voices} voices, checked from each source. | Text to speech commercial use: can you use these voices? |
| `/robot-voice-generator/` | Robot Voice Generator: Text to Robot Voice, Free · {Brand} | Robot voice generator: turn text into a robot voice online. Dalek-style, old computer and cave presets, live pitch and echo effects, MP3 and WAV download. No sign-up. | Robot voice generator: turn text into a robot voice |
| `/read-pdf-aloud/` | Read PDF Aloud: Free PDF to Audio Reader (MP3) · {Brand} | Read a PDF aloud with natural AI voices: the sentence is highlighted, headers and footers are skipped, and you can save an MP3. The file stays on your device. | Read PDF aloud: free PDF to audio, on your device |
| `/de/pdf-vorlesen-lassen/` | PDF vorlesen lassen – kostenlos, privat, MP3 · {Brand} | PDF vorlesen lassen mit natürlichen KI-Stimmen: Datei öffnen, Seiten wählen, Kopf- und Fußzeilen überspringen, als MP3 speichern. Die Datei bleibt auf Ihrem Gerät. | PDF vorlesen lassen – kostenlos im Browser |
| `/es/leer-pdf-en-voz-alta/` | Leer PDF en voz alta – gratis, privado, MP3 · {Brand} | Leer PDF en voz alta con voces de IA naturales: elige las páginas, omite encabezados y pies de página y guarda el audio en MP3. El archivo se queda en tu dispositivo. | Leer PDF en voz alta, gratis y en tu navegador |
| `/pt/ler-pdf-em-voz-alta/` | Ler PDF em voz alta – grátis, privado, MP3 · {Brand} | Ler PDF em voz alta com vozes de IA naturais: abra o arquivo, escolha as páginas, pule cabeçalhos e rodapés e baixe o áudio em MP3. O arquivo fica no seu dispositivo. | Ler PDF em voz alta, grátis e no navegador |
| `/fr/pdf-en-audio/` | PDF en audio – lire un PDF à voix haute, gratuit · {Brand} | PDF en audio avec des voix IA naturelles : choisissez les pages, ignorez en-têtes et pieds de page, téléchargez en MP3. Le fichier reste sur votre appareil. | PDF en audio : lire un PDF à voix haute, gratuit |
| `/pronunciation/` | Pronunciation Generator: Hear Any Word + IPA · {Brand} | Pronunciation generator: type a word, see the IPA and hear it at normal and slow speed in American and British English, German, Spanish, French and more. Free. | Pronunciation generator: hear any word, with IPA |
| `/audiobook-maker/` | Audiobook Maker: Turn an EPUB or Text into MP3 · {Brand} | Free audiobook maker: turn an EPUB or long text into one MP3 per chapter with AI voices, on your device. Resume a long job later. Nothing is uploaded by us. | Free audiobook maker: turn an EPUB or text into MP3 |
| `/voice-over-generator/` | AI Voice Over Generator: Free Text to Voice Over · {Brand} | Free AI voice over generator: write lines, choose a voice for each, set pauses on a timeline and export MP3, WAV and an SRT file. Commercial-use voices marked. | Free AI voice over generator for videos |
| `/methodology/` | How We Test TTS Models: Method, Data & Code · {Brand} | How {Brand} measures speed, accuracy and licenses of open-source text to speech models: protocols, stated limits, raw data (CC BY 4.0) and the scripts to reproduce it. | How we test text to speech models |
| `/about/` | About {Brand} | {Brand} is an open-source (GPL-3.0) site that runs text-to-speech models on your own device. Who builds it and why. | About {Brand} |
| `/privacy/` | Privacy · {Brand} | What {Brand} stores (very little), what it never stores (your text and audio), and how ads and consent work. | Privacy |
| `/terms/` | Terms of Use · {Brand} | Terms for using {Brand} and the voices it offers, including model licenses and responsible use. | Terms of use |
| `/sponsor/` (`noindex, nofollow`; footer link only, not in the sitemap) | Sponsor {Brand} | Sponsor {Brand}: a labelled card on a language page, a sponsored article or affiliate links. What we offer, the rules, and how to start. | Sponsor {Brand} |

The localized titles and descriptions had an AI review on 2026-12-23, accepted by the owner in place of a native review; no native speaker has read them (`data/i18n-review.json`). Review any new translation the same way before it ships.

---

## 4. Structured data (JSON-LD)

Generated by `src/seo/jsonld.ts`; one `<script type="application/ld+json">` per page holding an `@graph`. Validate every page in CI with a schema.org validator (e.g. `schema-dts` types at compile time plus a test that parses each page's JSON-LD) and spot-check with Google's Rich Results Test before launch.

| Page type | Types |
|---|---|
| All pages | `WebSite` (with `name`, `url`; only on `/`), `Organization` (name, logo, `sameAs` → GitHub repo), `BreadcrumbList` (all except home) |
| Tool pages (home, localized, 5 task tools, language pages) | `WebApplication`: `name`, `applicationCategory: "MultimediaApplication"`, `operatingSystem: "Any (web browser)"`, `offers: {price: 0, priceCurrency: "USD"}`, `browserRequirements`, `inLanguage`. **No `aggregateRating`** (we have no reviews; invented ratings violate guidelines) |
| Model pages | `SoftwareApplication` for the model (name, `softwareVersion`, `license` URL, `author` = upstream org, `url` = upstream repo) + `ItemList` of voices, each `AudioObject` (`name`, `contentUrl` = sample, `encodingFormat: "audio/mpeg"`, `duration`, `inLanguage`, `transcript` = the sample sentence) |
| `/voices/` | `ItemList` of `AudioObject` (first 100 only, to keep the HTML light) |
| `/arena/`, `/methodology/` | `Dataset`: `name`, `description`, `license: "https://creativecommons.org/licenses/by/4.0/"`, `creator`, `dateModified`, `variableMeasured`, `distribution` (`DataDownload` with `contentUrl` to CSV/JSON, `encodingFormat`), `measurementTechnique` |
| `/licenses/` | `Dataset` (the license table) |

Rules: values come from the registry and lab data, never hand-typed; `dateModified` is the real data date.

---

## 5. FAQ blocks

- A page may have a short FAQ (3–6 questions) **only** with questions people really ask: from Search Console queries after launch, from "People also ask" boxes seen in research, or from support messages. At launch, use only these seed questions (taken from the keyword data in `SITE-PLAN.md` Appendix A):
  - Home: "Is it really free and unlimited?", "Is my text uploaded?", "Can I download MP3?", "Does it work offline?"
  - `/licenses/`: "Can I use these voices on YouTube?", "Can I use them commercially?", "Do I need to credit the model?"
  - Model pages: "Is {model} free for commercial use?", "How do I run {model} locally?", "Which {model} voice is best?" (answered with our ranking)
  - `/read-pdf-aloud/`: "Is my PDF uploaded?", "Can it read scanned PDFs?" (honest answer: not at launch, unless OCR is added)
- Answers are 1–3 sentences, with numbers where possible, and visible on the page (`<details>` elements).
- `FAQPage` JSON-LD: add it (Google shows FAQ rich results only for some authoritative sites [Verify current eligibility], but the markup is harmless and helps other engines and AI answers). It must match the visible text exactly.

---

## 6. International SEO

- Pages with translations: `/` (en), `/de/`, `/es/`, `/pt/`, `/fr/`. All five are tool pages with the same function.
- Each of the five has `<link rel="alternate" hreflang="…">` to all five plus `hreflang="x-default"` → `/`. Codes: `en`, `de`, `es`, `pt`, `fr` (language only; `pt` targets Brazil in content and examples, which is where demand is). Self-reference included. Also add the same in the sitemap (`xhtml:link`) [Either one is enough; doing both is fine if consistent].
- `<html lang>` matches each page. All English pages: `lang="en"`.
- The Read-PDF-aloud page has the same set: `/read-pdf-aloud/` (en, `x-default`) and `/de/pdf-vorlesen-lassen/`, `/es/leer-pdf-en-voz-alta/`, `/pt/ler-pdf-em-voz-alta/`, `/fr/pdf-en-audio/`, each self-referencing and listing all five (`alternatesOf()` in `src/seo/routes.ts` feeds `<head>` and the sitemap).
- English language pages (`/spanish-text-to-speech/` etc.) are **not** translations of `/es/`; they target English searchers and have no hreflang. They link to the matching localized tool ("Prefer Spanish? → /es/") where one exists.
- No automatic redirects by browser language or IP (bad for crawlers and users). A dismissible banner may suggest the localized page.
- Localized pages need localized: UI, title/description, H1, example text, default voice in that language, alt texts, FAQ, OG image text, and internal link anchor text.

---

## 7. Performance budgets and Core Web Vitals

Budgets (mobile, mid-range device, 4G profile), enforced by Lighthouse CI (`@lhci/cli`) on every pull request against a preview build, for one URL of each page type:

| Metric | Budget (fails CI) | Notes |
|---|---|---|
| LCP | ≤ 2.0 s (lab) | LCP element is the H1 or a static poster image, never the WebGL canvas |
| CLS | ≤ 0.05 | Ad slots, images, fonts all reserve space (`docs/ADS.md` §4) |
| TBT (lab proxy for INP) | ≤ 200 ms | Field INP target ≤ 200 ms |
| Lighthouse Performance | ≥ 90 | SEO ≥ 100, Accessibility ≥ 95, Best Practices ≥ 95 |
| JS before interaction | ≤ 120 KB gz content pages, ≤ 200 KB tool pages | `size-limit` or a custom check on `dist/` |
| Fonts | ≤ 90 KB, `font-display: swap`, subsetted, preloaded only the 2 critical files | |
| Images | AVIF/WebP via Astro `<Image>`, explicit width/height, lazy below the fold | |

Field data: Cloudflare Web Analytics shows Core Web Vitals; Search Console's Core Web Vitals report after traffic arrives. Re-check with ads on (`docs/ADS.md` §6).

---

## 8. Crawling and indexing

- **Sitemap:** `@astrojs/sitemap` generating `/sitemap-index.xml` + `/sitemap-0.xml`, containing exactly the 32 indexable pages (+ hreflang links). `lastmod` from the content/data date, not the build date (fake freshness is ignored or penalised).
- **robots.txt** (in `public/`):
  ```
  User-agent: *
  Allow: /
  Disallow: /api/
  Disallow: /_dev/
  Sitemap: https://{Domain}/sitemap-index.xml
  ```
  Do not block model weights or audio samples from crawlers by robots (samples are useful in search); weights are on the R2 domain and not linked as pages.
- **AI crawlers:** allow (GPTBot, ClaudeBot, PerplexityBot, Google-Extended) by default: being cited in AI answers brings visitors. Revisit if bandwidth on samples becomes a cost.
- **Canonical:** every page has a self-referencing absolute canonical with trailing slash. Filtered and parameter URLs canonicalise to the base page.
- **noindex:** `/_dev/` (engine and tool test pages), the 404 page, any preview deployments (preview hostnames send `X-Robots-Tag: noindex` from the Worker).
- **404 page:** real 404 status (Cloudflare `not_found_handling: 404-page`), with search-like links to the main pages.
- **Duplicate content checks:** a CI test fails if two pages share a title or description, or if any page has fewer than about 150 words of visible unique text (tool pages count the tool's labels and the content below).
- **IndexNow:** on each production deploy, POST the changed URLs to IndexNow (Bing, Yandex and others) with the key file in `public/`. Google does not use IndexNow; it uses the sitemap.

---

## 9. Social and share images

- Each page has a generated Open Graph image (1200×630) built at build time from a template: page title, a key number ("54 voices", "WER 2.1%"), the voice-colour gradient and brand. Tool: `satori` + `@resvg/resvg-js` in an Astro endpoint `src/pages/og/[slug].png.ts` [Verify both work in the Astro build on Node; otherwise use Playwright screenshots of an HTML template].
- Tags: `og:title`, `og:description`, `og:image` (+ width/height/alt), `og:url`, `og:type` (`website`), `og:locale` (+ `og:locale:alternate` on localized pages), `twitter:card=summary_large_image`.
- Favicon set: SVG favicon, 32 px PNG, 180 px Apple touch icon, `site.webmanifest`.

---

## 10. Internal linking: by intent and search volume

Reworked 2026-12-23 (owner's request). Before, every page linked to almost every other one: 37 of 38 crawled pages linked to the typical page, and Portuguese (40 searches a month) got as many content links as Spanish (1,300). A link that is everywhere says nothing. Now two inputs decide, both in one file, `src/content/link-plan.ts`:

1. **Search volume decides how many links a page gets.** Tiers from the page's main search (`SITE-PLAN.md` §2.2):

| Tier | Monthly searches | Recommended by (hubs and language switch not counted) | In the header menus |
|---|---|---|---|
| High | 1,000 or more | at least 4 pages | yes |
| Mid | 300 to 999 | 2 to 10 pages   | yes |
| Low | under 300 or not measured | at most 3 pages | no; behind "All languages" / "All models compared" |
| Support | none (licences, method, about, privacy, terms) | only where a claim needs backing | no; footer |

2. **Search intent decides from where.** A page is linked only as the likely next step of someone who came for the first page.

| Visitor came to… (results page, looked at 2026-12-23) | Sent on to | Not sent to |
|---|---|---|
| do a job: robot voice, voice-over, audiobook, PDF (tool pages rank) | the neighbouring job, a voice for it, licences when publishing | model pages in general, all languages |
| hear one language (tools and landing pages rank) | the model behind our pick, the same tool in that language, one job | other languages |
| judge a model: Kokoro, Piper (GitHub, Hugging Face, package pages rank) | one or two rivals, the arena, the languages it is good at | all tools, all languages |
| learn a pronunciation (IPA and learner tools rank) | whole-sentence speech in Spanish, French, Japanese | models |
| browse voices (voice catalogues rank) | the tools to use the voice in | |
| compare open models (lists and comparisons rank) | the models, the voices | tools |

The results pages were read through a web search tool, not measured positions; read them again before changing an intent.

**Hubs** (`/`, `/voices/`, `/arena/`) list everything in their field, most wanted first; that is their job. Every page with demand stays within two clicks of `/` through content links.

**Where links live**
- Header: Voices, Arena, tools (all five have demand), and the models and languages of the high and mid tiers, ordered by volume. Language switch: the same page in another language, else that language's tool.
- Footer: hubs, evidence, legal, source code. No single tool, model or language.
- `NextSteps.astro` ("Where next?"), sentences in `src/content/next-steps.ts`: at most six links, each inside a sentence, in the words people search for the target. A different text on every page, never one text for two targets, nothing the target page does not back up.
- Tables, charts and voice rows carry no links to models, except on the hubs. "Use" next to a voice is a form button: as a link it put up to 200 links to `/` on one page.
- Localized pages link what works in their language: their PDF tool, models with voices in it, the English tools of the high tier.

**Changing it:** new volumes go into `PLAN`; the menus reorder themselves and `tests/seo/links.test.ts` names every page that now has too many or too few links. A new page needs a row in `PLAN` (the test fails without one). The test also checks the two-click rule, vague and repeated link texts, and that equivalent pages in different languages link to each other.

**Do not expect:** quick ranking gains. The site is new and ranks beyond position 60 for most searches; links share out trust, they do not create it. Compare Search Console after eight weeks.

---

## 11. Content rules per page type

- **Tool pages:** tool first. Below: "How it works" (3 steps, with the privacy promise), best voices for this page's language/task (data), a short table of models used, FAQ (§5). 300–700 words total visible text is enough.
- **Model pages:** spec sheet (size, languages, voices, license, speed on 3 device classes, WER), all voices playable, accuracy by category, "Run it yourself" (code for running locally, links upstream), changelog of the model in our registry.
- **Language pages:** built around our own test of that language (`SITE-PLAN.md` §3.5): which voice to pick, the lines it gets wrong and how to type them, notes with sources, voices, link to the localized tool. Title, description, headings, notes and questions are written per language (`src/content/language-notes.ts`); no two pages may share more than a third of their text.
- **Data pages:** every chart has a caption with sample size, date and method link; every table has a CSV download.
- Text is written by a person or carefully edited; facts from the registry and data files only. Dates shown as "Updated {date}" from data.
- Images and audio: descriptive `alt`; samples have a visible transcript.
- **Own-data sections (what only this site has).** Each page type carries something built from our measurements, never typed by hand:
  - Model pages: "What we found testing {Name}" (`src/content/model-findings.ts`, facts from `docs/spikes/<model>.md`, link to the note, a "Not tested yet" list).
  - `/voices/`: the voice map (`VoiceMap.astro`): pitch against speaking rate of every voice from `data/voices/measurements.json`, with the closest voices; Japanese and Chinese are left out because words per minute is meaningless there.
  - `/read-pdf-aloud/`, `/audiobook-maker/`, `/voice-over-generator/`: calculators (`LengthCalculator.astro`) using the median speaking rate per model, the lab real-time factor (`data/speed/results.json`) and the median MP3 bitrate of our own sample clips (`data/samples/manifest.json`).
  - `/robot-voice-generator/`: six recipes (`src/content/robot-recipes.ts`) with exact settings and clips rendered by `node scripts/render-robot.ts` through the real engine and effect code into `public/robot/`; the tool's presets read the same list and `?recipe=<slug>` opens the tool with one. Re-run the script after changing a recipe.
  - `/pronunciation/`: where eSpeak NG is weaker, from the accuracy results of all five lab languages (a gap of more than 10 points to the median of the other models).
  - `/licenses/`: audit table (pinned revision, voices offered and left out, date, checked by a person) from `data/licenses/table.json`.
  - Language pages: a blind listening test (`Battle`, clips of that language only, via `src/content/battle-data.ts`) that feeds the arena ratings.
  - `/arena/#bench`: a local-only "How fast is my device?" benchmark (`Bench.tsx`): nothing is uploaded or stored.
  - Every tool page: "See every network request this page made" (`NetworkProof.astro`), read from the browser's Performance API; it shows where requests went, not their contents.

---

## 12. Analytics and search tools

- **Cloudflare Web Analytics** (cookieless, no consent banner needed for it [Verify for EU]): page views, referrers, Core Web Vitals.
- **Product events** (own, via the backend or Web Analytics custom events if available [Verify]): `model_loaded`, `audio_generated` (with model, voice, char-count bucket), `download`, `vote`, `match_completed`, `match_voice_adopted` (whether the visitor switched to their match: the measure of whether Voice Match is useful). **Never** text, never audio. `audio_generated` counts per voice also feed the "Most used" popularity column (`SITE-PLAN.md` §1.4).
- **Google Search Console:** Domain property (DNS TXT verification), plus URL-prefix properties for `/de/ /es/ /pt/ /fr/` for per-country reporting. Submit the sitemap.
- **Bing Webmaster Tools:** import from Search Console; submit sitemap; IndexNow key.
- The owner also has a Search Data tool (Search Console, GA4 and Bing reports via MCP) available to Claude sessions: use it after launch for audits, indexing checks and monthly reviews.

---

## 13. Off-page: earning links and mentions (organic traffic depends on it)

No paid links, no link schemes. Earn them with the data:
1. **Launch posts** where the audience is: Show HN (Hacker News), r/LocalLLaMA, r/TextToSpeech, r/opensource, Product Hunt, relevant Discord servers. Lead with a finding ("We measured 7 open TTS models on 12 devices: here is what runs on a phone").
2. **Upstream projects:** offer each model's maintainers a link to their model page ("Try in browser") via an issue or PR to their README where appropriate; they often accept browser demos.
3. **Data citations:** the CC-BY data (`/methodology/`) asks for attribution with a link; post the dataset on Hugging Face Datasets and Kaggle with a link back.
4. **Hugging Face Space** pointing to the site for each supported model (if allowed by the model's terms).
5. **Comparison updates:** when a new model is added, publish the measurements and announce them (the changelog). This is a "news" hook without blog posts.
6. **GitHub repo** README with live links to the site; awesome-lists for TTS and WebGPU.

---

## 14. SEO launch checklist

- [ ] All 32 pages render with unique title, description, H1, canonical; test passes.
- [ ] hreflang set on the 5 tool pages, validated (e.g. with Search Data `multilingual_check` after launch, or a crawler before).
- [ ] JSON-LD valid on every page type; Rich Results Test on one of each.
- [ ] Sitemap has exactly 32 URLs; robots.txt correct; `/api/` and `/_dev/` blocked/noindexed.
- [ ] Lighthouse CI passes budgets (§7) on all page types.
- [ ] No broken internal links; every page within 2 clicks.
- [ ] OG images exist for all pages; share preview checked.
- [ ] 404 returns status 404; `www`/`http`/no-slash redirect once, with 301.
- [ ] Search Console + Bing verified; sitemap submitted; IndexNow key live.
- [ ] Cloudflare Web Analytics live; privacy test passes.
- [ ] Launch posts (§13) drafted, each with a real finding.

## 15. After launch (repeat monthly)

- Week 1–4: check indexing of all 32 URLs (Search Console URL inspection or Search Data `indexing_watchlist`); fix any "Discovered – not indexed" by improving content and internal links.
- Monthly: queries per page (are pages ranking for their mapped keywords from `SITE-PLAN.md` §2.2?); new queries with impressions but no page (candidates for a new section or, if large and distinct, a new page); CTR below expectation → rewrite title/description; Core Web Vitals field data.
- Data freshness: re-run the labs when a model or browser updates (`SITE-PLAN.md` §1.8); update `dateModified`.
- Add a page only when Search Console shows a distinct intent with real demand (e.g. a single voice with hundreds of impressions).
