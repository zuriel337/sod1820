import React, { useEffect, useRef, useState } from "react";
import { GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { analyze } from "../../lib/aiAnalysis.js";
import { NAME_AI_DISCLOSURE, NAME_GUEST_INVITATION } from "../../lib/supabaseApi2029.js";
import { emit } from "../../lib/events.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import "./calculatorNameAnalysis2029.css";

// Name analysis in the calculators (Pro and community): ONE shared component, four lenses, one entry point (aiAnalysis.analyze → ai-analyze).
//   word    → kind=name_lab     "the name as a word" (no claims about a person)
//   destiny → kind=name_destiny "character & destiny" as a traditional reading (ZURIEL/owner decision 3.12.2026)
//   love / work → kind=name_domain: the same reading narrowed to ONE domain from a closed list (ZURIEL 4.12.2026).
//     Health, death, pregnancy/children, money sums, dates and marriage prediction stay closed — in the prompt AND on the server's output.
// The client sends the NAME, the method and the domain only. The SERVER reads every value and same-value phrase from the canonical engine
// (fn_method_profile / fn_number_lookup) and returns them as `evidence`; this component shows that evidence as "engine facts" and the model's
// text separately as "symbolic reading" (Calculation ≠ Interpretation). A reading is shown only if the server answers with the
// name-reading-v1 contract (supabaseApi2029.getNameReading) — an older server cannot pass a generic analysis off as a reading.
// Zero provider calls on render, selection change, account change or timers: every call is a click. Nothing here is persisted:
// the name never reaches the style-learning log, analytics or storage; the session memo is memory only, keyed per account and wiped on account change.
const MEMO_MAX = 12;
const sessionMemo = new Map();
let memoOwner = null;
// Bumped every time the memory is wiped (account change, pagehide). A request remembers the generation it started in: a late answer from an
// earlier generation (e.g. the previous account) is neither shown nor written back.
let memoGeneration = 0;
const wipeMemo = () => { sessionMemo.clear(); memoGeneration += 1; };
const LENSES = Object.freeze({
  word: Object.freeze({ kind: "name_lab", button: "ניתוח השם", busy: "מנתח את השם", title: "ניתוח השם כמילה", note: "השם כמילה: מה משותף לביטויים ששווים לו, ומסר פרשני. לא קביעה על אדם." }),
  destiny: Object.freeze({ kind: "name_destiny", button: "אופי וייעוד", busy: "קורא את השם", title: "אופי וייעוד", note: "קריאה מסורתית של השם (״שמא גרים״) — הזמנה למחשבה, לא ניבוי ולא קביעה על אדם." }),
  love: Object.freeze({ kind: "name_domain", domain: "זוגיות", button: "זוגיות", busy: "קורא את השם", title: "זוגיות", note: "קריאה סמלית של סגנון הקשר, מתוך הביטויים ששווים לשם. לא ניבוי נישואין, לא תאריכים ולא על אדם מסוים." }),
  work: Object.freeze({ kind: "name_domain", domain: "דרך ופרנסה", button: "דרך ופרנסה", busy: "קורא את השם", title: "דרך ופרנסה", note: "קריאה סמלית של דרך ועשייה, מתוך הביטויים ששווים לשם. לא על כסף, לא תאריכים ולא קביעה על אדם." }),
});
export const NAME_ANALYSIS_LENSES = Object.freeze(Object.keys(LENSES));
const LABEL_LINE = /^([^—\n]{2,24}?)\s+—\s*(.*)$/u;
// Owner text (19.12.2026): the same clear sentence for a registered account and for a guest whose unit is spent (the guest also gets the sign-up invitation below).
const QUOTA_NOTE = "ניתן לקבל קריאה אחת ביום. שובו מחר לקריאה נוספת.";
const FAILURE_NOTE = Object.freeze({
  quota: QUOTA_NOTE,
  quota_guest: QUOTA_NOTE,
  no_material: "אין עדיין ביטויים ששווים לשם הזה במאגר, ולכן אין על מה לבסס קריאה.",
  contract: "הקריאה אינה זמינה כרגע — גרסת השרת עדיין אינה תואמת. החישוב עצמו תקין.",
  availability: "היכולת הזו אינה פתוחה כרגע.",
  entitlement: "היכולת הזו אינה פתוחה לחשבון הנוכחי.",
  access: "היכולת הזו אינה פתוחה לחשבון הנוכחי.",
  content_guard: "לא התקבלה קריאה שעומדת בגבולות התוכן. אפשר לנסות שוב.",
  method_not_available: "הקריאה אינה זמינה בשיטה שנבחרה. אפשר לבחור שיטה אחרת.",
});
const failureNote = (error, guest = false) => FAILURE_NOTE[error === "quota" && guest ? "quota_guest" : error] || "אין תשובה כרגע. החישוב עצמו תקין.";

// The reading arrives as lines ("החוט המשותף — …"); show each label as a label, keep the text as written.
function Reading({ text }) {
  const lines = String(text || "").split("\n").map(line => line.trim()).filter(Boolean);
  return <div className="sod29-name-ai-answer" aria-live="polite">
    {lines.map((line, index) => {
      const m = LABEL_LINE.exec(line);
      return m ? <p key={index}><b>{m[1]}</b> {m[2]}</p> : <p key={index}>{line}</p>;
    })}
  </div>;
}

// Engine facts exactly as the server read them. Never derived from the model's text.
function EngineFacts({ evidence }) {
  if (!evidence?.method) return null;
  const { method, equals, words = [] } = evidence;
  const phrases = equals?.phrases || [];
  return <div className="sod29-name-ai-facts" role="group" aria-label="עובדות מהמנוע">
    <b>עובדות מהמנוע</b>
    <p>{method.label} = <GemValue2029 value={method.value} />{phrases.length ? ` · ${equals.total > phrases.length ? `${phrases.length} מתוך ${equals.total}` : phrases.length} ביטויים בעלי אותו ערך: ${phrases.join(", ")}` : ""}</p>
    {words.map((entry) => {
      const own = (entry.equals?.phrases || []);
      return <p key={entry.word}><span>{entry.word}</span> {(entry.values || []).map((v) => `${v.label}=${v.value}`).join(" · ")}{own.length ? ` · ${own.join(", ")}` : ""}</p>;
    })}
  </div>;
}

export default function CalculatorNameAnalysis2029({ expression, selection = null, methods = [], surface = "calculator-pro-2029", variant = "pro", lenses = NAME_ANALYSIS_LENSES }) {
  const { user } = useAuth();
  const owner = user?.id || "guest";
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(null);
  // Presentation only, never persisted: set when the server says this guest's one reading is spent. The server stays the authority (a refresh clears
  // this bit, the next click is simply refused again), and a reading already on screen is never re-requested.
  const [guestSpent, setGuestSpent] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const alive = useRef(true);
  const requestRef = useRef(0);
  const methodKey = selection?.methodKey || "";
  const keys = lenses.filter(key => LENSES[key]);
  const memoKey = (lens) => `${owner}|${lens}|${expression}|${methodKey}`;

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // A reading belongs to the account that asked for it: any account change wipes the memo before anything is shown.
  useEffect(() => {
    if (memoOwner !== null && memoOwner !== owner) wipeMemo();
    memoOwner = owner;
    window.addEventListener("pagehide", wipeMemo);
    return () => window.removeEventListener("pagehide", wipeMemo);
  }, [owner]);
  useEffect(() => { setGuestSpent(false); }, [owner]);
  useEffect(() => {
    requestRef.current += 1;
    setBusy(null);
    setResults(Object.fromEntries(NAME_ANALYSIS_LENSES.map(key => [key, sessionMemo.get(`${owner}|${key}|${expression}|${methodKey}`) || null])));
  }, [expression, methodKey, owner]);
  // Operation visibility: a live stage and the real seconds while a request is running.
  useEffect(() => {
    if (!busy) { setSeconds(0); return undefined; }
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [busy]);
  if (!expression || !methods.length || !methodKey) return null;

  const run = async (lens, again = false) => {
    if (busy) return;
    const key = memoKey(lens);
    if (!again && sessionMemo.has(key)) { setResults((r) => ({ ...r, [lens]: sessionMemo.get(key) })); return; }
    // A guest whose one reading is spent gets the invitation instead of a request; a registered account's budget is checked by the server only.
    if (guestSpent && owner === "guest") {
      if (!again) setResults((r) => ({ ...r, [lens]: r[lens]?.ok ? r[lens] : { ok: false, error: "quota" } }));
      return;
    }
    const id = ++requestRef.current;
    const startedOwner = owner;
    const startedGeneration = memoGeneration;
    // A late answer belongs to the account that asked: if the account changed, the memory was wiped or the component is gone, it is dropped.
    const current = () => alive.current && id === requestRef.current && memoOwner === startedOwner && memoGeneration === startedGeneration;
    setBusy(lens);
    emit("calculator_2029", "name_analysis_requested", { props: { surface, lens, again } });
    let outcome = { ok: false, error: "unavailable" };
    try {
      outcome = await analyze({ kind: LENSES[lens].kind, again, surface: `${surface}:name-reading`, nameReading: { expression, methodKey, domain: LENSES[lens].domain || "", isCurrent: current } }) || outcome;
    } catch { /* keep the unavailable outcome */ }
    if (!current()) return;
    if (owner === "guest" && outcome?.quota?.tier === "anon" && (outcome.ok ? outcome.quota.limit != null && outcome.quota.used >= outcome.quota.limit : outcome.error === "quota")) setGuestSpent(true);
    const value = outcome?.ok ? { ok: true, analysis: outcome.analysis, evidence: outcome.evidence || null } : { ok: false, error: outcome?.error || "unavailable" };
    if (value.ok) {
      if (sessionMemo.size >= MEMO_MAX) sessionMemo.delete(sessionMemo.keys().next().value);
      sessionMemo.set(key, value);
    }
    setResults((r) => ({ ...r, [lens]: value }));
    setBusy(null);
  };

  const community = variant === "community";
  const button = (lens, def) => {
    const done = results[lens]?.ok;
    return <button key={lens} type="button" className={community ? "sod29-community-calc-button" : undefined} disabled={busy !== null} aria-busy={busy === lens} onClick={() => run(lens)}>
      {busy === lens ? `${def.busy}…` : done ? `${def.button} ✓` : `✦ ${def.button}`}
    </button>;
  };
  return <section className={community ? "sod29-community-calc-panel sod29-community-calc-name-ai" : "sod29-calcpro-ai sod29-calcpro-name-ai"} data-experience-capability="calculator-name-analysis" data-tone={community ? "violet" : undefined} aria-label="ניתוח שם">
    <header>
      <b>{community ? "מה השם אומר?" : "ניתוח שם · רזיאל"}</b>
      <small>{community ? "קריאה סמלית לפי הביטויים ששווים לשם. רצה רק בלחיצה." : "פרשנות על ערכי המנוע, לא תוצאת חישוב. רץ רק בלחיצה."}</small>
    </header>
    <p className="sod29-name-ai-disclosure">{NAME_AI_DISCLOSURE}</p>
    <div className="sod29-name-ai-actions">
      {keys.map(lens => button(lens, LENSES[lens]))}
    </div>
    {Object.keys(results).filter((lens) => LENSES[lens]).map((lens) => {
      const def = LENSES[lens];
      const value = results[lens];
      if (value && value.ok === false) return <p key={lens} className="sod29-name-ai-note" role="status">{def.title}: {failureNote(value.error, owner === "guest")}</p>;
      if (!value?.ok) return null;
      return <div key={lens} className="sod29-name-ai-result">
        <b>{def.title}</b>
        <EngineFacts evidence={value.evidence} />
        <b className="sod29-name-ai-kicker">קריאה סמלית · פרשנות, לא חישוב</b>
        <Reading text={value.analysis} />
        <footer>
          <span>{def.note}</span>
          <button type="button" className={community ? "sod29-community-calc-text-button" : undefined} disabled={busy !== null} onClick={() => run(lens, true)}>{busy === lens ? "מנתח…" : "זווית אחרת"}</button>
        </footer>
      </div>;
    })}
    {/* below the finished readings and in arrival order: a finished reading never moves when the status line goes away; a first reading reserves about its own height while it is written, so what follows the section does not jump when it arrives (CLS) */}
    {busy ? <div className={`sod29-name-ai-pending${results[busy]?.ok ? "" : " is-reserving"}${owner === "guest" && !results[busy]?.ok ? " is-guest" : ""}`}>
      <p className="sod29-name-ai-note" role="status">{LENSES[busy].title}: השרת קורא את הערכים מהמנוע ואז כותב את הקריאה · <span className="sod29-name-ai-clock">{seconds} שניות</span></p>
    </div> : null}
    {guestSpent && owner === "guest" ? <div className="sod29-name-ai-invite" role="note">
      <p>{NAME_GUEST_INVITATION}</p>
      <a href={`/login?returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`}>הירשם בחינם</a>
    </div> : null}
    {community && keys.some(lens => results[lens]?.ok) ? <p className="sod29-name-ai-question">איזה מהביטויים האלה מדבר אליך?</p> : null}
  </section>;
}
