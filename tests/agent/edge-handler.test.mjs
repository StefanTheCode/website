import { test } from "node:test";
import assert from "node:assert/strict";
import { handleRequest, notFoundMarkdown, appendVary, MARKDOWN_CONTENT_TYPE } from "../../lib/agent/edge-handler.mjs";

const ORIGIN = "https://thecodeman.net";
const HTML_PAGE = "<!DOCTYPE html><html><body><main id=\"main-content\"><h1>Hi</h1></main></body></html>";

// Fake site: which pages exist as HTML and which have a Markdown version.
function site({ pages = { "/": HTML_PAGE, "/about-me": HTML_PAGE }, markdown = { "/index.html.md": "# Home\n" }, assets = {} } = {}) {
  const calls = { next: 0, fetch: [] };
  const context = (request) => ({
    next: async () => {
      calls.next++;
      const { pathname } = new URL(request.url);
      if (assets[pathname]) return new Response(assets[pathname].body, { status: 200, headers: assets[pathname].headers });
      if (pages[pathname]) {
        return new Response(pages[pathname], { status: 200, headers: { "content-type": "text/html; charset=UTF-8", vary: "Accept-Encoding" } });
      }
      return new Response("<!DOCTYPE html><h1>404</h1>", { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
    },
  });
  const fetchImpl = async (url) => {
    const { pathname } = new URL(url);
    calls.fetch.push(pathname);
    if (markdown[pathname]) return new Response(markdown[pathname], { status: 200, headers: { "content-type": "text/markdown" } });
    return new Response("not found", { status: 404, headers: { "content-type": "text/html" } });
  };
  const run = (path, { accept, method = "GET" } = {}) => {
    const request = new Request(`${ORIGIN}${path}`, { method, headers: accept === undefined ? {} : { accept } });
    return handleRequest(request, context(request), { fetchImpl });
  };
  return { run, calls };
}

const vary = (res) => (res.headers.get("vary") || "").toLowerCase().split(",").map((s) => s.trim());

test("Accept: text/markdown on the homepage returns Markdown with Vary: Accept", async () => {
  const { run } = site();
  const res = await run("/", { accept: "text/markdown" });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), MARKDOWN_CONTENT_TYPE);
  assert.ok(vary(res).includes("accept"));
  assert.equal(await res.text(), "# Home\n");
});

test("Accept: text/html keeps serving the HTML page and adds Vary: Accept", async () => {
  const { run } = site();
  const res = await run("/", { accept: "text/html" });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /text\/html/);
  assert.deepEqual(vary(res), ["accept-encoding", "accept"]);
  assert.equal(await res.text(), HTML_PAGE);
});

test("a typical browser Accept header gets HTML and never fetches Markdown", async () => {
  const { run, calls } = site();
  const res = await run("/", { accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" });
  assert.match(res.headers.get("content-type"), /text\/html/);
  assert.deepEqual(calls.fetch, []);
});

test("no Accept header gets HTML", async () => {
  const { run } = site();
  const res = await run("/");
  assert.match(res.headers.get("content-type"), /text\/html/);
});

test("missing page + Accept: text/markdown -> 404 with a Markdown body that links to llms.txt and the sitemap", async () => {
  const { run } = site();
  const res = await run("/__probe-does-not-exist", { accept: "text/markdown" });
  assert.equal(res.status, 404);
  assert.equal(res.headers.get("content-type"), MARKDOWN_CONTENT_TYPE);
  assert.ok(vary(res).includes("accept"));
  const body = await res.text();
  assert.ok(body.length >= 20);
  assert.match(body, /https:\/\/thecodeman\.net\/llms\.txt/);
  assert.match(body, /https:\/\/thecodeman\.net\/sitemap\.xml/);
  assert.match(body, /__probe-does-not-exist/);
});

test("missing page + Accept: text/html keeps the HTML 404", async () => {
  const { run } = site();
  const res = await run("/nope", { accept: "text/html" });
  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type"), /text\/html/);
  assert.ok(vary(res).includes("accept"));
});

test("Accept with no supported type -> 406 listing the available types", async () => {
  const { run } = site();
  const res = await run("/about-me", { accept: "application/pdf" });
  assert.equal(res.status, 406);
  assert.ok(vary(res).includes("accept"));
  const body = await res.text();
  assert.match(body, /text\/html/);
  assert.match(body, /text\/markdown/);
});

test("Markdown preferred but the page has no Markdown version: HTML if acceptable", async () => {
  const { run } = site();
  const res = await run("/about-me", { accept: "text/markdown, text/html;q=0.5" });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /text\/html/);
});

test("only Markdown acceptable and the page has no Markdown version -> 406", async () => {
  const { run } = site();
  const res = await run("/about-me", { accept: "text/markdown" });
  assert.equal(res.status, 406);
});

test("q-values: Markdown at lower q gets HTML", async () => {
  const { run, calls } = site();
  const res = await run("/", { accept: "text/markdown;q=0.5, text/html" });
  assert.match(res.headers.get("content-type"), /text\/html/);
  assert.deepEqual(calls.fetch, []);
});

test("Markdown is looked up at the .md path (trailing slash ignored)", async () => {
  const { run, calls } = site({ markdown: { "/posts/x.md": "# X\n" }, pages: { "/posts/x": HTML_PAGE } });
  const res = await run("/posts/x/", { accept: "text/markdown" });
  assert.equal(await res.text(), "# X\n");
  assert.deepEqual(calls.fetch, ["/posts/x.md"]);
});

test("HEAD returns Markdown headers without a body", async () => {
  const { run } = site();
  const res = await run("/", { accept: "text/markdown", method: "HEAD" });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), MARKDOWN_CONTENT_TYPE);
  assert.equal(await res.text(), "");
});

test("non-HTML responses pass through untouched, even for picky Accept headers", async () => {
  const { run } = site({ assets: { "/downloads/kit": { body: "PK", headers: { "content-type": "application/zip" } } } });
  const res = await run("/downloads/kit", { accept: "application/pdf" });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/zip");
  assert.equal(res.headers.get("vary"), null);
});

test("POST requests are not touched", async () => {
  const { run, calls } = site();
  const res = await run("/about-me", { accept: "text/markdown", method: "POST" });
  assert.equal(res.status, 200);
  assert.equal(calls.fetch.length, 0);
});

test("notFoundMarkdown has at least 20 characters and links to docs", () => {
  const body = notFoundMarkdown("/x");
  assert.ok(body.length >= 20);
  assert.match(body, /\]\(https:\/\/thecodeman\.net\/llms\.txt\)/);
});

test("appendVary does not duplicate tokens", () => {
  const h = new Headers({ vary: "Accept-Encoding, accept" });
  appendVary(h, "Accept");
  assert.equal(h.get("vary"), "Accept-Encoding, accept");
  const star = new Headers({ vary: "*" });
  appendVary(star, "Accept");
  assert.equal(star.get("vary"), "*");
  const empty = new Headers();
  appendVary(empty, "Accept");
  assert.equal(empty.get("vary"), "Accept");
});
