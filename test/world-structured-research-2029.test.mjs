import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { projectStructuredFindingEvidence } from "../src/lib/research/structuredFindingEvidence.js";
import { readStructuredVerse, verseExcerptWitness } from "../src/lib/research/structuredFindingReaders.js";
import { projectSpatialFindingEvidence, readPublicSpatialOperationFindings } from "../src/lib/research/spatialFindingEvidence.js";
import { fetchWorldPublicFindingById } from "../src/lib/research/worldPublicFindingReader.js";

const publicRow = { privacy_scope: "public", status: "approved", engine_verified: true };
const sourceHref = "/world?source=public";
const operand = (phrase, value) => ({ phrase, value, method: "רגיל", ok: true, status: "verified" });

test("the public detail reader adds structured evidence only for an admitted exact source", async () => {
  const dom = new JSDOM("");
  const priorDocument = globalThis.document;
  globalThis.document = dom.window.document;
  const findingId = "00000000-0000-4000-8000-000000000001";
  const post = {
    id: 6011, slug: "sample-source", source: "source_document", title: "מקור",
    home_hidden: false, tags: [], date: "2026-10-23T10:00:00Z",
  };
  const row = {
    ...publicRow, id: findingId, kind: "observation", source: "post", value: 441, statement: "ממצא ציבורי",
    created_at: post.date, engine_detail: { compound: {
      kind: "number-product-equals-phrase", raw: "21×21=אמת", a: 21, b: 21, computedTotal: 441,
      status: "ENGINE_VERIFIED_COMPOSITE", operand: operand("אמת", 441),
    } },
  };
  const unit = '<section id="unit-source" data-sod-unit="unit-source">21×21=אמת</section>';
  try {
    for (const [locator, markup, exact] of [["#unit-source", unit, true],
      ["#unit-source", unit + unit, false], ["", unit, false]]) {
      const reads = [];
      const client = { from(table) {
        reads.push(table);
        const query = { select: () => query, eq: () => query, in: () => query, maybeSingle: async () => ({
          data: table === "research_objects" ? { ...row, source_ref: `posts:6011${locator}` }
            : { ...post, content: `<div data-sod-update-stack data-reading-timeline>${markup}</div>` },
        }) };
        return query;
      } };
      const result = await fetchWorldPublicFindingById(findingId, { publicClient: () => client });
      assert.deepEqual(reads, ["research_objects", "posts"]);
      assert.equal(result.structuredEvidence?.verified, exact ? true : undefined);
      assert.equal(result.structuredSourceHref, exact ? "/post/sample-source?unit=unit-source#unit-source" : undefined);
    }
  } finally {
    globalThis.document = priorDocument;
    dom.window.close();
  }
});

test("compound projection retains order, exact source wording and repeated operands", () => {
  const raw = "עין+עין+ציצת=130+130+590=850";
  const row = { ...publicRow, value: 850, engine_detail: { compound: {
    kind: "phrase-sum-chain", raw, origRaw: "וגם " + raw, result: 850, sum: 850, status: "ENGINE_VERIFIED_COMPOSITE",
    operands: [operand("עין", 130), operand("עין", 130), operand("ציצת", 590)],
  } } };
  const evidence = projectStructuredFindingEvidence(row, { sourceHref });
  assert.equal(evidence.result, 850);
  assert.equal(evidence.originalFormula, "וגם " + raw);
  assert.deepEqual(evidence.steps.map((step) => step.expression), ["עין", "עין", "ציצת"]);
  assert.equal(evidence.verified, true);
  assert.deepEqual(projectStructuredFindingEvidence({ ...row, contributor: "שמעון חיימוב" }, { sourceHref }), evidence);
  assert.equal(projectStructuredFindingEvidence({ ...row, value: 851 }, { sourceHref }).verified, false);
  assert.equal(projectStructuredFindingEvidence({ ...row, privacy_scope: "private" }, { sourceHref }), null);
  assert.equal(projectStructuredFindingEvidence(row), null);
});

