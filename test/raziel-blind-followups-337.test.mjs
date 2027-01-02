import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createInitialRazielSessionState, razielSessionReducer } from "../src/lib/research/razielSession2029.js";
import {
  createRazielNavigationTurnSucceededAction,
  createRazielTurnSucceededAction,
  prepareRazielSessionSubmission,
} from "../src/lib/research/razielSessionRequest2029.js";

// Conversations written by agents that had not seen the code. The floor guards against regression;
// the counts are a measurement, not a pass mark. A wrong subject is worse than none.
function measure(file) {
  const { dialogues } = JSON.parse(readFileSync(new URL(`./fixtures/${file}`, import.meta.url), "utf8"));
  const tally = { ok: 0, missed: 0, wrong: 0 };
  let turnNumber = 0;
  for (const dialogue of dialogues) {
    let state = createInitialRazielSessionState();
    const named = [];
    for (const [ask, about] of dialogue.turns) {
      const prepared = prepareRazielSessionSubmission({ question: ask, state, startedAt: "x", createTurnId: () => `b${turnNumber += 1}` });
      state = razielSessionReducer(state, { type: "turn_preparing", turn: prepared.turn, contextSnapshot: prepared.contextSnapshot });
      state = razielSessionReducer(state, { type: "turn_started", turn: prepared.turn, contextSnapshot: prepared.contextSnapshot });
      state = razielSessionReducer(state, prepared.navigation
        ? createRazielNavigationTurnSucceededAction({ state, navigation: prepared.navigation, completedAt: "x" })
        : createRazielTurnSucceededAction({ state, response: { answer: "תשובה", intelligenceLevel: "fast", sourceNames: [] }, provenance: null, completedAt: "x" }));
      const carried = (prepared.turn.identityResolution?.identities || []).map((item) => String(item.value ?? item.label));
      const text = `${prepared.request?.subject || ""} ${carried.join(" ")}`;
      const needed = about.filter((subject) => !ask.includes(subject));
      const attached = named.filter((subject) => !ask.includes(subject) && !about.includes(subject) && text.includes(subject));
      if (prepared.navigation) tally[needed.length ? "missed" : "ok"] += 1;
      else if (attached.length) tally.wrong += 1;
      else tally[needed.some((subject) => !text.includes(subject)) ? "missed" : "ok"] += 1;
      for (const subject of about) if (!named.includes(subject)) named.push(subject);
    }
  }
  return tally;
}

for (const [file, floor, wrongCeiling] of [["raziel-blind-followups-v1.json", 50, 1], ["raziel-blind-followups-v2.json", 40, 0]]) {
  test(`blind conversations: ${file}`, (context) => {
    const tally = measure(file);
    context.diagnostic(JSON.stringify(tally));
    assert.ok(tally.ok >= floor, JSON.stringify(tally));
    assert.ok(tally.wrong <= wrongCeiling, JSON.stringify(tally));
  });
}
