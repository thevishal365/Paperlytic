import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { papers } from "./qa-fixtures.mjs";

let feedReads = 0;
globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  assert.equal(url.hostname, "wmdmqpttcqooqmhfprrm.supabase.co");
  assert.equal(url.pathname, "/rest/v1/articles");
  assert.equal(options?.method ?? "GET", "GET");
  assert.deepEqual(url.searchParams.getAll("date"), [
    "gte." + papers[0].date.slice(0, 8) + "01",
    "lte." + papers[0].date,
  ]);
  feedReads++;
  return Response.json(papers.slice(0, 12));
};

const { default: handler } = await import("../.netlify/v1/functions/server.mjs");
const feed = await handler(new Request("http://localhost/"), {});
assert.equal(feed.status, 200);
const html = await feed.text();
assert.match(html, /<h3[^>]*>Tracing the resilience of coastal wetlands/);
assert.ok(html.includes("Discover research"));
assert.ok(html.includes("application/ld+json"));

const assets = new Set(
  Array.from(html.matchAll(/["'](\/assets\/[^"'\s]+\.(?:js|css|woff2))["']/g), (match) => match[1]),
);
assert.ok(assets.size > 2);
await Promise.all(Array.from(assets, (path) => access("dist/client" + path)));

const sitemap = await handler(new Request("http://localhost/sitemap.xml"), {});
assert.equal(sitemap.status, 200);
const xml = await sitemap.text();
assert.ok(xml.includes("<loc>https://paperlytic.netlify.app/about</loc>"));
assert.ok(xml.includes("<loc>https://paperlytic.netlify.app/</loc>"));
assert.ok(!xml.includes("/guides/"));

const about = await handler(new Request("http://localhost/about"), {});
assert.equal(about.status, 200);
const aboutHtml = await about.text();
assert.match(aboutHtml, /About Paperlytic/);
assert.match(aboutHtml, /The data source/);
assert.match(aboutHtml, /permanent account/i);
assert.match(html, /Paperlytic displays research records from the current calendar month/);
const library = await handler(new Request("http://localhost/bookmarks"), {});
const libraryHtml = await library.text();
assert.match(libraryHtml, /Monthly bookmark reset/);
assert.match(libraryHtml, /12:00 AM IST/);
assert.doesNotMatch(aboutHtml, /Research guides|href="[^"]*\/guides\//);

for (const path of [
  "/missing",
  "/guides/tracking-new-research",
  "/guides/google-scholar-alternatives",
]) {
  const missing = await handler(new Request("http://localhost" + path), {});
  assert.equal(missing.status, 404, path);
  assert.match(await missing.text(), /Page not found/, path);
}
assert.equal(feedReads, 1);
console.log(
  `Netlify artifact verified: SSR papers, structured data, ${assets.size} referenced assets, About, sitemap, and 404s.`,
);
