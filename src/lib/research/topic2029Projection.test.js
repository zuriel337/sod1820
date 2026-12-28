import test from "node:test";
import assert from "node:assert/strict";
import { topicConvergenceToUniversalFinding } from "./topicConvergence.js";
import { buildTopic2029Projection } from "./topic2029Projection.js";

function fixture(findings, overrides = {}) {
  const card = {
    id: "card-demo", node_id: "node-demo", title: "התכנסות מאגר (99 ביטויים)",
    slug: "note", numbers: [117], status: "approved", meter_score: 97,
    created_by: "מנוע · gap-fill", findings, ...overrides,
  };
  return topicConvergenceToUniversalFinding({ card });
}

test("explicit pool keeps source, evidence and ratings but makes no current count claim", () => {
  const finding = fixture({ auto: true, hint: "99 ביטויים", caveat: "נדרש בירור" });
  const original = structuredClone(finding);
  const p = buildTopic2029Projection(finding);
  assert.deepEqual(finding, original);
  assert.equal(p.id, finding.id);
  assert.equal(p.entityRef, "node:node-demo");
  assert.equal(p.sourceRef, "topic_cards:card-demo");
  assert.equal(p.canonicalPath, "/topic/note");
  assert.equal(p.title, finding.subject.label);
  assert.equal(p.hints[0].text, "99 ביטויים");
  assert.equal(p.caveats[0].text, "נדרש בירור");
  assert.equal(p.meterScore, 97);
  assert.equal(p.publicLabel, "מקבץ מספרי");
  assert.doesNotMatch(p.displayTitle + p.description, /99/);
  assert.deepEqual(p.numberCollection, { basis: "explicit-auto", value: 117, quotedPhraseCount: 0 });
  assert.equal(p.verificationState, null);
  assert.equal(p.governanceStatus, null);
});

for (const source of ["מנוע · זהב אחר", "מנוע · זהב לא-מחובר"]) {
  test("source and importer agree, literal quotes survive " + source, () => {
    const phrases = ["כתיב א׳", "כתיב א", "כתיב א"];
    const p = buildTopic2029Projection(fixture({ source, phrases }, { created_by: source, title: "117 — מילים" }));
    assert.equal(p.numberCollection.basis, "import-attribution");
    assert.equal(p.numberCollection.quotedPhraseCount, 3);
    assert.equal(p.displayTitle, "מילים");
    assert.deepEqual(p.phrases.map(x => x.text), phrases);
    assert.deepEqual(p.attribution, [source]);
    assert.equal(p.verificationState, null);
  });
}

for (const [reason, findings, changes] of [
  ["curated", {auto:true, curated:true}],
  ["old import updated", {auto:false, source:"מנוע · זהב אחר"}, {created_by:"מנוע · זהב אחר"}],
  ["writer", {auto:true, writer_convergence:true}],
  ["draft", {auto:true, _research_draft:true}],
  ["withheld", {auto:true, _do_not_publish:true}],
  ["unknown origin", {auto:true}, {created_by:"מחבר"}],
  ["attribution alone", {source:"מנוע · זהב אחר", phrases:["מילה"]}],
  ["creator alone", {phrases:["מילה"]}, {created_by:"מנוע · זהב אחר"}],
  ["name and score alone", {}, {slug:"gapfill-117", meter_score:100}],
  ["authored layer", {auto:true, bullets:["בירור"]}],
  ["unknown layer", {auto:true, extended:{}}],
  ["different highlight", {auto:true}, {highlight_numbers:[4]}],
  ["ambiguous number", {auto:true}, {numbers:[117,9]}],
  ["no anchor", {auto:true}, {numbers:[]}],
  ["unapproved", {auto:true}, {status:"draft"}],
]) {
  test("preserve existing projection for " + reason, () => {
    const p = buildTopic2029Projection(fixture(findings, changes));
    assert.equal(p.numberCollection, undefined);
    assert.equal(p.displayTitle, p.title);
    assert.equal(p.withheld, reason === "withheld");
    assert.equal(p.publicConnections.length, 0);
  });
}
