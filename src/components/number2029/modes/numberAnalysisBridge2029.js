import { useSyncExternalStore } from "react";
import { useAuth } from "../../../lib/AuthContext.jsx";

// The analysis already received on the number page, shared by the pinned bar and the journey view. A read-only mirror:
// it never calls a model. NumberAiAnalysis2029 publishes what it shows; switching modes only reads it again. Each answer
// is kept for the reader who received it, so signing in or out never shows it to someone else.
const answers = new Map();
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const keyOf = (root, principal) => `${principal || "guest"}:${root}`;

export function publishNumberAnalysis(root, principal, answer) {
  if (!Number.isSafeInteger(root) || !answer?.text) return;
  const key = keyOf(root, principal);
  const current = answers.get(key);
  if (current && current.text === answer.text && current.label === answer.label) return;
  answers.set(key, Object.freeze({ ...answer }));
  if (answers.size > 24) answers.delete(answers.keys().next().value);
  listeners.forEach((fn) => fn());
}

export function useNumberAnalysis(root) {
  const principal = useAuth()?.user?.id || null;
  return useSyncExternalStore(subscribe, () => answers.get(keyOf(root, principal)) || null, () => null);
}

export function openRazielWithAnalysis(shell, research, { root, expression, method, value, partner, cut, answer }) {
  if (!shell?.openRaziel || !answer?.text) return;
  const numberCoreFocus = {
    root, expression: expression || null, method: method || null, resultValue: value ?? null,
    crossingPartner: partner || null, cutLabel: cut || null,
  };
  research?.updateResearchContext?.((current) => ({
    dimensions: { ...(current?.dimensions || {}), numberCoreFocus, razielMicroIntent: "continue_analysis" },
  }));
  // The answer itself travels only with this opening, never into the saved research context.
  shell.openRaziel({
    razielMicroIntent: "continue_analysis",
    numberCoreFocus: { ...numberCoreFocus, analysis: { label: answer.label, text: answer.text } },
  });
}
