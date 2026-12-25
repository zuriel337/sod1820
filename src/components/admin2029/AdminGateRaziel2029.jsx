// Gate: רזיאל ומטטרון — the AI control room. Raziel is the smart layer across the gates through its existing brain: the question
// goes to the existing raziel-attention function (same raziel_brain, same site thread, admin only, read/analyse/recommend, no write
// RPC), with a bounded digest of the front (counts only). Usage, cost, quality and Metatron come from the existing admin readers.
// Model configuration, quotas and execution flags have no admin reader yet; they are listed in the depth layer as not connected.
import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { adminAiPulse, adminAiRate, adminAiRecent, getAiCostMetrics } from "../../lib/supabaseApi2029.js";
import { askRazielAttention, getCommandCenter } from "../../lib/visits.js";
import { adminDigest } from "../../lib/admin2029/adminFront2029.js";
import { KeyRows, ReadState, Reading, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const PROMPTS = ["מה מצב האתר היום ומה הכי דחוף?", "מה ממתין לאישורי ובאיזה סדר כדאי לטפל?", "האם יש חריגה בתנועה או בעלויות?"];
const usd = v => v == null || !Number.isFinite(Number(v)) ? "—" : `$${Number(v).toLocaleString("he-IL", { maximumFractionDigits: 2 })}`;

const Exp27Check = React.lazy(() => import("./AdminExp27Check2029.jsx"));

export default function AdminGateRaziel2029({ front, principal }) {
  const location = useLocation();
  if (new URLSearchParams(location.search).get("check") === "exp27") {
    return <Exp27Check key={principal} principal={principal} />;
  }
  return <RazielDashboard front={front} />;
}

function RazielDashboard({ front }) {
  const cost = useAdminRead(() => getAiCostMetrics(30), []);
  const pulse = useAdminRead(() => adminAiPulse(30), []);
  const recent = useAdminRead(() => adminAiRecent(15), []);
  const command = useAdminRead(getCommandCenter, []);
  return <div className="adm29-gate-body" data-admin-raziel="true">
    <AskRaziel front={front} />
    <div className="adm29-grid2">
      <section className="adm29-panel" aria-label="שימוש ועלויות">
        <div className="adm29-panel-head"><h3>שימוש ועלויות</h3><span className="adm29-note">30 ימים, הערכה לפי מחירי המודלים</span></div>
        <ReadState state={cost} label="עלויות הבינה">{d => <>
          <div className="adm29-stats"><Stat label="עלות" value={usd(d.total?.cost_usd)} /><Stat label="קריאות" value={fmt(d.total?.calls)} /><Stat label="טוקנים" value={fmt(d.total?.total_tokens)} /></div>
          <details><summary>לפי מקור</summary><KeyRows rows={d.by_source} /></details>
          <details><summary>לפי מודל</summary><KeyRows rows={d.by_model} /></details>
          <details><summary>לפי סוג</summary><KeyRows rows={d.by_kind} /></details>
        </>}</ReadState>
      </section>
      <section className="adm29-panel" aria-label="איכות תשובות">
        <h3>איכות ומשובים</h3>
        <ReadState state={pulse} label="איכות התשובות">{d => <>
          <div className="adm29-stats"><Stat label="ניתוחים" value={fmt(d.analyses)} /><Stat label="משתמשים" value={fmt(d.users)} /><Stat label="👍 / 👎 גולשים" value={`${fmt(d.up)} / ${fmt(d.down)}`} /><Stat label="ממתינים לדירוג שלך" value={fmt(d.pending_ratings)} /></div>
          <div className="adm29-stats"><Stat label="המשיכו" value={rate(d.continue_rate)} /><Stat label="יצרו מחקר" value={rate(d.research_rate)} /><Stat label="שיתפו" value={rate(d.share_rate)} /><Stat label="תרומות ידע" value={fmt(d.knowledge_contributions)} /></div>
          <p className="adm29-note is-centred">מנועים: Claude {fmt(d.claude)} · Gemini {fmt(d.gemini)} · עמוקים {fmt(d.deep)} · אורך ממוצע {fmt(d.avg_len)} תווים.</p>
        </>}</ReadState>
      </section>
    </div>
    <section className="adm29-panel" aria-label="ניתוחים אחרונים">
      <h3>ניתוחים אחרונים</h3>
      <ReadState state={recent} label="ניתוחים אחרונים">{rows => (rows || []).length ? <ul className="adm29-rows">{rows.slice(0, 15).map(r => <Recent key={r.id} row={r} />)}</ul> : <p className="adm29-note">אין ניתוחים אחרונים.</p>}</ReadState>
    </section>
    <section className="adm29-panel" aria-label="מטטרון">
      <h3>מטטרון</h3>
      <ReadState state={command} label="מצב מטטרון">{d => {
        const m = d.metatron_status || {};
        return <>
          <div className="adm29-stats"><Stat label="תגליות שלא נקראו" value={fmt(m.discoveries?.waiting)} /><Stat label="התראות דחופות" value={fmt(m.alerts?.red)} /><Stat label="התראות לבדיקה" value={fmt(m.alerts?.orange)} /><Stat label="חוקים פעילים" value={fmt(m.laws?.active)} /></div>
          <details><summary>מה חיפשו ועדיין אין בעץ · {fmt(d.counters?.demand_gaps)}</summary><KeyRows rows={(d.demand_gaps || []).map(g => ({ key: g.key, visits: g.visits }))} /></details>
          <details><summary>תגליות אחרונות · {fmt((d.recent_discoveries || []).length)}</summary><KeyRows rows={(d.recent_discoveries || []).map(r => ({ sample: `${r.value} · ${r.sample || ""}`, group: r.group_size }))} /></details>
          <p className="adm29-note is-centred">סריקת הלילה של מטטרון כבויה, והפעלתה מחייבת החלטה.</p>
        </>;
      }}</ReadState>
    </section>
  </div>;
}

// A rate that was not read is a dash, never "—%".
const rate = value => fmt(value) === "—" ? "—" : `${fmt(value)}%`;
const KINDS = { number: "המספר", name: "השם", phrase: "הביטוי", word: "המילה", verse: "הפסוק", post: "פוסט", els: "צופן", compare: "השוואה", gematria: "גימטריה" };

function Recent({ row }) {
  const [rated, setRated] = useState(row.admin_rating ?? null);
  const vote = async value => { if (await adminAiRate(row.id, value)) setRated(value); };
  return <li>
    <span><strong>{KINDS[row.kind] || (/[א-ת]/.test(row.kind || "") ? row.kind : "ניתוח")} <bdi>{row.subject || ""}</bdi></strong><small>{when(row.created_at)}{row.model || row.engine ? <> · <bdi dir="ltr">{row.model || row.engine}</bdi></> : null}{row.up_votes || row.down_votes ? ` · 👍${row.up_votes || 0} 👎${row.down_votes || 0}` : ""}</small></span>
    <span className="adm29-row"><button type="button" className="r29-btn is-quiet" aria-pressed={rated === 1} onClick={() => vote(1)} aria-label="טוב">👍</button><button type="button" className="r29-btn is-quiet" aria-pressed={rated === -1} onClick={() => vote(-1)} aria-label="לא טוב">👎</button></span>
  </li>;
}

function AskRaziel({ front }) {
  // A question chosen on the front arrives as ?q= and waits in the field: nothing is sent to the model without a press here.
  const { search } = useLocation();
  const [message, setMessage] = useState(() => (new URLSearchParams(search).get("q") || "").slice(0, 300));
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const ask = async text => {
    const q = (text ?? message).trim();
    if (!q || busy) return;
    setBusy(true); setMessage("");
    const history = turns.flatMap(t => [{ role: "user", content: t.q }, ...(t.a ? [{ role: "assistant", content: t.a }] : [])]).slice(-8);
    setTurns(list => [...list, { q, a: null }]);
    try {
      const data = await askRazielAttention(q, history, front ? adminDigest(front) : null);
      setTurns(list => list.map((t, i) => i === list.length - 1 ? { ...t, a: data?.answer || "לא התקבלה תשובה.", degraded: data?.degraded, model: data?.model } : t));
    } catch (error) {
      setTurns(list => list.map((t, i) => i === list.length - 1 ? { ...t, a: `לא ניתן לשאול כרגע: ${String(error?.message || error)}`, degraded: true } : t));
    } finally { setBusy(false); }
  };
  return <section className="adm29-panel adm29-raziel-ask" aria-label="שאל את רזיאל" data-admin-ask="true" data-adm-family="raziel">
    <div className="adm29-panel-head adm29-raziel-head"><span className="r29-medal adm29-medal" style={{ "--r29-medal": "48px" }} data-adm-family="raziel" aria-hidden="true"><NavigationIcon2029 name="raziel" size={26} /></span><h3>לשאול את רזיאל על מצב האתר</h3><span className="adm29-note">קורא, מנתח וממליץ · אינו משנה דבר</span></div>
    {!front ? <p className="adm29-note">תמונת המצב עדיין לא נקראה. רזיאל יענה בלי מספרי היום.</p> : null}
    <div className="adm29-chat">{turns.map((t, i) => <React.Fragment key={i}>
      <div className="adm29-bubble me">{t.q}</div>
      {t.a ? <div className="adm29-bubble raziel">{t.a}{t.model ? <small className="adm29-note" style={{ display: "block", marginTop: 6 }}>{t.degraded ? "תשובה חלקית · " : ""}{t.model}</small> : null}</div> : <Reading label="רזיאל קורא את תמונת המצב" />}
    </React.Fragment>)}</div>
    <div className="adm29-row">{PROMPTS.map(p => <button key={p} type="button" className="r29-chip" disabled={busy} onClick={() => ask(p)}>{p}</button>)}</div>
    <form className="adm29-row adm29-form" onSubmit={e => { e.preventDefault(); ask(); }}>
      <input style={{ flex: "1 1 260px" }} value={message} onChange={e => setMessage(e.target.value)} placeholder="שאלה לרזיאל" aria-label="שאלה לרזיאל" />
      <button type="submit" className="r29-btn is-primary" disabled={busy || !message.trim()}>שאל</button>
    </form>
    <p className="adm29-note is-centred">כל שאלה היא קריאת מודל אחת (עלות AI), ונשמרת בשיחת רזיאל הקיימת שלך. נשלחים רק מספרי תמונת המצב, בלי שמות, מיילים או תוכן הודעות.</p>
  </section>;
}
