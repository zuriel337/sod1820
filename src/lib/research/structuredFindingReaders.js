import { getPublicResearchClient } from "./researchViewMode.js";
import { normalizeScriptureLookupSeparators } from "./structuredFindingEvidence.js";
import { fetchTanachNotarikon, fetchTanachPhraseOccurrences, normalizeTanachLexicalQuery } from "./tanachLexicalSources.js";
import { verseIdentity } from "./tanakhVerseIdentity.js";

const text = (value) => typeof value === "string" ? value.trim() : "";
const list = (value) => Array.isArray(value) ? value : [];

export function verseExcerptWitness(witness, expression) {
  const ref = text(witness?.ref).match(/^(.+)\s+(\d+):(\d+)$/);
  if (!ref) return null;
  const [, book, chapter, verse] = ref;
  const identity = verseIdentity({ book, chapter: Number(chapter), verse: Number(verse) }, { textWitness: "displayText" });
  if (!identity) return null;
  const letters = [];
  const positions = [];
  for (const [index, char] of [...text(witness.text)].entries()) {
    if (/[א-ת]/.test(char)) {
      letters.push(char);
      positions.push(index);
    }
  }
  const needle = normalizeTanachLexicalQuery(expression).replace(/[^א-ת]/g, "");
  const stream = letters.join("");
  const start = needle ? stream.indexOf(needle) : -1;
  if (start < 0 || stream.indexOf(needle, start + 1) >= 0) return null;
  const end = start + needle.length;
  const original = [...text(witness.text)];
  const first = positions[start];
  const last = positions[end - 1] + 1;
  return {
    ...identity, before: original.slice(0, first).join(""), excerpt: original.slice(first, last).join(""),
    after: original.slice(last).join(""), start, end,
  };
}

// Read the already-indexed lexical occurrence first. A whole-verse value is read
// only for an exact, unique locator, and never attributed to the excerpt.
export async function readStructuredVerse(expression, {
  client = getPublicResearchClient(), readOccurrences = fetchTanachPhraseOccurrences,
} = {}) {
  // Treat an underscore between Hebrew letters like a display hyphen for lookup only.
  const lookup = normalizeScriptureLookupSeparators(normalizeTanachLexicalQuery(expression));
  const query = lookup.includes("-") && /^[א-ת\s-]+$/u.test(lookup)
    ? lookup.replace(/[^א-ת]/g, "") : expression;
  const found = await readOccurrences(query, { limit: 2, client });
  if (found?.count !== 1 || found.items?.length !== 1) return null;
  const witness = verseExcerptWitness(found.items[0], expression);
  if (!witness) return null;
  const { data, error } = await client.from("tanach_verses").select("ragil")
    .eq("book_idx", witness.corpusBookIndex).eq("chapter", witness.chapter).eq("verse", witness.verse).maybeSingle();
  if (error) throw error;
  return { ...witness, wholeValue: Number.isSafeInteger(data?.ragil) ? data.ragil : null };
}

export async function readPublicLetterTool(tool, expression, client = getPublicResearchClient()) {
  if (!text(expression) || expression.length > 120) return null;
  if (tool === "notarikon") return fetchTanachNotarikon(expression, { limit: 4, client });
  if (tool === "maftech") {
    // This is the existing lab decomposition, not a gematria method. Keep
    // interpretive text out of the engine values, including mixed FACT fields.
    if (!/^[א-ת]+$/u.test(expression)) return null;
    const { data, error } = await client.rpc("fn_maftech_decompose", {word:expression});
    if (error) throw error;
    if (data?.input !== expression || data.clean !== expression || data.space !== "lab" || data.error) return null;
    const {ragil,misratar,kadmi} = data.FACT || {};
    if (![ragil,misratar,kadmi].every(v=>Number.isSafeInteger(v) && v>=0)) return null;
    const letters = list(data.INTERPRETATION?.letters);
    const interpretation = letters.length === expression.length && letters.every((x,i)=>x?.pos === i+1 && x.letter === expression[i])
      ? letters.map(x=>({letter:x.letter,meaning:text(x.meaning)})) : [];
    return {ragil,misratar,kadmi,interpretation};
  }
  if (tool !== "anagram") return null;
  const { data, error } = await client.rpc("fn_anagrams_engine", { p_parts: [expression] });
  if (error) throw error;
  const exact = list(data?.parts).find((part) => part?.part === expression);
  return list(exact?.anagrams).filter((row) => text(row?.word)).slice(0, 8);
}
