// Read by scripts/make-og.ts to draw one share image per indexable page.
import type { APIRoute } from "astro";
import { indexableRoutes } from "../../seo/routes";

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      indexableRoutes().map((r) => ({
        slug: r.slug,
        h1: r.h1,
        figure: r.figure,
        path: r.path,
      })),
    ),
    { headers: { "content-type": "application/json" } },
  );
