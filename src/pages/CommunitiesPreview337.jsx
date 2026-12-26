import React, { Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { gaugeDrawing } from "../components/gauges2029/RoyalGaugeSlot2029.jsx";
import { supabase } from "../lib/supabase.js";
import { mailRowToHubRaw, threadMails } from "../lib/community/communityHub2029.js";
import { redactGroupText } from "../lib/research/worldGroupSource.js";
import "./communitiesPreview337.css";

const Board = gaugeDrawing(() => import("../components/gauges2029/StatsBoard2029.jsx")); // the one board of /stats, only when its tab opens

// PREVIEW ONLY (337, 26.12.2026): communities, channels, threads, files and the closed community. Reads public readers only and writes nothing.
const day = at => new Date(at).toLocaleDateString("he-IL", { day: "numeric", month: "numeric", timeZone: "Asia/Jerusalem" });
const GROUPS = { "torat-haremez": "תורת הרמז", "gilui-yomi": "הגילוי היומי" };
const LIVE = { "or-geula": "אור הגאולה", "reality-code": "קוד המציאות" };
const TABS = [["channels", "קהילות וערוצים"], ["threads", "שרשורים וקבצים"], ["closed", "בלייז 888"], ["stats", "סטטיסטיקה"]];
const ROLES = [["guest", "אורח"], ["user", "משתמש רשום"], ["member", "חבר בקהילה"], ["admin", "מנהל"]];
const short = (text, n = 180) => { const t = String(text || "").replace(/[*_~]/g, "").replace(/\n\s*\n+/g, "\n").trim(); return t.length > n ? t.slice(0, n) + "…" : t; };

async function readPublic() {
  const [groups, mail, ...live] = await Promise.allSettled([
    supabase.rpc("world_group_source_arrivals_v2", { p_limit: 40, p_before: null }),
    supabase.rpc("community_mail_arrivals_v1", { p_limit: 40, p_before: null }),
    ...Object.keys(LIVE).map(channel => supabase.from("channel_updates").select("id,text,image_url,thumb_url,created_at,channel")
      .eq("channel", channel).eq("status", "live").eq("page_only", false).order("created_at", { ascending: false }).limit(12)),
  ]);
  const rows = result => result.status === "fulfilled" && !result.value.error ? result.value.data || [] : null;
  const g = rows(groups), m = rows(mail), l = live.map(rows);
  const channels = {};
  for (const key of Object.keys(GROUPS)) channels[key] = (g || []).filter(r => r.group_channel === key)
    .map(r => ({ id: r.id, text: r.body, at: r.created_at, who: r.contributor_name, media: r.media_url, thumb: r.thumb_url, kind: r.media_kind }));
  Object.keys(LIVE).forEach((key, i) => { channels[key] = (l[i] || []).map(r => ({ id: r.id, text: redactGroupText(r.text), at: r.created_at, who: null,
    media: /^https:/.test(r.image_url || "") ? r.image_url : null, thumb: r.thumb_url, kind: "image" })); });
  const mails = (m || []).map(mailRowToHubRaw).filter(Boolean);
  return { channels, threads: threadMails(mails.map(x => ({ ...x, kind: "mail_message" }))).filter(t => t.mails.length > 1),
    failed: !g || !m || l.some(x => !x) };
}

function Media({ row }) {
  if (!row.media) return null;
  if (row.kind === "video") return <video className="cm337-media" src={row.media} poster={row.thumb || undefined} controls preload="none" />;
  if (row.kind === "audio") return <audio className="cm337-audio" src={row.media} controls preload="none" />;
  return <img className="cm337-media" src={row.thumb || row.media} alt="קובץ שצורף להודעה" width="320" height="220" loading="lazy" decoding="async" />;
}

const Message = ({ row, reply }) => <li className={reply ? "cm337-msg cm337-reply" : "cm337-msg"}>
  <small>{[row.who, row.at && day(row.at)].filter(Boolean).join(" · ")}</small><p>{short(row.text)}</p><Media row={row} />
</li>;

// Synthetic. No message of any person appears here.
const DEMO_THREAD = [{ id: "a", who: "כותב לדוגמה", text: "הודעה מקורית בקבוצה, עם תמונה מצורפת.", file: "תמונה" },
  { id: "b", who: "חבר אחר לדוגמה", text: "תגובה לפי מזהה ההודעה המקורית.", reply: true }, { id: "c", who: "כותב לדוגמה", text: "תגובה שנייה, עם קובץ.", reply: true, file: "מסמך" }];
const DemoList = () => <ul>{DEMO_THREAD.map(m => <li key={m.id} className={m.reply ? "cm337-msg cm337-reply" : "cm337-msg"}>
  <small>{m.who}</small><p>{m.text}</p>{m.file && <span className="cm337-file">{m.file}</span>}</li>)}</ul>;

function Closed() {
  const [role, setRole] = useState("guest"), [joined, setJoined] = useState(false), [word, setWord] = useState("");
  const open = role === "admin" || role === "member" || (role === "user" && joined);
  return <section aria-labelledby="cm337-closed">
    <h2 id="cm337-closed">בלייז 888 · קהילה סגורה</h2>
    <p className="cm337-note">הדגמה עם תוכן לדוגמה. באתר עצמו הקהילה עוד לא קיימת; ההרשאות נבדקו על מסד מקומי נפרד.</p>
    <div className="cm337-row" role="group" aria-label="צפייה בתור">{ROLES.map(([key, label]) =>
      <button type="button" key={key} aria-pressed={role === key} onClick={() => { setRole(key); setJoined(false); setWord(""); }}>{label}</button>)}</div>
    <div className="cm337-gate">
      {role === "guest" && <p>הקהילה סגורה. נדרש חשבון רשום.</p>}
      {role === "user" && !joined && <form className="cm337-row" onSubmit={e => { e.preventDefault(); if (word.length >= 8) setJoined(true); }}>
        <label htmlFor="cm337-word">סיסמת הקהילה</label><input id="cm337-word" type="password" autoComplete="off" value={word} onChange={e => setWord(e.target.value)} />
        <button type="submit">כניסה</button><small>בהדגמה: כל 8 תווים</small></form>}
      {open && <DemoList />}
    </div>
    <p className="cm337-note">תוכן הקהילה אינו מופיע בדופק הציבורי, בטיקר, אצל רזיאל, בעץ, בשיתופים או במנועי החיפוש.</p>
  </section>;
}

export default function CommunitiesPreview337() {
  const [tab, setTab] = useState("channels"), [data, setData] = useState(null), [channel, setChannel] = useState("torat-haremez"), [board, setBoard] = useState("loading");
  useEffect(() => { let alive = true; readPublic().then(read => { if (alive) setData(read); }); return () => { alive = false; }; }, []);
  const names = { ...GROUPS, ...LIVE };
  return <Sod2029Shell surface="community" introVariant="compact" symbol={<NavigationIcon2029 name="community" />} eyebrow="קהילה" title="קהילות הארמון" description="ערוצים, שרשורים, קהילה סגורה ולוח הסטטיסטיקה במקום אחד.">
  <main className="cm337" data-tab={tab} dir="rtl">
    <nav className="cm337-row" aria-label="חלקי הפריוויו">{TABS.map(([key, label]) =>
      <button type="button" key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}</nav>
    <p className="cm337-status" role="status">{data ? (data.failed ? "חלק מהמקורות לא נקראו כרגע." : "") : "קורא קבוצות, ערוצים ומיילים…"}</p>

    {tab === "channels" && <section aria-labelledby="cm337-ch">
      <h2 id="cm337-ch">ערוצים ציבוריים</h2>
      <div className="cm337-row">{Object.entries(names).map(([key, label]) =>
        <button type="button" key={key} aria-pressed={channel === key} onClick={() => setChannel(key)}>{label} <span className="cm337-count">{data ? data.channels[key].length : ""}</span></button>)}</div>
      <p className="cm337-note">כי לה׳ המלוכה, גימטריות: ייפתח כאן אחרי אימות זהות והסרת מידע אישי.</p>
      <ul className="cm337-list">{data?.channels[channel].slice(0, 12).map(row => <Message key={row.id} row={row} />)}</ul>
      {data && !data.channels[channel].length && <p className="cm337-note">אין כרגע הודעות שמוצגות בערוץ הזה.</p>}
      <p className="cm337-row"><Link to="/gematria">מחשבון</Link></p>
    </section>}

    {tab === "threads" && <>
      <section aria-labelledby="cm337-mail"><h2 id="cm337-mail">שרשורי מייל</h2>
        {data?.threads.slice(0, 6).map(thread => <ul className="cm337-thread" key={thread.root}>
          {thread.mails.map((m, i) => <Message key={m.sourceRef} reply={i > 0} row={{ who: m.credit, at: m.arrivalAt, text: m.text }} />)}</ul>)}
        {data && !data.threads.length && <p className="cm337-note">אין כרגע שרשור מייל עם שתי הודעות או יותר.</p>}
      </section>
      <section aria-labelledby="cm337-wa"><h2 id="cm337-wa">שרשור וואטסאפ</h2>
        <p className="cm337-note">תוכן לדוגמה. התגובות האמיתיות שמורות ויוצגו אחרי שיאושר קורא הקהילה.</p><DemoList />
      </section>
    </>}

    {tab === "closed" && <Closed />}

    {tab === "stats" && <section aria-labelledby="cm337-st"><h2 id="cm337-st">לוח הסטטיסטיקה</h2>
      <Suspense fallback={<p className="cm337-status" role="status">פותח את לוח הסטטיסטיקה…</p>}><Board onState={setBoard} /></Suspense>
      {board === "ready" ? null : <p className="cm337-status" role="status">{board === "none" ? "המדים לא נקראו הפעם." : "קורא את המדים…"}</p>}
      <p><Link to="/stats">לדף הסטטיסטיקה המלא</Link></p>
    </section>}
  </main></Sod2029Shell>;
}