test("number multiplication retains source literals without adding a gematria method to them", () => {
  const evidence = projectStructuredFindingEvidence({ ...publicRow, value: null, engine_detail: { compound: {
    kind: "number-product-equals-phrase", raw: "21×21 =אמת", a: 21, b: 21, computedTotal: 441,
    status: "ENGINE_VERIFIED_COMPOSITE", operand: operand("אמת", 441),
  } } }, { sourceHref });
  assert.equal(evidence.result, 441);
  assert.deepEqual(evidence.steps.map((step) => [step.value, step.method]), [[21, null], [21, null], [441, "רגיל"]]);
});

test("letter evidence depends on structured terms and carries ordered text, separately from numeric equality", () => {
  const terms = ["ישועת", "ישעות"];
  const row = { ...publicRow, kind: "relation", statement: terms.join(" ↔ "), terms, relates: terms, value: 786,
    engine_detail: Object.fromEntries(terms.map((term) => [term, { רגיל: 786 }])) };
  assert.equal(projectStructuredFindingEvidence(row, { sourceHref }).kind, "anagram");
  assert.equal(projectStructuredFindingEvidence({ ...row, terms: [terms[0], terms[0]] }, { sourceHref }), null);
  assert.equal(projectStructuredFindingEvidence({ ...row, status: "candidate" }, { sourceHref }), null);
  const palindrome = projectStructuredFindingEvidence({ ...publicRow, statement: "משושם הוא פלינדרום",
    terms: ["משושם"], value: 686, engine_detail: { משושם: { רגיל: 686 } } }, { sourceHref });
  assert.deepEqual([palindrome.kind, palindrome.expression, palindrome.forward], ["palindrome", "משושם", "משושמ"]);
});

test("verse identity survives display witness word joins, without substituting the full verse", () => {
  const verse = verseExcerptWitness({ ref: "שופטים 5:21", text: "נחל קישון גרפםנחל קדומים נחל קישוןתדרכי נפשי עז" }, "נחל קדומים נחל קישון");
  assert.equal(verse.verseIdentity, "verse:shoftim:5:21");
  assert.deepEqual([verse.start, verse.end, verse.excerpt], [12, 29, "נחל קדומים נחל קישון"]);
  assert.equal(verseExcerptWitness({ ref: "שופטים 5:21", text: "נחל נחל" }, "נחל"), null);
});

test("1208 keeps the recorded spelling in its evidence and looks up the canonical verse", async () => {
  const expression = "מי יעלה בהר י_הוה ומי יקום במקום קדשו";
  const row = {
    ...publicRow, kind: "fact", value: 1208, terms: [expression],
    statement: "הפסוק «מי יעלה בהר י-הוה ומי יקום במקום קדשו» = 1208 בגימטריה",
    engine_detail: { [expression]: { רגיל: 1208 } },
  };
  const options = { sourceHref, sourceText: `הפסוק ${expression}` };
  const evidence = projectStructuredFindingEvidence(row, options);
  assert.deepEqual(evidence, { kind: "scripture", expression, value: 1208 });
  assert.equal(projectStructuredFindingEvidence(row, { ...options, sourceText: row.statement }), null);
  assert.equal(projectStructuredFindingEvidence({ ...row, statement: "גימטריה" }, options), null);

  const verse = await readStructuredVerse(evidence.expression, {
    readOccurrences: async (query) => {
      assert.equal(query, "מייעלהבהריהוהומייקוםבמקוםקדשו");
      return { count: 1, items: [{ ref: "תהלים 24:3", text: "מי יעלה בהר יהוה ומי יקום במקום קדשו" }] };
    },
    client: {
      from(table) {
        assert.equal(table, "tanach_verses");
        const filters = {};
        return {
          select(column) { assert.equal(column, "ragil"); return this; },
          eq(column, value) { filters[column] = value; return this; },
          async maybeSingle() {
            assert.deepEqual(filters, { book_idx: 26, chapter: 24, verse: 3 });
            return { data: { ragil: 1208 } };
          },
        };
      },
    },
  });
  assert.equal(verse.verseIdentity, "verse:tehilim:24:3");
  assert.equal(verse.wholeValue, 1208);
  assert.equal(evidence.expression, expression);
});

