import type { APIRoute } from "astro";
import { SITE_NAME } from "../site.config";

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: SITE_NAME,
      short_name: SITE_NAME,
      start_url: "/",
      display: "browser",
      background_color: "#0a0c10",
      theme_color: "#0a0c10",
      icons: [
        { src: "/favicon-32.png", sizes: "32x32", type: "image/png" },
        { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
        { src: "/favicon-512.png", sizes: "512x512", type: "image/png" },
      ],
    }),
    { headers: { "content-type": "application/manifest+json" } },
  );
