---
title: "HTML to PDF in C#: 6 Fixes for When the PDF Doesn't Match the Browser"
seo_title: "HTML to PDF in C#: 6 Fixes When the PDF Doesn't Match"
subtitle: "Why HTML to PDF in C# splits table rows, drops web fonts and images, switches to the phone layout, leaves charts empty and skips page numbers, and how to fix each one with IronPDF."
date: "Dec 14 2026"
category: ".NET"
readTime: "Read Time: 14 minutes"
meta_description: "HTML to PDF in C#: fix split table rows, missing web fonts and images, flexbox layouts that wrap, empty Chart.js charts and page numbers with IronPDF."
faq:
  - q: "How do I convert HTML to PDF in C#?"
    a: >-
      Install the IronPdf NuGet package, create a ChromePdfRenderer, call RenderHtmlAsPdf with the HTML and a base
      path for its relative assets, and save the result with SaveAs. For pages with tables, web fonts or JavaScript
      charts, also render with print CSS (CssMediaType = Print) and set a WaitFor rule, so the PDF matches the page.
  - q: "Why does my PDF look different from my HTML in C#?"
    a: >-
      A Chromium renderer prints your HTML to paper, not to a browser window. An A4 page without margins is about
      600 CSS pixels wide, so responsive breakpoints kick in. The renderer takes its picture when the page has loaded,
      before late fonts and charts arrive. And an HTML string or a page header is a separate document without your
      folder or your CSS. Each difference has its own fix.
  - q: "How do I stop table rows from splitting across pages in an HTML to PDF conversion?"
    a: >-
      Add tr { break-inside: avoid; } to the CSS so Chromium moves a whole row to the next page. To repeat the table
      header on every page, render with print CSS: in IronPDF set RenderingOptions.CssMediaType = PdfCssMediaType.Print.
  - q: "Why are my web fonts not rendering in the PDF?"
    a: >-
      The renderer doesn't wait for fonts by default. If the page loads its font stylesheet asynchronously, the fonts
      haven't even been requested when the page fires its load event. Use WaitFor.NetworkIdle0 with a maxWaitTime in
      that case, or WaitFor.AllFontsLoaded when the fonts come from a normal stylesheet link.
  - q: "Why are images missing when I convert an HTML string to PDF?"
    a: >-
      A relative path like assets/logo.png needs a folder to be relative to, and an HTML string doesn't have one. Pass
      a base URL or path as the second argument of RenderHtmlAsPdf, use RenderHtmlFileAsPdf, or embed the images as
      base64 data URIs.
  - q: "Why does my HTML to PDF conversion use the mobile layout?"
    a: >-
      An A4 page without IronPDF's default 25 mm margins is about 605 CSS pixels wide, so media queries for tablets
      and phones match. Give the page an @media print layout and render with print CSS, and reduce the side margins
      if you need more width. PaperFit.UseResponsiveCssRendering also works, but it shrinks a desktop layout onto
      the paper, so the text gets small.
  - q: "Why is my Chart.js chart empty in the PDF?"
    a: >-
      The chart loads its data and animates after the page has loaded, and the renderer has already taken its picture.
      Instead of a fixed RenderDelay, use WaitFor.JavaScript and call window.ironpdf.notifyRender() from the page when
      the chart has finished drawing.
  - q: "How do I add page numbers to a PDF in IronPDF?"
    a: >-
      Set RenderingOptions.HtmlFooter to an HtmlHeaderFooter whose HtmlFragment contains {page} and {total-pages}.
      The header and footer are rendered as separate HTML documents, so set LoadStylesAndCSSFromMainHtmlDocument,
      BaseUrl and MaxHeight to give them your styles, your assets and a fixed height.
---

<!--START-->

<div style="padding: 20px 24px; margin: 24px 0; border: 1px solid #334155; border-radius: 12px; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);">
<p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: rgba(255,255,255,0.7);">Sponsored by IronPDF</p>

<p style="margin: 0 0 12px 0; font-size: 16px; line-height: 1.6; color: #ffffff;"><strong>This post is the written version of my latest YouTube video, which is sponsored by IronPDF.</strong></p>

<p style="margin: 0 0 12px 0; font-size: 16px; line-height: 1.6; color: #ffffff;">IronPDF renders HTML, CSS and JavaScript to PDF with a Chromium engine. It's a single NuGet package, so there's no separate browser to install or manage on your server, and the same library can also edit, merge and sign PDFs.</p>

<p style="margin: 0 0 12px 0; font-size: 16px; line-height: 1.6; color: #ffffff;">Every fix below runs on IronPDF 2026.11.1, and you can try all of them with a free 30-day trial key.</p>

