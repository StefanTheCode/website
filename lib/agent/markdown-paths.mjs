// Where the Markdown version of a page lives.
//
// Follows the llms.txt convention (https://llmstxt.org): a page's Markdown version is served at
// the same URL with ".md" appended; for a URL without a file name (the homepage) append
// "index.html.md". So:
//   /                -> /index.html.md
//   /about-me        -> /about-me.md
//   /posts/some-post -> /posts/some-post.md
//
// Pure ES module with no dependencies (used by the edge function and the build script).

export const SITE_URL = "https://thecodeman.net";

/**
 * Markdown path for a request pathname.
 * @param {string} pathname e.g. "/posts/foo" or "/posts/foo/"
 */
export function markdownPathFor(pathname) {
  let p = pathname || "/";
  if (p.length > 1) p = p.replace(/\/+$/, "");
  if (p.endsWith(".html")) p = p.slice(0, -".html".length);
  if (p === "/index" || p.endsWith("/index")) p = p.slice(0, -"index".length).replace(/\/+$/, "") || "/";
  if (p === "" || p === "/") return "/index.html.md";
  return `${p}.md`;
}

/**
 * Public URL path for an exported HTML file, relative to the export folder (out/).
 * @param {string} relativeFile e.g. "index.html", "about-me.html", "posts/foo.html", "landing/index.html"
 */
export function urlPathForHtmlFile(relativeFile) {
  const rel = relativeFile.replace(/\\/g, "/").replace(/^\/+/, "");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"/index.html".length)}`;
  return `/${rel.replace(/\.html$/, "")}`;
}
