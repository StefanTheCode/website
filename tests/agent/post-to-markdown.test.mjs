import { test } from "node:test";
import assert from "node:assert/strict";
import { postToMarkdown, convertPostBody, isoDate } from "../../lib/agent/post-to-markdown.mjs";

const POST = `---
title: "Builder Pattern in .NET"
subtitle: "Subtitle"
meta_description: "Learn the Builder pattern."
date: "Apr 20 2026"
category: "Design Patterns"
photoUrl: "/images/blog/x.png"
---

<!--START-->

<div style="padding: 20px">
<p style="margin: 0">Sponsored</p>

<p style="margin: 0">Try <a href="https://example.com/tool" style="color: red">Tool</a> today.</p>
</div>

## Introduction

See the [roadmap](/dotnet-roadmap-2026) and ![diagram](/images/blog/d.webp).

\`\`\`xml
<!-- keep this comment -->
<div>not html, code</div>
<PropertyGroup><Nullable>enable</Nullable></PropertyGroup>
\`\`\`

\`\`\`csharp
var link = "](/not-a-link)";
\`\`\`

<Section> is a C# generic, not HTML.
`;

test("front matter, title and sponsor HTML converted to Markdown", () => {
  const md = postToMarkdown(POST, { url: "https://thecodeman.net/posts/builder-pattern-in-dotnet" });
  assert.match(md, /^---\ntitle: "Builder Pattern in \.NET"\ndescription: "Learn the Builder pattern\."\nurl: "https:\/\/thecodeman\.net\/posts\/builder-pattern-in-dotnet"\nauthor: "Stefan Djokic"\ndate: "2026-04-20"\ncategory: "Design Patterns"\n---\n/);
  assert.match(md, /^# Builder Pattern in \.NET$/m);
  assert.match(md, /^Sponsored$/m);
  assert.match(md, /Try \[Tool\]\(https:\/\/example\.com\/tool\) today\./);
  assert.doesNotMatch(md, /<div style|<!--START-->/);
});

test("site-relative links and images become absolute outside code", () => {
  const md = postToMarkdown(POST, { url: "https://thecodeman.net/posts/x" });
  assert.match(md, /\[roadmap\]\(https:\/\/thecodeman\.net\/dotnet-roadmap-2026\)/);
  assert.match(md, /!\[diagram\]\(https:\/\/thecodeman\.net\/images\/blog\/d\.webp\)/);
});

test("code fences are left exactly as written", () => {
  const md = postToMarkdown(POST, { url: "https://thecodeman.net/posts/x" });
  assert.match(md, /```xml\n<!-- keep this comment -->\n<div>not html, code<\/div>\n<PropertyGroup><Nullable>enable<\/Nullable><\/PropertyGroup>\n```/);
  assert.match(md, /var link = "\]\(\/not-a-link\)";/);
  assert.match(md, /^<Section> is a C# generic, not HTML\.$/m);
});

test("multi-line HTML comments are removed", () => {
  const md = convertPostBody("Before\n<!-- line one\nline two -->\nAfter");
  assert.equal(md, "Before\n\nAfter");
});

test("an image link block becomes a Markdown image link", () => {
  const md = convertPostBody('<a href="https://www.youtube.com/watch?v=1">\n<img src="https://img.youtube.com/1.jpg" alt="Watch on YouTube" />\n</a>\n\nText');
  assert.match(md, /^\[!\[Watch on YouTube\]\(https:\/\/img\.youtube\.com\/1\.jpg\)\]\(https:\/\/www\.youtube\.com\/watch\?v=1\)$/m);
});

test("iframes become links", () => {
  const md = convertPostBody('<iframe src="https://www.youtube.com/embed/1" title="Demo video"></iframe>');
  assert.equal(md, "[Demo video](https://www.youtube.com/embed/1)");
});

test("isoDate does not shift dates with the build machine's time zone", () => {
  assert.equal(isoDate("Apr 20 2026"), "2026-04-20");
  assert.equal(isoDate("2026-04-20"), "2026-04-20");
  assert.equal(isoDate(new Date(Date.UTC(2026, 3, 20))), "2026-04-20");
  assert.equal(isoDate("not a date"), undefined);
  assert.equal(isoDate(undefined), undefined);
});
