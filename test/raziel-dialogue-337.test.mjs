import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createInitialRazielSessionState, razielSessionReducer } from "../src/lib/research/razielSession2029.js";
import {
  createRazielNavigationTurnSucceededAction,
  createRazielTurnSucceededAction,
  normalizeRazielResponse,
  prepareRazielSessionSubmission,
} from "../src/lib/research/razielSessionRequest2029.js";
import { runAiAnalyze } from "./helpers/ai-analyze-handler.mjs";

const { dialogues } = JSON.parse(readFileSync(new URL("./fixtures/raziel-dialogues-v1.json", import.meta.url), "utf8"));
const REFUSALS = new Set(["conversation_resolution_guard", "method_routing_guard"]);

let turnNumber = 0;
// One conversation exactly as the session provider runs it, without a network.
export async function playDialogue(dialogue, { answer = null } = {}) {
  let state = createInitialRazielSessionState();
  const played = [];
  for (const turn of dialogue.turns) {
    const prepared = prepareRazielSessionSubmission({
      question: turn.ask,
      state,
      researchContext: turn.room ? { surface: turn.room.type, subject: turn.room } : null,
      startedAt: "2027-01-02T00:00:00.000Z",
      createTurnId: () => `t${turnNumber += 1}`,
    });
    assert.ok(prepared, turn.ask);
    state = razielSessionReducer(state, { type: "turn_preparing", turn: prepared.turn, contextSnapshot: prepared.contextSnapshot });
    state = razielSessionReducer(state, { type: "turn_started", turn: prepared.turn, contextSnapshot: prepared.contextSnapshot });
    if (prepared.navigation) {
      state = razielSessionReducer(state, createRazielNavigationTurnSucceededAction({ state, navigation: prepared.navigation, completedAt: "x" }));
      played.push({ turn, prepared });
      continue;
    }
    const request = prepared.request;
    const server = await runAiAnalyze({
      answer: answer || { enabled: true, mode: "no_match" }, allowed: true,
      body: {
        subject: request.subject, facts: request.facts, context: request.context, again: request.again,
        intelligence_level: request.intelligenceLevel, surface_semantic: request.surfaceSemantic,
        conversation_resolution: request.conversationResolution, research_contract: request.researchContract,
      },
    });
    const response = normalizeRazielResponse(server.result.raziel ? { ...server.result, ...server.result.raziel } : server.result, request.intelligenceLevel, request)
      || { answer: "—", intelligenceLevel: "deterministic", sourceNames: [] };
    state = razielSessionReducer(state, createRazielTurnSucceededAction({ state, response, provenance: null, completedAt: "x" }));
    played.push({ turn, prepared, server });
  }
  return played;
}

