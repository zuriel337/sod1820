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
