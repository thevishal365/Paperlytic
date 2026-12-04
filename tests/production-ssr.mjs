import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { papers } from "./qa-fixtures.mjs";

let feedReads = 0;
globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  assert.equal(url.hostname, "wmdmqpttcqooqmhfprrm.supabase.co");
  assert.equal(url.pathname, "/rest/v1/articles");
  assert.equal(options?.method ?? "GET", "GET");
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
assert.match(await sitemap.text(), /\/guides\/tracking-new-research/);
const missing = await handler(new Request("http://localhost/missing"), {});
assert.equal(missing.status, 404);
assert.match(await missing.text(), /Page not found/);
assert.equal(feedReads, 1);
console.log(
  `Netlify artifact verified: SSR papers, structured data, ${assets.size} referenced assets, sitemap, and 404.`,
);
