import React, { useEffect, useRef, useState } from "react";
import { analyze } from "../../lib/aiAnalysis.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { buildNumberAiFactPack } from "../../lib/research/numberAiFactPack2029.js";
import { NUMBER_GUEST_INVITATION } from "../../lib/supabaseApi2029.js";

// AI analysis capability on the Number stage (sibling of Raziel) — NOT a second persona.
// Zero provider calls on render; every call is an explicit click through the one canonical entry point
// (aiAnalysis.analyze → ai-analyze, kind=number). The analysis is the closed "number-ai-v1" request: one full reading for a guest, an account or an
// admin alike (ZURIEL 22-23.12.2026). Gemini = explicit admin-only compare over the SAME fact pack. Session memo is module-local (no new store);
// "another angle" reuses the `again` contract.
const readOnly = import.meta.env?.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW === "true";
const sessionMemo = new Map();
const QUOTA_NOTE = "ניצלת את הניתוחים להיום. ניתוח חדש יתאפשר מחר.";
const ENGINE_LABEL = Object.freeze({ claude: "ניתוח בינה מלאכותית · רזיאל", gemini: "Gemini · השוואה" });
const MISS = Object.freeze({
  availability: "ניתוח המספר סגור כרגע.",
  truncated: "הניתוח לא הושלם, ולכן לא נוצל ניתוח. אפשר לנסות שוב.",
  service_budget_day: "מכסת הניתוחים של האתר להיום נוצלה. אפשר לנסות שוב מחר.",
  service_budget_trial: "ניתוח המספר אינו זמין כרגע.",
});
const paragraphs = (value) => String(value).split(/\n+/).map((line) => line.trim()).filter(Boolean);

// The opening paragraph is the summary; the rest of the same answer opens on demand (no second request).
function Reading({ label, text }) {
  const [first, ...rest] = paragraphs(text);
  return <section><small>{label}</small><p>{first}</p>
    {rest.length ? <details><summary>הניתוח המלא</summary>{rest.map((line, index) => <p key={index}>{line}</p>)}</details> : null}</section>;
}

export default function NumberAiAnalysis2029({ projection }) {
  const { user, isAdmin } = useAuth();
  const pack = buildNumberAiFactPack(projection);
  const packKey = pack ? pack.facts : "";
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(null);
  const [miss, setMiss] = useState(null);
  const [limit, setLimit] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const alive = useRef(true);
  const shownPack = useRef(packKey);
  shownPack.current = packKey;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    setMiss(null);
    setResults({ claude: sessionMemo.get(`claude|${packKey}`) || null, gemini: sessionMemo.get(`gemini|${packKey}`) || null });
  }, [packKey]);
  useEffect(() => { setLimit(null); }, [user?.id]);
  // Operation visibility: the live stage and the real seconds while a request is running.
  useEffect(() => {
    if (!busy) { setSeconds(0); return undefined; }
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [busy]);
  if (!pack) return null;
  const canAnalyze = Boolean(pack.request) || isAdmin;

  const run = async (engine, again = false) => {
    if (readOnly || busy !== null) return;
    const memoKey = `${engine}|${packKey}`;
    if (!again && sessionMemo.has(memoKey)) { setResults((r) => ({ ...r, [engine]: sessionMemo.get(memoKey) })); return; }
    setBusy(engine); setMiss(null);
    // An unfit projection and the Gemini compare keep the existing admin path.
    const closed = engine === "claude" && pack.request;
    const raw = closed
      ? await analyze({ kind: "number", again, numberReading: { subject: pack.subject, request: pack.request } })
      : await analyze({ subject: pack.subject, kind: "number", engine, fast: true, again, facts: pack.facts });
    const out = closed ? (raw?.ok ? raw.analysis : null) : raw;
    if (out && typeof out === "string") sessionMemo.set(memoKey, out);
    if (!alive.current) return;
    setBusy(null);
    if (closed) {
      const spent = raw?.ok && raw.quota?.limit != null && raw.quota.used >= raw.quota.limit;
      setLimit(raw?.error === "quota" ? { message: raw.message } : spent ? {} : null);
    }
    // The visitor moved to another number meanwhile: the answer stays in the memo of its own number and is not shown here.
    if (shownPack.current !== packKey) return;
    // A failed "another angle" never erases the reading already on screen.
    if (out) setResults((r) => ({ ...r, [engine]: out }));
    else if (!(closed && raw?.error === "quota")) setMiss({ engine, text: MISS[raw?.error] || "אין תשובה כרגע. אפשר לנסות שוב." });
  };

  return <div className="sod29-number-ai-analysis" aria-label="ניתוח בינה מלאכותית של העובדות המאומתות" aria-busy={busy !== null}>
    <span>פרשנות חד־פעמית</span>
    <p>{readOnly ? "ניתן לבחור מיקוד ולבדוק את הנתונים. שליחה לניתוח מושבתת בבדיקה הפרטית."
      : canAnalyze ? "הניתוח מתבסס על הנתונים המאומתים בדף. הנתונים נשלחים רק בלחיצה."
        : "אין עדיין מספיק נתונים מאומתים לניתוח של המספר הזה."}</p>
    <div className="sod29-number-core2029-raziel-actions">
      <button type="button" disabled={readOnly || busy !== null || !canAnalyze} onClick={() => run("claude")}>{busy === "claude" ? "מנתח…" : "ניתוח מלא"}</button>
      {isAdmin ? <button type="button" disabled={readOnly || busy !== null} onClick={() => run("gemini")}>{busy === "gemini" ? "משווה…" : "השווה עם Gemini"}</button> : null}
      {results.claude ? <button type="button" disabled={readOnly || busy !== null} onClick={() => run("claude", true)}>זווית אחרת</button> : null}
    </div>
    {busy ? <p role="status">קורא את הנתונים המאומתים וכותב את הניתוח · {seconds} שניות</p> : null}
    {miss ? <p role="status" className="sod29-number-ai-analysis-miss">{miss.text}</p> : null}
    {["claude", "gemini"].map((engine) => results[engine]
      ? <Reading key={`${engine}|${results[engine].length}`} label={ENGINE_LABEL[engine]} text={results[engine]} /> : null)}
    {limit ? <section role="note">
      <p>{limit.message || QUOTA_NOTE}</p>
      {!user?.id ? <><p>{NUMBER_GUEST_INVITATION}</p><a href={`/login?returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`}>הירשם בחינם</a></> : null}
    </section> : null}
  </div>;
}
