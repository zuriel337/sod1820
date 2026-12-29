import test from "node:test";
import assert from "node:assert/strict";
import { withoutTrackingParams2029, isDocumentTrackingParam2029 } from "../src/lib/research/documentTrackingParams2029.js";
import { classifyCrawlerAgent2029, aiReferralEngine2029 } from "../src/lib/aiEngineSignals2029.js";
import { firstWordsFacts2029, firstWordsHtml2029, numberWordsInFlight2029 } from "../public-reading-deploy/first-words.js";

test("attribution parameters are removed, search and name parameters stay", () => {
  assert.equal(withoutTrackingParams2029("?utm_source=chatgpt.com"), "");
  assert.equal(withoutTrackingParams2029("utm_source=chatgpt.com&utm_medium=x&fbclid=abc&gclid=1&src=wa"), "");
  assert.equal(withoutTrackingParams2029("?page=2&utm_source=chatgpt.com"), "page=2");
  assert.equal(withoutTrackingParams2029("q=%D7%90%D7%95%D7%A8&fbclid=1"), "q=%D7%90%D7%95%D7%A8");
  assert.equal(withoutTrackingParams2029("name=%D7%A0%D7%98%D7%A2"), "name=%D7%A0%D7%98%D7%A2");
  assert.equal(withoutTrackingParams2029(""), "");
  assert.equal(withoutTrackingParams2029(undefined), "");
  assert.equal(isDocumentTrackingParam2029("UTM_Campaign"), true);
  assert.equal(isDocumentTrackingParam2029("q"), false);
});

test("a tracked address keeps the first words; a searched address still does not", async () => {
  const fetchImpl = async () => ({ ok: true, status: 200, json: async () => [] });
  assert.equal((await firstWordsFacts2029("/", { search: "?utm_source=chatgpt.com", fetchImpl }))?.kind, "home");
  assert.equal((await firstWordsFacts2029("/", { search: "?utm_source=chatgpt.com&fbclid=1", fetchImpl }))?.kind, "home");
  assert.equal(await firstWordsFacts2029("/number", { search: "?q=%D7%90", fetchImpl }), null);
  assert.equal(numberWordsInFlight2029("/number/78", "?utm_source=x"), undefined);
});

test("a published cipher is described in words from its saved facts only", () => {
  const base = { kind: "code", code: { title: "אור", search_term: "אור", scope: "torah", skip_distance: 7 }, findings: ["אלהים"] };
  const full = firstWordsHtml2029({ ...base, saved: { direction: "fwd", startIndex: 123, corpusId: "torah-corpus", matrixImage: "/media/m.webp", href: "/codes/or", author: "דנה", createdAt: "2026-01-02T03:04:05Z", description: "תיאור קצר" } });
  for (const part of ["הביטוי: «אור»", "מקום החיפוש: בתורה", "גרסת הטקסט: torah-corpus", "דילוג: 7 אותיות", "כיוון: קדימה", "מיקום 123", "מחבר: דנה", "פורסם: 2026-01-02", "תיאור קצר", 'href="/media/m.webp"', 'href="/codes/or"', "אלהים"]) assert.ok(full.includes(part), part);
  // Nothing saved: no direction, no start, no corpus, no matrix link is invented.
  const bare = firstWordsHtml2029(base);
  assert.ok(bare.includes("דילוג אותיות (ELS)"));
  for (const part of ["כיוון", "נקודת התחלה", "גרסת הטקסט", "תמונת המטריצה", "מחבר"]) assert.ok(!bare.includes(part), part);
  // An address that is not a site path or https never becomes a link; a draft marker is never rendered.
  const unsafe = firstWordsHtml2029({ ...base, saved: { matrixImage: "javascript:alert(1)", href: "https://evil.example/x", startIndex: -1, corpusId: "<b>x</b>" } });
  for (const part of ["javascript:", "evil.example", "<b>x</b>", "נקודת התחלה"]) assert.ok(!unsafe.includes(part), part);
});

