import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkOrganization } from "../../scripts/verify-agent-readiness.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const schema = JSON.parse(read("components/data/siteSchema.json"));

test("Organization has contact details and a PostalAddress", () => {
  const org = schema.organization;
  assert.equal(org["@type"], "Organization");
  assert.deepEqual(checkOrganization(org), []);
  assert.equal(org.email, "stefan@thecodeman.net");
  assert.deepEqual(org.address, { "@type": "PostalAddress", addressLocality: "Niš", addressCountry: "RS" });
  const [contact] = org.contactPoint;
  assert.equal(contact["@type"], "ContactPoint");
  assert.ok(contact.contactType && contact.email);
});

test("Person, Organization and WebSite reference each other by @id", () => {
  const { person, organization, website } = schema;
  assert.equal(person["@type"], "Person");
  assert.equal(website["@type"], "WebSite");
  assert.equal(person.worksFor["@id"], organization["@id"]);
  assert.equal(organization.founder["@id"], person["@id"]);
  assert.equal(website.publisher["@id"], organization["@id"]);
  for (const node of [person, organization, website]) {
    assert.equal(node["@context"], "https://schema.org");
    assert.ok(node.name && node.url);
  }
});

test("checkOrganization reports what is missing", () => {
  assert.deepEqual(checkOrganization({ "@type": "Organization" }), ["contact (email, telephone or contactPoint)", "address (PostalAddress)"]);
  assert.deepEqual(
    checkOrganization({ contactPoint: { contactType: "sales", telephone: "+381" }, address: { "@type": "PostalAddress", addressCountry: "RS" } }),
    []
  );
});

test("the root layout renders all three schema nodes as plain <script type=application/ld+json>", () => {
  const layout = read("app/layout.tsx");
  assert.match(layout, /\[siteSchema\.person, siteSchema\.organization, siteSchema\.website\]/);
  assert.match(layout, /<script key=\{data\['@id'\]\} type="application\/ld\+json" dangerouslySetInnerHTML=\{\{ __html: jsonLd\(data\) \}\} \/>/);
});

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(tsx|ts|jsx|js)$/.test(entry.name) ? [full] : [];
  });
}

test("no page emits JSON-LD through next/script (it never reaches the static HTML)", () => {
  const offenders = [...sourceFiles(path.join(ROOT, "app")), ...sourceFiles(path.join(ROOT, "components"))].filter((file) =>
    /<Script\b[^>]*application\/ld\+json/s.test(fs.readFileSync(file, "utf8"))
  );
  assert.deepEqual(offenders.map((f) => path.relative(ROOT, f)), []);
});

test("the contact page matches the schema and links the trust pages", () => {
  const contact = read("app/contact/page.tsx");
  assert.match(contact, /canonical: PAGE_URL/);
  assert.match(contact, /siteSchema\.organization\.email/);
  assert.match(contact, /siteSchema\.organization\.legalName/);
  assert.match(contact, /href="\/privacy"/);
  assert.match(read("app/sitemap.xml/route.ts"), /"contact",/);
  assert.match(read("app/footer.tsx"), /href: "\/contact"/);
});

test("/about redirects to /about-me", () => {
  assert.match(read("netlify.toml"), /from = "\/about"\s+to = "\/about-me"\s+status = 301/);
});
