import type { APIRoute } from "astro";
import { SITE_URL } from "../site.config";
import { DATA_DATE } from "../seo/routes";

export const GET: APIRoute = () =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${SITE_URL}/sitemap-0.xml</loc><lastmod>${DATA_DATE}</lastmod></sitemap></sitemapindex>\n`,
    { headers: { "content-type": "application/xml" } },
  );
