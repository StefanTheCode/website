import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlPageToMarkdown, readHead, extractMain, absoluteUrl, separateAdjacentInline, frontMatter } from "../../lib/agent/html-to-markdown.mjs";

const page = (main, head = "") => `<!DOCTYPE html><html><head><title>Home | TheCodeMan</title>
<meta name="description" content="Practical &amp; free .NET tips"/>${head}</head>
<body><header><nav><a href="/blog">Blog</a></nav></header>
<main id="main-content">${main}</main>
<footer><a href="/privacy">Privacy</a></footer><script>self.__next_f.push([1,"x"])</script></body></html>`;

test("converts the page content with front matter, absolute links and no layout chrome", () => {
  const md = htmlPageToMarkdown(
    page(`<h1>Become a better <span>.NET engineer</span></h1>
      <p>Read the <a href="/blog">blog</a> or email <a href="mailto:stefan@thecodeman.net">me</a>.</p>
      <form><input name="email"/><button>Join</button></form>
      <svg><path d="M0"/></svg><script>alert(1)</script>`),
    { url: "https://thecodeman.net/" }
  );
  assert.match(md, /^---\ntitle: "Home \| TheCodeMan"\ndescription: "Practical & free \.NET tips"\nurl: "https:\/\/thecodeman\.net\/"\n---\n/);
  assert.match(md, /^# Become a better \.NET engineer$/m);
  assert.match(md, /\[blog\]\(https:\/\/thecodeman\.net\/blog\)/);
  assert.match(md, /\[me\]\(mailto:stefan@thecodeman\.net\)/);
  assert.doesNotMatch(md, /Join|alert|<svg|__next_f|Privacy\]\(/);
  assert.match(md, /\[llms\.txt\]\(https:\/\/thecodeman\.net\/llms\.txt\)/);
});

test("card links (an <a> around a heading and text) become content plus a named link", () => {
  const md = htmlPageToMarkdown(
    page(`<h1>Home</h1><a href="/ai-for-developers" class="tcm-card"><img src="/images/c.webp" alt="AI community"/>
      <div><span>Community</span><span>7-day free trial</span></div><h3>AI for Developers</h3><p>50+ skills.</p>
      <span class="tcm-price">$24/month</span><span>Join the community</span></a>`),
    { url: "https://thecodeman.net/" }
  );
  assert.match(md, /### AI for Developers/);
  assert.match(md, /→ \[AI for Developers\]\(https:\/\/thecodeman\.net\/ai-for-developers\)/);
  assert.match(md, /Community 7-day free trial/);
  assert.match(md, /\$24\/month Join the community/);
  assert.match(md, /!\[AI community\]\(https:\/\/thecodeman\.net\/images\/c\.webp\)/);
});

test("strikethrough prices, decorative images and aria-hidden elements", () => {
  const md = htmlPageToMarkdown(
    page(`<h1>Course</h1><p>$74.89 <s>$150</s></p><img src="/a.jpg" alt=""/><span aria-hidden="true">→</span><p>Text</p>`),
    { url: "https://thecodeman.net/course" }
  );
  assert.match(md, /\$74\.89 ~~\$150~~/);
  assert.doesNotMatch(md, /a\.jpg/);
  assert.doesNotMatch(md, /→/);
});

test("tables use GitHub-flavored Markdown", () => {
  const md = htmlPageToMarkdown(page(`<h1>T</h1><table><thead><tr><th>Week</th><th>Topic</th></tr></thead><tbody><tr><td>1</td><td>MCP</td></tr></tbody></table>`), { url: "https://thecodeman.net/t" });
  assert.match(md, /\| Week \| Topic \|/);
  assert.match(md, /\| 1 \| MCP \|/);
});

test("adds the page title as H1 when the content has none", () => {
  const md = htmlPageToMarkdown(page(`<p>Only text</p>`), { url: "https://thecodeman.net/x" });
  assert.match(md, /^# Home \| TheCodeMan$/m);
});

test("returns null for pages outside the site layout or marked noindex", () => {
  assert.equal(htmlPageToMarkdown("<html><body><p>landing</p></body></html>", { url: "https://thecodeman.net/x" }), null);
  assert.equal(htmlPageToMarkdown(page("<h1>Hi</h1>", '<meta name="robots" content="noindex, follow"/>'), { url: "https://thecodeman.net/x" }), null);
});

test("helpers", () => {
  assert.deepEqual(readHead(page("")), { title: "Home | TheCodeMan", description: "Practical & free .NET tips", robots: "" });
  assert.equal(extractMain(page("<p>x</p>")), "<p>x</p>");
  assert.equal(absoluteUrl("/blog"), "https://thecodeman.net/blog");
  assert.equal(absoluteUrl("https://x.com/a"), "https://x.com/a");
  assert.equal(absoluteUrl("//cdn.example.com/a.png"), "https://cdn.example.com/a.png");
  assert.equal(separateAdjacentInline("<span>a</span><span>b</span>"), "<span>a</span> <span>b</span>");
  assert.equal(frontMatter({ title: 'Say "hi"', empty: "" }), '---\ntitle: "Say \\"hi\\""\n---\n');
});
