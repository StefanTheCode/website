#!/usr/bin/env node
// Checks the agent-readiness fixes the same way the Is Agentic / acceptmarkdown.com scanners do.
//
//   npm run verify:agent                         live check of https://thecodeman.net
//   npm run verify:agent -- https://<preview-url> live check of a deploy preview
//   npm run verify:agent -- --out                check the static export in out/ (after npm run build)
//
// Exits with code 1 if any check fails.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------- helpers (also used by tests) ----------

/** All JSON-LD nodes from real <script type="application/ld+json"> tags (flattens @graph). */
export function extractJsonLd(html) {
  const nodes = [];
  const errors = [];
  for (const [, body] of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(body);
      for (const item of Array.isArray(data) ? data : [data]) {
        if (item && Array.isArray(item["@graph"])) nodes.push(...item["@graph"]);
        else if (item) nodes.push(item);
      }
    } catch (error) {
      errors.push(error.message);
    }
  }
  return { nodes, errors };
}

const hasType = (node, type) => [].concat(node?.["@type"] || []).includes(type);

/** What the Organization node is missing for the "Organization schema completeness" check. */
export function checkOrganization(org) {
  const missing = [];
  const contactPoints = [].concat(org?.contactPoint || []);
  const hasContact =
    Boolean(org?.email || org?.telephone) || contactPoints.some((c) => c && (c.email || c.telephone) && c.contactType);
  if (!hasContact) missing.push("contact (email, telephone or contactPoint)");
  if (!hasType(org?.address, "PostalAddress")) missing.push("address (PostalAddress)");
  return missing;
}

/** Visible text of a page's main content (rough, for the 500-character trust-page check). */
export function visibleText(html) {
  const start = html.indexOf('<main id="main-content">');
  const end = html.lastIndexOf("</main>");
  const main = start !== -1 && end > start ? html.slice(start, end) : html;
  return main
    .replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- reporting ----------

const results = [];
function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  - ${detail}` : ""}`);
}

const header = (res, name) => res.headers.get(name) || "";
const varyHasAccept = (res) => header(res, "vary").toLowerCase().split(",").map((s) => s.trim()).includes("accept");

// ---------- live checks ----------

async function verifyLive(base) {
  const get = (p, accept, init = {}) => fetch(new URL(p, base), { headers: accept ? { accept } : {}, redirect: "follow", ...init });

  // 1. Markdown content negotiation on the homepage
  {
    const res = await get("/", "text/markdown");
    const body = await res.text();
    record(
      "Homepage + Accept: text/markdown -> Markdown, Vary: Accept",
      res.status === 200 && header(res, "content-type").startsWith("text/markdown") && varyHasAccept(res) && body.trim().length > 0 && !/^\s*<!doctype/i.test(body),
      `${res.status} ${header(res, "content-type")} vary="${header(res, "vary")}" ${body.length} chars`
    );
  }
  {
    const res = await get("/", "text/html");
    await res.text();
    record(
      "Homepage + Accept: text/html -> HTML, Vary: Accept",
      res.status === 200 && header(res, "content-type").startsWith("text/html") && varyHasAccept(res),
      `${res.status} ${header(res, "content-type")} vary="${header(res, "vary")}"`
    );
  }

  // 2. Agent-friendly 404
  {
    const probe = `/__agent-ready-404-probe-${Math.random().toString(36).slice(2, 10)}`;
    const res = await get(probe, "text/markdown");
    const body = await res.text();
    record(
      "Missing page + Accept: text/markdown -> 404 with Markdown body",
      res.status === 404 && header(res, "content-type").startsWith("text/markdown") && body.length >= 20 && /(llms\.txt|sitemap)/.test(body),
      `${res.status} ${header(res, "content-type")} ${body.length} chars`
    );
  }

  // 3. acceptmarkdown.com checklist: q-values, ties, 406
  for (const [accept, expected] of [
    ["text/markdown, text/html", "text/markdown"],
    ["text/markdown;q=0.5, text/html", "text/html"],
    ["text/html, text/markdown", "text/html"],
    ["*/*", "text/html"],
  ]) {
    const res = await get("/", accept);
    await res.text();
    record(`Accept: ${accept} -> ${expected}`, header(res, "content-type").startsWith(expected), `${res.status} ${header(res, "content-type")}`);
  }
  {
    const res = await get("/", "application/pdf");
    await res.text();
    record("Accept: application/pdf -> 406", res.status === 406 && varyHasAccept(res), `${res.status}`);
  }

  // 4. .md URLs and the advertised alternate
  const html = await (await get("/", "text/html")).text();
  const advertised = (html.match(/<link[^>]*rel="alternate"[^>]*type="text\/markdown"[^>]*href="([^"]+)"/i) ||
    html.match(/<link[^>]*type="text\/markdown"[^>]*rel="alternate"[^>]*href="([^"]+)"/i) ||
    html.match(/<link[^>]*href="([^"]+)"[^>]*type="text\/markdown"/i) || [])[1];
  // Check the advertised URL on the host being verified (a deploy preview advertises production URLs).
  const advertisedPath = advertised ? new URL(advertised, base).pathname : null;
  for (const p of [...new Set(["/index.html.md", advertisedPath].filter(Boolean))]) {
    const res = await get(p);
    const body = await res.text();
    record(`${p} serves Markdown`, res.status === 200 && header(res, "content-type").startsWith("text/markdown") && body.trim().length > 0, `${res.status} ${header(res, "content-type")}`);
  }
  record("Homepage advertises its Markdown version (<link rel=alternate type=text/markdown>)", Boolean(advertised), advertised || "not found");

  // 5. JSON-LD
  checkJsonLd(html);

  // 6. Trust pages
  for (const p of ["/about", "/contact", "/privacy"]) {
    const res = await get(p, "text/html");
    const text = visibleText(await res.text());
    record(`${p} is a real page (500+ characters)`, res.status === 200 && text.length >= 500, `${res.status} ${res.url.replace(base, "")} ${text.length} chars`);
  }

  // 7. llms.txt and a blog post
  const llms = await get("/llms.txt");
  const llmsBody = await llms.text();
  record("/llms.txt lists the contact page", llms.status === 200 && llmsBody.includes("/contact"), `${llms.status}`);
  const firstPost = (llmsBody.match(/\((https:\/\/thecodeman\.net\/posts\/[^)\s]+)\)/) || [])[1];
  if (firstPost) {
    const postPath = new URL(firstPost).pathname;
    const res = await get(postPath, "text/markdown");
    const body = await res.text();
    record(`Blog post + Accept: text/markdown (${postPath})`, res.status === 200 && header(res, "content-type").startsWith("text/markdown") && /^---\ntitle:/.test(body), `${res.status} ${header(res, "content-type")}`);
  }
}

