import { Metadata } from 'next'
import { ReactNode } from 'react'
import siteSchema from '@/components/data/siteSchema.json'
import { jsonLd } from '@/components/jsonLd'

// Contact page. Same layout and styles as /privacy.
// Business details here must match the Organization JSON-LD in components/data/siteSchema.json.

const PAGE_URL = 'https://thecodeman.net/contact'
const EMAIL = siteSchema.organization.email
const TITLE = 'Contact Stefan Djokic'
const DESCRIPTION =
  'How to reach Stefan Djokic and TheCodeMan.NET: email, sponsorships, custom software and AI services, and help with courses, ebooks and the community.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: { title: `${TITLE} | TheCodeMan`, description: DESCRIPTION, url: PAGE_URL, type: 'website' },
  twitter: { card: 'summary_large_image', title: `${TITLE} | TheCodeMan`, description: DESCRIPTION },
}

const contactPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  '@id': `${PAGE_URL}#webpage`,
  url: PAGE_URL,
  name: 'Contact TheCodeMan.NET',
  description: DESCRIPTION,
  isPartOf: { '@id': siteSchema.website['@id'] },
  about: { '@id': siteSchema.organization['@id'] },
  mainEntity: { '@id': siteSchema.organization['@id'] },
}

const Email = () => <a href={`mailto:${EMAIL}`}>{EMAIL}</a>

const SOCIALS = [
  { href: 'https://www.linkedin.com/in/djokic-stefan', label: 'LinkedIn', note: 'daily .NET and AI posts' },
  { href: 'https://x.com/TheCodeMan__', label: 'X / Twitter', note: '@TheCodeMan__' },
  { href: 'https://www.youtube.com/@thecodeman_', label: 'YouTube', note: 'hands-on .NET and AI videos' },
  { href: 'https://github.com/StefanTheCode', label: 'GitHub', note: 'source code for posts and ebooks' },
]

const sections: [string, ReactNode[]][] = [
  ['Email is the fastest way', [
    <>TheCodeMan.NET is run by Stefan Đokić, a Microsoft MVP and .NET engineer based in Niš, Serbia. For anything about the newsletter, the blog, a product or working together, write to <Email />.</>,
    <>Include the context I need to help in one reply: the link you are asking about, the email you used at checkout, or your company name and what you have in mind.</>,
  ]],
  ['Sponsorships and partnerships', [
    <>Want to put your developer tool or product in front of .NET engineers, architects and CTOs? The <a href="/sponsorship">sponsorship page</a> lists the options and the <a href="/media-kit">media kit</a> has the audience numbers. Email me with your product, goals and preferred dates.</>,
  ]],
  ['Custom software and AI automation', [
    <>Companies that need a custom business platform, integrations or AI automation can send a short project description through the inquiry form on the <a href="/services">services page</a>, or email me directly.</>,
  ]],
  ['Courses, ebooks and the AI for Developers community', [
    <>For help with a purchase, course access or an ebook download, email me with the product name and the email address you used at checkout. Members of the <a href="/ai-for-developers">AI for Developers community</a> can also ask inside the community.</>,
  ]],
  ['Newsletter', [
    <>Every newsletter email has an unsubscribe link at the bottom. To change the address you are subscribed with or to report a delivery problem, email me.</>,
  ]],
  ['Privacy and your data', [
    <>To access, correct or delete your data, email me. The <a href="/privacy">privacy policy</a> explains what this site collects and why.</>,
  ]],
  ['Elsewhere', [
    <>
      {SOCIALS.map((s, i) => (
        <span key={s.href}>
          {i > 0 ? ' · ' : ''}
          <a href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a> ({s.note})
        </span>
      ))}
    </>,
  ]],
  ['Business details', [
    <>{siteSchema.organization.legalName} · Niš, Serbia · <Email /></>,
  ]],
]

const Contact = () => (
  <section className="ftco-about img ftco-section ftco-no-pb sponsorship-header">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(contactPageSchema) }} />
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-xs-12 col-sm-12 col-md-10 col-lg-8 mt-5 mb-5">
          <h1 className="text-white mb-2">Contact</h1>
          <p className="text-white mb-5" style={{ opacity: 0.7 }}>Questions, sponsorships, projects or product support.</p>
          {sections.map(([heading, paragraphs]) => (
            <div key={heading} className="mb-4">
              <h4 className="text-white mb-2">{heading}</h4>
              {paragraphs.map((p, i) => (
                <p key={i} className="text-white" style={{ opacity: 0.85, lineHeight: 1.7 }}>{p}</p>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
)

export default Contact
