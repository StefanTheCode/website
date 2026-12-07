import { Metadata } from 'next'
import Link from 'next/link'
import FreeMotion from '../../components/free/FreeMotion'
import { eoFormScript } from '../../components/thirdParty'
import AiCommunityPromo from '@/components/AiCommunityPromo';
import { AI_COMMUNITY_JOIN_URL } from '@/components/aiCommunity';

// EmailOctopus form "dotnet-ai-cookbook" (tag: dotnet-ai-cookbook).
// The automation ".NET AI Cookbook" sends the PDF + the project zip right away
// (public/downloads/dotnet-ai-cookbook.pdf, public/downloads/dotnet-ai-cookbook.zip),
// then 2 more emails (day 2 and day 5). Setup: claude/dotnet-ai-cookbook-lead-magnet.md in the Project.
const COOKBOOK_FORM_ID = '69b62af8-f218-11f1-a5a9-e1c44794caee'

const PAGE_URL = 'https://thecodeman.net/dotnet-ai-cookbook'
const IMAGE = '/images/dotnet-ai-cookbook.jpg'
const TITLE = 'The .NET AI Cookbook - 25 Copy-Paste C# Recipes (Free PDF + Code)'
const DESCRIPTION =
  'Free .NET AI cookbook: 25 copy-paste C# recipes with Microsoft.Extensions.AI - structured output, tool calling, caching, token budgets, embeddings, pgvector, RAG with citations, agents with human approval, your own MCP server. Real code that builds, with 37 tests.'