test("scripture lookup keeps the 760 hyphen rule and requires a unique match", async () => {
  const client = { from: () => assert.fail("A non-unique lookup must not read a verse value") };
  for (const [expression, expected] of [
    ["כי גדול י-ה-ו-ה ומהלל מאד נורא הוא על כל אלהים", "כיגדוליהוהומהללמאדנוראהואעלכלאלהים"],
    ["_מי יעלה", "_מי יעלה"],
    ["מי__יעלה", "מי__יעלה"],
  ]) {
    assert.equal(await readStructuredVerse(expression, {
      client,
      readOccurrences: async (query) => {
        assert.equal(query, expected);
        return { count: 2 };
      },
    }), null);
  }
});

test("spatial presentation distinguishes catalog, supported paths and unknown independence", () => {
  const row = { type: "spatial_model", is_active: true, metadata: { slug: "model",
    spatial: { operations: [
      { expression: "612 × 5", result: 3060, verification_status: "CONFIRMED — 2 שורות עצמאיות" },
      { expression: "510 × 6", result: 3060, verification_status: "UNKNOWN" },
      { expression: "765 × 4", result: 3060 },
    ] }, independentPaths: 3 } };
  const model = projectSpatialFindingEvidence(row);
  assert.deepEqual([model.catalogCount, model.backedCount, model.pendingCount, model.independentSources], [3, 1, 1, null]);
  assert.equal(projectSpatialFindingEvidence({ ...row, metadata: { ...row.metadata, space: "private" } }), null);
});

test("face multiplication follows the full operation and its recorded regroupings", async () => {
  const id = (i) => `12345678-1234-4234-8234-${String(i).padStart(12, "0")}`;
  const spatial = {
    structuralProperties: [{ key: "faces", value: 6 }],
    assignments: [{ target: "each_face", repetitionsPerPart: 10, expression: "טוב", value: 17 }],
    operations: [{ operationKey: "multiply", expression: "6 × 10 × 17", result: 1020 }],
  };
  const project = (data) => projectSpatialFindingEvidence({ type: "spatial_model", is_active: true, metadata: {
    slug: "face-model", spatial: data,
    research_refs: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ role: "mathematical_relation", research_object_id: id(n) })),
  } });
  const model = project(spatial);
  assert.equal(model.operations[0].status, "unclassified");
  assert.deepEqual(model.operations[0].faceProduct.steps.map((step) => step.result), [1020, 1020, 102]);
  assert.equal(project({ ...spatial, assignments: [] }).operations[0].faceProduct, null);

  const record = (n, formula, value, compound = {}) => ({
    ...publicRow, id: id(n), statement: formula, value,
    engine_detail: { compound: { kind: "general-chain", raw: formula, status: "ENGINE_VERIFIED_COMPOSITE", result: value, ...compound } },
  });
  const records = [
    record(1, "6 × 10 × 17 = 1020", 1020),
    record(2, "60 × טוב(17) = 1020", 1020, { kind: "quantity-product", quantity: 60, operand: operand("טוב", 17) }),
    record(3, "10 × 102 = 1020", 1020),
    record(4, "6 × 17 = 102", 102),
    record(5, "6 × 17 = 102", 102),
    record(6, "20 × 51 = 1020", 1020),
    record(7, "6 × 10 = 1020", 1020),
    record(8, "60 × 17 = 1020", 1020),
  ];
  const query = {
    select() { return this; },
    eq() { return this; },
    in(key, values) { if (key === "id") this.ids = values; return this; },
    limit() { return { data: records.filter((row) => this.ids.includes(row.id)) }; },
  };
  const lookedUp = [];
  const results = await readPublicSpatialOperationFindings(model, 0, {
    client: { from: () => query },
    readFinding: async (sourceId) => {
      lookedUp.push(sourceId);
      return { sourceId, canonicalFindingHref: `/world?finding=${sourceId}`, sourceHref: sourceId === id(5) ? null : "/source" };
    },
  });
  assert.deepEqual(lookedUp, [1, 2, 3, 4, 5].map(id));
  assert.deepEqual(results.map((row) => [row.id, row.intermediate]),
    [[id(1), false], [id(2), false], [id(3), false], [id(4), true]]);
});
