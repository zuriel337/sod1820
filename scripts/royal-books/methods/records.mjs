#!/usr/bin/env node
// The rows that would keep the methods and their results as private research candidates, for the owner to read before anything is written.
// This script writes no database. --sql prints the exact statement that would be run after an approval, and nothing runs it.
//   node scripts/royal-books/methods/records.mjs          records.json
//   node scripts/royal-books/methods/records.mjs --sql A    the statement for package A (methods) or B (results); its hash is in records.json
// By the live contracts: research_intake_foundation_contract_law v14 §6.8 (a procedure is an observation with meta.ext.procedure, its results are
// observations that descend from it), §6.10 (an arithmetic operation goes under meta.ext.numeric_op), research_strategy_layer_law v18 (what an
// operator must declare; a negative answer is kept as it is), method_lifecycle v2 (no second registry).
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CARDS, SOURCE } from "./cards.js";
import { TOOLS } from "./tools.js";
const P3 = JSON.parse(readFileSync(new URL("phase3.json", import.meta.url), "utf8")), DOC = "docs/research-library/ahavat-torah";
const idOf = c => c.key.split(":")[1], STATISTIC = new Set(["missing_symbol", "longest_gap", "equal_interval", "ring", "distribution", "odd_one_out", "alignment"]);
const CLASS = { finds: "OBSERVATION", holds: "OBSERVATION", chance: "NEGATIVE_RESULT", number: "DERIVATION" };
export const METHODS = CARDS.map(c => {
  const id = idOf(c), tool = TOOLS.find(t => t.method === id), arithmetic = ["numeric_op", "target_sum"].includes(c.family);
  const declared = {
    procedure_key: c.key, version: c.version, family: c.family, steps: c.steps, input: c.input, output: c.output, parameters: tool ? tool.input_schema.properties && Object.fromEntries(Object.entries(tool.input_schema.properties).map(([k, v]) => [k, v.enum ? v.enum.join(" | ") : v.type])) : null, required: tool?.input_schema.required || [],
    fits: tool?.description.split(" לא מתאים: ")[0], does_not_fit: tool?.description.split(" לא מתאים: ")[1], input_identity: "טקסט בשם, מהדורה וקטע (ספר, פרק, פסוק)", locator: "כל תשובה נושאת ספר, פרק ופסוק",
    kind: STATISTIC.has(c.family) ? "מניין מדויק, ועליו השוואה למקרה" : "מניין מדויק", expectedness: c.control, limit: c.limit, lineage: "הטקסט בלבד. אינה נשענת על ממצא אחר", replay: `scripts/royal-books/methods/model.js · גרסה ${c.version}`, result_class: CLASS[c.state], verdict: c.verdict, already_exists: c.parallel,
  };
  return { package: "A", kind: "observation", status: "candidate", privacy_scope: "private", engine_verified: false, source: "HebrewBooks 5635", source_ref: `${SOURCE}#method:${id}`,
    statement: `${arithmetic ? "פעולת חשבון" : "שיטת מחקר"} בספר אהבת תורה, עמ׳ ${c.source.pages}: ${c.title}. ${c.define}`,
    evidence: `מה עשה המחבר: ${c.source.did}`,
    meta: { source_refs: [c.source.ref], research_only: true, canonical: false, published: false, attribution_type: "source_author", human_gate: "ZURIEL", truth_boundary: arithmetic ? "חשבון בלבד. אינה שיטת מחקר ואינה ראיה." : "כלי לשאלות. תוצאה שלו היא תצפית בטקסט, לא כוונה ולא סוד.", ext: arithmetic ? { numeric_op: { [id === "layers" ? "divide_into_equal_layers" : "sum_to_target"]: declared } } : { procedure: declared } } };
});
const pct = p => (p < .001 ? "פחות מאלפית" : String(+p.toFixed(3))), fixed = id => P3.main.find(r => r.id === id)?.corrected;
// [key, method, study, what was asked, what came out, class, selection, p, corrected]
const rows = [
  ["phase2-G1", "absence", 2, "האם פרק שלם שחסרה בו אות צפויה שכיח יותר מהמקרה", "לא. 25 מול 18 בתורה ובנביאים, 9 מול 5 בכתובים. אחרי תיקון אינו עומד.", "NEGATIVE_RESULT", "PRE_REGISTERED_TARGET", .029, .17],
  ["phase2-D7", "absence", 2, "הקטע הארוך ביותר בתורה בלי כל אחת מן האותיות, מול ערבוב פסוקים", "עשר אותיות נעדרות לאורך גדול מן הצפוי: א ז ט כ ל נ ס פ צ ק.", "OBSERVATION", "PRE_REGISTERED_TARGET"],
  ["phase3-H1", "absence", 3, "אותה שאלה בביקורת חזקה: מערבבים גושים של עשרה פסוקים", `בתורה ${P3["H1-torah"].seen} אותיות מעל הסף, מול ${P3["H1-torah"].usual} במקרה. בנביאים ${P3["H1-prophets"].seen}, ואינו עומד. לכן זו תצפית על התורה ולא כלל.`, "OBSERVATION", "PRE_REGISTERED_TARGET", P3["H1-torah"].p, fixed("H1-torah")],
  ["phase3-H2", "absence", 3, "כמה פסוקים מכילים את כל 22 האותיות", `${P3["H2-A"].seen} בתורה ובנביאים מול ${P3["H2-A"].usual} במקרה: פחות, לא יותר. בכתובים ${P3["H2-B"].seen} מול ${P3["H2-B"].usual}, ואינו מובהק. ההשערה על ריבוי נפלה. ההסבר הפשוט: מילים חוזרות בתוך פסוק.`, "NEGATIVE_RESULT", "PRE_REGISTERED_TARGET", P3["H2-A"].p, fixed("H2-A")],
  ["phase3-L6", "absence", 3, "באילו פרקים הפסוקים פותחים לפי סדר האלף־בית, ומה חסר בהם", `נמצאו ${P3["L6-AB"].found.length} פרקים מתוך ${P3["L6-AB"].of}, כולם ידועים. אין פרק נוסף. במשנה אין אף אחד.`, "OBSERVATION", "PRE_REGISTERED_TARGET"],
  ["phase2-G2-G3", "formula", 2, "האם הפריט החריג ברשימה הוא האחרון או הראשון", "לא. התוצאה הראשונה הייתה טעות מדידה, ואחרי התיקון אינה עומדת.", "NEGATIVE_RESULT", "PRE_REGISTERED_TARGET"],
  ["phase3-H4", "formula", 3, "האם תרגום אונקלוס מעיד על אותן שבירות נוסח בתורה", `כן. ב־${P3.H4.lacking} מתוך ${P3.H4.tested} המקומות שאפשר לבדוק גם התרגום חורג. המקום היחיד שנותר הוא הבדל כתיב (עתודים, עתדים).`, "OBSERVATION", "PRE_REGISTERED_TARGET", P3.H4.p, fixed("H4")],
  ["phase3-H5", "formula", 3, "האם שבירות נוסח נופלות בפסוקים שיש בהם קרי וכתיב", `לא. ${P3.H5.seen} מתוך ${P3.H5.odd}, מול ${P3.H5.usual} במקרה.`, "NEGATIVE_RESULT", "PRE_REGISTERED_TARGET", P3.H5.p, fixed("H5")],
  ["phase2-G4", "compare", 2, "חילוף כתיב בכיוון אחד בין שמואל ומלכים לדברי הימים", "עומד חילוף אחד, ״דוד״ ל״דויד״, והוא ידוע במחקר.", "OBSERVATION", "PRE_REGISTERED_TARGET", .008, .03],
  ["phase2-G5", "census", 2, "מספרים רצופים שמצטרפים בדיוק לסכום שאחריהם", "בתורה ובנביאים 8 מול 1 במקרה. בכתובים ובמשנה אינו עומד.", "OBSERVATION", "PRE_REGISTERED_TARGET", .0005, .0045],
  ["phase3-H6", "census", 3, "אותה שאלה, בקורא מספרים שנבנה מחדש", `בתורה ובנביאים ${P3["H6-A"].seen} מול ${P3["H6-A"].usual}. בכתובים ובמשנה ${P3["H6-BC"].seen} מול ${P3["H6-BC"].usual}. אותה מסקנה. אחד מן השבעה, ביחזקאל מח, יח, הוא צירוף של מידות ולא סכום של חלקים.`, "OBSERVATION", "PRE_REGISTERED_TARGET", P3["H6-A"].p, fixed("H6-A")],
  ["phase3-L7", "census", 3, "כל הסכומים בתנ״ך שכתוב בהם ״כל״", `${P3["L7-AB"].of} סכומים: ${P3["L7-AB"].closes.length} נסגרים, ${P3["L7-AB"].gaps.length} קרובים ואינם נסגרים, ול־${P3["L7-AB"].none} אין פירוט לפניהם. כמה מן ההתאמות הן צירוף מקרי, ולכן כל אחת נקראת לגופה.`, "OBSERVATION", "PRE_REGISTERED_TARGET"],
  ["phase3-L8", "census", 3, "האם שינוי של אות אחת במילת מספר סוגר פער", `באחד מתוך ${P3["L8-AB"].length}: במדבר ג, כח, ״שש״ ו״שלש״, הצעה ידועה. בשאר לא, ולכן זה אינו כלי כללי לתיקון.`, "NEGATIVE_RESULT", "PRE_REGISTERED_TARGET"],
  ["phase3-L9", "census", 3, "רשימות הערים ביהושע: האם מניין השמות שווה לסכום הכתוב", `ב־${P3.L9.cities.filter(c => c.state === "fits").length} מתוך ${P3.L9.cities.length} רשימות הסכום אפשרי. בנגב יהודה כתוב 29 ויש לפחות ${P3.L9.cities[0].least} שמות.`, "OBSERVATION", "PRE_REGISTERED_TARGET"],
  ["phase3-L10", "census", 3, "עזרא ב מול נחמיה ז: איך מספרים נפרדים כשרשימה נכתבת פעמיים", `מתוך ${P3.L10.pairs} שורות מקבילות ${P3.L10.differ.length} שונות. ב־${P3.L10.differ.filter(d => d.one).length} מהן התחלפה מילת מספר אחת, ובאף אחת לא אות אחת.`, "OBSERVATION", "POST_HOC_EXPLORATORY"],
  ["phase2-G6-G7", "sieve", 2, "האם מילה באה בפרק שבע או עשר פעמים יותר מן הצפוי", "לא. 533 מול 572 בשבע, 199 מול 223 בעשר.", "NEGATIVE_RESULT", "PRE_REGISTERED_TARGET"],
  ["phase2-G8", "sieve", 2, "מילה שמניין הופעותיה שווה לגימטריה שלה", "6 מול 6 במקרה. לא עומד.", "NEGATIVE_RESULT", "PRE_REGISTERED_TARGET"],
  ["phase2-G9", "column", 2, "שתי מילים שנמנעות זו מזו בפרקים", "״אמר״ ו״סביב״, 17 מול 35, אינו עומד אחרי תיקון. נשאר מועמד.", "NEGATIVE_RESULT", "PRE_REGISTERED_TARGET", null, .17],
];
// The results that a second implementation, written from the definitions alone, gave again.
const AGAIN = ["phase3-H2", "phase3-L6", "phase3-H6", "phase3-L7"];
export const RESULTS = rows.map(([key, method, study, asked, came, cls, selection, p, corrected]) => ({ package: "B", kind: "observation", status: "candidate", privacy_scope: "private", engine_verified: false, source: `מעבדת השיטות, שלב ${study === 2 ? "שני" : "שלישי"}`, source_ref: `${SOURCE}#result:${key.toLowerCase()}`, parent_ref: `${SOURCE}#method:${method}`,
  statement: `${asked}? ${came}`, evidence: `${DOC}/METHODS_LAB_PHASE${study}_20261224.md`,
  meta: { research_only: true, canonical: false, published: false, human_gate: "ZURIEL", truth_boundary: "תצפית על הטקסט. אינה מוכיחה כוונה.", ext: { method_run: { procedure_key: `ahavat-torah:${method}`, method_version: "2", protocol: `${DOC}/METHODS_PROTOCOL_PHASE${study}_20261224.md`, result_class: cls, selection_protocol: selection, ...(p == null ? {} : { p }), ...(corrected == null ? {} : { p_corrected: corrected }), ...(AGAIN.includes(key) && { independent_replay: "same_result" }), relation_to_method: "derived_from" } } } }));