export const metadata: Metadata = {
  metadataBase: new URL('https://thecodeman.net'),
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'C# AI examples',
    'Microsoft.Extensions.AI',
    'IChatClient',
    'RAG in C#',
    'semantic search .NET',
    'Microsoft Agent Framework',
    'MCP server C#',
    'OpenAI .NET',
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    type: 'website',
    url: PAGE_URL,
    description: DESCRIPTION,
    siteName: 'TheCodeMan.net',
    images: [{ url: IMAGE, width: 1460, height: 752, alt: 'The .NET AI Cookbook - free' }],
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

const parts: Record<string, string> = {
  A: "Talk to a model",
  B: "Production basics",
  C: "Embeddings & search",
  D: "RAG",
  E: "Agents & MCP",
  F: "Ship it"
}

const recipes: [string, string, string][] = [
  ['01', 'A', "First call with IChatClient"],
  ['02', 'A', "Stream the answer to your API (SSE)"],
  ['03', 'A', "Structured output into a C# record"],
  ['04', 'A', "System prompt + chat history"],
  ['05', 'A', "Tool calling: let the model call your C# method"],
  ['06', 'A', "Image in, text out (vision)"],
  ['07', 'B', "Retries, timeouts, rate limits"],
  ['08', 'B', "Cache responses"],
  ['09', 'B', "Logs, OpenTelemetry traces, token usage"],
  ['10', 'B', "Cost guard: token budget per request"],
  ['11', 'B', "Unit test AI code with a fake IChatClient"],
  ['12', 'C', "Generate embeddings"],
  ['13', 'C', "Semantic search in memory"],
  ['14', 'C', "Vector store on Postgres + pgvector"],
  ['15', 'C', "Chunk documents the right way"],
  ['16', 'C', "Hybrid search (keywords + vectors)"],
  ['17', 'D', "RAG that cites its sources"],
  ['18', 'D', "RAG that says \"I don't know\""],
  ['19', 'D', "Evaluate answers automatically"],
  ['20', 'E', "Agent with tools (Microsoft Agent Framework)"],
  ['21', 'E', "Ask a human before the agent acts"],
  ['22', 'E', "Your own MCP server in C#"],
  ['23', 'E', "Use an MCP server from your app"],
  ['24', 'F', "Prompt injection guard"],
  ['25', 'F', "Put it together: an AI endpoint in a Minimal API"]
]

const inside = [
  { n: '01', title: 'The cookbook (PDF)', description: '25 recipes, one per page: when you need it, the code, why it works, and the gotcha that bit me.', tags: ['36 pages', 'copy-paste'] },
  { n: '02', title: 'The project (zip)', description: 'Every recipe as real code that builds: a console runner, a Minimal API, an MCP server. dotnet run -- 05 runs recipe 05.', tags: ['.NET 10', 'runnable'] },
  { n: '03', title: '37 tests, no API key', description: 'A fake IChatClient, fake embeddings and a local OpenAI test server. Every recipe is tested in about 5 seconds.', tags: ['xUnit', 'CI-ready'] },
]

const forWho = [
  ['You write C# and want to add AI to a real app', 'Not a chat demo: caching, token budgets, retries, tests and an endpoint you can deploy.'],
  ['You tried the samples and got stuck on step 2', 'Every recipe is one problem and one page. Copy it, run it, then read why it works.'],
  ['You need RAG or agents that don\'t embarrass you', 'Citations, \'I don\'t know\' when the docs don\'t say, and a human approval before the agent spends money.'],
]

const card = { border: '1px solid var(--tk-line)', borderRadius: '16px', background: 'var(--tk-card-bg)' } as const
const yellowBtn = { display: 'inline-block', padding: '14px 34px', borderRadius: '999px', fontWeight: 800, fontSize: '1rem', textDecoration: 'none', background: 'var(--tcm-amber)', color: 'var(--tcm-amber-ink)' } as const
const tagStyle = { background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '3px 10px', fontSize: '0.76rem', color: 'rgba(255,255,255,0.7)', fontFamily: "'JetBrains Mono', monospace" } as const

const FORM = eoFormScript(COOKBOOK_FORM_ID)

const DotnetAiCookbook = () => {
  return (
    <>
      <FreeMotion />
      <section className="ftco-about img ftco-section ftco-no-pb sponsorship-header">

        {/* ── Hero ── */}
        <div className="tk-hero-glow crk-hero-glow">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-xs-12 col-sm-12 col-md-11 col-lg-9 heading-section text-center mt-5">
                <span className="tk-eyebrow" data-reveal>Free cookbook</span>

                <div className="d-flex justify-content-center mb-4" data-reveal data-delay="1">
                  <div className="d-inline-flex align-items-center" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '999px', padding: '8px 16px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#46d39a', display: 'inline-block', marginRight: '10px' }} />
                    <span className="text-white" style={{ fontSize: '0.92rem' }}><strong>.NET 10</strong> · Microsoft.Extensions.AI · OpenAI, Azure or Ollama</span>
                  </div>
                </div>

                <h1 className="text-white mb-4" data-reveal data-delay="1">
                  The <span className="text-yellow crk-shimmer">.NET AI</span> Cookbook
                </h1>

                <h4 className="text-white mb-4" style={{ fontWeight: 400, lineHeight: 1.6 }} data-reveal data-delay="2">
                  25 copy-paste C# recipes, from your first model call to RAG that says &quot;I don&apos;t know&quot; and agents that ask before they act.
                </h4>

                <p className="text-white mb-4" style={{ opacity: 0.85, lineHeight: 1.7 }} data-reveal data-delay="2">
                  Every recipe is real code from a project that builds and has tests. No &quot;imagine you have an API&quot;.
                  Copy the recipe, run it with <code>dotnet run -- 05</code>, then read why it works and the gotcha that will bite you in production.
                </p>

                <div className="row justify-content-center" id="get-the-cookbook" data-reveal data-delay="3">
                  <div className="col-xs-12 col-sm-12 col-md-10 col-lg-8">
                    <div className="tk-card crk-form-card p-4 p-md-5" style={card}>
                      <h5 className="text-white mb-3">Get the <span className="text-yellow">free cookbook</span></h5>
                      <div dangerouslySetInnerHTML={{ __html: FORM }} />
                      <p className="text-white mt-3 mb-0" style={{ opacity: 0.6, fontSize: '0.85rem' }}>
                        Free. The PDF and the project land in your inbox right away, then 2 short emails over the next 5 days, plus my weekly newsletter on practical AI for developers. Unsubscribe anytime.
                        Already on the newsletter? Enter the same email - you&apos;ll still get the cookbook.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-center gap-3 mt-4" data-reveal data-delay="4">
                  {['25 recipes', 'Runnable project', '37 tests', 'RAG + agents', 'MCP server'].map((b) => (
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
              <span className="tk-eyebrow" data-reveal>What you get</span>
              <h2 className="text-white" data-reveal data-delay="1">A book and the code behind every page</h2>
            </div>
            {inside.map((l, index) => (
              <div className="col-xs-12 col-sm-12 col-md-4 mb-4" key={l.n} data-reveal data-delay={String(index + 1)}>
                <div className={`tk-card crk-accent-card ${['crk-a-yellow', 'crk-a-teal', 'crk-a-purple'][index % 3]} p-4 h-100`} style={{ ...card, textAlign: 'left' }}>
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

        {/* ── The 25 recipes ── */}
        <div className="container pt-2">
          <div className="row justify-content-center text-center">
            <div className="col-md-12 mb-4">
              <span className="tk-eyebrow" data-reveal>The recipes</span>
              <h2 className="text-white" data-reveal data-delay="1">25 problems you will actually hit</h2>
            </div>
            <div className="col-xs-12 col-lg-10" data-reveal data-delay="2">
              <div className="tk-card p-4" style={{ ...card, textAlign: 'left' }}>
                <div className="row">
                  {recipes.map(([n, part, title]) => (
                    <div className="col-xs-12 col-md-6 mb-2 d-flex align-items-center" key={n}>
                      <span style={{ ...tagStyle, minWidth: '34px', textAlign: 'center', marginRight: '10px' }}>{n}</span>
                      <span className="text-white" style={{ fontSize: '0.95rem', flex: 1 }}>{title}</span>
                      <span style={{ ...tagStyle, color: 'var(--tcm-amber)' }} title={parts[part]}>{part}</span>
                    </div>
                  ))}
                </div>
                <p className="text-white mt-3 mb-0" style={{ opacity: 0.6, fontSize: '0.85rem' }}>
                  {Object.entries(parts).map(([k, v]) => `${k} ${v}`).join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Who it's for ── */}
        <div className="container pt-5">
          <div className="row text-center">
            <div className="col-md-12 mb-5">
              <span className="tk-eyebrow" data-reveal>Who it&apos;s for</span>
              <h2 className="text-white" data-reveal data-delay="1">.NET developers adding AI to real apps</h2>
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

        {/* ── Final CTA ── */}
        <div className="container pt-2 pb-5">
          <div className="row justify-content-center" data-reveal>
            <div className="col-xs-12 col-sm-12 col-md-10 col-lg-9">
              <div className="tk-card p-5 text-center" style={{ ...card, background: 'rgba(var(--tcm-amber-rgb), 0.06)', borderColor: 'rgba(var(--tcm-amber-rgb), 0.3)' }}>
                <h2 className="text-white mb-3">Stop copying samples that stop at step 2.</h2>
                <p className="text-white mb-4" style={{ opacity: 0.85 }}>25 recipes and the project behind them, free - straight to your inbox.</p>
                <a href="#get-the-cookbook" className="tk-btn" style={yellowBtn}>Get the free cookbook</a>
                <p className="text-white mt-3 mb-0" style={{ opacity: 0.6, fontSize: '0.85rem' }}>
                  Free · unsubscribe anytime · want the courses around it? <a href={AI_COMMUNITY_JOIN_URL} className="text-yellow">AI for Developers</a> · need the upgrade first? <Link href="/dotnet-10-upgrade-kit" className="text-yellow">.NET 10 Upgrade Kit</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default DotnetAiCookbook