<a href="https://ironpdf.com/#trial-license" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 10px 20px; font-size: 16px; font-weight: 700; color: #1a0224; background: #ffbd39; border-radius: 8px; text-decoration: none;">Start your free 30-day trial →</a>

<p style="margin: 16px 0 8px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6);">Want to reach thousands of .NET developers like this?</p>

<a href="https://thecodeman.net/sponsorship" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 7px 14px; font-size: 13px; font-weight: 600; color: #ffffff; background: transparent; border: 1px solid #6366f1; border-radius: 8px; text-decoration: none;">Sponsor TheCodeMan →</a>
</div>

**Keywords:** html to pdf c#, convert html to pdf c#, html to pdf .net, IronPDF, ChromePdfRenderer, generate pdf c#, table rows split across pages pdf, repeat table header every page pdf, web fonts not rendering pdf, images missing html to pdf, relative path html to pdf, base url html to pdf, flexbox layout pdf, css print media pdf, chart.js pdf c#, WaitFor.JavaScript, notifyRender, RenderDelay, NetworkIdle0, pdf header footer page numbers c#, HtmlHeaderFooter, IronPDF page breaks, IronPDF WaitFor, RenderHtmlAsPdf base url, PaperFit UseResponsiveCssRendering, LoadStylesAndCSSFromMainHtmlDocument

## Why HTML to PDF in C# Doesn't Match the Browser

When you convert HTML to PDF in C# with a Chromium-based renderer, the PDF is not a screenshot of your browser. The renderer prints the page to paper that is about 600 CSS pixels wide, it takes its picture as soon as the page has loaded, and it treats an HTML string and a page header as separate documents. Those three differences explain the usual problems: table rows cut in half, fallback fonts, missing images, a phone layout, empty charts and missing page numbers. Each one has a small fix, usually one rendering option and sometimes a few lines of print CSS.

This post goes through all six with one template. It's a monthly usage statement for a made-up cloud product called CloudForge: a logo, web fonts from Google Fonts, four KPI cards in a flexbox row, a Chart.js chart that loads its data from an API, and a table with 38 line items. In the browser it looks the way it was designed:

![The HTML usage statement template in Chrome: logo, Space Grotesk title, four KPI cards in one row, a Chart.js bar chart next to the top services list, and the line items table](/images/blog/posts/html-to-pdf-in-csharp-6-fixes/browser.webp)

Here is page 1 of the PDF from the same HTML, before and after the fixes:

