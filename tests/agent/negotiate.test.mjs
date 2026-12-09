import { test } from "node:test";
import assert from "node:assert/strict";
import { negotiate, isAcceptable, parseAccept, HTML, MARKDOWN } from "../../lib/agent/negotiate.mjs";

// Cases follow https://acceptmarkdown.com/guides/accept-parsing
const cases = [
  ["no Accept header -> default HTML", undefined, HTML],
  ["empty Accept header -> default HTML", "", HTML],
  ["*/* -> default HTML", "*/*", HTML],
  ["bare * is treated like */*", "*", HTML],
  ["text/markdown", "text/markdown", MARKDOWN],
  ["text/html", "text/html", HTML],
  ["named type beats the wildcard", "text/markdown, */*", MARKDOWN],
  ["Markdown wins a q=1 tie when listed first", "text/markdown, text/html", MARKDOWN],
  ["Markdown wins a q=1 tie listed first with */*", "text/markdown, text/html, */*", MARKDOWN],
  ["first listed wins the tie", "text/html, text/markdown", HTML],
  ["higher q wins", "text/markdown;q=0.5, text/html", HTML],
  ["higher q wins (Markdown)", "text/html;q=0.8, text/markdown", MARKDOWN],
  ["q=0 is never chosen", "text/markdown;q=0, */*", HTML],
  ["the exact entry sets Markdown q, text/* sets HTML q", "text/*;q=0.9, text/markdown;q=0.4", HTML],
  ["specificity breaks equal q", "text/*, text/markdown", MARKDOWN],
  ["browser Accept -> HTML", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8", HTML],
  ["case-insensitive media types", "Text/Markdown", MARKDOWN],
  ["extra media-type parameters are ignored", "text/markdown; variant=GFM; charset=utf-8", MARKDOWN],
  ["unsupported type only -> null (406)", "application/pdf", null],
  ["everything excluded -> null (406)", "text/html;q=0, text/markdown;q=0", null],
  ["only Markdown, and Markdown refused -> null", "text/markdown;q=0", null],
  ["invalid q counts as not acceptable", "text/markdown;q=abc, text/html;q=0.1", HTML],
];

for (const [name, header, expected] of cases) {
  test(`negotiate: ${name}`, () => {
    assert.equal(negotiate(header), expected);
  });
}

test("parseAccept keeps header order and clamps q", () => {
  assert.deepEqual(parseAccept("text/html;q=2, text/markdown;q=-1"), [
    { type: "text", subtype: "html", q: 1, index: 0 },
    { type: "text", subtype: "markdown", q: 0, index: 1 },
  ]);
});

test("isAcceptable", () => {
  assert.equal(isAcceptable(undefined, HTML), true);
  assert.equal(isAcceptable("text/markdown", HTML), false);
  assert.equal(isAcceptable("text/markdown, */*;q=0.1", HTML), true);
  assert.equal(isAcceptable("text/*;q=0", HTML), false);
});