const q = v => (v == null ? "null" : `'${String(v).replaceAll("'", "''")}'`);
/** The one statement that would be run. Running it twice changes nothing: a row that exists stays as it is. */
export function sql(name) {
  const list = name === "A" ? METHODS : RESULTS, line = r => `  (${[q(r.kind), q(r.statement), q(r.source), q(r.source_ref), "false", q(r.evidence), q(r.status), r.parent_ref ? `(select id from public.research_objects where source_ref = ${q(r.parent_ref)} and status <> 'rejected')` : "null::uuid", `${q(JSON.stringify(r.meta))}::jsonb`, q(r.privacy_scope)].join(", ")})`;
  return `insert into public.research_objects (kind, statement, source, source_ref, engine_verified, evidence, status, parent_id, meta, privacy_scope) values\n${list.map(line).join(",\n")}\non conflict do nothing\nreturning id, source_ref, status, privacy_scope;\n`;
}
const hash = s => createHash("sha256").update(s).digest("hex");
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--sql") process.stdout.write(sql(process.argv[3] || "A"));
  else { const out = { written: false, note: "הצעה לאישור. שום שורה לא נכתבה.", sha256: { A: hash(sql("A")), B: hash(sql("B")) }, methods: METHODS, results: RESULTS }; writeFileSync(fileURLToPath(new URL("records.json", import.meta.url)), `${JSON.stringify(out, null, 1)}\n`); console.log(METHODS.length, RESULTS.length, out.sha256); }
}
