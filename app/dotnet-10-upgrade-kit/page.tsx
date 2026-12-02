import { Metadata } from 'next'
import Link from 'next/link'
import FreeMotion from '../../components/free/FreeMotion'
import { eoFormScript } from '../../components/thirdParty'
import AiCommunityPromo from '@/components/AiCommunityPromo';
import { AI_COMMUNITY_JOIN_URL } from '@/components/aiCommunity';

// EmailOctopus form "dotnet-10-upgrade-kit" (tag: dotnet-10-upgrade-kit).
// The automation ".NET 10 Upgrade Kit" sends the PDF + the OrderHub sample right away
// (public/downloads/dotnet-10-upgrade-kit.pdf, public/downloads/orderhub-net10-upgrade.zip),
// then 2 more emails (day 2 and day 5). Setup: claude/dotnet-10-upgrade-kit-lead-magnet.md in the Project.
const KIT_FORM_ID = 'b0b233ce-ee27-11f1-85d3-032c889f29e6'

const PAGE_URL = 'https://thecodeman.net/dotnet-10-upgrade-kit'
const IMAGE = '/images/dotnet-10-upgrade-kit.jpg'
const TITLE = 'The .NET 10 Upgrade Kit - Upgrade .NET 8 to .NET 10 in a Day (Free)'
const DESCRIPTION =
  'Free .NET 10 upgrade kit: a real .NET 8 API upgraded to .NET 10 in 17 commits, the 15 breaking changes it hit with every real error and fix, a preflight scanner for your repo, a printable checklist and the AI prompts for Claude Code and GitHub Copilot.'

export const metadata: Metadata = {
  metadataBase: new URL('https://thecodeman.net'),
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'upgrade .NET 8 to .NET 10',
    '.NET 10 migration',
    '.NET 10 breaking changes',
    '.NET 8 end of support',
    'EF Core 10 breaking changes',
    'ASP.NET Core 10 upgrade',
    'GitHub Copilot modernization',
    'Claude Code .NET upgrade',
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    type: 'website',
    url: PAGE_URL,
    description: DESCRIPTION,
    siteName: 'TheCodeMan.net',
    images: [{ url: IMAGE, width: 1460, height: 752, alt: 'The .NET 10 Upgrade Kit - free' }],
  },
  twitter: {
    title: TITLE,
    card: 'summary_large_image',
    site: '@TheCodeMan__',
    creator: '@TheCodeMan__',
    description: DESCRIPTION,
    images: [IMAGE],
  },
}

const inside = [
  { n: '01', title: 'The guide (PDF)', description: 'The 8-step method, the one-day plan, why 10 and not 11, and what skipping .NET 9 really means.', tags: ['11 pages', 'method', '1-day plan'] },
  { n: '02', title: 'OrderHub: before and after', description: 'A real .NET 8 API with 15 traps built in, upgraded to .NET 10 in 17 commits. 11/11 tests green before, 12/12 after.', tags: ['before/', 'after/', 'git history'] },
  { n: '03', title: 'UPGRADE-LOG.md', description: 'Every step, every real error message, every diff and why. Copied from the build output, not written from memory.', tags: ['NU1903', 'ASPDEPR008', 'CS9258'] },
  { n: '04', title: 'Preflight scanner', description: 'Point it at your repo before you start. It flags 14 of the 15 traps, so you know what your day looks like.', tags: ['preflight.ps1', 'preflight.sh'] },
  { n: '05', title: 'The AI prompts', description: 'The Claude Code prompts I use, CLAUDE.md upgrade rules, and how to run GitHub Copilot modernization without losing control.', tags: ['Claude Code', '@modernize-dotnet'] },
  { n: '06', title: 'Printable checklist', description: 'SDK, packages, code, behavior, containers. Tick it on the day, keep it for the next service.', tags: ['print it', 'tick it'] },
]

const traps: [string, 'Loud' | 'Quiet'][] = [
  ['Transitive vulnerable package (NU1903)', 'Loud'],
  ['Swashbuckle 6 vs Microsoft.OpenApi 2', 'Loud'],
  ['WithOpenApi() deprecated', 'Loud'],
  ['EF Core 10 ExecuteUpdateAsync setters', 'Loud'],
  ['System.Linq.Async vs the BCL', 'Loud'],
  ['IActionContextAccessor obsolete', 'Loud'],
  ['C# 14 field keyword', 'Loud'],
  ['WebHost / IWebHost obsolete', 'Loud'],
  ['KnownNetworks / IPNetwork obsolete', 'Loud'],
  ['EF Core 9+ refuses to Migrate()', 'Quiet'],
  ['JSON property vs discriminator', 'Quiet'],
  ['Config null is null now', 'Quiet'],
  ['Cookie auth: 302 becomes 401', 'Quiet'],
  ['BinaryFormatter throws at runtime', 'Quiet'],
  ['EF Core 10 writes different SQL', 'Quiet'],
]

