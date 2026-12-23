// Smoke tests for every content page (docs/BUILD.md step 13): the content is in the server HTML (JS
// off), the ad zones of docs/ADS.md §2 are present, and axe passes in both themes.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

interface Spec {
  path: string;
  lang?: string;
  /** Text that must be in the HTML without JavaScript. */
  text: string;
  /** Zones expected (docs/ADS.md §2). Anchor has no house content while ads are off. */
  zones: string[];
}
const TOOLISH = ["rail", "inline"];
const specs: Spec[] = [
  {
    path: "/",
    text: "Free text to speech",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/de/",
    lang: "de",
    text: "Text vorlesen lassen",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/es/",
    lang: "es",
    text: "Texto a voz gratis",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/pt/",
    lang: "pt",
    text: "Texto para voz grátis",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/fr/",
    lang: "fr",
    text: "Synthèse vocale gratuite",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/models/kokoro/",
    text: "Kokoro TTS online",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/models/piper/",
    text: "Piper TTS",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/models/kittentts/",
    text: "KittenTTS",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/models/supertonic/",
    text: "Supertonic",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/models/phonon/",
    text: "Phonon",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/models/pocket-tts/",
    text: "Pocket TTS",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/voices/",
    text: "play all",
    zones: ["rail", "table"],
  },
  {
    path: "/spanish-text-to-speech/",
    text: "Spanish text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/french-text-to-speech/",
    text: "French text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/hindi-text-to-speech/",
    text: "Hindi text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/japanese-text-to-speech/",
    text: "Japanese text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/korean-text-to-speech/",
    text: "Korean text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/arabic-text-to-speech/",
    text: "Arabic text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/italian-text-to-speech/",
    text: "Italian text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/german-text-to-speech/",
    text: "German text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/portuguese-text-to-speech/",
    text: "Portuguese text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/russian-text-to-speech/",
    text: "Russian text to speech",
    zones: ["rail", "inline"],
  },
  {
    path: "/arena/",
    text: "Open-source TTS arena",
    zones: ["rail", "inline", "inline"],
  },
  {
    path: "/licenses/",
    text: "Text to speech commercial use",
    zones: ["rail", "inline"],
  },
  {
    path: "/robot-voice-generator/",
    text: "Robot voice generator",
    zones: TOOLISH,
  },
  { path: "/read-pdf-aloud/", text: "Is my PDF uploaded?", zones: TOOLISH },
  {
    path: "/de/pdf-vorlesen-lassen/",
    lang: "de",
    text: "Wird meine PDF-Datei hochgeladen?",
    zones: TOOLISH,
  },
  {
    path: "/es/leer-pdf-en-voz-alta/",
    lang: "es",
    text: "¿Se sube mi PDF?",
    zones: TOOLISH,
  },
  {
    path: "/pt/ler-pdf-em-voz-alta/",
    lang: "pt",
    text: "Meu PDF é enviado?",
    zones: TOOLISH,
  },
  {
    path: "/fr/pdf-en-audio/",
    lang: "fr",
    text: "Mon PDF est-il envoyé ?",
    zones: TOOLISH,
  },
  { path: "/pronunciation/", text: "Pronunciation generator", zones: TOOLISH },
  { path: "/audiobook-maker/", text: "Free audiobook maker", zones: TOOLISH },
  {
    path: "/voice-over-generator/",
    text: "voice over generator",
    zones: TOOLISH,
  },
  {
    path: "/methodology/",
    text: "The tests at a glance",
    zones: ["rail", "inline"],
  },
  { path: "/about/", text: "Independence", zones: [] },
  { path: "/privacy/", text: "What our backend stores", zones: [] },
  { path: "/terms/", text: "Responsible use", zones: [] },
  { path: "/sponsor/", text: "Rules that do not change", zones: [] },
];

test.describe("content pages without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const s of specs) {
    test(`${s.path} has its content and ad zones in the HTML`, async ({
      page,
    }) => {
      const res = await page.goto(s.path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        s.lang ?? "en",
      );
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator("main")).toContainText(s.text);
      const zones = await page
        .locator("[data-zone]")
        .evaluateAll((els) =>
          els.map((e) => (e as HTMLElement).dataset["zone"]!),
        );
      expect(zones.sort()).toEqual([...s.zones].sort());
    });
  }
});

test("pages that must not exist yet are not built (no voice passed the language test)", async ({
  request,
}) => {
  for (const p of ["/chinese-text-to-speech/"])
    expect((await request.get(p)).status()).toBe(404);
});

