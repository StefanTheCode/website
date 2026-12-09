import { test } from "node:test";
import assert from "node:assert/strict";
import { markdownPathFor, urlPathForHtmlFile } from "../../lib/agent/markdown-paths.mjs";

test("markdownPathFor follows the llms.txt .md convention", () => {
  assert.equal(markdownPathFor("/"), "/index.html.md");
  assert.equal(markdownPathFor(""), "/index.html.md");
  assert.equal(markdownPathFor("/index.html"), "/index.html.md");
  assert.equal(markdownPathFor("/about-me"), "/about-me.md");
  assert.equal(markdownPathFor("/about-me/"), "/about-me.md");
  assert.equal(markdownPathFor("/about-me.html"), "/about-me.md");
  assert.equal(markdownPathFor("/posts/builder-pattern-in-dotnet"), "/posts/builder-pattern-in-dotnet.md");
  assert.equal(markdownPathFor("/tools/interview-simulator/beta"), "/tools/interview-simulator/beta.md");
  assert.equal(markdownPathFor("/ai-video-editing/index.html"), "/ai-video-editing.md");
});

test("urlPathForHtmlFile maps exported files to URLs", () => {
  assert.equal(urlPathForHtmlFile("index.html"), "/");
  assert.equal(urlPathForHtmlFile("about-me.html"), "/about-me");
  assert.equal(urlPathForHtmlFile("posts/builder-pattern-in-dotnet.html"), "/posts/builder-pattern-in-dotnet");
  assert.equal(urlPathForHtmlFile("ai-video-editing/index.html"), "/ai-video-editing");
  assert.equal(urlPathForHtmlFile("tools\\pattern-picker.html"), "/tools/pattern-picker");
});

test("every exported page maps back to a Markdown file next to it", () => {
  for (const [file, md] of [
    ["index.html", "/index.html.md"],
    ["about-me.html", "/about-me.md"],
    ["posts/x.html", "/posts/x.md"],
  ]) {
    assert.equal(markdownPathFor(urlPathForHtmlFile(file)), md);
  }
});
