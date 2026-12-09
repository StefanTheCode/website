// HTTP content negotiation for pages that exist as HTML and as Markdown.
//
// Implements the selection algorithm described at https://acceptmarkdown.com/guides/accept-parsing
// (RFC 9110 §12.5.1):
//   1. Score each type we can produce by its best-matching Accept entry
//      (exact match > "type/*" > "*/*"). The score is that entry's q-value.
//   2. Prefer the higher q.
//   3. On a tie, prefer the type matched by the more specific entry.
//   4. Still tied: the entry the client listed first wins.
//   5. Never pick a type the client marked q=0. If nothing is acceptable -> null (406).
// A missing or empty Accept header means "no constraint": serve the default (HTML).
//
// Pure ES module with no dependencies so it runs in Netlify Edge (Deno) and in Node tests.

export const HTML = "text/html";
export const MARKDOWN = "text/markdown";

// Order matters: the first offer is the default when the client has no preference.
export const OFFERS = [HTML, MARKDOWN];

/**
 * Parse an Accept header into entries.
 * @param {string | null | undefined} header
 * @returns {{ type: string, subtype: string, q: number, index: number }[]}
 */
export function parseAccept(header) {
  if (!header || !header.trim()) return [];
  const entries = [];
  header.split(",").forEach((part, index) => {
    const [range, ...params] = part.split(";").map((s) => s.trim());
    if (!range) return;
    // Some clients send a bare "*" - treat it like "*/*".
    const [type, subtype] = range === "*" ? ["*", "*"] : range.toLowerCase().split("/");
    if (!type || !subtype) return;

    let q = 1;
    for (const param of params) {
      const [key, value] = param.split("=").map((s) => s.trim());
      if (key && key.toLowerCase() === "q") {
        const parsed = Number.parseFloat(value);
        // An unparseable q-value is treated as "not acceptable", like the guide's reference code.
        q = Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0;
      }
    }
    entries.push({ type, subtype, q, index });
  });
  return entries;
}

/**
 * Find the Accept entry that governs a concrete media type.
 * @returns {{ q: number, specificity: number, index: number } | null}
 */
export function matchOffer(entries, offer) {
  const [type, subtype] = offer.toLowerCase().split("/");
  let best = null;
  for (const entry of entries) {
    let specificity = -1;
    if (entry.type === type && entry.subtype === subtype) specificity = 2;
    else if (entry.type === type && entry.subtype === "*") specificity = 1;
    else if (entry.type === "*" && entry.subtype === "*") specificity = 0;
    if (specificity < 0) continue;
    // The most specific range wins (RFC 9110). Between equally specific duplicates, keep the first.
    if (!best || specificity > best.specificity) {
      best = { q: entry.q, specificity, index: entry.index };
    }
  }
  return best;
}

/** True when the client accepts `offer` with q > 0 (or sent no Accept header at all). */
export function isAcceptable(header, offer) {
  const entries = parseAccept(header);
  if (entries.length === 0) return true;
  const match = matchOffer(entries, offer);
  return Boolean(match && match.q > 0);
}

/**
 * Pick the best representation for an Accept header.
 * @param {string | null | undefined} header
 * @param {string[]} [offers]
 * @returns {string | null} the chosen media type, or null when none is acceptable (-> 406)
 */
export function negotiate(header, offers = OFFERS) {
  const entries = parseAccept(header);
  if (entries.length === 0) return offers[0];

  let winner = null;
  let winnerMatch = null;
  for (const offer of offers) {
    const match = matchOffer(entries, offer);
    if (!match || match.q <= 0) continue;
    if (
      !winnerMatch ||
      match.q > winnerMatch.q ||
      (match.q === winnerMatch.q && match.specificity > winnerMatch.specificity) ||
      (match.q === winnerMatch.q && match.specificity === winnerMatch.specificity && match.index < winnerMatch.index)
    ) {
      winner = offer;
      winnerMatch = match;
    }
  }
  return winner;
}