for (const dialogue of dialogues) {
  test(`dialogue: ${dialogue.id}`, async () => {
    const played = await playDialogue(dialogue);
    const problems = [];
    played.forEach(({ turn, prepared, server }, index) => {
      const at = `${index + 1}. «${turn.ask}»`;
      if (turn.navigate) {
        if (prepared.navigation?.href !== turn.navigate) problems.push(`${at}: expected to open ${turn.navigate}, got ${prepared.navigation?.href || prepared.navigation?.reason || "the model path"}`);
        return;
      }
      if (turn.clarify) {
        if (!prepared.navigation || server) problems.push(`${at}: expected one question back without a server call`);
        return;
      }
      if (!server) { problems.push(`${at}: not sent (${prepared.navigation?.message || "?"})`); return; }
      const subjects = (prepared.turn.identityResolution?.identities || []).map((item) => String(item.value ?? item.label));
      if (turn.subjects.length && JSON.stringify(subjects) !== JSON.stringify(turn.subjects)
        && !turn.subjects.every((subject) => prepared.request.subject.includes(subject))) {
        problems.push(`${at}: subject ${JSON.stringify(subjects)} instead of ${JSON.stringify(turn.subjects)} (sent «${prepared.request.subject}»)`);
      }
      if (!turn.subjects.length && /\(על /u.test(prepared.request.subject)) problems.push(`${at}: an unrelated subject was attached: ${prepared.request.subject}`);
      if (turn.sent && prepared.request.subject !== turn.sent) problems.push(`${at}: sent «${prepared.request.subject}» instead of «${turn.sent}»`);
      if (REFUSALS.has(server.result.engine)) problems.push(`${at}: the server refused (${server.result.engine})`);
    });
    assert.deepEqual(problems, []);
  });
}

// ── Server candidate (branch only; the live server is unchanged until a release is approved) ──
const ask = (subject, options = {}) => runAiAnalyze({
  allowed: true, ...options, body: { subject, research_contract: "public-number-research-run-v1", ...(options.body || {}) },
});
const engineAnswer = (intent, subject, extra = {}) => ({
  enabled: true, mode: "deterministic", availability: "available", intent, subject, needs_synthesis: false,
  answer: `${subject} = 1 (גימטריה רגילה — עובדה מאומתת במנוע).`, facts: [], capability_class: "gematria_expression",
  minimum_intelligence: "L0_DETERMINISTIC", trace: {}, ...extra,
});

test("server: a direct engine answer only for a sentence that was understood", async () => {
  for (const [question, subject] of [["כמה זה משיח", "משיח"], ["מה הגימטריה של אברהם אבינו?", "אברהם אבינו"]]) {
    const run = await ask(question, { answer: engineAnswer("gematria", subject) });
    assert.equal(run.result.engine, "deterministic", question);
    assert.equal(run.models.length, 0);
  }
  for (const [question, subject] of [
    ["כמה זה משיח ומה הקשר לנחש", "משיח ומה הקשר לנחש"],
    ["אפשר להסביר לי את השיטה של גימטריה?", "אפשר להסביר לי השיטה"],
    ["איך מחשבים גימטריה?", "מחשבים"],
  ]) {
    const run = await ask(question, { answer: engineAnswer("gematria", subject) });
    assert.notEqual(run.result.engine, "deterministic", question);
    assert.doesNotMatch(String(run.result.raziel?.answer), /עובדה מאומתת במנוע/, question);
    assert.equal(run.models.length, 1, question);
  }
});

test("server: «ספר לי על…» is not refused as a source search", async () => {
  const clarify = { enabled: true, mode: "needs_clarification", intent: "tanakh_source", needs_synthesis: false, reason: "חיפוש מקור נתמך כרגע למילה בודדת בלבד" };
  const story = await ask("ספר לי על אברהם אבינו", { answer: clarify });
  assert.equal(story.models.length, 1);
  const search = await ask("איפה מופיע אברהם אבינו בתנ״ך?", { answer: clarify });
  assert.equal(search.models.length, 0);
});

test("server: evidence is fetched for the named subject, and a gap is stated", async () => {
  const run = await ask("ספר לי על אברהם אבינו", { answer: { enabled: true, mode: "no_match" } });
  const context = run.calls.find((call) => call.name === "metatron_context");
  assert.deepEqual(context.payload.p_request.entities.map((entity) => entity.value), ["אברהם אבינו"]);
  assert.match(run.models[0].user, /לא נמצא באתר חומר שעונה על השאלה/);
  const open = await ask("איך מתחילים ללמוד את זה מההתחלה בעצם", { answer: { enabled: true, mode: "no_match" } });
  assert.deepEqual(open.calls.find((call) => call.name === "metatron_context").payload.p_request.entities, []);
});

test("server: facts sent by the browser are not labelled as verified by the server", async () => {
  const run = await ask("מה המשמעות של הדף?", { answer: { enabled: true, mode: "no_match" }, body: { facts: ["רגיל: 358"] } });
  assert.match(run.models[0].user, /לא נבדקו מחדש בשרת/);
  assert.doesNotMatch(run.models[0].user, /עובדות מאומתות מהמנוע|לא נמצא באתר חומר/);
});

test("server: a question about a subject is not answered by the calculation prompt", async () => {
  for (const question of ["מה זה גימטריה?", "איך מחשבים גימטריה?"]) {
    const run = await ask(question, { answer: { enabled: true, mode: "no_match" } });
    assert.doesNotMatch(String(run.result.raziel?.answer), /כדי לחשב בלי לנחש/, question);
  }
});

test("deepening a follow-up asks the same question again, not the label shown for it", () => {
  let state = createInitialRazielSessionState();
  const turn = (question, options = {}) => {
    const prepared = prepareRazielSessionSubmission({ question, state, startedAt: "x", createTurnId: () => `d${turnNumber += 1}`, ...options });
    state = razielSessionReducer(state, { type: "turn_preparing", turn: prepared.turn, contextSnapshot: prepared.contextSnapshot });
    state = razielSessionReducer(state, { type: "turn_started", turn: prepared.turn, contextSnapshot: prepared.contextSnapshot });
    state = razielSessionReducer(state, createRazielTurnSucceededAction({
      state, response: { answer: "תשובה", intelligenceLevel: "fast", sourceNames: [] }, provenance: null, completedAt: "x",
    }));
    return prepared;
  };
  turn("מה זה 358?");
  const follow = turn("מה המשמעות שלו?");
  assert.equal(follow.turn.question, "מה המשמעות שלו? · 358");
  const deeper = turn(follow.turn.question, { again: true, continuationTurnId: follow.turn.id, intelligenceLevel: "deep" });
  assert.equal(deeper.request.subject, "מה המשמעות של 358?");
});

// The server answers a request it cannot tie to a subject with this line instead of an answer.
const ENVELOPE_REJECTED = /לא הצלחתי לשייך בבטחה/;
const blind = ["v1", "v2"].flatMap((v) => JSON.parse(readFileSync(new URL(`./fixtures/raziel-blind-followups-${v}.json`, import.meta.url), "utf8")).dialogues
  .map((d) => ({ id: `blind-${v}/${d.id}`, turns: d.turns.map(([ask]) => ({ ask })) })));
const typedFollowUps = ["מה זה 358", "בדוק את ירושלים", "מה הקשר בין משיח לנחש", "ברכת כהנים"].flatMap((first) =>
  ["בדוק לעומק", "תבדוק לעומק", "תעמיק", "אפשר להעמיק?", "תרחיב", "תחקור את זה"].map((next) => ({ id: `typed/${first}/${next}`, turns: [{ ask: first }, { ask: next }] })));

test("no request the browser builds is refused by the server as unverified", async () => {
  const refused = [];
  for (const dialogue of [...dialogues, ...blind, ...typedFollowUps]) {
    for (const { turn, prepared, server } of await playDialogue(dialogue)) {
      if (server && ENVELOPE_REJECTED.test(String(server.result.raziel?.answer))) refused.push(`${dialogue.id}: «${turn.ask}» → «${prepared.request.subject}»`);
    }
  }
  assert.deepEqual(refused, []);
});

test("a typed request for depth asks for the deep level, like the button", () => {
  const level = (question) => prepareRazielSessionSubmission({ question, state: createInitialRazielSessionState(), startedAt: "x", createTurnId: () => "l1" })?.request?.intelligenceLevel;
  for (const ask of ["בדוק לעומק את 358", "תבדוק את 358 לעומק", "תעמיק במשיח", "אפשר להעמיק ב־358?", "נתח לעומק את ברכת כהנים", "העמק בגימטריה של נחש"]) assert.equal(level(ask), "deep", ask);
  for (const ask of ["מה זה 358", "תרחיב על משיח", "מה עומק הים?", "אל תעמיק, רק תגיד מה זה 358", "בלי להעמיק, מה זה 26", "מה כתוב על העמק"]) assert.notEqual(level(ask), "deep", ask);
});

test("the preview asks the live server unless the candidate was chosen for this tab", async () => {
  const { razielPreviewServerName } = await import("../src/lib/research/razielPreviewServer.js");
  const store = new Map(), tab = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  const at = (search) => razielPreviewServerName({ search }, tab);
  assert.equal(at(""), "ai-analyze");
  assert.equal(at("?server=candidate"), "model-compare-337");
  assert.equal(at(""), "model-compare-337", "kept while moving inside the tab");
  assert.equal(at("?server=live"), "ai-analyze");
  assert.equal(razielPreviewServerName({ search: "?server=candidate" }, undefined), "ai-analyze", "no storage → live");
  assert.match(readFileSync(new URL("../src/lib/supabaseApi2029.js", import.meta.url), "utf8"), /VITE_RAZIEL_ENTRY_PREVIEW === 'true'\) server = \(await import\('\.\/research\/razielPreviewServer\.js'\)\)/);
});

