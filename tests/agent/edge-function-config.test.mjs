import { test } from "node:test";
import assert from "node:assert/strict";
import { config } from "../../netlify/edge-functions/markdown-negotiation.js";

// Netlify validates the edge function manifest at deploy time. These are the values it accepts
// (a "HEAD" entry in `method` once failed the production deploy).
const NETLIFY_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

// Netlify path patterns: "*" matches anything, including "/".
const toRegExp = (pattern) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
const runsOn = (pathname) =>
  [].concat(config.path).some((p) => toRegExp(p).test(pathname)) &&
  ![].concat(config.excludedPath || []).some((p) => toRegExp(p).test(pathname));

test("edge function config passes Netlify's manifest rules", () => {
  for (const method of [].concat(config.method || [])) {
    assert.ok(NETLIFY_METHODS.includes(method), `Netlify rejects method "${method}"`);
  }
  for (const p of [].concat(config.path, config.excludedPath || [])) {
    assert.ok(typeof p === "string" && p.startsWith("/"), `path must start with "/": ${p}`);
  }
  assert.ok(["fail", "bypass"].includes(config.onError) || String(config.onError).startsWith("/"));
});

test("runs on pages, skips assets, data files and the .md files themselves", () => {
  for (const page of ["/", "/about-me", "/posts/builder-pattern-in-dotnet", "/__ora-404-probe-x", "/tools/pattern-picker"]) {
    assert.ok(runsOn(page), `should run on ${page}`);
  }
  for (const asset of ["/index.html.md", "/posts/x.md", "/llms.txt", "/sitemap.xml", "/_next/static/chunks/a.js", "/images/blog/x.webp", "/fonts/a.woff2", "/api/pattern-picker", "/og-image.webp"]) {
    assert.ok(!runsOn(asset), `should skip ${asset}`);
  }
});
