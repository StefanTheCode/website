// Serves the Markdown version of a page to clients that ask for it with Accept: text/markdown,
// a Markdown 404 for missing pages, and 406 when neither HTML nor Markdown is acceptable.
// Browsers get the same HTML as before (plus Vary: Accept). Logic and tests: lib/agent/.
import { handleRequest } from "../../lib/agent/edge-handler.mjs";

export default (request, context) => handleRequest(request, context);

export const config = {
  path: "/*",
  // Pages only: static assets, data files, the .md files themselves and functions skip it.
  excludedPath: [
    "/_next/*",
    "/api/*",
    "/.netlify/*",
    "/images/*",
    "/fonts/*",
    "/js/*",
    "/*.md",
    "/*.txt",
    "/*.xml",
    "/*.json",
    "/*.js",
    "/*.css",
    "/*.map",
    "/*.png",
    "/*.jpg",
    "/*.jpeg",
    "/*.gif",
    "/*.webp",
    "/*.avif",
    "/*.svg",
    "/*.ico",
    "/*.woff",
    "/*.woff2",
    "/*.ttf",
    "/*.pdf",
    "/*.zip",
    "/*.epub",
    "/*.mp4",
    "/*.webm",
    "/*.mp3",
    "/*.wasm",
    "/*.webmanifest",
  ],
  // No `method` filter: Netlify only accepts GET/POST/PUT/PATCH/DELETE/OPTIONS there (not HEAD),
  // and the handler already passes every method except GET and HEAD straight through.
  // If the function ever throws, Netlify serves the request as if it didn't exist.
  onError: "bypass",
};
