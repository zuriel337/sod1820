import React, { useEffect, useRef, useState } from "react";
import { analyze } from "../../lib/aiAnalysis.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { buildNumberAiFactPack } from "../../lib/research/numberAiFactPack2029.js";
import { NUMBER_GUEST_INVITATION } from "../../lib/supabaseApi2029.js";
import { publishNumberAnalysis } from "./modes/numberAnalysisBridge2029.js";
import NumberAiWaiting2029 from "./NumberAiWaiting2029.jsx";

// AI analysis capability on the Number stage (sibling of Raziel) — NOT a second persona.
// Zero provider calls on render; every call is an explicit click through the one canonical entry point
// (aiAnalysis.analyze → ai-analyze, kind=number, contract "number-ai-v1"). Three modes (ZURIEL 23.12.2026): `regular` and `gemini` are open to everyone and
// share one daily allowance (guest 3, account 20); `deep` is for an account (3 a day). The server is the authority on every limit.
// Session memo is module-local (no new store); "another angle" reuses the `again` contract.
const readOnly = import.meta.env?.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW === "true";
const sessionMemo = new Map();
const MODES = Object.freeze({
  regular: { label: "ניתוח בינה מלאכותית · רזיאל" },
  gemini: { label: "ניתוח בינה מלאכותית · Gemini" },
  deep: { label: "ניתוח עמוק · רזיאל" },
});
const GUEST_NOTE = "הניתוחים החינמיים להיום נוצלו.";
const QUOTA_NOTE = "ניצלת את הניתוחים להיום. ניתוח חדש יתאפשר מחר.";
const DEEP_NOTE = "ניצלת את הניתוחים העמוקים להיום. ניתוח עמוק חדש יתאפשר מחר.";
const MISS = Object.freeze({
  availability: "ניתוח המספר סגור כרגע.",
  truncated: "הניתוח לא הושלם, ולכן לא נוצל ניתוח. אפשר לנסות שוב.",
  service_budget_day: "מכסת הניתוחים של האתר להיום נוצלה. אפשר לנסות שוב מחר.",
  service_budget_trial: "ניתוח המספר אינו זמין כרגע.",
});
// Answers that mean nobody can analyse now, whatever the visitor's own allowance is.
const CLOSED = new Set(["availability", "service_budget_day", "service_budget_trial"]);
// The bound on waiting for the page's own facts; after it, a press is sent with what is already there.
const FACTS_WAIT_MS = 10000;
const paragraphs = (value) => String(value).split(/\n+/).map((line) => line.trim()).filter(Boolean);

// The opening paragraph is the summary; the rest of the same answer opens on demand (no second request).
// An answer that was read while it was written stays open, so that nothing the reader is on folds away.
function Reading({ label, text, open, again }) {
  const [first, ...rest] = paragraphs(text);
  return <section><small>{label}</small><p>{first}</p>
    {rest.length ? <details open={open}><summary>הניתוח המלא</summary>{rest.map((line, index) => <p key={index}>{line}</p>)}</details> : null}{again}</section>;
}

