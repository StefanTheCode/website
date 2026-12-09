// Build-time conversion of a blog post's source Markdown (posts/<slug>.md) into the Markdown
// served to AI agents at /posts/<slug>.md and for Accept: text/markdown.
// The source is already Markdown, so we keep it, and only:
// - replace the gray-matter front matter with title/description/url/author/date/category,
// - drop HTML comments (e.g. <!--START-->),
// - convert raw HTML blocks (sponsor boxes, embeds) to Markdown,
// - make site-relative links and images absolute.
// Code fences are never touched.

import matter from "gray-matter";
import { SITE_URL } from "./markdown-paths.mjs";
import { createTurndown, frontMatter, siteFooter, tidyMarkdown } from "./html-to-markdown.mjs";

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
// HTML that starts a block at column 0. Containers are read until their closing tag,
// everything else until the next blank line (like a CommonMark HTML block).
// Case-sensitive on purpose: a C# generic like <Section> at the start of a line is not HTML.
const BLOCK_START = /^<(div|section|details|figure|table|blockquote|ul|ol|center|aside|p|a|img|iframe|h[1-6]|span|br|hr)\b/;
const CONTAINERS = new Set(["div", "section", "details", "figure", "table", "blockquote", "ul", "ol", "center", "aside"]);

function countTags(line, tag) {
  const open = (line.match(new RegExp(`<${tag}\\b`, "g")) || []).length;
  const close = (line.match(new RegExp(`</${tag}\\s*>`, "g")) || []).length;
  return open - close;
}

const absolutizeMarkdownLinks = (line, siteUrl) => line.replace(/\]\(\/(?!\/)/g, `](${siteUrl}/`);

/** Convert the body of a post (front matter already removed). */
export function convertPostBody(body, { siteUrl = SITE_URL, turndown } = {}) {
  const td = turndown || createTurndown({ siteUrl });
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let fence = null;
  let inComment = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    if (fence) {
      out.push(line);
      const m = line.match(FENCE);
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && !line.trim().slice(m[1].length).trim()) fence = null;
      continue;
    }

    if (inComment) {
      const end = line.indexOf("-->");
      if (end === -1) continue;
      inComment = false;
      line = line.slice(end + 3);
    }

    const fenceMatch = line.match(FENCE);
    if (fenceMatch) {
      fence = fenceMatch[1];
      out.push(line);
      continue;
    }

    // HTML comments outside code.
    line = line.replace(/<!--[\s\S]*?-->/g, "");
    const openComment = line.indexOf("<!--");
    if (openComment !== -1) {
      inComment = true;
      line = line.slice(0, openComment);
    }

    const block = line.match(BLOCK_START);
    if (block) {
      const tag = block[1].toLowerCase();
      const html = [line];
      if (CONTAINERS.has(tag)) {
        let depth = countTags(line, tag);
        while (depth > 0 && i + 1 < lines.length) {
          i++;
          html.push(lines[i]);
          depth += countTags(lines[i], tag);
        }
      } else {
        while (i + 1 < lines.length && lines[i + 1].trim() !== "") {
          i++;
          html.push(lines[i]);
        }
      }
      const converted = td.turndown(html.join("\n").replace(/<!--[\s\S]*?-->/g, "")).trim();
      if (converted) out.push("", converted, "");
      continue;
    }

    out.push(absolutizeMarkdownLinks(line, siteUrl));
  }

  return tidyMarkdown(out.join("\n"));
}

const pad = (n) => String(n).padStart(2, "0");

/** YYYY-MM-DD for a front matter date, independent of the build machine's time zone. */
export function isoDate(value) {
  if (!value) return undefined;
  // Unquoted YAML dates arrive as Date objects at UTC midnight.
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
  }
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  // "Apr 20 2026" style strings are parsed as local midnight.
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? undefined : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * @param {string} source full contents of posts/<slug>.md
 * @param {{ url: string, siteUrl?: string, turndown?: any }} options
 */
export function postToMarkdown(source, { url, siteUrl = SITE_URL, turndown } = {}) {
  const { data, content } = matter(source);
  const title = String(data.title || "").trim();
  const description = String(data.meta_description || data.subtitle || "").replace(/\s+/g, " ").trim();
  const body = convertPostBody(content, { siteUrl, turndown });

  const header = frontMatter({
    title,
    description,
    url,
    author: "Stefan Djokic",
    date: isoDate(data.date),
    category: data.category ? String(data.category) : undefined,
  });

  return `${header}\n# ${title}\n\n${body}\n\n${siteFooter(siteUrl)}`;
}
