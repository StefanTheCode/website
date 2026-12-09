// Request handler behind netlify/edge-functions/markdown-negotiation.js.
//
// Browsers keep getting exactly the same HTML. On top of that:
// - A client that prefers Markdown (Accept: text/markdown, see negotiate.mjs) gets the page's
//   Markdown version (generated at build time by scripts/build-markdown.mjs) with
//   Content-Type: text/markdown and Vary: Accept.
// - A Markdown client asking for a page that doesn't exist gets HTTP 404 with a Markdown body
//   that points to the homepage, blog, llms.txt and sitemap.
// - A client that accepts neither HTML nor Markdown gets 406 Not Acceptable.
// - Every HTML response gets Vary: Accept, so caches keep the two representations apart.
//
// No dependencies and no Netlify-specific APIs besides context.next(), so the same code runs in
// Netlify Edge (Deno) and in Node tests.

import { negotiate, isAcceptable, HTML, MARKDOWN, OFFERS } from "./negotiate.mjs";
import { markdownPathFor, SITE_URL } from "./markdown-paths.mjs";

export const MARKDOWN_CONTENT_TYPE = "text/markdown; charset=utf-8";

/** Markdown body for a 404. Links to the places an agent can recover from. */
export function notFoundMarkdown(pathname) {
  // URL pathnames are percent-encoded, so they can't break out of the inline code span.
  return [
    "# 404 - Page not found",
    "",
    `There is no page at \`${pathname}\` on TheCodeMan.NET. It may have been moved, renamed or deleted.`,
    "",
    "Try one of these instead:",
    "",
    `- [Homepage](${SITE_URL}/) - .NET, C# and AI for developers by Stefan Djokic`,
    `- [All articles](${SITE_URL}/blog)`,
    `- [llms.txt](${SITE_URL}/llms.txt) - curated index of the site for AI agents`,
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    `- [Contact](${SITE_URL}/contact)`,
    "",
    "Every page on this site is also available as Markdown: send `Accept: text/markdown` or append `.md` to the page URL (the homepage is `/index.html.md`).",
    "",
  ].join("\n");
}

/** Plain-text body for a 406, listing what the client can ask for (RFC 9110 §15.5.7). */
export function notAcceptableText(acceptHeader) {
  return [
    "406 Not Acceptable",
    "",
    "This resource is available in:",
    ...OFFERS.map((type) => `- ${type}`),
    "",
    `You requested: ${acceptHeader || "(no Accept header)"}`,
    "",
  ].join("\n");
}

/** Add a token to the Vary header without duplicating it. */
export function appendVary(headers, token = "Accept") {
  const current = headers.get("vary");
  if (!current) {
    headers.set("vary", token);
    return;
  }
  const tokens = current.split(",").map((t) => t.trim().toLowerCase());
  if (tokens.includes("*") || tokens.includes(token.toLowerCase())) return;
  headers.set("vary", `${current}, ${token}`);
}

const isHtml = (response) => (response.headers.get("content-type") || "").toLowerCase().includes("text/html");

function markdownResponse(body, status, isHead) {
  return new Response(isHead ? null : body, {
    status,
    headers: {
      "content-type": MARKDOWN_CONTENT_TYPE,
      vary: "Accept",
      "cache-control": "public, max-age=0, must-revalidate",
      "x-content-type-options": "nosniff",
    },
  });
}

function notAcceptableResponse(acceptHeader, isHead) {
  return new Response(isHead ? null : notAcceptableText(acceptHeader), {
    status: 406,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      vary: "Accept",
      "cache-control": "no-store",
    },
  });
}

function withVaryAccept(response) {
  const headers = new Headers(response.headers);
  appendVary(headers, "Accept");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function loadMarkdown(url, fetchImpl) {
  try {
    // .md paths are excluded from the edge function, so this goes straight to the static file.
    const res = await fetchImpl(new URL(markdownPathFor(url.pathname), url.origin), {
      headers: { accept: "text/markdown, */*;q=0.1" },
      redirect: "manual",
    });
    if (res.status !== 200) {
      await res.body?.cancel();
      return null;
    }
    const text = await res.text();
    return text.trim() ? text : null;
  } catch {
    return null;
  }
}

/**
 * @param {Request} request
 * @param {{ next: () => Promise<Response> }} context Netlify edge context (only next() is used)
 * @param {{ fetchImpl?: typeof fetch }} [options]
 */
export async function handleRequest(request, context, { fetchImpl = fetch } = {}) {
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return context.next();

  const isHead = method === "HEAD";
  const accept = request.headers.get("accept");
  const url = new URL(request.url);
  const choice = negotiate(accept);

  if (choice === MARKDOWN) {
    const markdown = await loadMarkdown(url, fetchImpl);
    if (markdown) return markdownResponse(markdown, 200, isHead);
  }

  const response = await context.next();

  // Images, JSON, redirects, function responses... pass through untouched.
  if (!isHtml(response)) {
    return response.status === 304 ? withVaryAccept(response) : response;
  }

  if (response.status === 404 && choice === MARKDOWN) {
    await response.body?.cancel();
    return markdownResponse(notFoundMarkdown(url.pathname), 404, isHead);
  }

  if (response.status === 200 && (choice === null || (choice === MARKDOWN && !isAcceptable(accept, HTML)))) {
    // The client accepts neither HTML nor Markdown (or only Markdown, and this page has no
    // Markdown version).
    await response.body?.cancel();
    return notAcceptableResponse(accept, isHead);
  }

  return withVaryAccept(response);
}