export default function NumberAiAnalysis2029({ projection, onUsable = null, factsLoading = false }) {
  const { user } = useAuth();
  const pack = buildNumberAiFactPack(projection);
  // An answer belongs to its subject (the number with the chosen expression), not to one snapshot of the facts: the page can still be completing
  // its facts while the answer is on its way, and that must not lose an answer the visitor asked for (seen on the live site, 25.12.2026).
  const subject = pack ? pack.subject : "";
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(null);
  // The answer while it is written (ZURIEL 25.12.2026): only sentences the server already checked. It is not a reading until the request ends.
  const [live, setLive] = useState(null);
  const readWhileWritten = useRef(new Set());
  // The number and expression the running request was asked for: its waiting stage is not shown on another one.
  const asked = useRef("");
  const [waiting, setWaiting] = useState(false);
  const [miss, setMiss] = useState(null);
  const [spent, setSpent] = useState({});
  const [seconds, setSeconds] = useState(0);
  const alive = useRef(true);
  const shown = useRef(null);
  shown.current = { subject, pack, factsLoading };
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    setMiss(null);
    setResults(Object.fromEntries(Object.keys(MODES).map((mode) => [mode, sessionMemo.get(`${mode}|${subject}`) || null])));
  }, [subject]);
  // The panel's header says that the analysis is open; the server's answer is what takes that word back, and another account starts afresh.
  const account = useRef(user?.id);
  useEffect(() => { setSpent({}); if (account.current !== user?.id) { account.current = user?.id; onUsable?.(true); } }, [user?.id, onUsable]);
  // Operation visibility: the live stage and the real seconds while a request is running.
  useEffect(() => {
    if (!busy) { setSeconds(0); return undefined; }
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [busy]);
  if (!pack) return null;

  const run = async (mode, again = false) => {
    if (readOnly || busy !== null || !pack.request) return;
    const memoKey = `${mode}|${subject}`;
    const share = (text) => publishNumberAnalysis(projection?.root, user?.id, { label: MODES[mode].label, text });
    if (!again && sessionMemo.has(memoKey)) { share(sessionMemo.get(memoKey)); setResults((r) => ({ ...r, [mode]: sessionMemo.get(memoKey) })); return; }
    asked.current = subject;
    setBusy(mode); setMiss(null); setLive(null);
    // A press while the page is still reading its facts waits for them, so that the analysis gets the expressions and not only the method values.
    if (shown.current.factsLoading) {
      setWaiting(true);
      for (const until = Date.now() + FACTS_WAIT_MS; alive.current && shown.current.factsLoading && Date.now() < until;) await new Promise((next) => setTimeout(next, 150));
      if (!alive.current) return;
      setWaiting(false);
      // The visitor moved on before anything was sent: nothing is sent and no analysis is used.
      if (shown.current.subject !== subject) { setBusy(null); return; }
    }
    const request = shown.current.pack?.request || pack.request;
    let written = false;
    const onText = (text) => { written = true; if (alive.current) setLive({ mode, subject, text }); };
    const raw = await analyze({ kind: "number", again, numberReading: { subject, request, mode, onText } });
    const out = raw?.ok && typeof raw.analysis === "string" ? raw.analysis : null;
    if (out) { sessionMemo.set(memoKey, out); if (written) readWhileWritten.current.add(memoKey); }
    if (out) share(out); // the three modes show the same finished reading
    if (!alive.current) return;
    setBusy(null);
    // A finished reading takes the place of the text written so far. An unfinished one stays readable beside the message,
    // unless the provider refused it or an earlier reading of this kind is on the screen.
    if (sessionMemo.has(memoKey) || raw?.error === "refusal") setLive(null);
    // The deep allowance is separate; the regular one is shared by both engines.
    const family = mode === "deep" ? "deep" : "regular";
    const used = raw?.error === "quota" || (raw?.ok && raw.quota?.limit != null && raw.quota.used >= raw.quota.limit);
    setSpent((current) => ({ ...current, [family]: used }));
    if (family === "regular" || CLOSED.has(raw?.error)) onUsable?.(!used && !CLOSED.has(raw?.error));
    // The visitor moved to another number meanwhile: the answer stays in the memo of its own number and is not shown here.
    if (shown.current.subject !== subject) return;
    // A failed "another angle" never erases the reading already on screen.
    if (out) setResults((r) => ({ ...r, [mode]: out }));
    else if (raw?.error !== "quota") setMiss(MISS[raw?.error] || "אין תשובה כרגע. אפשר לנסות שוב.");
  };
  const ask = (mode) => ({ type: "button", disabled: readOnly || busy !== null || !pack.request, onClick: () => run(mode) });

  return <div className="sod29-number-ai-analysis" aria-label="ניתוח בינה מלאכותית של העובדות המאומתות" aria-busy={busy !== null}>
    <span>פרשנות חד־פעמית</span>
    <p>{readOnly ? "ניתן לבחור מיקוד ולבדוק את הנתונים. שליחה לניתוח מושבתת בבדיקה הפרטית."
      : pack.request ? "הניתוח מתבסס על הנתונים המאומתים בדף. הנתונים נשלחים רק בלחיצה."
        : "אין עדיין מספיק נתונים מאומתים לניתוח של המספר הזה."}</p>
    <div className="sod29-number-core2029-raziel-actions">
      <button {...ask("regular")}>{busy === "regular" ? "מנתח…" : "ניתוח"}</button>
      <button {...ask("gemini")}>{busy === "gemini" ? "מנתח…" : "ניתוח Gemini"}</button>
      {user?.id ? <button {...ask("deep")}>{busy === "deep" ? "מעמיק…" : "ניתוח עמוק"}</button> : null}
    </div>
    {busy ? <p role="status">{waiting ? "מחכה לנתוני המספר" : live?.mode === busy ? "כותב את הניתוח" : "קורא את הנתונים המאומתים וכותב את הניתוח"} · {seconds} שניות</p> : null}
    {miss ? <p role="status" className="sod29-number-ai-analysis-miss">{miss}</p> : null}
    {Object.keys(MODES).map((mode) => {
      const partial = live?.mode === mode && live.subject === subject
        ? <section><small>{MODES[mode].label}</small>{paragraphs(live.text).map((line, index) => <p key={index}>{line}</p>)}</section> : null;
      return <React.Fragment key={mode}>
        {results[mode] ? <Reading key={results[mode].length} label={MODES[mode].label} text={results[mode]} open={readWhileWritten.current.has(`${mode}|${subject}`)}
          again={<button type="button" disabled={readOnly || busy !== null} onClick={() => run(mode, true)}>זווית אחרת</button>} /> : null}
        {busy === mode && asked.current === subject && pack.request
          ? <NumberAiWaiting2029 root={pack.request.root} words={[...new Set([pack.request.expression, ...pack.request.parallels])]}
              phase={waiting ? "facts" : partial ? "writing" : "sent"}>{partial}</NumberAiWaiting2029>
          : partial}
      </React.Fragment>;
    })}
    {spent.regular && !user?.id ? <section role="note">
      <p>{GUEST_NOTE} {NUMBER_GUEST_INVITATION}</p>
      <a href={`/login?returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`}>הירשם בחינם</a>
    </section> : null}
    {user?.id && (spent.regular || spent.deep) ? <section role="note">
      {spent.regular ? <p>{QUOTA_NOTE}</p> : null}{spent.deep ? <p>{DEEP_NOTE}</p> : null}
    </section> : null}
  </div>;
}