// The preview's one-press quality run: the fixed questions, candidate first, through the panel's own submit.
const { runRazielQualityRun, QUALITY_CONVERSATIONS, QUALITY_CAP_AGOROT, QUALITY_CEILING_AGOROT } = await import("../src/lib/research/razielPreviewQualityRun2029.js");

const fakeSession = (answer) => {
  const sent = [], renamed = [];
  let server = "live", resets = 0;
  const session = {
    thread: [],
    resetTemporarySession() { resets += 1; session.thread = []; return true; },
    async submit({ question }) {
      sent.push({ server, question });
      const out = answer(server, question);
      if (out.ok && out.response) session.thread = [...session.thread, { role: "raziel", text: `תשובה: ${question}`, grounding: "sourced" }];
      return out;
    },
    async saveCurrentSession() { return { ok: true, session: { id: `s${resets}`, ref: `r${resets}` } }; },
    async renameSavedSession(id, title) { renamed.push(title); return { ok: true }; },
  };
  return { sessionRef: { current: session }, selectServer: (id) => { server = id; }, sent, renamed, current: () => server, pause: async () => {} };
};
const level = (question) => (/לעומק|תעמיק/u.test(question) ? "deep" : "fast");
// Opening a number page and asking about a ninth finding that does not exist are answered without a model.
const local = (question) => question.includes("דף המספר") || question.includes("התשיעי");
const good = (server, question) => (local(question) ? { ok: true, navigation: {} } : { ok: true, response: { intelligenceLevel: level(question) }, provenance: { traceId: `t-${server}` } });