test("the model page lists every voice, plays from a link and filters", async ({
  page,
}) => {
  await page.goto("/models/kokoro/#v-kokoro-82m-af_heart");
  await expect(page.locator("#v-kokoro-82m-af_heart")).toBeVisible();
  expect(await page.locator("li.vrow").count()).toBeGreaterThanOrEqual(20);
  await expect(
    page.getByRole("heading", { name: /at a glance/ }),
  ).toBeVisible();
  await expect(page.locator(".faq details").first()).toBeAttached();
  await page.locator('[data-f="gender"]').selectOption("male");
  await expect(page.locator("[data-count]")).toContainText(" of ");
});

test("voices browser filters, sorts, pages and keeps filters in the URL", async ({
  page,
}) => {
  await page.goto("/voices/");
  const visible = page.locator("[data-row]:not([hidden])");
  const total = Number(
    (await page.locator("[data-count]").textContent())!.match(/\d+/)![0],
  );
  // Only the first page of rows is shown, all of them are in the HTML.
  expect(await page.locator("[data-row]").count()).toBe(total);
  await expect(
    page.locator("[data-row]:not([hidden]):not([data-over])"),
  ).toHaveCount(30);
  await page.getByRole("button", { name: /Show 30 more/ }).click();
  await expect(
    page.locator("[data-row]:not([hidden]):not([data-over])"),
  ).toHaveCount(60);
  await page.locator('[data-f="model"]').selectOption("piper");
  expect(await visible.count()).toBeLessThan(total);
  await expect(page).toHaveURL(/model=piper/);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.locator('[data-f="q"]').fill("zzzz-no-such-voice");
  await expect(page.getByText("No voice matches these filters.")).toBeVisible();
  await page.locator('[data-f="q"]').fill("");
  await page.locator('[data-f="sort"]').selectOption("pitch-asc");
  const first = await page
    .locator("[data-row]:not([hidden])")
    .first()
    .getAttribute("data-pitch");
  const second = await page
    .locator("[data-row]:not([hidden])")
    .nth(1)
    .getAttribute("data-pitch");
  expect(Number(first)).toBeLessThanOrEqual(Number(second));
  // A shared link restores the view; the Use button opens the tool on that voice.
  await page.goto("/voices/?lang=de&gender=female");
  await expect(page.locator('[data-f="lang"]')).toHaveValue("de");
  const use = page.locator("[data-row]:not([hidden]) .vrow__use").first();
  const voice = (await use.getAttribute("value"))!;
  expect(voice).toMatch(/^[a-z0-9-]+:[^&]+$/);
  await use.click();
  await page.waitForURL((u) => u.pathname === "/");
  expect(new URL(page.url()).searchParams.get("voice")).toBe(voice);
});

test("arena battle needs both voices played, then reveals the models", async ({
  page,
}) => {
  await page.route("**/models/samples/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "audio/wav",
      body: Buffer.alloc(44),
    }),
  );
  // No real Turnstile here: without a token the vote is revealed but not counted.
  await page.route("https://challenges.cloudflare.com/**", (r) => r.abort());
  await page.goto("/arena/");
  const vote = page.getByRole("button", { name: /A is better/ });
  await expect(vote).toBeDisabled();
  // Playing is simulated: the clip files are not served locally, so mark both as played.
  await page.evaluate(() => {
    HTMLMediaElement.prototype.play = function () {
      Object.defineProperty(this, "currentTime", {
        value: 4,
        configurable: true,
      });
      this.dispatchEvent(new Event("timeupdate"));
      return Promise.resolve();
    };
  });
  await page.getByRole("button", { name: /^Play A/ }).click();
  await page.getByRole("button", { name: /^Play B/ }).click();
  await expect(vote).toBeEnabled();
  await vote.click();
  await expect(
    page.getByText(
      /Revealed\. The check that lets us accept votes did not finish/,
    ),
  ).toBeVisible();
  await expect(page.locator("[data-side='a'] .tile__name")).not.toHaveText(
    "Voice A",
  );
});