![HTML to PDF in C# before and after: the first page of the broken PDF with a missing logo, fallback fonts, stacked KPI cards and an empty chart, next to the fixed PDF with a header, the desktop layout, a drawn chart and page numbers](/images/blog/posts/html-to-pdf-in-csharp-6-fixes/before-after.webp)

The first version has a broken image instead of the logo, Arial and Consolas instead of the web fonts, the KPI cards wrapped into a two by two grid, an empty chart, table rows cut in half between pages and no page numbers. It's 6 pages long. The fixed version is 4.

I also recorded this as a video, with every stage rendered live: [watch it on YouTube](https://youtu.be/1J4U61_zdFM).

## How to Convert HTML to PDF in C# with IronPDF

The demo is a .NET 10 console app with one package. On Windows and macOS it's `IronPdf`, and on Linux it's `IronPdf.Linux`, the Linux build of the same library:

```xml
<ItemGroup>
  <!-- Windows / macOS: the main package -->
  <PackageReference Include="IronPdf" Version="2026.11.1" Condition="!$([MSBuild]::IsOSPlatform('Linux'))" />
  <!-- Linux / Docker: the Linux build of the same library -->
  <PackageReference Include="IronPdf.Linux" Version="2026.11.1" Condition="$([MSBuild]::IsOSPlatform('Linux'))" />
</ItemGroup>
```

Use `IsOSPlatform` here rather than the `$(OS)` property. `$(OS)` is `Unix` on both Linux and macOS, so a `'$(OS)' != 'Windows_NT'` condition would pick the Linux package on a Mac. Either way, the condition checks the machine that runs the build. It's convenient for a demo, but if you publish for a Linux container from a Windows machine, reference `IronPdf.Linux` directly in that project.

The license key comes from an environment variable. You can get a free 30-day trial key from the [IronPDF trial page](https://ironpdf.com/#trial-license):

```csharp
var key = Environment.GetEnvironmentVariable("IRONPDF_LICENSE_KEY");
if (!string.IsNullOrWhiteSpace(key))
    License.LicenseKey = key;
```

Set the key before you test anything. When I ran the app with `dotnet run` and no key, the render worked, and `SaveAs` threw a `LicensingException` with "Production License Required". In production, keep the key out of source control, in a secret store such as [Azure Key Vault](https://thecodeman.net/posts/securing-secrets-in-dotnet-with-azure-key-vault).

The core of the conversion is three lines. Create a `ChromePdfRenderer`, call `RenderHtmlAsPdf` with the HTML, and save the file:

```csharp
var renderer = new ChromePdfRenderer();
PdfDocument pdf = renderer.RenderHtmlAsPdf(html);
pdf.SaveAs("output/00-broken.pdf");
```

The original `statement.html` never changes. The PDF-only fixes live in their own files under `templates/pdf-fixes/`, and a small `Template.Build(level)` method injects the CSS files into `<head>` and the JavaScript into `<body>` up to the current stage. That way each stage is one command (`dotnet run -- 00`, `dotnet run -- 01`, and so on), and you can always open the original file in a browser to compare. It's also a pattern I'd keep in a real project: the web page stays a web page, and the rules that only make sense on paper are in one place.

## The Three Rules Behind Every HTML to PDF Problem

![Three rules of HTML to PDF rendering: paper, not a window (page breaks, CSS layout), it doesn't wait (web fonts, JavaScript charts), separate documents (images and paths, headers and footers)](/images/blog/posts/html-to-pdf-in-csharp-6-fixes/three-rules.webp)

**It's paper, not a window.** An A4 page is 210 mm wide. Without IronPDF's default margins of 25 mm on each side, that's 160 mm, or about 605 CSS pixels. The content also has to be cut into pages, and the renderer cuts wherever the paper ends.

**It doesn't wait.** By default, `WaitFor` waits for nothing. The page fires its load event and the renderer takes its picture, even if fonts and chart data are still on their way.

**Some things are separate documents.** An HTML string doesn't live in any folder, so relative paths have nothing to start from. A page header or footer is rendered as its own small HTML document, without your page's CSS.

Fixes 1 and 4 come from the first rule, fixes 2 and 5 from the second, and fixes 3 and 6 from the third.

## Fix 1: Table Rows Split Across Pages and the Table Header Disappears

In the first render, the table starts on page 2. Row 19 starts at the bottom of page 3 and finishes at the top of page 4, and pages 3 to 5 have no table header, so you can't tell which column is which:

![Table row split across pages in an HTML to PDF conversion: row 19 is cut in half at the page break with no header on the next page, and with print CSS and break-inside avoid the row moves to the next page under a repeated table header](/images/blog/posts/html-to-pdf-in-csharp-6-fixes/page-breaks.webp)

These are two problems with two different causes.

The split row is rule one. Chromium cuts the content where the paper ends, and it doesn't know that a table row belongs together unless you tell it. That's CSS:

```css
/* FIX 1 - page breaks: never cut a table row in half, never leave a heading alone at the bottom of a page.
   (The table header repeating on every page comes from CssMediaType = Print in C#, not from CSS.) */
tr  { break-inside: avoid; }
h2  { break-after: avoid; }
```

`break-inside` and `break-after` are the current names for the older `page-break-inside` and `page-break-after` properties, which you'll also see in IronPDF's [page break guide](https://ironpdf.com/how-to/html-to-pdf-page-breaks). Both work.

The missing header comes from the CSS media type. IronPDF renders with screen CSS by default, and in screen mode Chromium shows the table header only once. In print mode, it repeats the `<thead>` at the top of every page. One line switches IronPDF to print CSS:

```csharp
renderer.RenderingOptions.CssMediaType = PdfCssMediaType.Print;
```

You'll often see `thead { display: table-header-group; }` recommended for this. That's already the browser's default for `<thead>`, so you only need it if something in your CSS overrides it. In my tests on this template, screen CSS showed the header once with or without that rule, and print CSS repeated it on every page with or without it.

Print CSS also makes `@media print` rules apply, which fix 4 depends on.

After this stage, every row is in one piece, and the header is at the top of every table page.

## Fix 2: Web Fonts Not Rendering in the PDF

In the browser, the title uses Space Grotesk, the text uses Inter and the numbers use JetBrains Mono. In the PDF they fall back to Arial and Consolas:

![Web fonts not rendering in the PDF: the title and numbers in Arial and Consolas fallback fonts, and after the fix in Space Grotesk, Inter and JetBrains Mono](/images/blog/posts/html-to-pdf-in-csharp-6-fixes/fonts.webp)

The reason is how this page loads its fonts. The font stylesheet is loaded asynchronously with the preload pattern, so it doesn't block rendering in the browser:

```html
<link rel="preload" as="style"
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&family=Space+Grotesk:wght@500;700&display=swap"
      onload="this.onload=null;this.rel='stylesheet'">
```

That's good for page speed in the browser, and it's rule two in the PDF. The page fires its load event, IronPDF takes the picture, and at that moment the font stylesheet hasn't been applied yet, so the fonts haven't even been requested.

IronPDF lets you choose what "ready" means with `RenderingOptions.WaitFor`. The obvious choice is `WaitFor.AllFontsLoaded`, and it's the one I show in the video. With this page it isn't reliable, because it waits for the fonts the page has already asked for, and right after the load event this page hasn't asked for any. In one of my test renders with `AllFontsLoaded`, the PDF still had the fallback fonts. So the demo waits for the network instead:

```csharp
// Don't take the picture before the web fonts have arrived.
// AllFontsLoaded only waits for fonts the page has already requested - this page loads its font
// stylesheet asynchronously, so at load time it hasn't requested any. Wait for the network instead.
renderer.RenderingOptions.WaitFor.NetworkIdle0(maxWaitTime: 5000);
```

`NetworkIdle0` starts rendering once there has been no network activity for at least 500 ms, which is after the stylesheet and the font files have arrived. `maxWaitTime` caps the wait, so a slow font server can't hang your PDF endpoint.

`NetworkIdle0` has a limit of its own. A page that keeps a connection open, such as analytics, polling or a WebSocket, never goes quiet, so every render would wait the full `maxWaitTime`. PDF templates shouldn't load that kind of script anyway, and `NetworkIdle2` allows up to two open requests if you can't avoid it.

If your fonts come from a normal, blocking `<link rel="stylesheet">`, `AllFontsLoaded` is the more direct choice, and it's what IronPDF's [web fonts guide](https://ironpdf.com/how-to/webfonts-webicons) uses. And if you can, self-host the font files next to the template, so the PDF doesn't depend on a third-party server at all.

One production note from IronPDF's [Azure guide](https://ironpdf.com/get-started/azure/): on Azure App Service, use the Basic tier or higher, because the Free and Shared tiers can't load custom fonts.

## Fix 3: Images Missing and Relative Paths in an HTML String

The logo is in the browser, and in the PDF it's a broken image with its alt text. The tag is ordinary:

```html
<img src="assets/logo.png" alt="CloudForge logo">
```

`assets/logo.png` is a relative path, so the question is: relative to what? The browser resolves it from the folder of the HTML file. I'm passing IronPDF a string, and a string doesn't live in any folder. That's rule three.

The fix is the second parameter of `RenderHtmlAsPdf`, a base URL or path:

```csharp
// An HTML *string* has no folder. "assets/logo.png" is relative to... nothing.
PdfDocument pdf = renderer.RenderHtmlAsPdf(html, Template.Folder);    // relative to /templates
```

`Template.Folder` is the absolute path of the `templates` folder, with a trailing slash. Every relative image, stylesheet and script in the HTML now resolves from there.

Two alternatives are worth knowing:

- `RenderHtmlFileAsPdf(path)` renders a file from disk and treats every asset as local to that file, so you don't need a base path.
- If the HTML has to be fully self-contained, for example because it's stored in a database, embed the images as base64 data URIs.

IronPDF's [base URL guide](https://ironpdf.com/how-to/base-urls/) covers all three options.

After this stage the logo is back. The page also loads Chart.js from `assets/chart.umd.min.js`, a local file, so the chart library loads now too. The chart itself is still empty, and that's fix 5.

## Fix 4: Flexbox Layout Breaks Because the PDF Is About 600px Wide

In the browser, the four KPI cards sit in one row, and the chart sits next to the "Top services" list. In the PDF, the cards wrap into a two by two grid and everything below them is stacked. Chromium supports flexbox fine, so the problem is somewhere else.

It's rule one again. A4 is 210 mm wide. After the default margins of 25 mm on each side, there are 160 mm left, which is about 605 CSS pixels at 96 pixels per inch. The stylesheet switches to the tablet and phone layout below 900 pixels:

```css
/* responsive: tablets and phones */
@media (max-width: 900px) {
  .page { margin: 0; border-radius: 0; padding: 24px; }
  .statement-header { flex-direction: column; align-items: flex-start; }
  .kpis { flex-wrap: wrap; }
  .kpi { flex: 1 1 calc(50% - 8px); }
  .overview { flex-direction: column; }
  .totals { width: 100%; }
}
```

At about 605 pixels, the PDF matches that media query, so it gets the phone layout.

![CSS layout in HTML to PDF: the phone layout with KPI cards in a two by two grid, the shrunk desktop layout from UseResponsiveCssRendering with tiny text, and the print layout with the cards in one row and readable text](/images/blog/posts/html-to-pdf-in-csharp-6-fixes/layout.webp)

The quick fix is `PaperFit.UseResponsiveCssRendering`, one of the [paper fit modes](https://ironpdf.com/how-to/viewport-zoom) in IronPDF. It lays the page out at a virtual viewport width, 1280 pixels here, and scales the result down to the paper:

```csharp
// Quick fix: lay the page out as a 1280px desktop, then scale it down to the paper.
renderer.RenderingOptions.PaperFit.UseResponsiveCssRendering(1280);
```

The layout is back, and the whole statement fits on 2 pages. But that's a desktop page shrunk onto A4, and the table text is too small to read comfortably.

The better fix is to give paper its own layout. Fix 1 already switched the renderer to print CSS, so an `@media print` block applies. It keeps the desktop rows and drops the web-only card styling:

```css
/* FIX 4 - layout: on paper the page is ~700px wide, so the phone breakpoint kicks in.
   Print gets its own layout: keep the desktop rows, drop the web-only card styling. */
@media print {
  body              { background: #fff; }
  .page             { max-width: none; margin: 0; padding: 0; border-radius: 0; box-shadow: none; }
  .statement-header { flex-direction: row; align-items: center; }
  .kpis             { flex-wrap: nowrap; gap: 12px; }
  .kpi              { flex: 1 1 0; padding: 14px 16px; }
  .kpi-value        { font-size: 20px; }
  .overview         { flex-direction: row; gap: 16px; }
  .chart-card       { flex: 1 1 auto; min-width: 0; }
  .services         { flex: 0 0 240px; font-size: 12.5px; }
  .chart-box        { height: 220px; }
  .totals           { width: 320px; }
}
```

I also reduce the side margins to 12 mm. That gives the content 186 mm, about 703 CSS pixels:

```csharp
// A4 minus 2 x 25 mm = 160 mm (~605 px)  ->  minus 2 x 12 mm = 186 mm (~703 px)
renderer.RenderingOptions.MarginLeft = 12;
renderer.RenderingOptions.MarginRight = 12;
```

Now the PDF has the desktop layout at a readable size, and it went from 6 pages to 5.

So when a PDF looks like the mobile version of your page, check the content width first, and give print its own `@media print` rules instead of scaling a desktop page down.

## Fix 5: Empty JavaScript Charts - RenderDelay vs WaitFor.JavaScript

The chart library loads now, but the "Daily spend" area is still empty. It's rule two again. In the real app the chart first calls an API for its data. The demo fakes that call with a 1.6-second delay:

```js
// In the real app this is: fetch('/api/usage/2026-10'). Here we fake a ~1.6 s API call.
function loadDailySpend() {
  const daily = [184.9, 144.26, 138.1 /* ... 31 values */];
  return new Promise(resolve => setTimeout(() => resolve(daily), 1600));
}
```

Then Chart.js animates the bars. IronPDF took its picture long before either finished.

![Empty JavaScript chart in the PDF: no chart without waiting, a chart drawn with RenderDelay but wider than its card, and a chart that fits its card with WaitFor.JavaScript and a print resize](/images/blog/posts/html-to-pdf-in-csharp-6-fixes/chart.webp)

### RenderDelay: Works, but It's a Magic Number

The fix most people find first is a fixed delay:

```csharp
// Works... and costs 3 seconds on every single PDF. A magic number.
renderer.RenderingOptions.WaitFor.RenderDelay(3000);
```

It works, and the chart is drawn. But every PDF now waits three seconds, even when the data comes back right away, and on the day the API is slower than your guess, the chart is empty again. If you find the older `RenderingOptions.RenderDelay` property in existing code, IronPDF has deprecated it in favor of `WaitFor.RenderDelay`.

### WaitFor.JavaScript: Let the Page Say When It's Ready

The better approach is to let the page tell IronPDF when it's ready. In C#, switch to `WaitFor.JavaScript` with a maximum wait time:

```csharp
// Render when the page calls window.ironpdf.notifyRender() (see pdf-fixes/05-pdf-ready.js).
renderer.RenderingOptions.WaitFor.JavaScript(maxWaitTime: 10000);
```

In the page, one statement sends the signal. When Chart.js finishes its animation, it waits for the fonts and then calls `window.ironpdf.notifyRender()`:

```js
// FIX 5 - JavaScript: tell IronPDF when the page is REALLY done -
// the chart has finished drawing and every web font has arrived.
Chart.defaults.animation.onComplete = () =>
  document.fonts.ready.then(() => window.ironpdf?.notifyRender());
```

The `?.` keeps the same page working in a normal browser, where `window.ironpdf` doesn't exist.

`onComplete` runs for every chart on the page. This template has one chart, so the first `onComplete` is the right moment. On a page with several charts, call `notifyRender()` only after all of them have finished, or the render starts when the first one is done.

Why wait for the fonts here? `WaitFor` holds one rule at a time, so `WaitFor.JavaScript` replaces the `NetworkIdle0` rule from fix 2. Waiting for `document.fonts.ready` inside the page covers both, so there's no need to combine the two, and the page sends one signal when the fonts and the chart are both ready.

`document.fonts.ready` has the same limit as `AllFontsLoaded`: it only covers fonts the page has already requested. In this template it runs after the data call and the chart animation, when the font stylesheet has been applied and the font files are loading, so it works. If a page is ready much sooner than that, load its fonts with a normal stylesheet link.

### Resize Charts When the Page Switches to Print

One more problem shows up only on paper. In the renders for this demo, the page's JavaScript ran in a screen layout about as wide as an A4 page, around 794 pixels, and the PDF was then printed at the narrower content width of 186 mm. Chart.js sizes the canvas when it draws, so the chart was measured for the wider layout and stuck out of its card on paper. You can see it in the RenderDelay version above: the bars run under the "Top services" list.

The same file resizes every chart when the page switches to print:

```js
// Chart.js measured the chart while the page was still a screen. When the page
// switches to print (narrower paper), resize every chart so it fits its card again.
matchMedia('print').addEventListener('change', e => {
  if (e.matches) Object.values(Chart.instances).forEach(chart => chart.resize());
});
```

I tried the `beforeprint` event first. In my Chromium tests it didn't fire while printing to PDF, and the `matchMedia('print')` change did. A small CSS rule is the safety net, in case the resize doesn't run:

```css
/* FIX 5 - safety net: a chart canvas can never be wider than its card on paper
   (if the resize in 05-pdf-ready.js didn't run, the chart scales down instead of overflowing) */
@media print {
  .chart-box canvas { max-width: 100% !important; height: auto !important; }
}
```

Now the chart is drawn, it fits its card, and the PDF renders when the page is actually ready instead of after a fixed delay.

## Fix 6: Headers, Footers and Page Numbers in the PDF

A multi-page statement needs page numbers. IronPDF has `HtmlHeader` and `HtmlFooter` on the rendering options, shown in its [HTML headers and footers example](https://ironpdf.com/examples/html-headers-and-footers/). The header has the logo, the title and the statement number, and the footer uses the `{page}` and `{total-pages}` placeholders, which IronPDF fills in on every page:

```csharp
public static class StatementParts
{
    // Rendered as its own tiny HTML document at the top of every page.
    public const string HeaderHtml =
        """
        <div class="pdf-header">
          <span><img src="assets/logo.png"><b>CloudForge</b> &middot; Usage Statement &middot; October 2026</span>
          <span>CF-2026-10-4471</span>
        </div>
        """;

    // {page} and {total-pages} are replaced by IronPDF on every page.
    public const string FooterHtml =
        """
        <div class="pdf-footer">
          <span>Acme Labs Ltd. &middot; Due Nov 15, 2026</span>
          <span>Page {page} of {total-pages}</span>
        </div>
        """;
}
```

The first try only sets the fragments:

```csharp
// First try: page numbers work... but the header/footer is its own little HTML document.
renderer.RenderingOptions.HtmlHeader = new HtmlHeaderFooter { HtmlFragment = StatementParts.HeaderHtml };
renderer.RenderingOptions.HtmlFooter = new HtmlHeaderFooter { HtmlFragment = StatementParts.FooterHtml };
```

The page numbers are there, but nothing else looks right. The logo is drawn at its full size and covers the KPI cards, the header text is in a default serif font, and the footer is one line of plain text that reads "Acme Labs Ltd. · Due Nov 15, 2026 Page 1 of 5":

![PDF header and footer without styles: the logo at full size covering the content and a serif footer, and with BaseUrl and LoadStylesAndCSSFromMainHtmlDocument a small styled header and a footer with Page 1 of 4](/images/blog/posts/html-to-pdf-in-csharp-6-fixes/headers-footers.webp)

That's rule three again. The header and the footer are rendered as separate HTML documents. They don't get your page's CSS, so the `.pdf-header` styles and the logo size never apply. They also have their own `BaseUrl` for assets. In this render the logo loaded anyway, but I set `BaseUrl` explicitly so the header's relative paths don't depend on anything else.

The fix sets three properties on the header, and reserves room for it with the top and bottom margins:

```csharp
renderer.RenderingOptions.MarginTop = 25;
renderer.RenderingOptions.MarginBottom = 20;
renderer.RenderingOptions.HtmlHeader = new HtmlHeaderFooter
{
    HtmlFragment = StatementParts.HeaderHtml,
    BaseUrl = new Uri(Template.Folder).AbsoluteUri,   // its own base path for the logo
    LoadStylesAndCSSFromMainHtmlDocument = true,      // reuse the page's <style> blocks
    MaxHeight = 15                                    // mm
};
renderer.RenderingOptions.HtmlFooter = new HtmlHeaderFooter
{
    HtmlFragment = StatementParts.FooterHtml,         // {page} of {total-pages}
    LoadStylesAndCSSFromMainHtmlDocument = true,
    MaxHeight = 12
};
```

- `BaseUrl` gives the header its own base path, so `assets/logo.png` resolves from the templates folder.
- `LoadStylesAndCSSFromMainHtmlDocument` copies the `<style>` blocks from the main page into the header and footer.
- `MaxHeight` is in millimeters. Together with `MarginTop` and `MarginBottom`, it keeps the header and footer from overlapping the content.

The styles for the header and footer live in the main page, with the other PDF-only CSS. The last rule hides the web footer, which only makes sense on screen:

```css
/* FIX 6 - headers & footers: styles for the PDF header/footer fragments
   (copied into them with LoadStylesAndCSSFromMainHtmlDocument = true) */
.pdf-header, .pdf-footer {
  display: flex; justify-content: space-between; align-items: center;
  font-family: 'Inter', Arial, sans-serif; font-size: 9px; color: #64748b;
}
.pdf-header       { border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
.pdf-header img   { height: 18px; vertical-align: middle; margin-right: 6px; }
.pdf-header b     { color: #0f172a; }
.pdf-footer       { border-top: 1px solid #e2e8f0; padding-top: 6px; }

@media print {
  .web-footer { display: none; }   /* the web footer only made sense on screen */
}
```

Every page now has the logo and the statement number at the top and "Page 1 of 4" style numbering at the bottom.

One limitation to know about: IronPDF's API reference says `LoadStylesAndCSSFromMainHtmlDocument` isn't supported with `RenderUrlAsPdf` or in Docker mode. In those cases, put a `<style>` block inside the header fragment itself.

## All Six Fixes in One Class: PdfReportRenderer

Once you know what each setting does, they fit in one small class you can copy into your project:

```csharp
using IronPdf;
using IronPdf.Rendering;

namespace HtmlToPdfFixes;

/// <summary>
/// All six fixes in one place. Copy this class into your project.
/// Contract for the template: when the page is ready (fonts loaded, charts drawn)
/// it calls window.ironpdf.notifyRender() - see templates/pdf-fixes/05-pdf-ready.js.
/// </summary>
public sealed class PdfReportRenderer
{
    private readonly ChromePdfRenderer _renderer = new();
    private readonly string _templateFolder;

    public PdfReportRenderer(string templateFolder, string headerHtml, string footerHtml)
    {
        _templateFolder = templateFolder;
        var options = _renderer.RenderingOptions;

        // 1. Page breaks: print CSS -> the table header repeats on every page (+ tr { break-inside: avoid } in CSS)
        options.CssMediaType = PdfCssMediaType.Print;

        // 2 + 5. Fonts & JavaScript: render when the page says it's ready, not when it "loaded"
        options.WaitFor.JavaScript(maxWaitTime: 10_000);

        // 4. Layout: more room on paper; the print layout itself lives in @media print
        options.MarginLeft = options.MarginRight = 12;

        // 6. Header & footer: separate mini-documents - give them your CSS and a base URL
        options.MarginTop = 25;
        options.MarginBottom = 20;
        options.HtmlHeader = new HtmlHeaderFooter
        {
            HtmlFragment = headerHtml,
            BaseUrl = new Uri(templateFolder).AbsoluteUri,
            LoadStylesAndCSSFromMainHtmlDocument = true,
            MaxHeight = 15 // mm
        };
        options.HtmlFooter = new HtmlHeaderFooter
        {
            HtmlFragment = footerHtml,
            LoadStylesAndCSSFromMainHtmlDocument = true,
            MaxHeight = 12 // mm
        };
    }

    // 3. Images: every relative path (logo, scripts, fonts) resolves against the template folder
    public PdfDocument Render(string html) => _renderer.RenderHtmlAsPdf(html, _templateFolder);
}
```

Using it is two lines:

```csharp
var report = new PdfReportRenderer(Template.Folder, StatementParts.HeaderHtml, StatementParts.FooterHtml);
PdfDocument pdf = report.Render(Template.Build(level: 6));
```

The class is only half of the contract. The other half is in the template: the `tr { break-inside: avoid; }` rule, the `@media print` layout, the header and footer styles, and the script that calls `notifyRender()` and resizes the charts. If a template doesn't call `notifyRender()`, `maxWaitTime` limits how long each render waits for it, so treat that call as part of every template you render with this class.

## HTML to PDF in Production: a Short Checklist

A short list from the demo and IronPDF's docs:

- **License key.** Set `License.LicenseKey` at startup. Without it, `SaveAs` threw a `LicensingException` in my test.
- **Linux and Docker.** Reference `IronPdf.Linux` instead of `IronPdf`, as in the `.csproj` above.
- **Azure App Service.** Basic tier or higher if you use custom fonts.
- **Wait limits.** Every `WaitFor` rule that waits for the page should have a `maxWaitTime` that fits your endpoint's [request timeout](https://thecodeman.net/posts/request-timeouts-in-aspnet-core).
- **Assets.** Templates that come from a string need a base path. Templates that must be portable should use data URIs or self-hosted assets.
- **Header styles.** `LoadStylesAndCSSFromMainHtmlDocument` doesn't work with `RenderUrlAsPdf` or Docker mode, so keep a `<style>` block in the fragment there.
- **Untrusted input.** The renderer loads every URL in the HTML from your server. Encode user data that goes into a template, and don't let user input add images, links or scripts that point to other hosts.

## FAQ

### How do I convert HTML to PDF in C#?

Install the `IronPdf` NuGet package, create a `ChromePdfRenderer`, call `RenderHtmlAsPdf` with the HTML and a base path for its relative assets, and save the result with `SaveAs`. For pages with tables, web fonts or JavaScript charts, also render with print CSS (`CssMediaType = Print`) and set a `WaitFor` rule, so the PDF matches the page.

### Why does my PDF look different from my HTML in C#?

A Chromium renderer prints your HTML to paper, not to a browser window. An A4 page without margins is about 600 CSS pixels wide, so responsive breakpoints kick in. The renderer takes its picture when the page has loaded, before late fonts and charts arrive. And an HTML string or a page header is a separate document without your folder or your CSS. Each difference has its own fix.

### How do I stop table rows from splitting across pages in an HTML to PDF conversion?

Add `tr { break-inside: avoid; }` to the CSS so Chromium moves a whole row to the next page. To repeat the table header on every page, render with print CSS: in IronPDF set `RenderingOptions.CssMediaType = PdfCssMediaType.Print`.

### Why are my web fonts not rendering in the PDF?

The renderer doesn't wait for fonts by default. If the page loads its font stylesheet asynchronously, the fonts haven't even been requested when the page fires its load event. Use `WaitFor.NetworkIdle0` with a `maxWaitTime` in that case, or `WaitFor.AllFontsLoaded` when the fonts come from a normal stylesheet link.

### Why are images missing when I convert an HTML string to PDF?

A relative path like `assets/logo.png` needs a folder to be relative to, and an HTML string doesn't have one. Pass a base URL or path as the second argument of `RenderHtmlAsPdf`, use `RenderHtmlFileAsPdf`, or embed the images as base64 data URIs.

### Why does my HTML to PDF conversion use the mobile layout?

An A4 page without IronPDF's default 25 mm margins is about 605 CSS pixels wide, so media queries for tablets and phones match. Give the page an `@media print` layout and render with print CSS, and reduce the side margins if you need more width. `PaperFit.UseResponsiveCssRendering` also works, but it shrinks a desktop layout onto the paper, so the text gets small.

### Why is my Chart.js chart empty in the PDF?

The chart loads its data and animates after the page has loaded, and the renderer has already taken its picture. Instead of a fixed `RenderDelay`, use `WaitFor.JavaScript` and call `window.ironpdf.notifyRender()` from the page when the chart has finished drawing.

### How do I add page numbers to a PDF in IronPDF?

Set `RenderingOptions.HtmlFooter` to an `HtmlHeaderFooter` whose `HtmlFragment` contains `{page}` and `{total-pages}`. The header and footer are rendered as separate HTML documents, so set `LoadStylesAndCSSFromMainHtmlDocument`, `BaseUrl` and `MaxHeight` to give them your styles, your assets and a fixed height.

## Wrapping Up

Converting HTML to PDF in C# goes wrong in predictable ways once you know the three rules. The PDF is paper, so render with print CSS, keep table rows together and give the page a real print layout. The renderer doesn't wait, so let the page send one signal when its fonts and charts are ready instead of guessing with a delay. And some parts are separate documents, so give an HTML string a base path and give headers and footers your styles.

The video shows every stage rendered live: [watch it on YouTube](https://youtu.be/1J4U61_zdFM). The source code with all 11 stages and the `PdfReportRenderer` class is free in my [TheCodeMan Community](https://www.skool.com/thecodeman-community-2911) on Skool.

If you're new to IronPDF, my earlier post [Generate PDF Invoices from HTML using IronPDF](https://thecodeman.net/posts/generate-pdf-invoices-from-html-using-ironpdf) covers the basics, plus signing and merging PDFs. For every option used here, see IronPDF's [HTML to PDF tutorial](https://ironpdf.com/tutorials/html-to-pdf/) and the [WaitFor guide](https://ironpdf.com/how-to/waitfor/).

That's all from me today.

<!--END-->
