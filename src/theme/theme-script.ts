/**
 * Sets data-theme before first paint (localStorage, else prefers-color-scheme, else dark).
 * It is the one inline script of our own; the CSP allows it by its SHA-256 hash, computed in
 * astro.config.mjs from this exact string. Change the text and the hash follows at the next build.
 */
export const THEME_SCRIPT = `(()=>{function apply(){let t=null;try{t=localStorage.getItem("theme")}catch{}if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}document.documentElement.setAttribute("data-theme",t)}apply();document.addEventListener("astro:after-swap",apply)})();`;
