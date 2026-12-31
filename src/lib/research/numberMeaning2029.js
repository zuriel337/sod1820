// The leading meaning of a number (ZURIEL 337, 29.12.2026: "תן לכל מספר ביטוי מוביל משמעותי"). It is never guessed here. Two places already hold the human decision, and both are only read:
//   1. gematria_words.lead_rank: the order of the expressions that equal the number in Regular (NUMBER_PHRASE_PRESENTATION_AUTHORITY).
//   2. number_roots.root_word: the essence of a root number. It leads only when that word reaches the number in another method (1237 = התגלות in מסתתר), which a Regular order cannot hold.
// A number without a decision has no expression, and an administrator is asked once. The answer goes to lead_rank through the existing admin_set_lead_ranks.
import { shownByTime2029 } from "./gematriaTime2029.js";

const client = async () => (await import("./researchViewMode.js")).getPublicResearchClient();
/** Stored values of the canonical engine that a root word may reach, with the key and the name of the method. */
export const ROOT_METHODS = Object.freeze([["misratar", "מסתתר", "במסתתר"], ["kadmi", "קדמי", "במשולש"], ["miluy", "מילוי", "במילוי"], ["atbash", "אתבש", "באתב״ש"], ["gadol", "גדול", "בגדול"]]);
const rows = async query => { const { data, error } = await query; if (error) throw error; return Array.isArray(data) ? data : []; };
const words = db => db.from("gematria_words"), open = query => query.eq("is_verified", true).eq("is_published", true);

export function leadMeanings(numbers, leads, roots, rootWords) {
  const out = new Map();
  for (const n of numbers) {
    const root = roots.find(x => x.number === n)?.root_word, word = root && rootWords.find(x => x.phrase === root), way = word && word.ragil !== n && ROOT_METHODS.find(([column]) => word[column] === n);
    if (way) { out.set(n, { phrase: root, method: way[1], label: way[2] }); continue; }
    const lead = leads.filter(x => x.ragil === n && x.lead_rank != null && x.lead_rank <= 1).sort((a, b) => a.lead_rank - b.lead_rank)[0];
    if (lead) out.set(n, { phrase: lead.phrase, method: "רגיל", label: null });
  }
  return out;
}
const kept = new Map(), KEEP = 600000;
/** One answer in ten minutes for the same numbers. A failure is not kept. */
export function fetchLeadMeanings(numbers, { api = null, now = Date.now() } = {}) {
  const list = [...new Set(numbers)].filter(Number.isSafeInteger).sort((a, b) => a - b).slice(0, 60), key = list.join();
  if (!list.length) return Promise.resolve(new Map());
  const had = kept.get(key);
  if (had && now - had.at < KEEP) return had.answer;
  const answer = (async () => {
    const db = api || await client();
    const [leads, roots] = await Promise.all([rows(open(words(db).select("phrase,ragil,lead_rank")).in("ragil", list).lte("lead_rank", 1)), rows(db.from("number_roots").select("number,root_word").eq("is_active", true).in("number", list)).catch(() => [])]);
    const asked = roots.map(x => x.root_word).filter(x => x && !leads.some(lead => lead.phrase === x));
    const found = asked.length ? await rows(open(words(db).select(`phrase,ragil,${ROOT_METHODS.map(x => x[0]).join()}`)).in("phrase", asked)).catch(() => []) : [];
    return leadMeanings(list, leads, roots, found);
  })();
  kept.clear(); kept.set(key, { at: now, answer });
  answer.catch(() => kept.delete(key));
  return answer;
}

const bare = phrase => phrase.normalize("NFD").replace(/[\u0591-\u05c7."״׳']/g, "").trim(), size = phrase => phrase.split(" ").length * 100 + phrase.length;
/** Ordered by the decision, and after it the short ones. The same words with and without vowels stand once, and an expression of another year stays on the page of the number. */
export function orderPhrases(list, lead = null) {
  const seen = new Set(lead ? [bare(lead)] : []);
  return shownByTime2029(list.filter(x => x?.phrase)).main.sort((a, b) => (a.lead_rank ?? 1e6) - (b.lead_rank ?? 1e6) || size(a.phrase) - size(b.phrase))
    .filter(x => { const key = bare(x.phrase); return key.length > 1 && !seen.has(key) && seen.add(key); }).map(x => x.phrase);
}
/** Up to four that stand in one row of a phone, and one at the least. */
export const oneRow = list => { let room = 30; return list.slice(0, 4).filter((phrase, i) => (room -= phrase.length + 4) > 0 || !i); };
/** What an opened number shows: its other expressions in Regular, and the leading methods with a few of each. An expression that already equals the number in Regular is not repeated under another method. The full list is on the page of the number. */
export function openedNumber(n, found, meaning) {
  const lead = method => (meaning?.method === method ? meaning.phrase : null), regular = found.filter(x => x.ragil === n);
  return { n, regular: orderPhrases(regular, lead("רגיל")), decided: regular.some(x => x.lead_rank != null),
    methods: ROOT_METHODS.map(([column, key, label]) => ({ key, label, phrases: oneRow(orderPhrases(found.filter(x => x[column] === n && x.ragil !== n).map(x => ({ phrase: x.phrase })), lead(key))) })).filter(f => f.phrases.length) };
}
/** One indexed read by the stored values of the engine. It returns the same expressions as fn_number_lookup for these methods, in a small part of its weight. */
export async function fetchOpenedNumber(n, meaning = null, { api = null } = {}) {
  const db = api || await client(), columns = ["ragil", ...ROOT_METHODS.map(x => x[0])];
  return openedNumber(n, await rows(open(words(db).select(["phrase", "lead_rank", ...columns].join())).or(columns.map(c => `${c}.eq.${n}`).join()).order("lead_rank", { ascending: true, nullsFirst: false }).limit(400)), meaning);
}
/** The answer of an administrator for a number that has no order yet. The server checks the role. */
export async function saveLeadMeaning(n, phrase) {
  const { setLeadRanks } = await import("../supabaseApi2029.js"), answer = await setLeadRanks(n, [phrase]);
  if (!answer?.ok) throw new Error(answer?.error || "not saved");
  kept.clear();
}
