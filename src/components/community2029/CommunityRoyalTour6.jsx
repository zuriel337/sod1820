// Royal Community — acceptance tour, version 6 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). PREVIEW ONLY (owner-review build).
// The royal stream is the front of the community, with a one-touch switch to the chat look. Both looks draw the SAME units from the SAME readers' rows and use the SAME message
// component (LiveMessage); a conversation appears only where the source proved a reply link (mail thread key / parent, community parent_id). View only: no write, no send, no live connection.
// URL: /community?view=tour6[&mode=stream|chat][&room=front|square|depth|researcher][&site=0][&who=<name>][&thread=<id>][&n=<more>][&num=<number>][&r=<slug>]
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { applySeo } from "../../lib/seo.js";
import { tourEntries, researchers, communityEntries } from "../../lib/community/communityRoyalTour2029.js";
import { dayKey, dayLabel } from "../../lib/community/communityRoyal2029.js";
import { showSitePublications } from "../../lib/community/siteVsCommunity2029.js";
import { normalizeCommunityRow } from "../../lib/community/communityArchive.js";
import streamSnapshot from "../../lib/community/communityStreamSnapshot2029.json" with { type: "json" };
import { MODES6, DEFAULT_MODE6, isMode6, ROOMS6, isRoom6, PAGE6, admitMail, admitChat, fromEntry, buildUnits, byDay6, streamWindow6, writersOf6 } from "../../lib/community/communityRoyalTour6.js";
import { numbersOfUnit } from "../../lib/community/communityRoyalTour6Findings.js";
import { Msg6, ThreadHead6, FindingLine6 } from "./RoyalT6Parts2029.jsx";
import Thread6 from "./RoyalT6Thread2029.jsx";
import { Reply6Context, ReplyHost6 } from "./RoyalT6Reply2029.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { communityActionsLocked } from "../../lib/publicLaunch2029.js";
import { publishCommunityMessage } from "../../lib/community/communityArchive.js";
import { communityShareOwnWords } from "../../lib/community/communityShareHandoff.js";
import { communityAccountReturnHref } from "../../lib/community/communityPersonNavigation.js";
import { replyMode, submitReply } from "../../lib/community/communityRoyalTour6Reply.js";
import { HallSquare } from "./RoyalT4Hall2029.jsx";
import Researcher from "./RoyalT3Researcher2029.jsx";
import Findings from "./RoyalTourFindings2029.jsx";
import { WeekClock } from "./CommunityRoyalFigures2029.jsx";
import { useMetrics } from "./RoyalTourMetrics2029.jsx";
import "../experience2029/royal2029.css";
import "../../pages/community2029.css";
import "./communityRoyalTour2029.css";
import "./communityRoyalTour3.css";
import "./communityRoyalTour4.css";
import "./communityRoyalTour6.css";

// The stream: real mail (every row admitted one by one), real community messages with their replies, and the public sources of the "now" window.
// The hand-entered sample rows of the first tour (gm-, cm-, ml-) are not part of it.
function useStream() {
  return useMemo(() => {
    const mail = streamSnapshot.mail.map(admitMail);
    const chat = [...streamSnapshot.chat, ...streamSnapshot.chatReplies].map(r => admitChat(r, normalizeCommunityRow));
    const now = tourEntries().filter(e => !/^(ml|gm|cm)-/.test(e.id) && e.source !== "mail").map(fromEntry);
    return [...mail, ...chat, ...now].filter(Boolean);
  }, []);
}

const anchorOf = id => "t6-u-" + String(id).replace(/[^\w-]/g, "_");

function Unit({ unit, mode, onOpen, onNumber }) {
  const win = mode === "chat" ? { head: unit.msgs.slice(0, 1), gap: 0, tail: unit.msgs.slice(1) } : streamWindow6(unit);
  const numbers = numbersOfUnit(unit);
  return <article className="t6-unit" id={anchorOf(unit.id)} data-thread={unit.thread || undefined} data-kind={unit.site ? "site" : "community"} data-count={unit.count}>
    <ThreadHead6 unit={unit} />
    {unit.thread && unit.subject && <h3 className="t6-subject t6-thread-subject" dir="auto">{unit.subject}</h3>}
    {win.head.map((item, i) => <Msg6 key={item.msg.id} unit={unit} item={item} index={i} />)}
    {(win.gap > 0 || win.tail.length > 0) && <div className={mode === "chat" ? "t6-replies sod29-community-replies" : "t6-spine"}>
      {win.gap > 0 && <button type="button" className="t6-gap" data-open-thread={unit.id} onClick={() => onOpen(unit.id)}>עוד {win.gap} הודעות בשרשור</button>}
      {win.tail.map((item, i) => <Msg6 key={item.msg.id} unit={unit} item={item} index={i + 1} />)}
    </div>}
    {unit.thread && <p className="t6-open"><button type="button" data-open-thread={unit.id} onClick={() => onOpen(unit.id)}>פתיחת השרשור המלא · {unit.count} הודעות</button></p>}
    {numbers.length > 0 && <FindingLine6 numbers={numbers} onOpen={onNumber} />}
  </article>;
}

