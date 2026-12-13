// Pagefind still decides what matches and in which order. Cache only the small
// fields needed to draw a result, never the searchable body or a second index.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const root = "dist/pagefind";
const htmlPath = "dist/search/index.html";
const suffix = ".pf_fragment";

function summary(value) {
  return value.replace(/\u200b/g, "").replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, 140);
}

async function buildCards() {
  // The fragment envelope is a build-time optimization, not a public API.
  // Unknown formats must keep the unmodified, fully functional Pagefind path.
  const html = await readFile(htmlPath, "utf8");
  if (!html.includes("</head>") || html.includes("data-search-cards")) return;
  const cards = {};
  const fragments = (await readdir(root + "/fragment")).sort();
  for (const name of fragments) {
    if (!name.endsWith(suffix)) continue;
    const raw = await readFile(root + "/fragment/" + name);
    const text = gunzipSync(raw).toString("utf8");
    if (!text.startsWith("pagefind_dcd{")) throw new Error("Unknown Pagefind fragment");
    const { url, meta, content } = JSON.parse(text.slice("pagefind_dcd".length));
    if (!/^\/posts\/[^/?#]+\/$/.test(url) || !meta?.title) continue;
    const excerpt = summary(meta.description || content || "");
    cards[name.slice(0, -suffix.length)] = [url, meta.title, excerpt];
  }
  const count = Object.keys(cards).length;
  if (!count) throw new Error("No public article cards");
  const data = JSON.stringify(cards);
  const entry = await readFile(root + "/pagefind-entry.json");
  const hash = createHash("sha256").update(entry).update(data).digest("hex").slice(0, 16);
  const name = "cards-" + hash + ".json";
  await writeFile(root + "/" + name, data);

  // Scope these early requests to the search route. Content hashing also lets
  // the browser reuse Pagefind's entry metadata across repeat visits.
  // Worker startup, entry metadata and engine files would otherwise form a
  // serial request chain. Prefetch only this page's own locale, at low priority.
  const locale = html.match(/<html[^>]*\blang="([^"]+)"/i)?.[1].toLowerCase();
  const language = JSON.parse(entry.toString("utf8")).languages[locale];
  const core = language ? [
    "pagefind-worker.js",
    "pagefind-entry.json?ts=" + hash,
    "pagefind." + language.hash + ".pf_meta",
    "wasm." + (language.wasm || "unknown") + ".pagefind"
  ] : [];
  const hints = '<link rel="modulepreload" href="/pagefind/pagefind.js">' +
    '<link rel="preload" as="fetch" crossorigin href="/pagefind/' + name +
    '" data-search-cards="' + hash + '">' +
    core.map(file => '<link rel="prefetch" as="fetch" crossorigin href="/pagefind/' + file + '">').join("");
  await writeFile(htmlPath, html.replace("</head>", hints + "</head>"));
  console.log("Search: " + count + " public cards, " + Buffer.byteLength(data) + " bytes");
}

buildCards().catch((error) => {
  console.warn("Search card optimization skipped; using Pagefind fragments.", error.message);
});
