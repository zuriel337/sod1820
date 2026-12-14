// Gate: רשימת תפוצה ודיוור (subscription_funnel_law v22: "Newsletter/Email remains an existing channel under this Funnel owner.
// Future broadcast delivery must reuse newsletter_campaigns + newsletter_sends"). No second mail system: compose → server dry run
// (the authoritative eligibility, purpose.js canReceiveNewsletter) → test send → send only after a typed confirmation of the exact
// batch. The function sends at most 45 recipients per run; a larger audience needs further explicit runs.
import React, { useMemo, useState } from "react";
import supabase, { sendNewsletter } from "../../lib/supabaseApi2029.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { CAMPAIGN_KEY_RE, SEND_CONFIRM_WORD, campaignHistory, mailingRecipients, mailingSummary, readMailSubscribers, readMemberChannelEvidence, sendGate } from "../../lib/admin2029/adminFront2029.js";
import { ReadState, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const PURPOSES = [
  { id: "site-updates", label: "עדכוני האתר (הסכמה מפורשת)" },
  { id: "general", label: "רשימה כללית (כולל יבוא MailPoet)" },
  { id: "site-openings", label: "פתיחת חלקי האתר" },
];

const readPersonalEvidence = () => readMemberChannelEvidence(supabase);
const readSubscribers = () => readMailSubscribers(supabase);
async function readCampaigns() {
  const { data, error } = await supabase.from("newsletter_campaigns").select("id,subject,segment_source,recipients,sent,failed,status,created_at").order("created_at", { ascending: false }).limit(1000);
  if (error) throw error;
  return data || [];
}

// Plain text with blank lines → paragraphs; http(s) links stay links. Anything else is escaped.
export function bodyToHtml(text) {
  const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  return String(text || "").trim().split(/\n{2,}/).filter(Boolean).map(par => `<p>${esc(par).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, "<br />")}</p>`).join("\n");
}

export default function AdminGateMail2029() {
  const { user } = useAuth();
  const [refresh, setRefresh] = useState(0);
  const read = useAdminRead(readSubscribers, [refresh]);
  // Shared readers retain old data on refresh failure. Do not show that as a current audience.
  const subs = read.error ? { ...read, data: null } : read;
  const evidence = useAdminRead(readPersonalEvidence, [refresh]);
  const personal = evidence.error ? { ...evidence, data: null } : evidence;
  const camps = useAdminRead(readCampaigns, [refresh]);
  const [query, setQuery] = useState("");
  const summary = useMemo(() => subs.data ? mailingSummary(subs.data) : null, [subs.data]);
  const byPurpose = useMemo(() => subs.data ? Object.fromEntries(PURPOSES.map(p => [p.id, mailingRecipients(subs.data, p.id)])) : null, [subs.data]);
  const unsubscribed = subs.data ? subs.data.filter(row => row.unsubscribed_at).length : null;
  const shown = useMemo(() => (subs.data || []).filter(row => !query || `${row.email} ${row.name || ""} ${row.source || ""}`.toLowerCase().includes(query.toLowerCase())).slice(0, 60), [subs.data, query]);
  const history = useMemo(() => camps.data ? campaignHistory(camps.data) : null, [camps.data]);

  return <div className="adm29-gate-body" data-admin-mail="true">
    <section className="adm29-panel" aria-label="רשימת התפוצה">
      <div className="adm29-panel-head"><h3>רשימת התפוצה</h3><button type="button" className="r29-btn is-quiet" onClick={() => setRefresh(v => v + 1)}>רענן</button></div>
      <ReadState state={subs} label="רשימת התפוצה">{() => <>
        <div className="adm29-stats">
          <Stat label="רשומות" value={fmt(summary.total)} /><Stat label="פעילות" value={fmt(summary.active)} />
          <Stat label="חדשים בשבוע" value={fmt(summary.new7)} /><Stat label="חדשים בחודש" value={fmt(summary.new30)} />
          <Stat label="ביטלו הרשמה" value={fmt(unsubscribed)} />
        </div>
        <h4>זכאות לפי מטרת הדיוור</h4>
        <ul className="adm29-rows" data-admin-purposes="true">{PURPOSES.map(p => <li key={p.id}><span>{p.label}<small>פעיל, לא הוסר, המטרה רשומה{p.id !== "general" ? " והסכמה מתוארכת" : ""}</small></span><span className="adm29-num">{fmt(byPurpose[p.id].length)}</span></li>)}</ul>
        <p className="adm29-warn">רוב הרשומות הפעילות ברשימה הכללית הגיעו מהאתר הישן או מיבוא MailPoet, בלי הסכמה מתוארכת לעדכוני האתר. {fmt(byPurpose["general"].filter(r => /mailpoet/i.test(r.source || "")).length)} מהזכאים לרשימה הכללית הם מיבוא MailPoet. בחירת קהל כללי היא החלטה שלך; ברירת המחדל כאן היא "עדכוני האתר".</p>
        <details><summary>מקורות הרשמה ({summary.sources.length})</summary>
          <ul className="adm29-rows">{summary.sources.map(row => <li key={row.source}><span><bdi>{row.source}</bdi></span><span className="adm29-num">{fmt(row.active)} / {fmt(row.total)}</span></li>)}</ul>
        </details>
        <details><summary>הנרשמים</summary>
          <div className="adm29-form"><label>חיפוש<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="מייל, שם או מקור" /></label></div>
          <ul className="adm29-rows">{shown.map(row => <li key={row.id}><span><bdi dir="ltr">{row.email}</bdi><small>{row.source || "—"} · {when(row.created_at)}{row.unsubscribed_at ? " · הוסר" : ""}</small></span><span className="sod29-chip">{row.active ? "פעיל" : "לא פעיל"}</span></li>)}</ul>
          <p className="adm29-note">מוצגים עד 60. רשימה מלאה וייצוא אינם חלק מהשלב הזה.</p>
        </details>
      </>}</ReadState>
    </section>

    <section className="adm29-panel"><h3>ערוצי ההתראות האישיות</h3>
      <ReadState state={personal} label="התראות אישיות">{() => <ul className="adm29-rows">
        {Object.entries({email:"מייל",whatsapp:"WhatsApp",push:"Push"}).map(([channel,label])=>{
          const entry=personal.data?.channels?.[channel];
          if(!entry) return <li key={channel}>{label} · הנתונים אינם זמינים</li>;
          const digest=entry.digest;
          return <li key={channel}><span>{label}<small>העדפה שמורה אצל {fmt(entry.preference_saved.members)} חברים · הסכמה מתועדת אצל {fmt(entry.preference_saved.ledger_last_action_grant)}</small>
            {digest ? <small>ממתינים {fmt(digest.eligible_members)} · סיכומים שקיבל הספק ב־30 יום {fmt(digest.accepted_30d)} · לבירור {fmt(digest.requires_review)}</small> : null}</span></li>;
        })}
        <li>באתר · {fmt(personal.data?.in_app_30d)} התראות נרשמו ב־30 יום</li>
      </ul>}</ReadState>
      <p className="adm29-note">קבלת הסיכום אצל הספק אינה אישור שהנמען קרא אותו.</p>
    </section>
    <Composer adminEmail={user?.email || ""} sources={summary?.sources || []} onSent={() => setRefresh(v => v + 1)} />

    <section className="adm29-panel" aria-label="היסטוריית דיוור">
      <h3>היסטוריית דיוור</h3>
      <ReadState state={camps} label="היסטוריית הדיוור">{() => <>
        {history.real.length ? null : <p className="adm29-note">אין עדיין שידורים בקריאה הזו.</p>}
        <ul className="adm29-rows">{history.real.slice(0, 25).map(row => <li key={row.id}>
          <span>{row.subject || "(ללא נושא)"}<small>{when(row.created_at)} · {row.segment_source || "כל הרשימה"} · {row.status}</small></span>
          <span className="adm29-num">{fmt(row.sent)}/{fmt(row.recipients)}{Number(row.failed) ? ` · ${fmt(row.failed)} נכשלו` : ""}</span>
        </li>)}</ul>
        <p className="adm29-ok">מיילי ברכה אוטומטיים: {fmt(history.welcome.sent)} נשלחו ב־{fmt(history.welcome.runs)} הרצות{history.welcome.failed ? `, ${fmt(history.welcome.failed)} נכשלו` : ""} · האחרון {when(history.welcome.last)}.</p>
        <p className="adm29-note">{fmt(history.emptyCount)} שורות ריקות (0 נמענים) נכתבו בידי תהליך הברכה השעתי ואינן מוצגות. לא נמחק דבר; זו החלטה הממתינה לך בשכבת העומק.</p>
        <p className="adm29-note">פתיחות והקלקות לנמען נשמרות ב־newsletter_sends וב־email_events דרך nl-track. לשתי הטבלאות אין כרגע מדיניות קריאה למנהל, ולכן הן אינן מוצגות כאן. נדרשת החלטה על קורא מנהל.</p>
      </>}</ReadState>
    </section>
  </div>;
}

function Composer({ adminEmail, sources, onSent }) {
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [purpose, setPurpose] = useState("site-updates");
  const [source, setSource] = useState("");
  const [testEmail, setTestEmail] = useState(adminEmail);
  const [dry, setDry] = useState(null);
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);
  const [confirm, setConfirm] = useState("");
  const [campaignKey, setCampaignKey] = useState("");
  const [rawHtml, setRawHtml] = useState(false);
  const html = useMemo(() => rawHtml ? String(text || "").trim() : bodyToHtml(text), [text, rawHtml]);
  const key = campaignKey.trim();
  const changeAudience = fn => value => { fn(value); setDry(null); setConfirm(""); };
  const gate = sendGate({ subject, html, dryRun: dry, purpose, source: source || null, confirmText: confirm, campaignKey: key });
  const run = async (kind, body) => {
    setBusy(kind); setResult(null);
    if (kind !== "test") { setDry(null); setConfirm(""); }
    try {
      const data = await sendNewsletter({ subject, html, purpose, source: source || null, campaignKey: CAMPAIGN_KEY_RE.test(key) ? key : null, ...(kind === "send" ? { expectedCount: dry?.count } : {}), ...body });
      if (kind === "dry") setDry({ ...data, purpose, source: source || null, campaign_key: CAMPAIGN_KEY_RE.test(key) ? key : null });
      setResult({ kind, data });
      if (kind === "send") onSent();
    } catch (error) { setResult({ kind, error: String(error?.message || error) }); }
    finally { setBusy(null); }
  };
  return <section className="adm29-panel" aria-label="קמפיין חדש" data-admin-composer="true">
    <h3>קמפיין חדש</h3>
    <div className="adm29-form">
      <label>נושא<input disabled={busy != null} value={subject} maxLength={200} onChange={e => changeAudience(setSubject)(e.target.value)} /></label>
      <div className="adm29-row">
        <label>קהל<select disabled={busy != null} value={purpose} onChange={e => changeAudience(setPurpose)(e.target.value)} data-admin-purpose="true">{PURPOSES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        <label>מקור הרשמה (לא חובה)<select disabled={busy != null} value={source} onChange={e => changeAudience(setSource)(e.target.value)}><option value="">כל המקורות</option>{sources.map(row => <option key={row.source} value={row.source}>{row.source}</option>)}</select></label>
      </div>
      <label>מזהה קמפיין יציב (אותו מזהה בכל פעימות המשלוח; לא משנים נוסח או קהל תחתיו)<input dir="ltr" disabled={busy != null} value={campaignKey} maxLength={64} placeholder="et-hazot-20261210" onChange={e => { setCampaignKey(e.target.value); setDry(null); setConfirm(""); }} data-admin-campaign-key="true" /></label>
      <label className="adm29-check"><input type="checkbox" disabled={busy != null} checked={rawHtml} onChange={e => { setRawHtml(e.target.checked); setDry(null); setConfirm(""); }} data-admin-raw-html="true" /> תוכן מאושר ב־HTML (קטע גוף בלבד: בלי מסמך שלם, בלי לוגו משלו; קישור שיתוף מסומן data-nl-share)</label>
      <label>{rawHtml ? "תוכן HTML" : "תוכן (שורה ריקה = פסקה חדשה; קישורים לאתר מקבלים מעקב אוטומטי)"}<textarea className={rawHtml ? "adm29-mono" : undefined} disabled={busy != null} value={text} onChange={e => { setText(e.target.value); setDry(null); setConfirm(""); }} /></label>
    </div>
    {dry?.preview_html ? <details open><summary>כך ייראה המייל המלא</summary><div className="adm29-preview" dir="rtl"><strong>{subject}</strong>
      <iframe title="תצוגת המייל מהשרת" sandbox="" referrerPolicy="no-referrer" srcDoc={dry.preview_html.replace(/<img\b[^>]*width="1"[^>]*>/gi, "")} />
    </div></details> : null}
    <div className="adm29-row">
      <button type="button" className="r29-btn is-quiet" disabled={busy != null} onClick={() => run("dry", { dryRun: true })} data-admin-dry-run="true">{busy === "dry" ? "סופר…" : "ספירת נמענים"}</button>
      <label className="adm29-form" style={{ flex: "1 1 220px" }}><input type="email" dir="ltr" disabled={busy != null} value={testEmail} onChange={e => setTestEmail(e.target.value)} aria-label="כתובת לשליחת ניסיון" /></label>
      <button type="button" className="r29-btn is-quiet" disabled={busy != null || !subject || !html || !testEmail} onClick={() => run("test", { testEmail })} data-admin-test-send="true">{busy === "test" ? "שולח…" : "שליחת ניסיון"}</button>
    </div>
    {dry ? <p className="adm29-ok" data-admin-dry-count={dry.count}>השרת סופר {fmt(dry.count)} נמענים זכאים לקהל הזה. בכל הרצה נשלחים עד {fmt(dry.max_per_run)}.</p> : null}
    {dry?.audit ? <div className={`${dry.audit.ok ? "adm29-ok" : "adm29-warn"} adm29-audit`} data-admin-audit={dry.audit.ok ? "ok" : "fail"}>
      {dry.audit.ok ? <p>ביקורת תוכן: תקין · לוגו אחד · קישור הסרה קיים · אין סימוני בדיקה.</p> : <><p>ביקורת תוכן: נמצאו בעיות. שליחה חסומה עד לתיקון.</p>
        <ul>{dry.audit.findings.map((f, i) => <li key={i}><bdi dir="ltr">{f.code}</bdi>{f.detail ? ` · ${f.detail}` : ""}</li>)}</ul></>}
    </div> : null}
    {dry?.campaign ? <p className="adm29-note" data-admin-campaign-progress="true">התקדמות הקמפיין: נשלחו {fmt(dry.campaign.done)} · ממתינים {fmt(dry.campaign.pending)} · לא ודאי {fmt(dry.campaign.uncertain)} · ניסיונות שנוצלו {fmt(dry.campaign.retry_exhausted)}{dry.campaign.pulse_active ? " · פעימה פעילה כעת" : ""}{dry.campaign.content === "changed" ? " · הנוסח שונה מהקמפיין (חסום)" : ""}. מי שלא ודאי או שנוצלו ניסיונותיו מחכה להחלטה ידנית ולא נשלח אוטומטית.</p> : null}
    {dry && dry.count > 0 ? <div className="adm29-warn" data-admin-send-gate="true">
      <p>{gate.ok || gate.batch ? `פעימה זו תגיע ל־${fmt(gate.batch)} אנשים` : "שליחה אמיתית"} ותירשם ב־newsletter_campaigns (עד {fmt(dry.max_per_run || 45)} בפעימה; פעימה אחת בכל רגע לקמפיין). {gate.batch ? <>כדי לאשר, הקלידו: <strong>{SEND_CONFIRM_WORD} {String(gate.batch)}</strong></> : <>{gate.reason}</>}</p>
      <div className="adm29-row adm29-form">
        <input value={confirm} onChange={e => setConfirm(e.target.value)} aria-label="אישור שליחה" data-admin-send-confirm="true" />
        <button type="button" className="r29-btn is-primary" disabled={!gate.ok || busy != null} onClick={() => run("send", {})} data-admin-send="true">{busy === "send" ? "שולח…" : "שליחה"}</button>
      </div>
      {dry.campaign?.pending > 0 ? <>
        <p>להמשך יומי אוטומטי עד להשלמת הקמפיין, הקלידו ״הפץ {dry.campaign.pending}״. יישמרו לפחות 20 הודעות לשירותי האתר.</p>
        <button type="button" className="r29-btn" disabled={busy != null || confirm !== `הפץ ${dry.campaign.pending}` || !sendGate({subject,html,dryRun:dry,purpose,source:source || null,campaignKey:key,confirmText:`${SEND_CONFIRM_WORD} ${gate.batch}`}).ok} onClick={()=>run("send",{approvedPending:dry.campaign.pending})}>אישור הפצה מתמשכת</button>
      </> : null}
    </div> : null}
    {result?.error ? <p className="adm29-warn" role="alert">הפעולה נכשלה: {result.error}</p> : null}
    {result?.kind === "test" && !result.error ? <p className="adm29-ok">{result.data?.ok ? `נשלח ניסיון ל־${testEmail}` : `הניסיון לא נשלח: ${result.data?.error || "לא ידוע"}`}</p> : null}
    {result?.data?.scheduled ? <p className="adm29-ok">אושר המשך יומי עבור {fmt(result.data.remaining)} נמענים.</p> : null}
    {result?.kind === "send" && !result.data?.scheduled && !result.error ? <p className={result.data?.complete ? "adm29-ok" : "adm29-warn"} data-admin-send-result="true">נשלחו {fmt(result.data?.sent)} · נכשלו {fmt(result.data?.failed)} · לא ודאי {fmt(result.data?.uncertain_total)} · ניסיונות שנוצלו {fmt(result.data?.retry_exhausted)} · נותרו {fmt(result.data?.remaining)} לפעימות הבאות{result.data?.stopped_early ? ` · נעצר: ${result.data.stopped_early}` : ""}{result.data?.complete ? " · הקמפיין הושלם." : "."} (מזהה {result.data?.campaign_key})</p> : null}
    <p className="adm29-note">השרת בודק מנהל, מטרה, פעילות והסרה בכל בקשה. כל מייל כולל קישור הסרה וכותרת List-Unsubscribe.</p>
  </section>;
}
