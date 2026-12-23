import { DOMAIN } from "../site.config";

/**
 * Google Tag Manager container. It loads only on the live domain, so test runs, previews, local
 * builds and the dev pages never reach Google and never show up in the reports. The inline loader is
 * allowed by its SHA-256 hash (computed in astro.config.mjs from this exact string); the tag itself
 * comes from googletagmanager.com, which the CSP names explicitly. It is the heaviest script on the
 * site, so it waits for the load event and never competes with the first paint.
 */
export const GTM_ID = "GTM-M3S27CRL";
export const GTM_SRC = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
export const ANALYTICS_SCRIPT = `(()=>{var h=location.hostname;if(h!==${JSON.stringify(DOMAIN)}&&h!=="www."+${JSON.stringify(DOMAIN)})return;window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());function load(){var s=document.createElement("script");s.async=true;s.src=${JSON.stringify(GTM_SRC)};document.head.appendChild(s)}if(document.readyState==="complete")load();else addEventListener("load",load,{once:true})})();`;