for (const theme of ["dark", "light"] as const) {
  test.describe(`axe, ${theme} theme`, () => {
    test.use({ colorScheme: theme });
    for (const s of specs) {
      test(`${s.path}`, async ({ page }) => {
        // The arena loads Turnstile from Cloudflare; keep the test offline-safe.
        await page.route("https://challenges.cloudflare.com/**", (r) =>
          r.abort(),
        );
        await page.goto(s.path);
        await page.waitForLoadState("networkidle");
        const r = await new AxeBuilder({ page }).analyze();
        expect(
          r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`),
        ).toEqual([]);
      });
    }
  });
}

for (const [path, h2, tableWord, noNative] of [
  [
    "/de/",
    "Text to Speech Deutsch",
    "Fehlerrate",
    "Noch hat kein Muttersprachler",
  ],
  ["/es/", "Texto a voz en español", "Tasa de error", "ningún hablante nativo"],
  [
    "/pt/",
    "Texto para voz em português",
    "Taxa de erro",
    "nenhum falante nativo",
  ],
  [
    "/fr/",
    "Synthèse vocale en français",
    "Taux d'erreur",
    "Aucun locuteur natif",
  ],
] as const) {
  test(`${path} shows its comparison: voices by model, error rates and what was heard`, async ({
    page,
  }) => {
    await page.goto(path);
    const lab = page.locator("[data-lang-lab]");
    await expect(lab).toHaveCount(1);
    await expect(lab.getByRole("heading", { level: 2 })).toContainText(h2);
    await expect(lab.getByRole("table")).toHaveCount(5);
    await expect(lab.getByRole("table").nth(1)).toContainText(tableWord);
    await expect(lab).toContainText(noNative);
  });
}
test("English home has no language comparison block", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-lang-lab]")).toHaveCount(0);
});

test.describe("interface language", () => {
  const CASES: [string, string, string][] = [
    ["/de/", "Vorlesen", "Stimme ändern"],
    ["/es/", "Leer", "Cambiar voz"],
    ["/pt/", "Ler", "Trocar de voz"],
    ["/fr/", "Lire", "Changer de voix"],
  ];
  for (const [path, speak, change] of CASES) {
    test(`${path} tool island is translated`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByTestId("speak")).toHaveText(speak);
      await expect(page.getByTestId("voice-chip")).toContainText(change);
      await page.getByTestId("voice-chip").click();
      await expect(
        page.getByRole("button", {
          name: /^(Schließen|Cerrar|Fechar|Fermer)$/,
        }),
      ).toBeVisible();
      await expect(page.locator("dialog[open]")).not.toContainText(
        "Search voices",
      );
    });
  }

  const CHIPS: [string, string, string][] = [
    ["/de/", "Beispiele:", "Hallo! Diese Stimme"],
    ["/es/", "Prueba uno:", "¡Hola! Esta voz"],
    ["/pt/", "Exemplos:", "Olá! Esta voz"],
    ["/fr/", "Exemples\u202f:", "Bonjour\u202f! Cette voix"],
  ];
  for (const [path, label, start] of CHIPS) {
    test(`${path} example chips are in the page language`, async ({ page }) => {
      await page.goto(path);
      const box = page.getByTestId("examples");
      await expect(box).toContainText(label);
      await box.getByRole("button").first().click();
      await expect(page.locator("textarea")).toHaveValue(
        new RegExp(`^${start}`),
      );
      await expect(box).toBeHidden();
    });
  }
});

test("licenses page: groups open on search and the credit line can be copied", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/licenses/");
  await expect(page.locator("[data-group]").first()).toBeVisible();
  // With script the groups start closed.
  await expect(page.locator(".lic__body").first()).toBeHidden();
  await page.getByLabel("Find a voice").fill("heart");
  await expect(page.locator("[data-group]:not([hidden])")).toHaveCount(1);
  const body = page.locator("[data-group]:not([hidden]) .lic__body");
  await expect(body).toBeVisible();
  await body.getByRole("button", { name: "Copy" }).click();
  await expect(body.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /Kokoro-82M by hexgrad/,
  );
});

test("a language page lists its voices with clips in that language and answers questions", async ({
  page,
}) => {
  await page.goto("/spanish-text-to-speech/");
  expect(await page.locator("li.vrow").count()).toBeGreaterThanOrEqual(10);
  await expect(page.locator("[data-f='lang']")).toBeHidden();
  const first = page.locator("li.vrow .vrow__play[data-src]").first();
  expect(await first.getAttribute("data-src")).toMatch(
    /\.(mp3|wav|ogg|opus|webm)$/,
  );
  await expect(page.locator(".faq details").first()).toBeAttached();
  await expect(
    page.getByRole("link", { name: "Hear them all ↓" }),
  ).toBeAttached();
});
