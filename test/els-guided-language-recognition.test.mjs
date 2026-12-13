import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import vm from "node:vm";
import { matrix } from "./fixtures/els-saved-discovery.mjs";
import { MAX_STRUCTURE_CANDIDATES } from "../src/lib/research/elsStructureInspection.js";
import { captureElsDiscoverySource, buildSavedElsDiscovery, readSavedElsDiscovery, unpackLanguageCandidate } from "../src/lib/research/elsSavedDiscovery.js";
import { loadRouter } from "../tools/els/router-harness.mjs";

const ENGINE = new URL("../tools/els/els-code.template.html", import.meta.url);
const BUILT_ENGINE = new URL("../public/tzofen.html", import.meta.url);
const DYNAMIC_LEXICON_ASSET = new URL("../public/els-dynamic-lexicon-v1.gz64.txt", import.meta.url);
const CORPUS = new URL("../tools/els/data/tk-letters.txt", import.meta.url);
const CORE_LEXICON = new URL("../tools/els/data/maftech-core-lexicon.txt", import.meta.url);
const builtEngine = await readFile(BUILT_ENGINE, "utf8");
const profileMatch = builtEngine.match(/const TORAH_LANGUAGE_PROFILE=JSON\.parse\(atob\("([A-Za-z0-9+/=]+)"\)\);/);
assert.ok(profileMatch, "the built canonical engine embeds one compact Torah-language profile");
const TORAH_LANGUAGE_PROFILE = JSON.parse(Buffer.from(profileMatch[1], "base64").toString("utf8"));
const dynamicLexiconPayload = (await readFile(DYNAMIC_LEXICON_ASSET, "utf8")).trim();
const DYNAMIC_LEXICON_PROFILE = JSON.parse(gunzipSync(Buffer.from(dynamicLexiconPayload, "base64")).toString("utf8"));

