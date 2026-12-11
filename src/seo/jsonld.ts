// JSON-LD graph per page type (docs/SEO.md §4). Values come from the registry and the lab data;
// nothing is typed by hand per page. No aggregateRating anywhere: we have no reviews.
import { DOMAIN, LOCALES, REPO_URL, SITE_NAME, SITE_URL } from "../site.config";
import {
  mediaUrl,
  modelsOfSlug,
  samplesManifest,
  shown,
  visibleVoices,
  allVoices,
} from "../content/data";
import { DATA_DATE, type Route } from "./routes";

type Node = Record<string, unknown>;
export interface Faq {
  q: string;
  a: string;
}

const abs = (path: string) => `${SITE_URL}${path}`;
const LICENSE_CC = "https://creativecommons.org/licenses/by/4.0/";

const organization: Node = {
  "@type": "Organization",
  "@id": abs("/#org"),
  name: SITE_NAME,
  url: abs("/"),
  logo: abs("/favicon-512.png"),
  sameAs: [REPO_URL],
};

const label = (r: Route) =>
  r.path === "/" ? "Home" : r.h1.replace(/\s*[·:–].*$/, "");

function breadcrumbs(r: Route): Node | null {
  if (r.path === "/") return null;
  const items: { name: string; path: string }[] = [{ name: "Home", path: "/" }];
  if (r.kind === "model") items.push({ name: "Models", path: "/voices/" });
  if (r.locale !== "en") items[0] = { name: "Home", path: `/${r.locale}/` };
  items.push({ name: label(r), path: r.path });
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  };
}

function webApp(r: Route): Node {
  return {
    "@type": "WebApplication",
    name: r.title.replace(/\s·\s.*$/, ""),
    url: abs(r.path),
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any (web browser)",
    browserRequirements: "Requires JavaScript and WebAssembly",
    inLanguage: r.locale,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    isAccessibleForFree: true,
    publisher: { "@id": abs("/#org") },
  };
}

const audio = (
  modelId: string,
  voiceId: string,
  name: string,
  lang: string,
): Node | null => {
  const clip = samplesManifest.find(
    (c) =>
      c.model === modelId && c.voice === voiceId && c.n === 1 && c.selfcheck,
  );
  if (!clip) return null;
  return {
    "@type": "AudioObject",
    name,
    contentUrl: `${SITE_URL}${mediaUrl(clip.file)}`,
    encodingFormat: "audio/mpeg",
    duration: `PT${Math.max(1, Math.round(clip.seconds))}S`,
    inLanguage: lang,
    transcript: clip.text,
  };
};

function modelNodes(r: Route): Node[] {
  const slug = r.path.split("/")[2]!;
  const models = modelsOfSlug(slug);
  const main = models[0];
  if (!main) return [];
  const clips = models.flatMap((m) =>
    visibleVoices(m).flatMap((v) => {
      const a = audio(
        m.id,
        v.id,
        `${v.name} (${m.name})`,
        v.languages[0] ?? "en",
      );
      return a ? [a] : [];
    }),
  );
  return [
    {
      "@type": "SoftwareApplication",
      name: main.name,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any (web browser)",
      softwareVersion: main.version,
      license: main.license.url,
      url: main.source.homepage,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "ItemList",
      name: `${main.name} voices`,
      numberOfItems: clips.length,
      itemListElement: clips.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: c,
      })),
    },
  ];
}

function voiceList(): Node {
  const items = allVoices()
    .flatMap(({ model, voice }) => {
      const a = audio(
        model.id,
        voice.id,
        `${voice.name} (${model.name})`,
        voice.languages[0] ?? "en",
      );
      return a ? [a] : [];
    })
    .slice(0, 100);
  return {
    "@type": "ItemList",
    name: "Voices",
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item,
    })),
  };
}

function dataset(r: Route, files: { file: string; type: string }[]): Node {
  return {
    "@type": "Dataset",
    name: r.h1,
    description: r.description,
    url: abs(r.path),
    license: LICENSE_CC,
    isAccessibleForFree: true,
    creator: { "@id": abs("/#org") },
    dateModified: DATA_DATE,
    variableMeasured: [
      "Time to first audio",
      "Real-time factor",
      "Word error rate",
      "Licence",
    ],
    measurementTechnique:
      "Own labs on one shared cloud CPU with WebAssembly; see /methodology/",
    distribution: files.map((f) => ({
      "@type": "DataDownload",
      contentUrl: abs(`/data/${f.file}`),
      encodingFormat: f.type,
    })),
  };
}

export const DATA_FILES = [
  { file: "speed.csv", type: "text/csv" },
  { file: "accuracy.csv", type: "text/csv" },
  { file: "voices.csv", type: "text/csv" },
  { file: "licenses.json", type: "application/json" },
];

export function graph(r: Route, faq: Faq[] = []): Node {
  const nodes: Node[] = [organization];
  if (r.path === "/")
    nodes.push({
      "@type": "WebSite",
      "@id": abs("/#site"),
      name: SITE_NAME,
      url: abs("/"),
      inLanguage: [...LOCALES],
    });
  const bc = breadcrumbs(r);
  if (bc) nodes.push(bc);
  if (r.kind === "home" || r.kind === "tool" || r.kind === "language")
    nodes.push(webApp(r));
  if (r.kind === "model") {
    nodes.push(webApp(r), ...modelNodes(r));
  }
  if (r.kind === "voices") nodes.push(voiceList());
  if (
    r.kind === "arena" ||
    r.path === "/methodology/" ||
    r.path === "/licenses/"
  )
    nodes.push(dataset(r, DATA_FILES));
  if (faq.length)
    nodes.push({
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  void DOMAIN;
  void shown;
  return { "@context": "https://schema.org", "@graph": nodes };
}