function checkJsonLd(html) {
  const { nodes, errors } = extractJsonLd(html);
  record("Homepage has JSON-LD in the HTML (no JavaScript needed)", nodes.length > 0 && errors.length === 0, `${nodes.length} nodes${errors.length ? `, parse errors: ${errors.join("; ")}` : ""}`);
  const org = nodes.find((n) => hasType(n, "Organization"));
  const missing = org ? checkOrganization(org) : ["Organization node"];
  record("Organization JSON-LD has contact details and PostalAddress", missing.length === 0, missing.length ? `missing: ${missing.join(", ")}` : "");
  record("Person and WebSite JSON-LD present", nodes.some((n) => hasType(n, "Person")) && nodes.some((n) => hasType(n, "WebSite")));
  record("No JSON-LD hidden in next/script (self.__next_s)", !/__next_s[^<]*application\/ld\+json/.test(html));
}

// ---------- static export checks ----------

function verifyOut(outDir) {
  const read = (rel) => fs.readFileSync(path.join(outDir, rel), "utf8");
  const exists = (rel) => fs.existsSync(path.join(outDir, rel));

  checkJsonLd(read("index.html"));

  const homeMd = exists("index.html.md") ? read("index.html.md") : "";
  record("out/index.html.md exists with front matter", /^---\ntitle:/.test(homeMd), `${homeMd.length} chars`);

  for (const rel of ["about-me.html", "contact.html", "privacy.html"]) {
    const text = exists(rel) ? visibleText(read(rel)) : "";
    record(`out/${rel} has 500+ characters of content`, text.length >= 500, `${text.length} chars`);
  }

  const headers = exists("_headers") ? read("_headers") : "";
  record("out/_headers serves .md as text/markdown with a canonical link", /\/index\.html\.md\n\s+Content-Type: text\/markdown/.test(headers) && /rel="canonical"/.test(headers));

  const postsDir = path.join(outDir, "posts");
  const postPages = fs.existsSync(postsDir) ? fs.readdirSync(postsDir).filter((f) => f.endsWith(".html")) : [];
  const postMd = postPages.filter((f) => exists(`posts/${f.replace(/\.html$/, ".md")}`));
  record("Every blog post has a Markdown version", postPages.length > 0 && postMd.length === postPages.length, `${postMd.length}/${postPages.length}`);

  const advertises = /<link[^>]*rel="alternate"[^>]*type="text\/markdown"/.test(read("index.html"));
  record("Homepage advertises its Markdown version", advertises);

  const llms = exists("llms.txt") ? read("llms.txt") : "";
  record("out/llms.txt lists the contact page", llms.includes("/contact"));
}

// ---------- main ----------

async function main() {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  if (outIndex !== -1) {
    const outDir = path.resolve(args[outIndex + 1] && !args[outIndex + 1].startsWith("-") ? args[outIndex + 1] : "out");
    console.log(`Checking static export in ${outDir}\n`);
    verifyOut(outDir);
  } else {
    const base = (args[0] || "https://thecodeman.net").replace(/\/+$/, "");
    console.log(`Checking ${base}\n`);
    await verifyLive(base);
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