export default function CommunityRoyalTour6() {
  const [params, setParams] = useSearchParams();
  const all = useMemo(() => tourEntries(), []);
  const messages = useStream();
  const showSite = showSitePublications(params);
  const mode = isMode6(params.get("mode")) ? params.get("mode") : DEFAULT_MODE6;
  const room = isRoom6(params.get("room")) || params.get("room") === "researcher" ? params.get("room") : "front";
  const who = params.get("who") || null;
  const shown = Math.max(PAGE6, Number(params.get("n")) || PAGE6);
  const people = useMemo(() => communityEntries(all), [all]);
  const slug = params.get("r") || researchers(people)[0]?.slug;
  const metrics = useMetrics({ manager: false, wantsSample: false });
  const openedHere = useRef(false), savedY = useRef(null);
  // Writing a reply, as in the chat: the same composer under the message. Preview only: the text becomes a local draft in the conversation and is never sent.
  const [target, setTarget] = useState(null), [drafts, setDrafts] = useState([]);
  const replyApi = useMemo(() => ({
    onReply: row => setTarget({ id: row.id, authorName: row.authorName || "חבר הקהילה", quote: row.quote || "" }),
    draftsFor: id => drafts.filter(d => d.parentId === id),
  }), [drafts]);
  const { user, profile, isAdmin, loading: authLoading, verified: authVerified } = useAuth();
  const mode6 = replyMode({ locked: communityActionsLocked(isAdmin), loading: authLoading, user, verified: authVerified });
  const sendReply = async (text, plainLength) => {
    const res = await submitReply({ mode: mode6, body: text.trim(), plainLength, ownWords: communityShareOwnWords(text), parentId: target.id,
      authorName: profile?.display_name || profile?.username || null, publish: publishCommunityMessage });
    if (res.row) { setDrafts(cur => [...cur, res.row]); setTarget(null); }
    return res;
  };

  const units = useMemo(() => buildUnits(showSite ? messages : messages.filter(m => m.kind !== "site")), [messages, showSite]);
  const writers = useMemo(() => writersOf6(units), [units]);
  const list = useMemo(() => (who ? units.filter(u => u.msgs.some(x => x.msg.writer === who)) : units), [units, who]);
  const days = useMemo(() => byDay6(list.slice(0, shown), dayKey), [list, shown]);
  const threadId = params.get("thread");
  const open = useMemo(() => (threadId ? units.find(u => u.id === threadId) || null : null), [units, threadId]);
  const depthNumber = Number(params.get("num")) || 1237;
  const marks = useMemo(() => new Set(people.filter(e => e.slug === slug).map(e => String(dayKey(e.at)).slice(0, 10))), [people, slug]);

  useEffect(() => { applySeo({ title: "סיור קבלה — קהילת הרמז", description: "סיור קבלה פרטי.", path: "/community?view=tour6", noindex: true }); }, []);
  const patch = useCallback((fn, replace = true) => { const next = new URLSearchParams(params); fn(next); setParams(next, { replace, preventScrollReset: true }); }, [params, setParams]);
  const openThread = useCallback(id => { openedHere.current = true; const row = document.getElementById(anchorOf(id)); savedY.current = row ? { id: row.id, top: row.getBoundingClientRect().top } : null; patch(n => n.set("thread", id), false); }, [patch]);
  const closeThread = useCallback(() => {
    if (openedHere.current) { openedHere.current = false; history.back(); } else patch(n => n.delete("thread"));
  }, [patch]);
  const returnTo = useCallback(() => document.getElementById(anchorOf(threadId))?.querySelector("[data-open-thread]") || document.getElementById(anchorOf(threadId)), [threadId]);
  const openNumber = n => patch(nx => { nx.set("room", "depth"); nx.set("num", String(n)); }, false);
  const setRoom = r => patch(n => { n.set("room", r); n.delete("thread"); });

  return <Reply6Context.Provider value={replyApi}><section className="r29 rt t4 t6" dir="rtl" lang="he" data-mode={mode} data-room={room} data-community-mode="tour6-preview">
    <header className="t6-masthead">
      <span className="rt-gleam" aria-hidden="true" />
      <p className="rt-seal"><span aria-hidden="true">◆</span> קהילת הרמז <span aria-hidden="true">◆</span></p>
      <h1>{room === "square" || room === "researcher" ? "כיכר החוקרים" : room === "depth" ? "העמקה במחקר" : "הגילויים של כולנו"}</h1>
    </header>
    <div className="t6-bar">
      <nav className="rt-chapters t4-rooms" aria-label="חדרים">
        {ROOMS6.map(([id, label]) => <button key={id} type="button" aria-current={id === room || (id === "square" && room === "researcher") ? "true" : undefined} onClick={() => setRoom(id)}>{label}</button>)}
      </nav>
      {room === "front" && <div className="t6-mode" role="group" aria-label="צורת תצוגה" data-on={mode}>
        <i aria-hidden="true" />
        {MODES6.map(m => <button key={m.id} type="button" aria-pressed={m.id === mode} onClick={() => patch(n => n.set("mode", m.id))}>{m.label}</button>)}
      </div>}
    </div>

    {room === "front" && <>
      <div className="t3-site t4-site">
        <button type="button" role="switch" aria-checked={showSite} onClick={() => patch(n => (showSite ? n.set("site", "0") : n.delete("site")))}><i aria-hidden="true" /><span>פרסומי האתר</span><b>{showSite ? "מוצגים" : "מוסתרים"}</b></button>
      </div>
      <div className="t6-layout">
        <main className="t6-main" id="rt-main">
          {who && <p className="t6-filter" role="status">שיחות של {who} <button type="button" onClick={() => patch(n => { n.delete("who"); n.delete("n"); })}>הצגת כולן</button></p>}
          {days.map(d => <section key={d.key} className="t6-day-block" aria-label={dayLabel(d.key)}>
            <h2 className="t6-day"><span>{dayLabel(d.key)}</span></h2>
            {d.list.map(u => <Unit key={u.id} unit={u} mode={mode} onOpen={openThread} onNumber={openNumber} />)}
          </section>)}
          {list.length > shown && <p className="t6-more"><button type="button" onClick={() => patch(n => n.set("n", String(shown + PAGE6)))}>עוד שיחות</button></p>}
          {list.length === 0 && <p className="t4-empty">אין הודעות להצגה.</p>}
        </main>
        <aside className="t6-aside" aria-label="כותבים ושעות">
          <div className="t6-writerlist" role="group" aria-label="סינון לפי כותב">
            <button type="button" aria-pressed={!who} onClick={() => patch(n => { n.delete("who"); n.delete("n"); })}>כולם</button>
            {writers.slice(0, 14).map(w => <button key={w.key} type="button" aria-pressed={who === w.name} onClick={() => patch(n => { n.set("who", w.name); n.delete("n"); })}>{w.name}<small>{w.n}</small></button>)}
          </div>
          <div className="t6-clock"><WeekClock quiet /></div>
        </aside>
      </div>
    </>}

    {room === "square" && <main className="t4-main" id="rt-main"><HallSquare entries={people} onOpen={s => patch(n => { n.set("room", "researcher"); n.set("r", s); })} /></main>}
    {room === "researcher" && <main className="t4-main" id="rt-main"><Researcher entries={people} viewer={{}} slug={slug} look="hall" metrics={metrics} marks={marks} onPick={s => patch(n => n.set("r", s))} onSquare={() => setRoom("square")} /></main>}
    {room === "depth" && <main className="t6-depth" id="rt-main">
      <p className="t6-depth-note">רשימות המחקר: לפי מספר, לפי חוקר ולפי נושא. הן להעמקה, ואינן חלק מזרם ההודעות.</p>
      <Findings number={depthNumber} onNumber={n => patch(nx => nx.set("num", String(n)))} viewer={{}} />
      <h2 className="t6-depth-h">לפי חוקר</h2>
      <p className="t6-chips">{researchers(people).map(r => <button key={r.slug} type="button" onClick={() => patch(n => { n.set("room", "researcher"); n.set("r", r.slug); })}>{r.name}</button>)}</p>
      <h2 className="t6-depth-h">לפי נושא</h2>
      <p className="t6-chips">{all.filter(e => e.source === "convergence" && e.link).map(e => <a key={e.id} href={e.link}>{e.title}</a>)}</p>
    </main>}

    <ReplyHost6 target={target} mode={mode6} loginHref={`/login?returnTo=${encodeURIComponent(communityAccountReturnHref(window.location))}`} scope={open ? "sheet" : undefined} onCancel={() => setTarget(null)} onSend={sendReply} />
    {open && <Thread6 key={open.id} unit={open} onClose={closeThread} returnTo={returnTo} restoreY={() => { const y = savedY.current; savedY.current = null; return y; }} />}
  </section></Reply6Context.Provider>;
}
