// Exactly the indexable pages, with hreflang for the translated tool pages and the date the
// content or its data really changed (docs/SEO.md §8). Written by hand so it cannot drift from
// `indexableRoutes()`, which also drives canonicals and JSON-LD.
import type { APIRoute } from "astro";
import { SITE_URL } from "../site.config";
import { alternatesOf, indexableRoutes } from "../seo/routes";

export const GET: APIRoute = () => {
  const urls = indexableRoutes().map((r) => {
    const alt = alternatesOf(r.path);
    const links =
      alt.length > 0
        ? alt
            .map(
              (a) =>
                `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${SITE_URL}${a.path}"/>`,
            )
            .join("") +
          `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${alt[0]!.path}"/>`
        : "";
    return `<url><loc>${SITE_URL}${r.path}</loc><lastmod>${r.lastmod}</lastmod>${links}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>\n`,
    { headers: { "content-type": "application/xml" } },
  );
};
