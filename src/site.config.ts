/**
 * The only place in `src/` where the brand name and domain appear as literals.
 * Everything else imports from here (CLAUDE.md, docs/BUILD.md step 1).
 */

export const SITE_NAME = "OpenTTS";
export const DOMAIN = "opentts.app";
export const SITE_URL = `https://${DOMAIN}`;

/**
 * Ads stay off until the owner decides (docs/ADS.md). The only way to turn them on is the build
 * variable PUBLIC_ADS_ENABLED=true, which the ads test and a preview deployment use; production
 * builds never set it.
 */
export const ADS_ENABLED: boolean =
  (import.meta as { env?: Record<string, string | undefined> }).env
    ?.PUBLIC_ADS_ENABLED === "true";

/** Public R2 bucket (model weights and pre-rendered samples) on a custom domain. */
export const R2_BASE = `https://models.${DOMAIN}`;

/**
 * Where the browser downloads model files from. Until the custom models domain is attached to the
 * bucket, the site's own Worker serves them from the same bucket at /models/ (same origin, no CORS).
 */
export const MODELS_BASE = (): string =>
  typeof location !== "undefined" ? `${location.origin}/models` : R2_BASE;

/** Same-origin API Worker (votes, run reports). */
export const API_BASE = "/api";

/** Turnstile site key (public by design). The secret is the Worker secret TURNSTILE_SECRET. */
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGsLwD_iWXEunITg";

export const LOCALES = ["en", "de", "es", "pt", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Public contact address, shown on /about/ and /privacy/ (owner, 2026-12-23). */
export const CONTACT_EMAIL = `hello@${DOMAIN}`;

export const REPO_URL = "https://github.com/dencyclopedia/opentts";

/**
 * A guard, not a product limit: the longest text the tool takes, so pasting a huge file cannot freeze
 * the page. Texts of any length below this are generated chunk by chunk into this device's storage.
 */
export const TOOL_TEXT_CEILING = 10_000_000;