const forWho = [
  ['Your app is still on .NET 8 or 9', 'Both went out of support on November 10, 2026. No more security patches. This gets one service to .NET 10 LTS in a day.'],
  ['You have to plan the upgrade for a team', 'Run the scanner on every repo, read the 15 traps, and estimate with real data instead of a guess.'],
  ['You want AI to do the typing, not the deciding', 'The prompts keep the agent on one step at a time and stop it from "fixing" tests by changing the assertion.'],
]

const card = { border: '1px solid var(--tk-line)', borderRadius: '16px', background: 'var(--tk-card-bg)' } as const
const yellowBtn = { display: 'inline-block', padding: '14px 34px', borderRadius: '999px', fontWeight: 800, fontSize: '1rem', textDecoration: 'none', background: 'var(--tcm-amber)', color: 'var(--tcm-amber-ink)' } as const
const tagStyle = { background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '3px 10px', fontSize: '0.76rem', color: 'rgba(255,255,255,0.7)', fontFamily: "'JetBrains Mono', monospace" } as const
const loudStyle = { ...tagStyle, color: 'var(--tcm-amber)', borderColor: 'rgba(var(--tcm-amber-rgb), 0.4)' } as const
const quietStyle = { ...tagStyle, color: '#c7b8ff', borderColor: 'rgba(199,184,255,0.35)' } as const

const FORM = eoFormScript(KIT_FORM_ID)