test("crawler purposes and engine arrivals are separate signals", () => {
  assert.deepEqual(classifyCrawlerAgent2029("Mozilla/5.0; compatible; OAI-SearchBot/1.0"), { engine: "chatgpt", purpose: "search" });
  assert.deepEqual(classifyCrawlerAgent2029("Mozilla/5.0 AppleWebKit; compatible; GPTBot/1.2"), { engine: "chatgpt", purpose: "training" });
  assert.deepEqual(classifyCrawlerAgent2029("Mozilla/5.0; ChatGPT-User/1.0"), { engine: "chatgpt", purpose: "user_fetch" });
  assert.deepEqual(classifyCrawlerAgent2029("Claude-SearchBot/1.0"), { engine: "claude", purpose: "search" });
  assert.deepEqual(classifyCrawlerAgent2029("ClaudeBot/1.0"), { engine: "claude", purpose: "training" });
  assert.deepEqual(classifyCrawlerAgent2029("Perplexity-User/1.0"), { engine: "perplexity", purpose: "user_fetch" });
  assert.deepEqual(classifyCrawlerAgent2029("meta-externalfetcher/1.1"), { engine: "meta_ai", purpose: "user_fetch" });
  assert.equal(classifyCrawlerAgent2029("Mozilla/5.0 Chrome/130"), null);
  assert.equal(classifyCrawlerAgent2029(undefined), null);
  assert.equal(aiReferralEngine2029("chatgpt.com", null), "chatgpt");
  assert.equal(aiReferralEngine2029(null, "chatgpt.com"), "chatgpt");
  assert.equal(aiReferralEngine2029("gemini.google.com", null), "gemini");
  assert.equal(aiReferralEngine2029("www.google.com", null), null);
  assert.equal(aiReferralEngine2029("www.perplexity.ai", null), "perplexity");
  assert.equal(aiReferralEngine2029("claude.ai", null), "claude");
  assert.equal(aiReferralEngine2029(null, "newsletter"), null);
});

// One server document through the real metadata owner, with a stand-in for the database (same harness as royal-library-2029.test.mjs).
const CIPHER_ROW = { id: "c1", slug: "or", title: "אור", search_term: "אור", scope: "torah", skip_distance: 7, direction: "fwd", start_index: 123, corpus_id: "torah-corpus", status: "published", visibility: "public", created_at: "2026-01-02T00:00:00Z", author_name: "דנה", saved_findings: [{ t: "אלהים" }, { t: "ברית" }] };
async function cipherDocument(path, search = "") {
  const { default: handler } = await import("../api/og.js"), { firstWordsHtml2029 } = await import("../public-reading-deploy/first-words.js");
  const { PUBLIC_READING_PROFILE_ID } = await import("../src/lib/publicReadingRelease2029.js"), real = globalThis.fetch;
  let status = 200, html = "", words = null;
  globalThis.fetch = async url => ({ ok: true, status: 200, headers: new Headers(), json: async () => String(url).includes("els_records") ? [CIPHER_ROW] : [] });
  try {
    await handler({ url: `/api/og?path=${path}`, headers: { host: "sod1820.co.il" }, query: { path, crawler: "search" }, publicFoundationPreview: true, publicReadingRelease: PUBLIC_READING_PROFILE_ID, publicReadingProductionArtifact: true, publicReadingSearch: search, publicRequestedPath: path, publicReadingFirstWords: facts => { words = facts; } },
      { setHeader() {}, status(code) { status = code; return this; }, send(value) { html = String(value); } });
  } finally { globalThis.fetch = real; }
  return { status, words: words ? firstWordsHtml2029(words) : "", robots: html.match(/name="robots" content="([^"]*)/)?.[1], canonical: html.match(/rel="canonical" href="([^"]*)/)?.[1] };
}

test("a cipher page keeps its words when the link carries an attribution tag, and the canonical stays clean", async () => {
  const clean = await cipherDocument("/codes/or"), tagged = await cipherDocument("/codes/or", "?utm_source=chatgpt.com&fbclid=1");
  assert.equal(clean.status, 200); assert.match(clean.robots, /^index/);
  assert.match(clean.words, /כיוון: קדימה/); assert.match(clean.words, /מיקום 123/); assert.match(clean.words, /גרסת הטקסט: torah-corpus/); assert.match(clean.words, /אלהים/);
  assert.deepEqual([tagged.status, tagged.robots, tagged.words, tagged.canonical], [clean.status, clean.robots, clean.words, clean.canonical]);
  assert.equal(tagged.canonical, "https://sod1820.co.il/codes/or");
  // A search or page parameter is another address: no first words, as before.
  assert.equal((await cipherDocument("/codes/or", "?q=%D7%90")).words, "");
});

test("a tagged address of a list stays the duplicate it is: only the clean address is indexed", async () => {
  assert.match((await cipherDocument("/codes")).robots, /^index/);
  const tagged = await cipherDocument("/codes", "?utm_source=chatgpt.com");
  assert.match(tagged.robots, /^noindex, follow/);
  assert.equal(tagged.canonical, "https://sod1820.co.il/codes");
  assert.match((await cipherDocument("/codes", "?q=%D7%90")).robots, /^noindex/);
});
