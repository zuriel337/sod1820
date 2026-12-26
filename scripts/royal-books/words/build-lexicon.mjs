#!/usr/bin/env node
// The dictionary of the word room, for the review only. It joins three open sources and writes one small file; nothing here touches the canonical text.
//   node scripts/royal-books/words/build-lexicon.mjs <tahot folder> <tbesh rows.json> <strongs-hebrew-dictionary.js> <out.json>
// STEPBible TAHOT: which dictionary entry every written word of the Tanakh belongs to (CC BY 4.0, STEPBible.org / Tyndale House).
// STEPBible TBESH: the pointed entry, its short English meaning and its kind (CC BY 4.0, the same). Strong 1894, Open Scriptures edition: from which entry every entry is derived (CC BY-SA).
// No source is part of the product. Taking them into it is a decision of the owner (docs/research-library/word-rooms/README.md).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [tahot, tbesh, strong, out] = process.argv.slice(2);
if (!out) { console.error("build-lexicon.mjs <tahot> <tbesh.json> <strongs.js> <out.json>"); process.exit(1); }
const plain = s => String(s || "").normalize("NFD").replace(/[^\u05d0-\u05ea]/g, ""), H = s => { const m = /H0*(\d+)/.exec(s || ""); return m ? Number(m[1]) : 0; };
const text = readFileSync(strong, "utf8"), S = JSON.parse(text.slice(text.indexOf("= {") + 2, text.lastIndexOf("};") + 1));
/** The head of the family: a verb that the dictionary calls a primitive root, or the last entry it leads to. An entry that leads nowhere has no family. */
function head(h, seen = new Set()) {
  const x = S[`H${h}`]; if (!x || seen.has(h)) return null; seen.add(h); const d = x.derivation || "", from = H(d.match(/H\d+/)?.[0]);
  if (/primitive root/.test(d) && !/^(from|feminine|\(Aramaic)/.test(d)) return [h, 1]; if (from) return head(from, seen); return [h, /primitive|root/.test(d) ? 2 : 0];
}
const rows = new Map(); for (const r of Object.values(JSON.parse(readFileSync(tbesh, "utf8")))) { const h = H(r.strongsSimple); if (h && h < 8675 && (!rows.has(h) || (rows.get(h).relation && !r.relation))) rows.set(h, r); }
const forms = new Map(), count = new Map();
for (const book of readdirSync(tahot)) for (const file of readdirSync(join(tahot, book))) for (const verse of Object.values(JSON.parse(readFileSync(join(tahot, book, file), "utf8")))) for (const w of verse) {
  const form = plain(w.hebrew), h = H(w.roots?.[0]); if (!form || !h || h > 8674) continue; if (!forms.has(form)) forms.set(form, new Map()); const m = forms.get(form); m.set(h, (m.get(h) || 0) + 1); count.set(h, (count.get(h) || 0) + 1);
}
// [entry, head, how sure the head is, meaning, kind: 0 word 1 verb 2 name 3 Aramaic, times, the Hebrew entry that an Aramaic one answers]
const lex = {}; for (const h of new Set([...count.keys(), ...[...count.keys()].map(h => head(h)?.[0]).filter(Boolean)])) {
  const r = rows.get(h), s = S[`H${h}`], top = head(h) || [h, 0], kind = /^A:/.test(r?.morphology) || /Aramaic/.test(s?.derivation) ? 3 : /^N:/.test(r?.morphology) ? 2 : /H:V/.test(r?.morphology) ? 1 : 0;
  lex[h] = [s?.lemma || r?.lemma || "", top[0], top[1], String(r?.gloss || "").split(":")[0].replace(/^to /, "").trim(), kind, count.get(h) || 0, /corresponding to H\d+/.test(s?.derivation) ? H(s.derivation.match(/corresponding to (H\d+)/)[1]) : 0, r?.transliteration?.replace(/\./g, "") || ""];
}
writeFileSync(out, JSON.stringify({ lex, forms: Object.fromEntries([...forms].map(([f, m]) => [f, [...m].sort((a, b) => b[1] - a[1]).flat()])) }));
console.log(Object.keys(lex).length, "entries", forms.size, "forms");