const DotnetTenUpgradeKit = () => {
  return (
    <>
      <FreeMotion />
      <section className="ftco-about img ftco-section ftco-no-pb sponsorship-header">

        {/* ── Hero ── */}
        <div className="tk-hero-glow crk-hero-glow">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-xs-12 col-sm-12 col-md-11 col-lg-9 heading-section text-center mt-5">
                <span className="tk-eyebrow" data-reveal>Free kit</span>

                <div className="d-flex justify-content-center mb-4" data-reveal data-delay="1">
                  <div className="d-inline-flex align-items-center" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '999px', padding: '8px 16px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#e2607a', display: 'inline-block', marginRight: '10px' }} />
                    <span className="text-white" style={{ fontSize: '0.92rem' }}><strong>.NET 8 and 9</strong> · out of support since Nov 10, 2026</span>
                  </div>
                </div>

                <h1 className="text-white mb-4" data-reveal data-delay="1">
                  The <span className="text-yellow crk-shimmer">.NET 10</span> Upgrade Kit
                </h1>

                <h4 className="text-white mb-4" style={{ fontWeight: 400, lineHeight: 1.6 }} data-reveal data-delay="2">
                  AI-assisted, done in a day. A real .NET 8 API upgraded to .NET 10 in 17 commits - every error, every fix, and a scanner for your own repo.
                </h4>

                <p className="text-white mb-4" style={{ opacity: 0.85, lineHeight: 1.7 }} data-reveal data-delay="2">
                  Changing <code>net8.0</code> to <code>net10.0</code> is the easy part. The sample in this kit had a green build and 9 red tests,
                  and one of them was an app that would not even start. You get all 15 traps, the real error messages, and the exact fixes.
                </p>

                <div className="row justify-content-center" id="get-the-kit" data-reveal data-delay="3">
                  <div className="col-xs-12 col-sm-12 col-md-10 col-lg-8">
                    <div className="tk-card crk-form-card p-4 p-md-5" style={card}>
                      <h5 className="text-white mb-3">Get the <span className="text-yellow">free kit</span></h5>
                      <div dangerouslySetInnerHTML={{ __html: FORM }} />
                      <p className="text-white mt-3 mb-0" style={{ opacity: 0.6, fontSize: '0.85rem' }}>
                        Free. The PDF and the OrderHub sample land in your inbox right away, then 2 short emails over the next 5 days with the trap that hurts most and the rules I give AI agents, plus my weekly newsletter on practical AI for developers. Unsubscribe anytime.
                        Already on the newsletter? Enter the same email - you&apos;ll still get the kit.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-center gap-3 mt-4" data-reveal data-delay="4">
                  {['15 real traps', 'Before + after project', 'Preflight scanner', 'AI prompts', 'Checklist'].map((b) => (
                    <span key={b} className="text-white d-inline-flex align-items-center" style={{ opacity: 0.8, fontSize: '0.9rem' }}>
                      <span className="text-yellow" style={{ marginRight: '8px' }}>✓</span>{b}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container"><AiCommunityPromo /></div>

        <hr className="crk-divider" />

        {/* ── Inside ── */}
        <div className="container">
          <div className="row text-center pt-4">
            <div className="col-md-12 mb-5">
              <span className="tk-eyebrow" data-reveal>Inside the kit</span>
              <h2 className="text-white" data-reveal data-delay="1">Everything was run, not guessed</h2>
            </div>
            {inside.map((l, index) => (
              <div className="col-xs-12 col-sm-12 col-md-6 col-lg-4 mb-4" key={l.n} data-reveal data-delay={String((index % 3) + 1)}>
                <div className={`tk-card crk-accent-card ${['crk-a-yellow', 'crk-a-teal', 'crk-a-purple', 'crk-a-coral'][index % 4]} p-4 h-100`} style={{ ...card, textAlign: 'left' }}>
                  <div className="crk-pill">{l.n}</div>
                  <h5 className="text-white mb-2">{l.title}</h5>
                  <p className="text-white mb-4" style={{ fontSize: '0.95rem', opacity: 0.85 }}>{l.description}</p>
                  <div className="d-flex flex-wrap gap-2">
                    {l.tags.map((tag) => (
                      <span key={tag} style={tagStyle}>{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── The 15 traps ── */}
        <div className="container pt-2">
          <div className="row justify-content-center text-center">
            <div className="col-md-12 mb-4">
              <span className="tk-eyebrow" data-reveal>The 15 traps</span>
              <h2 className="text-white" data-reveal data-delay="1">9 loud. 6 quiet.</h2>
              <p className="text-white" style={{ opacity: 0.8 }} data-reveal data-delay="2">
                Loud ones fail the build. Quiet ones pass the build and break the app.
              </p>
            </div>
            <div className="col-xs-12 col-lg-10" data-reveal data-delay="2">
              <div className="tk-card p-4" style={{ ...card, textAlign: 'left' }}>
                <div className="row">
                  {traps.map(([t, kind], i) => (
                    <div className="col-xs-12 col-md-6 mb-2 d-flex align-items-center" key={t}>
                      <span style={{ ...tagStyle, minWidth: '34px', textAlign: 'center', marginRight: '10px' }}>{String(i + 1).padStart(2, '0')}</span>
                      <span className="text-white" style={{ fontSize: '0.95rem', flex: 1 }}>{t}</span>
                      <span style={kind === 'Loud' ? loudStyle : quietStyle}>{kind}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Who it's for ── */}
        <div className="container pt-5">
          <div className="row text-center">
            <div className="col-md-12 mb-5">
              <span className="tk-eyebrow" data-reveal>Who it&apos;s for</span>
              <h2 className="text-white" data-reveal data-delay="1">.NET developers who have to ship this upgrade</h2>
            </div>
            {forWho.map(([t, d], index) => (
              <div className="col-xs-12 col-sm-12 col-md-4 mb-4" key={t} data-reveal data-delay={String(index + 1)}>
                <div className="tk-card p-4 h-100" style={{ ...card, textAlign: 'left' }}>
                  <h5 className="text-white mb-2" style={{ fontSize: '1.05rem' }}>{t}</h5>
                  <p className="text-white mb-0" style={{ fontSize: '0.92rem', opacity: 0.8 }}>{d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── .NET Framework bridge ── */}
        <div className="container pt-2">
          <div className="row justify-content-center" data-reveal>
            <div className="col-xs-12 col-sm-12 col-md-10 col-lg-9">
              <div className="tk-card p-4 p-md-5" style={{ ...card, textAlign: 'left' }}>
                <span className="tk-eyebrow">Still on .NET Framework?</span>
                <h3 className="text-white mb-3">Then you need a migration, not an upgrade.</h3>
                <p className="text-white mb-3" style={{ opacity: 0.85 }}>
                  packages.config, System.Web, WCF and EF6 do not move with a TFM change. The .NET Framework to .NET 10 Migration Pack starts with an
                  assessment report of your solution and migrates it piece by piece, with tests.
                </p>
                <div className="d-flex flex-wrap gap-3">
                  <Link href="/legacy-dotnet" className="text-yellow" style={{ fontWeight: 700 }}>See the Migration Pack →</Link>
                  <a href={AI_COMMUNITY_JOIN_URL} className="text-yellow" style={{ fontWeight: 700 }} data-cta="ai-community">It&apos;s inside AI for Developers →</a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Final CTA ── */}
        <div className="container pt-5 pb-5">
          <div className="row justify-content-center" data-reveal>
            <div className="col-xs-12 col-sm-12 col-md-10 col-lg-9">
              <div className="tk-card p-5 text-center" style={{ ...card, background: 'rgba(var(--tcm-amber-rgb), 0.06)', borderColor: 'rgba(var(--tcm-amber-rgb), 0.3)' }}>
                <h2 className="text-white mb-3">It compiles. That&apos;s not the same as done.</h2>
                <p className="text-white mb-4" style={{ opacity: 0.85 }}>The kit and the full OrderHub project, free - straight to your inbox.</p>
                <a href="#get-the-kit" className="tk-btn" style={yellowBtn}>Get the free kit</a>
                <p className="text-white mt-3 mb-0" style={{ opacity: 0.6, fontSize: '0.85rem' }}>
                  Free · unsubscribe anytime · questions while you upgrade? Ask in <a href={AI_COMMUNITY_JOIN_URL} className="text-yellow">AI for Developers</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default DotnetTenUpgradeKit