test("the quality run asks the candidate and then the live server, keeps every conversation and stays under the cap", async () => {
  const fake = fakeSession(good);
  const out = await runRazielQualityRun(fake);
  const questions = QUALITY_CONVERSATIONS.flat();
  assert.deepEqual(fake.sent.map((item) => item.server), [...questions.map(() => "candidate"), ...questions.map(() => "live")]);
  assert.equal(out.stopped, null);
  assert.deepEqual(out.capped, []);
  assert.equal(out.saved.filter((item) => item.ok).length, QUALITY_CONVERSATIONS.length * 2);
  assert.equal(fake.renamed[0], "בדיקת איכות · שרת המועמד · שיחה 1");
  assert.equal(fake.current(), "live", "the tab returns to the live server");
  const worst = questions.filter((question) => !local(question)).reduce((sum, question) => sum + QUALITY_CEILING_AGOROT[level(question)], 0);
  assert.ok(worst <= QUALITY_CAP_AGOROT, `the planned questions fit the cap even at the highest measured cost (${worst})`);
});

test("a closed candidate slot stops the quality run before the live server", async () => {
  const fake = fakeSession((server) => (server === "candidate" ? { ok: false, error: "unavailable" } : { ok: true, response: { intelligenceLevel: "fast" } }));
  const out = await runRazielQualityRun(fake);
  assert.equal(out.stopped, "candidate_unavailable");
  assert.equal(fake.sent.length, 1);
  assert.deepEqual(out.saved, []);
});

test("dearer answers than planned stop the remaining questions of that server at the cap", async () => {
  const fake = fakeSession(() => ({ ok: true, response: { intelligenceLevel: "deep" } }));
  const out = await runRazielQualityRun(fake);
  const perServer = Math.floor(QUALITY_CAP_AGOROT / QUALITY_CEILING_AGOROT.deep);
  assert.equal(fake.sent.filter((item) => item.server === "candidate").length, perServer);
  assert.equal(fake.sent.filter((item) => item.server === "live").length, perServer);
  assert.deepEqual(out.capped, ["candidate", "live"]);
});

const { resolveRazielFindingReference } = await import("../src/lib/research/razielFindingReference2029.js");
test("a ninth finding that does not exist is asked about, not sent to the model", () => {
  const thread = [{ role: "raziel", text: "א\n• שומרים", evidenceSummary: { calculations: [{ expression: "שומרים", value: 596 }, { expression: "ירושלים", value: 586 }], findings: [] } }];
  for (const question of ["תרחיב על הממצא התשיעי", "תרחיב על הממצא השישי", "תעמיק בנקודה השביעית"]) {
    assert.equal(resolveRazielFindingReference(question, thread)?.type, "finding_clarify", question);
  }
});
