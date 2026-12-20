import React, { useEffect, useRef, useState } from "react";
import { analyze } from "../../lib/aiAnalysis.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { buildNumberAiFactPack } from "../../lib/research/numberAiFactPack2029.js";
import { NUMBER_GUEST_INVITATION } from "../../lib/supabaseApi2029.js";

// AI analysis capability on the Number stage (sibling of Raziel) — NOT a second persona.
// Zero provider calls on render; every call is an explicit click through the one canonical entry point
// (aiAnalysis.analyze → ai-analyze, kind=number). Quick = Claude fast=true (L2_FAST); Gemini = explicit compare
// over the SAME fact pack. Session memo is module-local (no new store); "another angle" reuses the `again` contract.
const sessionMemo = new Map();
// Same wording as the name readings' daily-limit note (ZURIEL 18.12.2026).
const QUOTA_NOTE = "ניתן לקבל קריאה אחת ביום. שובו מחר לקריאה נוספת.";
const ENGINE_LABEL = Object.freeze({ claude: "Claude · מהיר", gemini: "Gemini · השוואה" });

export default function NumberAiAnalysis2029({ projection }) {
  // Owner decision 19.12.2026: a registered account gets the existing long, deeper reading (server `long` mode, Claude only); a guest keeps the short one.
  const { user } = useAuth();
  const longMode = Boolean(user?.id);
  const pack = buildNumberAiFactPack(projection);
  const packKey = pack ? pack.facts : "";
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(null);
  // A guest who used the one daily reading (or hit the limit) sees the note and the invitation to register; no other state is kept.
  const [limit, setLimit] = useState(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    setResults({ claude: sessionMemo.get(`claude|${longMode ? "long" : "short"}|${packKey}`) || null, gemini: sessionMemo.get(`gemini|short|${packKey}`) || null });
  }, [packKey, longMode]);
  if (!pack) return null;

  const run = async (engine, again = false) => {
    const long = longMode && engine === "claude";
    const memoKey = `${engine}|${long ? "long" : "short"}|${packKey}`;
    if (!again && sessionMemo.has(memoKey)) { setResults((r) => ({ ...r, [engine]: sessionMemo.get(memoKey) })); return; }
    setBusy(engine);
    // Claude: the closed "number-ai-v1" request when the projection fits it (guest, account or admin); Gemini compare and an unfit projection keep the existing admin path.
    const closed = engine === "claude" && pack.request;
    const raw = closed
      ? await analyze({ kind: "number", again, numberReading: { subject: pack.subject, request: pack.request }, ...(long ? { long: true } : {}) })
      : await analyze({ subject: pack.subject, kind: "number", engine, fast: true, again, facts: pack.facts, ...(long ? { long: true } : {}) });
    const out = closed ? (raw?.ok ? raw.analysis : null) : raw;
    if (out && typeof out === "string") sessionMemo.set(memoKey, out);
    if (alive.current) {
      if (closed) setLimit(raw?.error === "quota" ? { guest: !user?.id, message: raw.message } : raw?.ok && raw.quota?.tier === "anon" && raw.quota.limit != null && raw.quota.used >= raw.quota.limit ? { guest: true } : null);
      setResults((r) => ({ ...r, [engine]: out || (closed && raw?.error === "quota" ? null : false) })); setBusy(null);
    }
  };

  return <div className="sod29-number-ai-analysis" aria-label="ניתוח AI של העובדות המאומתות">
    <span>ניתוח AI · פרשנות חד־פעמית</span>
    <p>פרשנות חד־פעמית של העובדות המאומתות שמוצגות עכשיו — לא חישוב. להמשך מחקר והקשר: ✦ שאל את רזיאל. נשלח רק בלחיצה.</p>
    <div className="sod29-number-core2029-raziel-actions">
      <button type="button" disabled={busy !== null} onClick={() => run("claude")}>{busy === "claude" ? "מנתח…" : "ניתוח מהיר"}</button>
      <button type="button" disabled={busy !== null} onClick={() => run("gemini")}>{busy === "gemini" ? "משווה…" : "השווה עם Gemini"}</button>
      {results.claude ? <button type="button" disabled={busy !== null} onClick={() => run("claude", true)}>זווית אחרת</button> : null}
    </div>
    {["claude", "gemini"].map((engine) => results[engine] === false
      ? <p key={engine} className="sod29-number-ai-analysis-miss">{ENGINE_LABEL[engine]}: אין תשובה כרגע.</p>
      : results[engine] ? <section key={engine}><small>{ENGINE_LABEL[engine]}</small><p>{results[engine]}</p></section> : null)}
    {limit ? <section role="note">
      <p>{limit.guest ? QUOTA_NOTE : (limit.message || QUOTA_NOTE)}</p>
      {limit.guest ? <><p>{NUMBER_GUEST_INVITATION}</p><a href={`/login?returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`}>הירשם בחינם</a></> : null}
    </section> : null}
  </div>;
}
