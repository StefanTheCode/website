// Build-time conversion of exported HTML pages (out/**/*.html) to Markdown for AI agents.
// Only the page content (<main id="main-content">) is converted: header, footer, scripts,
// forms, icons and decorative images are dropped. Links and images become absolute URLs.
// Node only (uses turndown). Called by scripts/build-markdown.mjs.

import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { SITE_URL } from "./markdown-paths.mjs";

const MAIN_OPEN = '<main id="main-content">';
const BLOCK_CHILDREN = "h1,h2,h3,h4,h5,h6,p,div,ul,ol,figure,section,article";

export function absoluteUrl(href, siteUrl = SITE_URL) {
  const value = (href || "").trim();
  if (!value) return value;
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (value.startsWith("//")) return `https:${value}`;
  try {
    return new URL(value, `${siteUrl}/`).toString();
  } catch {
    return value;
  }
}

const squash = (text) => (text || "").replace(/\s+/g, " ").trim();
const escapeBrackets = (text) => text.replace(/([[\]])/g, "\\$1");

/** A turndown instance configured for TheCodeMan pages (also used for HTML blocks in posts). */
export function createTurndown({ siteUrl = SITE_URL } = {}) {
  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "_",
    strongDelimiter: "**",
    hr: "---",
  });
  td.use(gfm);

  td.remove([
    "script",
    "style",
    "noscript",
    "svg",
    "form",
    "button",
    "input",
    "select",
    "textarea",
    "canvas",
    "template",
    "object",
    "embed",
    "audio",
    "video",
    "dialog",
  ]);
  // Decorative or hidden elements.
  td.remove((node) => node.nodeType === 1 && (node.getAttribute("aria-hidden") === "true" || node.hasAttribute("hidden")));

  // Turndown checks rules added later first, so the generic link rule goes in before blockLink.
  td.addRule("link", {
    filter: (node) => node.nodeName === "A" && Boolean(node.getAttribute("href")),
    replacement: (content, node) => {
      const href = node.getAttribute("href").trim();
      if (!content.trim()) return "";
      if (href.startsWith("#") || /^javascript:/i.test(href)) return content;
      return `[${content}](${absoluteUrl(href, siteUrl)})`;
    },
  });

  // A card that is one big <a> around headings and paragraphs: Markdown links can't hold block
  // content, so write the content and then a link named after the card's heading.
  td.addRule("blockLink", {
    filter: (node) => node.nodeName === "A" && Boolean(node.getAttribute("href")) && Boolean(node.querySelector(BLOCK_CHILDREN)),
    replacement: (content, node) => {
      const href = node.getAttribute("href").trim();
      const heading = node.querySelector("h1,h2,h3,h4,h5,h6");
      const label = squash(heading?.textContent) || squash(node.getAttribute("aria-label")) || squash(node.textContent).slice(0, 80) || squash(node.querySelector("img")?.getAttribute("alt")) || "Link";
      const body = content.trim();
      if (href.startsWith("#") || /^javascript:/i.test(href)) return `\n\n${body}\n\n`;
      return `\n\n${body}\n\n→ [${escapeBrackets(label)}](${absoluteUrl(href, siteUrl)})\n\n`;
    },
  });

  td.addRule("image", {
    filter: "img",
    replacement: (_content, node) => {
      const alt = squash(node.getAttribute("alt"));
      const src = node.getAttribute("src");
      // Empty alt = decorative image (avatars, icons) - not useful as text.
      if (!alt || !src) return "";
      return `![${escapeBrackets(alt)}](${absoluteUrl(src, siteUrl)})`;
    },
  });

  // turndown-plugin-gfm writes ~text~; ~~text~~ is understood by more Markdown parsers.
  td.addRule("strikethrough", {
    filter: ["del", "s", "strike"],
    replacement: (content) => (content.trim() ? `~~${content}~~` : ""),
  });

  td.addRule("iframe", {
    filter: "iframe",
    replacement: (_content, node) => {
      const src = node.getAttribute("src");
      if (!src) return "";
      const title = squash(node.getAttribute("title")) || "Embedded content";
      return `\n\n[${escapeBrackets(title)}](${absoluteUrl(src, siteUrl)})\n\n`;
    },
  });

  return td;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text) {
  return (text || "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

function attributes(tag) {
  const attrs = {};
  for (const [, name, value] of tag.matchAll(/([a-zA-Z_:][-\w:.]*)\s*=\s*"([^"]*)"/g)) {
    attrs[name.toLowerCase()] = decodeEntities(value);
  }
  return attrs;
}

/** Title, description and robots directives from the document <head>. */
export function readHead(html) {
  const head = html.slice(0, Math.max(0, html.indexOf("</head>")) || html.length);
  const title = decodeEntities(squash((head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]));
  let description = "";
  let robots = "";
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(tag);
    if (attrs.name === "description") description = squash(attrs.content);
    if (attrs.name === "robots") robots = (attrs.content || "").toLowerCase();
  }
  return { title, description, robots };
}

const INLINE_TAGS = "span|b|strong|em|i|small|s|del|a|time|abbr|code";
const ADJACENT_INLINE = new RegExp(`(</(?:${INLINE_TAGS})>)(?=<(?:${INLINE_TAGS})\\b)`, "g");

/**
 * Put a space between inline elements that touch in the markup (e.g. a chip followed by a
 * price). Visually CSS separates them, but as text they would run together ("$24/monthJoin").
 */
export function separateAdjacentInline(html) {
  return html.replace(ADJACENT_INLINE, "$1 ");
}

/** The inner HTML of <main id="main-content">, or null for pages that don't use the site layout. */
export function extractMain(html) {
  const start = html.indexOf(MAIN_OPEN);
  if (start === -1) return null;
  const end = html.lastIndexOf("</main>");
  if (end <= start) return null;
  return html.slice(start + MAIN_OPEN.length, end);
}

/** YAML front matter. JSON strings are valid YAML double-quoted scalars. */
export function frontMatter(fields) {
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${key}: ${JSON.stringify(String(value))}`);
  return `---\n${lines.join("\n")}\n---\n`;
}

export function siteFooter(siteUrl = SITE_URL) {
  return [
    "---",
    "",
    `More from TheCodeMan.NET: [Homepage](${siteUrl}/) | [Blog](${siteUrl}/blog) | [Contact](${siteUrl}/contact) | [llms.txt](${siteUrl}/llms.txt) | [Sitemap](${siteUrl}/sitemap.xml)`,
    "",
  ].join("\n");
}

export function tidyMarkdown(markdown) {
  return markdown
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Convert one exported page to Markdown.
 * @returns {string | null} null when the page should not get a Markdown version
 *   (no site layout, or marked noindex)
 */
export function htmlPageToMarkdown(html, { url, siteUrl = SITE_URL, turndown } = {}) {
  const head = readHead(html);
  if (head.robots.includes("noindex")) return null;
  const main = extractMain(html);
  if (main === null) return null;

  const td = turndown || createTurndown({ siteUrl });
  let body = tidyMarkdown(td.turndown(separateAdjacentInline(main)));
  if (!body) return null;
  if (!/^# /m.test(body) && head.title) body = `# ${head.title}\n\n${body}`;

  return `${frontMatter({ title: head.title, description: head.description, url })}\n${body}\n\n${siteFooter(siteUrl)}`;
}
