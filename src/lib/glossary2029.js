// The glossary of /2029/glossary: reading its one file and finding a term. No React here, so test/glossary-2029.test.mjs runs it as it is.
export const GLOSSARY_TIMEOUT_MS = 10000;

// Marks, quotes and final letters do not matter to someone who is looking for a word: אתבש, אתב״ש and "אתב''ש" are one search.
const FINALS = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
export const glossaryKey = text => String(text ?? "").normalize("NFC").toLowerCase()
  .replace(/[\u0591-\u05C7]/g, "").replace(/["'׳״”“’‘`.,]/g, "").replace(/[-־_]+/g, " ").replace(/[ךםןףץ]/g, c => FINALS[c]).replace(/\s+/g, " ").trim();

/** The terms whose name or other names contain the words, a name before an alias. An empty search is the whole glossary. */
export function findTerms(terms, query) {
  const key = glossaryKey(query);
  if (!key) return terms;
  const at = term => glossaryKey(term.name).includes(key) ? 0 : term.aliases.some(one => glossaryKey(one).includes(key)) ? 1 : 2;
  return terms.map(term => [at(term), term]).filter(([rank]) => rank < 2).sort((a, b) => a[0] - b[0]).map(([, term]) => term);
}

/** Reads the file, bounded in time. Anything that is not a glossary is a failure, never an empty list. */
export async function readGlossary(url, { signal, fetcher = fetch, timeoutMs = GLOSSARY_TIMEOUT_MS } = {}) {
  const own = new AbortController(), stop = () => own.abort(), timer = setTimeout(stop, timeoutMs);
  signal?.addEventListener("abort", stop, { once: true });
  try {
    const answer = await fetcher(url, { signal: own.signal });
    if (!answer.ok) throw new Error(`glossary ${answer.status}`);
    const { terms } = await answer.json();
    if (!Array.isArray(terms) || !terms.length) throw new Error("glossary is not readable");
    return terms;
  } finally { clearTimeout(timer); signal?.removeEventListener("abort", stop); }
}