function functionSource(template, name) {
  let start = template.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} exists in the canonical engine`);
  if (template.slice(Math.max(0, start - 6), start) === "async ") start -= 6;
  let depth = 0;
  for (let index = template.indexOf("{", start); index < template.length; index += 1) {
    if (template[index] === "{") depth += 1;
    else if (template[index] === "}" && --depth === 0) return template.slice(start, index + 1);
  }
  throw new Error(`cannot extract ${name}`);
}

const NORMALIZER = `const FIN={"ך":"כ","ם":"מ","ן":"נ","ף":"פ","ץ":"צ"};const norm=s=>{let out="";for(const ch of s||"")if(ch>="א"&&ch<="ת")out+=FIN[ch]||ch;return out;};`;

function languageContext(engine, corpus, raw, scope = "torah") {
  const context = vm.createContext({ T: corpus.trim(), st: { raw, scope } });
  context.scopeN = () => scope === "tanakh" ? context.T.length : 304805;
  vm.runInContext([
    NORMALIZER,
    `const GUIDED_MATRIX_LANGUAGE_CONTRACT="els_matrix_language_inspection_v1",GUIDED_LANGUAGE_READING_CONTRACT="els_torah_language_reading_v1",GUIDED_LANGUAGE_RELATION_CONTRACT="els_torah_language_relation_v1",GUIDED_LANGUAGE_REPLAY_CONTRACT="els_language_relation_replay_v1",GUIDED_LANGUAGE_BOUNDARY_CONTRACT="els_torah_language_boundary_v1";`,
    `const TORAH_LANGUAGE_PROFILE=${JSON.stringify(TORAH_LANGUAGE_PROFILE)};`,
    `const DYNAMIC_LEXICON_PROFILE=${JSON.stringify(DYNAMIC_LEXICON_PROFILE)};`,
    `const hitKey=h=>h.skip+"_"+h.dir+"_"+h.start;`,
    `const replayCalls=[];let replayMode="match";async function verifyBatch(term,hits,strategy,operation,scope){const hit=hits[0];replayCalls.push({term,hit,strategy,scope});const matched=replayMode==="match"||replayMode==="second-mismatch"&&replayCalls.length!==2;return {ok:true,verified:new Set(matched?[hitKey(hit)]:[]),traces:["trace-"+replayCalls.length],corpus_id:"wlc-torah-consonantal-v1"};}`,
    functionSource(engine, "guidedMatrixBox"),
    functionSource(engine, "guidedMatrixDisplayTerm"),
    functionSource(engine, "guidedDynamicLexiconSkeleton"),
    functionSource(engine, "guidedLanguageReadings"),
    functionSource(engine, "guidedLanguageReading"),
    functionSource(engine, "guidedLanguageRelations"),
    functionSource(engine, "guidedLanguageBoundaryScore"),
    functionSource(engine, "guidedLanguageBoundaryHypotheses"),
    functionSource(engine, "guidedMatrixRays"),
    functionSource(engine, "guidedMatrixLanguageInspection"),
    functionSource(engine, "guidedVerifyLanguageRelations"),
    `const dynamicWords=new Map(),dynamicSkeletons=new Map();for(const row of DYNAMIC_LEXICON_PROFILE.entries){const [term,label,mask,frequency]=row,source=mask===3?"tanakh-core-lexicon":mask===2?"maftech-core":"tanakh-lexicon",lexiconSources=[...(mask&1?["canonical_tanakh_words"]:[]),...(mask&2?["maftech_core_snapshot"]:[])],sourceConfidence=(mask===3?88:mask===2?82:76)+Math.min(8,term.length),hint={term,label,source,lexiconSources,lexiconFrequency:frequency,sourceConfidence,selectionProtocol:"DYNAMIC_LEXICON_LOOKUP_V1"};dynamicWords.set(term,hint);const skeleton=guidedDynamicLexiconSkeleton(term);if(mask&2&&term.length>=4&&skeleton.length>=3&&skeleton!==term){if(!dynamicSkeletons.has(skeleton))dynamicSkeletons.set(skeleton,[]);dynamicSkeletons.get(skeleton).push(hint);}}for(const [key,rows] of dynamicSkeletons)dynamicSkeletons.set(key,rows.sort((a,b)=>b.sourceConfidence-a.sourceConfidence||b.term.length-a.term.length||a.term.localeCompare(b.term,"he")).slice(0,4));const dynamicLexicon={profile:{contract:DYNAMIC_LEXICON_PROFILE.contract,sources:DYNAMIC_LEXICON_PROFILE.sources,matchingAlgorithm:DYNAMIC_LEXICON_PROFILE.matchingAlgorithm,entryCount:dynamicWords.size,tanakhEntryCount:DYNAMIC_LEXICON_PROFILE.tanakhEntryCount,coreEntryCount:DYNAMIC_LEXICON_PROFILE.coreEntryCount,coreFingerprint:DYNAMIC_LEXICON_PROFILE.coreFingerprint},words:dynamicWords,skeletons:dynamicSkeletons};`,
  ].join("\n"), context);
  return context;
}

async function replayInspection(context, inspection, mode = "match") {
  context.inspection = inspection;
  context.replayModeInput = mode;
  vm.runInContext("replayMode=replayModeInput;replayCalls.length=0", context);
  const result = await vm.runInContext("guidedVerifyLanguageRelations(inspection,()=>false)", context);
  return {
    result: JSON.parse(JSON.stringify(result)),
    calls: JSON.parse(JSON.stringify(vm.runInContext("replayCalls", context))),
  };
}

function inspectAxis(context, { skip, dir, start, length }, hints = []) {
  context.axis = { skip, dir, start, positions: Array.from({ length }, (_, index) => start + dir * skip * index) };
  context.hintEntries = hints.map(({ term, source = "story" }) => [term, { term, label: term, source }]);
  return JSON.parse(JSON.stringify(vm.runInContext("guidedMatrixLanguageInspection(axis,guidedMatrixBox(axis),new Map(hintEntries),dynamicLexicon)", context)));
}

function recognizeSurface(context, surface) {
  context.surfaceInput = surface;
  return JSON.parse(JSON.stringify(vm.runInContext("guidedLanguageReadings(norm(surfaceInput),new Map(),dynamicLexicon,{count:0,max:4096,exhausted:false})", context)));
}

test("bounded local rays preserve unseen exact letters without a cipher-specific rule", async () => {
  const [engine, corpus] = await Promise.all([readFile(ENGINE, "utf8"), readFile(CORPUS, "utf8")]);
  const context = languageContext(engine, corpus, "ד. טראמפ", "tanakh");
  const result = inspectAxis(context, { skip: 41865, dir: -1, start: 244509, length: 6 });
  assert.equal(result.contract, "els_matrix_language_inspection_v1");
  assert.equal(result.stage, "S3_OPEN_SEQUENCE_SEGMENTATION");
  assert.equal(result.modelCallsTriggered, 0);
  assert.equal(result.coverage.rayCap, 24);
  assert.equal(result.coverage.maxLetters, 24);
  assert.ok(result.rays.length <= 24);
  assert.ok(result.rays.every(ray => ray.text.length <= 24 && [...ray.text].reverse().join("") === ray.reverseText));
  assert.ok(result.rays.some(ray => ray.text.includes("באשאטמינ") || ray.reverseText.includes("באשאטמינ")), "the intersecting exact-letter sequence survives the bounded map");
  assert.ok(result.rays.some(ray => ray.text.includes("שבררומי") || ray.reverseText.includes("שבררומי")), "the nearby reverse sequence survives the same bounded map");
  assert.deepEqual(result.authority, { letters: "CANONICAL", segmentation: "DETERMINISTIC_CANDIDATE", boundarySegmentation: "DETERMINISTIC_CANDIDATE", lexicalRecognition: "DETERMINISTIC_CANDIDATE", meaning: "UNVERIFIED", canonicalReplayRequired: true });
  assert.ok(recognizeSurface(context, "אטמ").some(reading => reading.baseTerm === "אטומ" && reading.relation === "mater-omission"));
  assert.ok(result.readings.some(reading => reading.baseTerm === "רומי"), JSON.stringify(result.readings));
  assert.ok(result.readings.every(reading => reading.status === "UNVERIFIED_READING" && reading.truthPromotion === false));
  assert.ok(result.boundaries.some(boundary => boundary.readingDirection === "forward" && boundary.leftContext.endsWith("באש") && boundary.rightContext.startsWith("אטמינ")));
  assert.ok(result.boundaries.some(boundary => boundary.readingDirection === "reverse" && boundary.leftContext.endsWith("שבר") && boundary.rightContext.startsWith("רומי")));
  assert.equal(result.boundaryProfile.vocabularyRetained, false);
  assert.equal(result.boundaryProfile.modelCallsTriggered, 0);
  assert.ok(result.coverage.returnedBoundaries <= result.coverage.boundaryCap);
  assert.ok(result.coverage.boundaryProfileComparisons <= 816);
  assert.doesNotMatch(functionSource(engine, "guidedMatrixLanguageInspection"), /באשאטמינ|שבררומי|ד\. טראמפ/, "runtime logic contains no Golden phrase or cipher special case");
  assert.doesNotMatch(functionSource(engine, "guidedLanguageBoundaryHypotheses"), /באשאטמינ|שבררומי|ד\. טראמפ/, "boundary selection contains no Golden answer");
});

test("Colombia holdout letters are inside the same bounded map without supplying its findings", async () => {
  const [engine, corpus] = await Promise.all([readFile(ENGINE, "utf8"), readFile(CORPUS, "utf8")]);
  const result = inspectAxis(languageContext(engine, corpus, "קולומביה"), { skip: 4545, dir: 1, start: 248765, length: 8 });
  const rayText = result.rays.flatMap(ray => [ray.text, ray.reverseText]).join("|");
  assert.match(rayText, /יכלאש/, "the exact local letters for יכל אש survive without a vocabulary hint");
  assert.match(rayText, /ספינת/, "the exact local letters for ספינת survive without a vocabulary hint");
  assert.match(rayText, /אשאכלה/, "the source-line phrase survives in the same bounded map");
  assert.equal(result.modelCallsTriggered, 0);
  assert.ok(result.readings.some(reading => reading.baseTerm === "ספינה" && reading.relation === "construct-form"), JSON.stringify(result.readings));
  const context = languageContext(engine, corpus, "קולומביה");
  assert.ok(recognizeSurface(context, "יכל").some(reading => reading.baseTerm === "יכל" && reading.relation === "exact-lexicon-match"));
  assert.ok(recognizeSurface(context, "אש").some(reading => reading.baseTerm === "אש" && reading.relation === "exact-lexicon-match"));
  assert.ok(recognizeSurface(context, "אכלה").some(reading => reading.baseTerm === "אכלה" && reading.relation === "exact-lexicon-match"));
  assert.ok(result.segmentations.length <= 24 && result.segmentations.every(segmentation => segmentation.status === "UNVERIFIED_READING" && segmentation.truthPromotion === false));
  assert.ok(result.readings.every(reading => reading.selectionProtocol !== "CONTEXT_PRE_REGISTERED"), "the held-out words came from declared lexicon sources, not the story input");
  assert.ok(result.boundaries.some(boundary => boundary.leftContext.endsWith("יכל") && boundary.rightContext.startsWith("אש")), "the compact profile retains the possible יכל|אש boundary without knowing either word");
  assert.ok(result.boundaries.some(boundary => boundary.leftContext.endsWith("אש") && boundary.rightContext.startsWith("אכלה")), "a second possible division remains an unverified alternative");
  assert.ok(result.boundaries.every(boundary => boundary.status === "UNVERIFIED_BOUNDARY" && boundary.interpretationRequired === true && boundary.truthPromotion === false));
  assert.equal(TORAH_LANGUAGE_PROFILE.contract, "torah_language_boundary_profile_v1");
  assert.equal(TORAH_LANGUAGE_PROFILE.vocabularyRetained, false);
  assert.equal(TORAH_LANGUAGE_PROFILE.boundaryScores.length, 22 * 22);
  assert.equal(JSON.stringify(TORAH_LANGUAGE_PROFILE).includes("ספינת"), false, "the language profile retains no holdout vocabulary");
  assert.equal(DYNAMIC_LEXICON_PROFILE.contract, "els_dynamic_lexicon_profile_v1");
  assert.ok(DYNAMIC_LEXICON_PROFILE.entryCount > 40000);
  assert.ok(DYNAMIC_LEXICON_PROFILE.coreEntryCount > 4000);
  assert.equal(DYNAMIC_LEXICON_PROFILE.entries.some(entry => entry[0] === "ספינת"), false, "the exact Golden surface was not inserted as a special-case word");
});

test("Colombia: actual bounded router and local language inspection report the held-out discovery coverage", async (t) => {
  const [engine, corpus] = await Promise.all([readFile(ENGINE, "utf8"), readFile(CORPUS, "utf8")]);
  const router = loadRouter(undefined, { scopeLen: 304805, scope: "torah" });
  const search = await router.routedDiscover("קולומביה", 4000);
  const eligible = search.hits.filter(hit => hit.skip >= 2);
  const goldenIndex = eligible.findIndex(hit => hit.skip === 4545 && hit.dir === 1 && hit.start === 248765);
  assert.ok(goldenIndex >= 0, "the local router returns the exact test occurrence");
  const context = languageContext(engine, corpus, "קולומביה");
  const result = inspectAxis(context, { ...eligible[goldenIndex], length: 8 });
  const readings = result.readings.filter(row => row.baseTerm === "ספינה");
  const segmentations = result.segmentations.filter(row => row.canonicalLetters.includes("יכלאש"));
  const relations = result.relations.filter(row => row.tokens.map(token => token.canonicalLetters).join("").includes("יכלאש"));
  const withStory = inspectAxis(context, { ...eligible[goldenIndex], length: 8 }, [{ term: "אש" }]);
  const contextualSplit = withStory.segmentations.find(row => row.canonicalLetters === "יכלאש" && row.tokens.some(token => token.source === "story"));
  assert.ok(contextualSplit, "a short lexicon-backed term in the story can preserve a nearby split without supplying the other word");
  assert.equal(contextualSplit.status, "UNVERIFIED_READING");
  assert.equal(contextualSplit.truthPromotion, false);
  assert.ok(withStory.coverage.returnedSegmentations <= 24);
  assert.ok(readings.some(row => row.relation === "construct-form"));
  assert.ok(result.boundaries.some(row => row.leftContext.endsWith("יכל") && row.rightContext.startsWith("אש")));
  t.diagnostic(JSON.stringify({ eligible: eligible.length, capped: search.capped, goldenIndex,
    candidateReadings: readings.length, matchingSegmentations: segmentations.length, matchingRelations: relations.length,
    limitations: "local router and unverified linguistic candidates; no server replay or live model" }));
});

test("short story hints require exact dictionary corroboration and remain unverified", async () => {
  const [engine, corpus] = await Promise.all([readFile(ENGINE, "utf8"), readFile(CORPUS, "utf8")]);
  const context = languageContext(engine, corpus, "בדיקה");
  const storyReading = surface => {
    context.surfaceInput = surface;
    return JSON.parse(JSON.stringify(vm.runInContext('guidedLanguageReadings(norm(surfaceInput),new Map([[norm(surfaceInput),{term:norm(surfaceInput),source:"story"}]]),dynamicLexicon,{count:0,max:4096,exhausted:false})', context)));
  };
  assert.ok(storyReading("ים").some(row => row.source === "story" && row.relation === "exact-lexicon-match"));
  const absent = vm.runInContext('[..."אבגדהוזחטיכלמנסעפצקרשת"].flatMap(a=>[..."אבגדהוזחטיכלמנסעפצקרשת"].map(b=>a+b)).find(term=>!dynamicLexicon.words.has(term))', context);
  assert.ok(absent);
  assert.equal(storyReading(absent).some(row => row.source === "story"), false);
});

test("Uranium geometry candidates survive independently of the memorable skip", async () => {
  const [engine, corpus] = await Promise.all([readFile(ENGINE, "utf8"), readFile(CORPUS, "utf8")]);
  const context = languageContext(engine, corpus, "אורניום");
  const result = inspectAxis(context, { skip: 10101, dir: 1, start: 81020, length: 7 }, [
    { term: "אירנ" }, { term: "ארהב" },
  ]);
  const rayText = result.rays.flatMap(ray => [ray.text, ray.reverseText]).join("|");
  assert.match(rayText, /אירנ/, "Iran's exact local letters survive the bounded map");
  assert.match(rayText, /ארהב/, "USA's exact local letters survive the bounded map");
  const iran = result.readings.find(reading => reading.baseTerm === "אירנ" && reading.relation === "exact-lexicon-match");
  const usa = result.readings.find(reading => reading.baseTerm === "ארהב" && reading.relation === "exact-lexicon-match");
  assert.ok(iran && usa, "both pre-registered context terms receive bounded reading candidates");
  assert.equal(iran.rayId, usa.rayId, "the parallel pair is preserved as one exact geometric ray");
  assert.equal(iran.status, "UNVERIFIED_READING");
  assert.equal(result.relations[0].contract, "els_torah_language_relation_v1");
  assert.equal(result.relations[0].status, "UNVERIFIED_RELATION");
  assert.equal(result.relations[0].geometry, "PARALLEL_AXIS_RAY");
  assert.deepEqual(result.relations[0].tokens.map(token => token.baseTerm), ["אירנ", "ארהב"]);
  assert.equal(result.relations[0].contextMatches, 2);
  assert.equal(result.relations[0].canonicalReplayRequired, true);
  assert.equal(result.relations[0].truthPromotion, false);
  assert.equal(result.coverage.rayCap, 24);
  assert.ok(result.coverage.hintComparisons <= result.coverage.maxHintComparisons);
  assert.equal(result.axis.skip, 10101);
  assert.equal(result.truthPromotion, false);
  assert.doesNotMatch(functionSource(engine, "guidedMatrixLanguageInspection"), /אירנ|ארהב|10101/, "the runtime rule contains no Golden terms or skip");

  const verified = await replayInspection(context, result);
  assert.equal(verified.calls.length, 2, "only the two tokens in the top relation reach the canonical verifier");
  assert.deepEqual(verified.calls.map(call => call.term), result.relations[0].tokens.map(token => token.canonicalLetters));
  assert.ok(verified.calls.every((call, index) => call.hit.start === result.relations[0].tokens[index].start
    && call.hit.skip === Math.abs(result.relations[0].tokens[index].step)));
  assert.equal(verified.result.relations[0].status, "VERIFIED_RELATION");
  assert.equal(verified.result.relations[0].verification.contract, "els_language_relation_replay_v1");
  assert.equal(verified.result.relations[0].verification.status, "MATCH");
  assert.equal(verified.result.relations[0].canonicalReplayRequired, false);
  assert.equal(verified.result.relations[0].truthPromotion, false, "letter replay never verifies meaning");
  assert.equal(verified.result.coverage.relationReplayCalls, 2);
  assert.equal(verified.result.canonicalReplayCalls, 2);
  assert.equal(verified.result.modelCallsTriggered, 0);

  const mismatch = await replayInspection(context, result, "second-mismatch");
  assert.equal(mismatch.calls.length, 2);
  assert.equal(mismatch.result.relations[0].status, "UNVERIFIED_RELATION");
  assert.equal(mismatch.result.relations[0].verification.status, "MISMATCH");
  assert.equal(mismatch.result.relations[0].canonicalReplayRequired, true);

  const sourceInspection = JSON.parse(JSON.stringify(result));
  sourceInspection.relations = [sourceInspection.relations[0]];
  sourceInspection.relations[0].tokens.forEach((token, index) => { token.step = 1;token.start = 200 + index * 10; });
  const sourceSequence = await replayInspection(context, sourceInspection);
  assert.equal(sourceSequence.calls.length, 0, "skip 1 remains source sequence and never reaches ELS verification");
  assert.equal(sourceSequence.result.relations[0].status, "UNVERIFIED_RELATION");
  assert.equal(sourceSequence.result.relations[0].verification.status, "SOURCE_SEQUENCE");
});

test("the 1820 Golden keeps its local source language in a bounded deterministic map", async () => {
  const [engine, corpus] = await Promise.all([readFile(ENGINE, "utf8"), readFile(CORPUS, "utf8")]);
  const result = inspectAxis(languageContext(engine, corpus, "משיח טבת עשירי"), { skip: 1820, dir: 1, start: 15170, length: 12 }, [
    { term: "אליהו", source: "bounded-dictionary" },
  ]);
  const rayText = result.rays.flatMap(ray => [ray.text, ray.reverseText]).join("|");
  assert.match(rayText, /אליהו/);
  assert.match(rayText, /יבואו/);
  assert.ok(result.readings.some(reading => reading.baseTerm === "אליהו" && reading.source === "bounded-dictionary"));
  assert.ok(result.relations.length <= 3);
  assert.ok(result.relations.every(relation => relation.status === "UNVERIFIED_RELATION" && relation.truthPromotion === false), "broad lexical candidates remain unverified and never become findings");
  assert.ok(result.coverage.candidatesExamined <= 9216);
  assert.equal(result.modelCallsTriggered, 0);
});

test("generic Hebrew affixes create only an unverified reading candidate", async () => {
  const engine = await readFile(ENGINE, "utf8");
  const context = vm.createContext({});
  vm.runInContext([
    NORMALIZER,
    `const guidedMatrixDisplayTerm=term=>term;`,
    functionSource(engine, "guidedDynamicLexiconSkeleton"),
    functionSource(engine, "guidedLanguageReadings"),
    functionSource(engine, "guidedLanguageReading"),
    `const hints=new Map([["מלכ",{term:"מלכ",label:"מלך",source:"bounded-dictionary"}]]);`,
  ].join("\n"), context);
  const reading = JSON.parse(JSON.stringify(vm.runInContext("guidedLanguageReading(norm('במלכים'),hints)", context)));
  assert.equal(reading.baseTerm, "מלכ");
  assert.equal(reading.label, "מלך");
  assert.equal(reading.relation, "prefixed-suffixed-form");
  assert.equal(reading.prefix, "ב");
  assert.equal(reading.suffix, "ימ");
  assert.equal(reading.source, "bounded-dictionary");
  assert.equal(reading.selectionProtocol, "GOVERNED_CORE");
});

test("the broad lookup recognizes general construct, prefix and mater-omission forms without Golden rules", async () => {
  const [engine, corpus] = await Promise.all([readFile(ENGINE, "utf8"), readFile(CORPUS, "utf8")]);
  const context = languageContext(engine, corpus, "בדיקת לשון");
  assert.ok(recognizeSurface(context, "ספינת").some(reading => reading.baseTerm === "ספינה" && reading.relation === "construct-form"));
  assert.ok(recognizeSurface(context, "באש").some(reading => reading.baseTerm === "אש" && reading.relation === "prefixed-form"));
  assert.ok(recognizeSurface(context, "אטמ").some(reading => reading.baseTerm === "אטומ" && reading.relation === "mater-omission"));
  const runtime = [functionSource(engine, "guidedLanguageReadings"), functionSource(engine, "guidedMatrixLanguageInspection")].join("\n");
  assert.doesNotMatch(runtime, /ספינת|באש|אטמ|קולומביה|טראמפ/);
});

test("the lazy dynamic profile is a deterministic sanitized asset, not a Golden patch", async () => {
  const words = (await readFile(CORE_LEXICON, "utf8")).trim().split(/\n+/);
  assert.equal(words.length, 4529);
  assert.equal(new Set(words).size, words.length);
  assert.ok(words.every(word => /^[א-ת]{2,12}$/.test(word)));
  const normalized = words.map(word => word.replace(/[ךםןףץ]/g, letter => ({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" })[letter]));
  const fingerprint = createHash("sha256").update(`${[...new Set(normalized)].sort().join("\n")}\n`).digest("hex");
  const assetFingerprint = createHash("sha256").update(dynamicLexiconPayload).digest("hex");
  assert.equal(DYNAMIC_LEXICON_PROFILE.coreFingerprint, fingerprint);
  assert.equal(DYNAMIC_LEXICON_PROFILE.coreEntryCount, 4529);
  assert.ok(DYNAMIC_LEXICON_PROFILE.entryCount > 40000 && DYNAMIC_LEXICON_PROFILE.entryCount < 50000);
  assert.equal(DYNAMIC_LEXICON_PROFILE.entries.some(entry => entry[0] === "ספינת"), false);
  assert.match(builtEngine, new RegExp(`GUIDED_DYNAMIC_LEXICON_ASSET_SHA256="${assetFingerprint}"`));
  assert.match(builtEngine, new RegExp(`GUIDED_DYNAMIC_LEXICON_ASSET_BYTES=${dynamicLexiconPayload.length}`));
  assert.ok(Buffer.byteLength(builtEngine) < 2_600_000, "the broad profile is not embedded in the default ELS document");
  assert.equal(builtEngine.includes(dynamicLexiconPayload.slice(0, 1000)), false);
});

test("language-pair ranking is geometry and context based, never skip based", async () => {
  const engine = await readFile(ENGINE, "utf8");
  const source = functionSource(engine, "guidedLanguageRelations");
  assert.match(source, /contextMatches\*100/);
  assert.match(source, /gap>8/);
  assert.match(source, /PARALLEL_AXIS_RAY/);
  assert.doesNotMatch(source, /axis|skip|10101|4545/);
});

test("Research projects the unchanged canonical language reader, without target hints or extra searches", async () => {
  const [engine, corpus] = await Promise.all([readFile(ENGINE,"utf8"),readFile(CORPUS,"utf8")]);
  const context=languageContext(engine,corpus,"קולומביה");
  const inspection=inspectAxis(context,{skip:4545,dir:1,start:248765,length:8});
  context.inspection=inspection;context.performance={now:()=>0};
  context.distanceToAnchors=(positions,anchors,S)=>Math.min(...positions.flatMap(p=>anchors.map(a=>Math.abs(Math.floor(p/S)-a[0])+Math.abs(p%S-a[1]))));
  vm.runInContext(["guidedMatrixDistance","languagePositionInBox","languageAdjacent","projectMatrixLanguageInspection"].map(name=>functionSource(engine,name)).join("\n"),context);
  const result=JSON.parse(JSON.stringify(vm.runInContext('projectMatrixLanguageInspection(inspection,axis,guidedMatrixBox(axis),dynamicLexicon,{mode:"language",maxDistance:120,minMembers:2},0)',context)));
  assert.ok(result.items.length>0);assert.ok(result.items.some(item=>item.language.tokens.length===2));
  assert.ok(result.items.every(item=>item.positions.map(p=>context.T[p]).join('')===item.term));
  assert.equal(result.languageInspection.coverage.returnedRays,inspection.coverage.returnedRays);
  assert.equal(result.modelCalls,0);assert.equal(result.truthPromotion,false);
  assert.doesNotMatch(functionSource(engine,"projectMatrixLanguageInspection"),/קולומביה|ספינת|יכלאש|משיח/);
});

function scanContext(engine,corpus,raw) {
  const ctx=languageContext(engine,corpus,raw);
  vm.runInContext(functionSource(builtEngine,"packLanguageCandidate"),ctx);
  vm.runInContext(["distanceToAnchors","guidedMatrixDistance","languagePositionInBox","languageAdjacent",
    "projectMatrixLanguageInspection","matrixLanguageSchedule","compareMatrixLanguageItems",
    "matrixLanguageExtensions","scanMatrixLanguage"].map(name=>functionSource(engine,name)).join("\n"),ctx);
  vm.runInContext(`
    const performance={now:()=>0},yieldMatrixLanguageSlice=async()=>{};
    st.words=[];
    const plan={mode:"language",minLength:5,maxLength:16,maxDistance:120,minMembers:2};
  `,ctx);
  return ctx;
}

async function blindScan(ctx,axis,box) {
  Object.assign(ctx,{axis,box,checkpoint:null});
  let scan;
  do{
    scan=await vm.runInContext("scanMatrixLanguage(axis,box,dynamicLexicon,()=>false,()=>{},plan,checkpoint,()=>false)",ctx);
    if(scan.checkpoint)assert.ok(scan.checkpoint.cursor>(ctx.checkpoint?.cursor||0));
    ctx.checkpoint=scan.checkpoint;
  }while(ctx.checkpoint);
  assert.equal(scan.coverage.complete,true);
  ctx.coverage=scan.coverage;
  const all=[...scan.items,...scan.additionalItems.sort(ctx.compareMatrixLanguageItems).map(item=>unpackLanguageCandidate(JSON.parse(item.packed)))];
  assert.equal(all.length,scan.coverage.uniqueCandidates);
  assert.equal(all.length,scan.coverage.rankedCandidates);
  assert.equal(new Set(all.map(x=>x.term+":"+x.hitId)).size,all.length);
  assert.ok(all.every((x,i)=>x.status==="CANDIDATE"&&!x.language.segmentationVerified&&Number.isFinite(x.quality.score)
    &&(!i||x.quality.score<=all[i-1].quality.score)));
  return all;
}

test("S2: automatic Azankot discovery reads the wide diagonal and source sequences without supplied terms", async () => {
  const ctx=scanContext(await readFile(ENGINE,"utf8"),await readFile(CORPUS,"utf8"),"אזנקוט");
  const all=await blindScan(ctx,{skip:12369,start:278555,dir:-1,positions:Array.from({length:6},(_,i)=>278555-i*12369)},
    {S:12369,r0:0,r1:24,c0:6397,c1:6476});
  const found=all.find(x=>x.term==="ורעחטאו"&&x.hitId==="12371_1_229078");
  const source=all.find(x=>x.skip===1&&x.dir===1&&x.language.tokens.length===2);
  assert.ok(found&&all.indexOf(found)<100);
  assert.deepEqual([...found.positions],[229078,241449,253820,266191,278562,290933,303304]);
  assert.equal(found.label,"ורע חטאו");
  assert.equal(found.status,"CANDIDATE");
  assert.equal(source.kind,"source");
  assert.equal(source.quality.proximity,0);
  assert.ok(all.length>28329);
  const state=matrix(),term=ctx.st.raw;
  Object.assign(state,{term,termRaw:term,findings:[],geometry:{...ctx.box,cw:80},
    axis:{...ctx.axis,length:6,hitId:"12369_-1_278555",occurrence_id:`els:${state.verification.corpus_id}:${term}:12369:-1:278555`}});
  const sourceInfo=captureElsDiscoverySource(state,state);
  const groupSize=MAX_STRUCTURE_CANDIDATES;
  for(const groupIndex of [0,2,Math.floor(all.length/(2*groupSize)),Math.floor((all.length-1)/groupSize)]){
    const items=all.slice(groupSize*groupIndex,groupSize*(groupIndex+1));
    const run={source:sourceInfo,id:"blind-g"+groupIndex,startedAt:"2026-12-12T00:00:00Z",endedAt:"2026-12-12T00:00:20Z",
      data:{ok:true,origin:sourceInfo.origin,box:ctx.box,plan:vm.runInContext("plan",ctx),items,
        coverage:{...ctx.coverage,groupIndex,groupSize,retainedCandidates:items.length}}};
    const saved=buildSavedElsDiscovery(run);
    assert.ok(saved.ok,saved.reason);
    const {scan}=readSavedElsDiscovery(JSON.parse(JSON.stringify(saved.entity)));
    assert.deepEqual(scan.data.items.map(x=>[x.term,x.hitId,x.quality.score,x.language.splits]),
      items.map(x=>[x.term,x.hitId,x.quality.score,x.language.splits]));
  }
});

test("S2: blind reverse-axis crossings, alternative boundaries and unverified roots", async () => {
  const ctx=scanContext(await readFile(ENGINE,"utf8"),await readFile(CORPUS,"utf8"),"עלהבידי");
  const all=await blindScan(ctx,{skip:4287,start:60843,dir:-1,positions:Array.from({length:7},(_,i)=>60843-i*4287)},
    {S:4287,r0:0,r1:44,c0:785,c1:864});
  const index=all.findIndex(x=>x.term==="ובותגנב"&&x.hitId==="4286_-1_73698");
  assert.ok(index>=0&&index<20);
  assert.equal(all[index].label,"ובו תגנב");
  assert.equal(all[index].quality.axisAt,47982);
  assert.equal(all[index].quality.sourceAt,69412);
  assert.equal(all[index].language.tokens[1].root,"גנב");
  const alt=all.find(x=>x.term==="יפדהובהמ"&&x.hitId==="4286_-1_65127");
  assert.ok(alt.language.splits&(1<<5));
  assert.ok(alt.language.splits&(1<<4));
  assert.equal(alt.language.segmentationVerified,false);
});

test("other axes and shuffled letters remain proposals even when a high-priority split occurs",async()=>{
  const [engine,corpus]=await Promise.all([readFile(ENGINE,"utf8"),readFile(CORPUS,"utf8")]);
  const ctx=scanContext(engine,corpus,"");
  for(const [S,start] of [[4545,248765],[10065,50890]]){
    const positions=Array.from({length:8},(_,i)=>start+i*S);
    const box={S,r0:Math.floor(start/S)-2,r1:Math.floor(start/S)+9,c0:start%S-8,c1:start%S+8};
    const axis={positions,skip:S,dir:1,start};
    ctx.st.raw=positions.map(p=>ctx.T[p]).join("");
    const live=await blindScan(ctx,axis,box);
    assert.ok(live.length>384);
    const control=[...corpus.trim()];
    let seed=23;
    const cells=[];
    for(let r=box.r0;r<=box.r1;r++)for(let c=box.c0;c<=box.c1;c++){
      if(!positions.includes(r*S+c))cells.push(r*S+c);
    }
    for(let i=cells.length-1;i>0;i--){
      seed=seed*16807%2147483647;
      const a=cells[i],b=cells[seed%(i+1)];
      [control[a],control[b]]=[control[b],control[a]];
    }
    ctx.T=control.join("");
    const shuffled=await blindScan(ctx,axis,box);
    assert.ok(shuffled.length>0);
    assert.ok(shuffled.every(x=>x.positions.map(p=>ctx.T[p]).join("")===x.term));
    assert.equal(vm.runInContext("replayCalls.length",ctx),0);
    ctx.T=corpus.trim();
  }
});

test("Clean discovery keeps the six recorded lists and 30 exact occurrences on the S2 reader", async () => {
  const engine=await readFile(ENGINE,"utf8"), corpus=await readFile(CORPUS,"utf8");
  // Digests of the ordered term@hitId lists saved before connecting the review UI.
  const cases=[
    [12369,278555,-1,6,"1eb0137fcbbb116ad30aff1469406b89ec9b442f37bebf1d5c897a31b37c6493"],
    [4287,60843,-1,7,"da5a2a60fc271e6a9402f37a168a7e6996ec2653ae3fcecc86b88166c3f3fedc"],
    [4545,248765,1,8,"7fe7f23de819f201ecf1f94411504d46ff4dd0a4a34e16b8453dc7e68cfe7e09"],
    [583,239480,-1,9,"da450c92c3bffc41a1bed85b304b693b0406ed843b9b459c1614d0dfbe9e6641"],
    [1820,15170,1,12,"dfcaf03d716203e5f77e31f39f82afb19ab37ee3588059f2e38b0cf27a3f5af4"],
    [10101,81020,1,7,"db3c09c6f375eff6b1e07bdf5c61fbca2ecb9375521e79a81da2f350d9bcf017"],
  ];
  for (const [S,start,dir,length,expected] of cases) {
    const positions=Array.from({length},(_,i)=>start+i*S*dir);
    const ctx=scanContext(engine,corpus,positions.map(i=>corpus[i]).join(""));
    ctx.axis={positions,skip:S,start,dir};
    ctx.box={S,r0:S===4287||S===12369?0:Math.max(0,Math.floor(Math.min(...positions)/S)-12),
      r1:S===4287?44:Math.min(Math.floor((corpus.length-1)/S),Math.floor(Math.max(...positions)/S)+12),
      c0:Math.max(0,start%S-40),c1:Math.min(S-1,start%S+39)};
    ctx.checkpoint=null;
    let scan;
    do {
      scan=await vm.runInContext("scanMatrixLanguage(axis,box,dynamicLexicon,()=>false,()=>{},{...plan,clean:true},checkpoint,()=>false)",ctx);
      if(scan.checkpoint)assert.ok(scan.checkpoint.cursor>(ctx.checkpoint?.cursor||0));
      ctx.checkpoint=scan.checkpoint;
    } while(ctx.checkpoint);
    assert.equal(scan.coverage.complete,true);
    assert.equal(scan.items.length,5);
    assert.equal(scan.additionalItems.length,0);
    for (const hit of scan.items) {
      assert.equal(hit.positions.map(i=>corpus[i]).join(""),hit.term);
      assert.ok(Math.abs(hit.skip-S)<=1 || (hit.skip===1 && hit.topic));
    }
    const ids=scan.items.map(x=>x.term+"@"+x.hitId);
    assert.equal(createHash("sha256").update(JSON.stringify(ids)).digest("hex"),expected,String(S));
  }
});

import {elsReadingChoices,elsReadingLinks} from "../src/lib/research/elsJointDiscovery.js";
test("337 preview keeps exact nested occurrences and the original ranking across the compact tail",async()=>{
  const engine=await readFile(ENGINE,"utf8"), corpus=await readFile(CORPUS,"utf8");
  const ctx=scanContext(engine,corpus,"אהרן");
  ctx.verses=(await readFile(new URL("../tools/els/data/tk-vtext.txt",import.meta.url),"utf8")).split("\n");
  vm.runInContext("const ensureVerseText=async()=>verses,refStr=i=>String(i+1);"+functionSource(engine,"matrixReadingOptions"),ctx);
  const make=(term,start,step,label=term)=>({term,label,start,skip:Math.abs(step),dir:Math.sign(step),
    hitId:Math.abs(step)+"_"+Math.sign(step)+"_"+start,positions:Array.from(term,(_,i)=>start+i*step),language:{splits:0}});
  const short=make("אברהמ",281233,88,"אברהם"),long=make("בנאברהמ",281057,88,"בן אברהם");
  for(const item of [short,long])assert.equal(item.positions.map(i=>corpus[i]).join(""),item.term);
  const wrong=make("אברהמ",281233,-88),unrelated=make("אברהמ",281234,88);
  const ambiguous=make("משמימ",0,2,"משם ים");
  const items=[short,wrong,unrelated,ambiguous];
  ctx.front=items;ctx.tail=[long];
  const initial=JSON.stringify(items);
  const project=(tail,pool)=>vm.runInContext("matrixReadingOptions(front,"+tail+","+pool+",dynamicLexicon,()=>false)",ctx);
  const options=await project("tail","null");
  const links=elsReadingLinks({readingOptions:options,items,additionalItems:[{packed:JSON.stringify(long)}]},v=>v);
  assert.equal(links.phrases.size,1);
  assert.equal(links.byKey.size,2);
  assert.equal(links.byKey.get("אברהמ:88_1_281233")[0].item.start,281057);
  assert.equal(links.byKey.get("בנאברהמ:88_1_281057")[0].item,short);
  assert.ok(elsReadingChoices(ambiguous,options).some(([label])=>label==="משמים"));
  assert.equal(elsReadingLinks({readingOptions:options,items,additionalItems:[unrelated]},v=>v).phrases.size,0);
  const hidden=await project("[]","tail");
  assert.equal(hidden.hidden.length,1);
  assert.equal(elsReadingLinks({readingOptions:hidden,items},v=>v).phrases.size,1);
  assert.equal(JSON.stringify(items),initial);
  assert.equal(await vm.runInContext("matrixReadingOptions(front,tail,null,dynamicLexicon,()=>true)",ctx),null);
});

import {compareElsPhraseFront} from "../src/lib/research/elsJointDiscovery.js";
test("337 experimental comparison is reversible and guards long phrases, geometry and stable results",()=>{
  const rows=Array.from({length:100},(_,i)=>({term:i===11?"אבגדהוז":"אבגדה",key:i,kind:"els",distance:i===10?0:2,
    engine:{item:{quality:{score:130-i},language:{tokens:[{letters:"אב"},{letters:"גדה"}]}},
      data:{plan:{clean:false},readingOptions:{forms:i===15||i===99?{"אבגדה":{cuts:[[0,"ref"]]}}:{}}}}}));
  const before=JSON.stringify(rows);
  const projected=compareElsPhraseFront(rows);
  assert.equal(projected[9],rows[15]);
  for(const i of [10,11,99])assert.equal(projected[i],rows[i]);
  assert.deepEqual(new Set(projected.slice(0,96)),new Set(rows.slice(0,96)));
  assert.equal(JSON.stringify(rows),before);
  for(const row of rows)row.engine.data.plan.clean=true;
  assert.deepEqual(compareElsPhraseFront(rows),rows);
});
