/**
 * Google Tag Manager container. The inline part only sets up the data layer; the CSP allows it by
 * its SHA-256 hash (computed in astro.config.mjs from this exact string). The tag script itself is
 * loaded from googletagmanager.com, which the CSP names explicitly.
 */
export const GTM_ID = "GTM-M3S27CRL";
export const GTM_SRC = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
export const ANALYTICS_SCRIPT = `window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());`;
