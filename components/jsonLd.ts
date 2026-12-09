// Serialize structured data for a plain <script type="application/ld+json"> tag.
//
// Use a plain <script>, not next/script: in the App Router next/script turns the tag into a
// self.__next_s.push(...) call that only runs in the browser, so crawlers and AI agents that
// don't execute JavaScript never see the JSON-LD.
//
// Escaping "<" keeps a value like "</script>" from closing the tag early.
export const jsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c')
