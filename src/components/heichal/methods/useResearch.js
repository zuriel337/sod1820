// One research of a free subject, for every view of the laboratory: through the product's composer and the one executor, and computed again each time.
import { useEffect, useState } from "react";
import { composeResearchW2 } from "../../../lib/research/researchComposerW2.js";
import { CAPABILITY, createTextMethodsExecutor } from "../../../lib/research/textMethods2029/executor.js";
import { TANAKH, readTopic } from "../../../lib/research/textMethods2029/topic.js";
import { askedOf } from "../../../lib/research/textMethods2029/words.js";
import { CANONICAL } from "./texts.js";
/** `address` holds q (the subject), ms (methods), lead, t (text) and r (rule). Returns { step, say, topic, out, tanakh }. */
export function useResearch(address, open) {
  const asked = address.q || "", [state, set] = useState({ step: "idle" });
  useEffect(() => {
    if (!asked) { set({ step: "idle" }); return undefined; } const stop = new AbortController(), now = readTopic(asked), text = address.t || TANAKH; set({ step: "open" });
    (async () => { try {
      const tanakh = CANONICAL.has(text) || text === TANAKH ? await open("tanakh") : null; if (stop.signal.aborted) return; let done = 0;
      const tell = (kind, run) => { done += kind === "check"; set(s => ({ ...s, step: kind, say: askedOf(run), done })); }, breathe = async id => { await new Promise(r => setTimeout(r)); return open(id); }, ask = { topic: asked, methods: address.ms?.split(","), lead: address.lead, text, rule: address.r };
      const bundle = await composeResearchW2({ question: asked, rawInput: asked, requestedCapabilities: [CAPABILITY], executors: { [CAPABILITY]: createTextMethodsExecutor({ open: breathe, ask, tell }) }, signal: stop.signal }); if (stop.signal.aborted) return;
      set({ step: "done", topic: now, out: bundle.capability_trace.find(c => c.key === CAPABILITY), tanakh });
    } catch { if (!stop.signal.aborted) set({ step: "failed" }); } })();
    return () => stop.abort();
  }, [asked, address.ms, address.lead, address.t, address.r]); // eslint-disable-line
  return state;
}
export const busyAt = state => ["open", "run", "check"].includes(state.step);
export const nowDoing = state => (state.step === "open" ? "פותח את הטקסט הקנוני" : `${state.step === "check" ? "מאמת" : "מחשב"}: ${state.say}`);
