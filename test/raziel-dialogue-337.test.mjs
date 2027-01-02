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
