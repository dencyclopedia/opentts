import type { APIRoute } from "astro";
import { SITE_URL } from "../site.config";

// AI crawlers are allowed on purpose (docs/SEO.md §8): citations bring visitors.
export const GET: APIRoute = () =>
  new Response(
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /_dev/\n\nSitemap: ${SITE_URL}/sitemap-index.xml\n`,
    { headers: { "content-type": "text/plain" } },
  );
