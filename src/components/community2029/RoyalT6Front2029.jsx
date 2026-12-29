// Royal Community — the front of the stream (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224): the royal stream with a one-touch switch to the chat look, over rows that a caller hands in.
// Both looks draw the SAME units and use the SAME message component (LiveMessage); a conversation appears only where the source proved a reply link. It reads nothing itself:
// the review tour passes frozen rows and the room views, the live page passes the existing public readers' rows. A reply goes through the chat's own lock, sign-in and publisher.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { applySeo } from "../../lib/seo.js";
import { dayKey, dayLabel } from "../../lib/community/communityRoyal2029.js";
import { showSitePublications } from "../../lib/community/siteVsCommunity2029.js";
import { saveReturn, readReturn, communityHrefOf, returnStore } from "../../lib/community/communityRoyalTour6Return.js";
import { publicSpeakerName } from "../../lib/publicIdentity.js";
import { MODES6, DEFAULT_MODE6, isMode6, ROOMS6, isRoom6, PAGE6, buildUnits, byDay6, streamWindow6, writersOf6 } from "../../lib/community/communityRoyalTour6.js";
import { newestByArea, readSeen, writeSeen, unseenCounts, markSeen, firstVisit, seenStore } from "../../lib/community/communityRoyalTour6Seen.js";
import { Msg6, ThreadHead6 } from "./RoyalT6Parts2029.jsx";
import Menu6 from "./RoyalT6Menu2029.jsx";
import Thread6 from "./RoyalT6Thread2029.jsx";
import { Reply6Context, ReplyHost6 } from "./RoyalT6Reply2029.jsx";
import { DEFAULT_SPACE, SPACE_PARAM, isSpace, filterUnits } from "../../lib/community/communitySpaces.js";
import CommunitySpacesBar from "./CommunitySpacesBar.jsx";
import { SPACES_ON, SPACES_LOOKS } from "../../lib/community/communitySpacesOpen.js";
import "./communitySpacesLooks.css";
import { useAuth } from "../../lib/AuthContext.jsx";
import { communityActionsLocked } from "../../lib/publicLaunch2029.js";
import { publishCommunityMessage } from "../../lib/community/communityArchive.js";
import { communityShareOwnWords } from "../../lib/community/communityShareHandoff.js";
import { communityAccountReturnHref } from "../../lib/community/communityPersonNavigation.js";
import { replyMode, submitReply } from "../../lib/community/communityRoyalTour6Reply.js";
import "../experience2029/royal2029.css";
import "./communityRoyalTour2029.css";
import "./communityRoyalTour3.css";
import "./communityRoyalTour4.css";
import "../../pages/community2029.css";
import "./communityRoyalTour6.css";

// Operation Visibility Law: a loading line that stays on screen, with the real stage and the seconds that have passed.
function Loading6() {
  const [sec, setSec] = useState(0);
  useEffect(() => { const t = setInterval(() => setSec(n => n + 1), 1000); return () => clearInterval(t); }, []);
  return <p className="t6-loading" role="status" aria-live="polite">קוראים את השיחות מהקהילה, מהמיילים ומהקבוצות · {sec} שנ׳</p>;
}

// With the gate on, the controls around the stream are plain words (a gold line marks the chosen one), not boxes; closed, they are the Royal family's own chips and buttons exactly as before.
const WORD = SPACES_ON ? "t6-word" : "r29-chip", WORD_BTN = SPACES_ON ? "t6-word" : "r29-btn";
const SPACE_TITLES = Object.freeze({ chat: "שיחות הקהילה", discussions: "דיונים מכל האתר", groups: "קבוצות וערוצים", discoveries: "גילויים" });
const anchorOf = id => "t6-u-" + String(id).replace(/[^\w-]/g, "_");

function Unit({ unit, mode, onOpen, onNumber, findings }) {   // findings: { numbersOf, Line } (the review tour) or null (live)
  const win = mode === "chat" ? { head: unit.msgs.slice(0, 1), gap: 0, tail: unit.msgs.slice(1) } : streamWindow6(unit);
  const numbers = findings ? findings.numbersOf(unit) : [];
  return <article className="t6-unit" id={anchorOf(unit.id)} data-thread={unit.thread || undefined} data-kind={unit.site ? "site" : "community"} data-count={unit.count}>
    <ThreadHead6 unit={unit} />
    {unit.thread && unit.subject && <h3 className="t6-subject t6-thread-subject" dir="auto">{unit.subject}</h3>}
    {win.head.map((item, i) => <Msg6 key={item.msg.id} unit={unit} item={item} index={i} />)}
    {(win.gap > 0 || win.tail.length > 0) && <div className={mode === "chat" ? "t6-replies sod29-community-replies" : "t6-spine"}>
      {win.gap > 0 && <button type="button" className="t6-gap" data-open-thread={unit.id} onClick={() => onOpen(unit.id)}>עוד {win.gap} הודעות בשרשור</button>}
      {win.tail.map((item, i) => <Msg6 key={item.msg.id} unit={unit} item={item} index={i + 1} />)}
    </div>}
    {unit.thread && <p className="t6-open"><button type="button" data-open-thread={unit.id} onClick={() => onOpen(unit.id)}>פתיחת השרשור המלא · {unit.count} הודעות</button></p>}
    {numbers.length > 0 && <findings.Line numbers={numbers} onOpen={onNumber} />}
  </article>;
}

export default function Front6({ messages, status = "ready", hasMore = false, onMore = null, rooms = null, asideExtra = null, findings = null, seo, live = false, notice = "", classic = false, onThread = null, threadState = null }) {
  const [params, setParams] = useSearchParams();
  const showSite = showSitePublications(params);
  const mode = isMode6(params.get("mode")) ? params.get("mode") : DEFAULT_MODE6;
  const room = rooms && (isRoom6(params.get("room")) || params.get("room") === "researcher") ? params.get("room") : "front";
  const who = params.get("who") || null;
  const shown = Math.max(PAGE6, Number(params.get("n")) || PAGE6);
  const openedHere = useRef(false), savedY = useRef(null);
  // Writing a reply, as in the chat: the same composer under the message. Preview only: the text becomes a local draft in the conversation and is never sent.
  const [target, setTarget] = useState(null), [drafts, setDrafts] = useState([]);
  const replyApi = useMemo(() => ({
    onReply: row => setTarget({ id: row.id, authorName: publicSpeakerName(row.authorName) || "חבר הקהילה", quote: row.quote || "" }),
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
  // The inner space of the one community (closed until the community is opened): a view over the same units, decided by where each thread comes from.
  const space = SPACES_ON && isSpace(params.get(SPACE_PARAM)) ? params.get(SPACE_PARAM) : DEFAULT_SPACE;
  const spaceUnits = useMemo(() => (SPACES_ON ? filterUnits(units, space) : units), [units, space]);
  const writers = useMemo(() => writersOf6(units), [units]);
  // The marks of the two areas: what came in since the reader last looked. The seen times live in this device's storage; the first visit marks nothing.
  const visible = useMemo(() => (showSite ? messages : messages.filter(m => m.kind !== "site")), [messages, showSite]);
  const newest = useMemo(() => newestByArea(visible), [visible]);
  const [seen, setSeen] = useState(() => readSeen(seenStore()));
  useEffect(() => { if (status !== "ready" || seen || (newest.chat == null && newest.remez == null)) return; const first = firstVisit(newest); writeSeen(seenStore(), first); setSeen(first); }, [status, seen, newest]);
  const marks = useMemo(() => unseenCounts(visible, seen, { hasMore }), [visible, seen, hasMore]);
  const looked = useCallback(areas => setSeen(cur => { const next = markSeen(cur, newest, areas); writeSeen(seenStore(), next); return next; }), [newest]);
  // Leaving the page counts as having looked at the stream; the chat's mark stays until its entry is opened.
  const newestRef = useRef(newest); newestRef.current = newest;
  useEffect(() => {
    const keep = () => { const cur = readSeen(seenStore()); if (cur) writeSeen(seenStore(), markSeen(cur, newestRef.current, ["remez"])); };
    const hide = () => { if (document.visibilityState === "hidden") keep(); };
    document.addEventListener("visibilitychange", hide); window.addEventListener("pagehide", keep);
    return () => { document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", keep); keep(); };
  }, []);
  const whoSlug = who ? writers.find(w => w.name === who)?.slug || null : null;
  const list = useMemo(() => (who ? spaceUnits.filter(u => u.msgs.some(x => x.msg.writer === who)) : spaceUnits), [spaceUnits, who]);
  const days = useMemo(() => byDay6(list.slice(0, shown), dayKey), [list, shown]);
  const threadId = params.get("thread");
  const open = useMemo(() => (threadId ? units.find(u => u.id === threadId) || null : null), [units, threadId]);

  useEffect(() => { applySeo(seo); }, [seo]);
  const loc = useLocation();
  // The thread that opens asks for its own missing messages (mail pages, deeper replies), once, only when it is opened.
  useEffect(() => { if (open && onThread) onThread(open); }, [open?.id, onThread]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Exact return from the classic chat: the address was restored by the link; here the row that was in sight is brought back to where it was, loading older pages until it exists.
  const back = useRef(params.get("ret") === "1" ? readReturn(returnStore(), "stream") : null);
  const backTries = useRef(0);
  useEffect(() => {
    const spot = back.current;
    if (!spot) return;
    if (params.get("ret") === "1") { const next = new URLSearchParams(params); next.delete("ret"); setParams(next, { replace: true, preventScrollReset: true }); }
    const el = spot.anchor && document.getElementById(spot.anchor.id);
    if (el) { const d = el.getBoundingClientRect().top - spot.anchor.top; if (Math.abs(d) > 1) window.scrollBy(0, d); if (status === "ready") back.current = null; }
    else if (!spot.anchor) { window.scrollTo(0, spot.y); if (status === "ready") back.current = null; }
    else if (status === "ready" && hasMore && onMore && backTries.current < 8) { backTries.current += 1; onMore(); }
    else if (status === "ready") back.current = null;
  }, [status, hasMore, messages.length, units.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  const leave = () => {
    const rows = [...document.querySelectorAll(".t6-unit")];
    const seen = rows.find(r => r.getBoundingClientRect().bottom > 80);
    saveReturn(returnStore(), "stream", { href: communityHrefOf(loc.pathname, loc.search), y: window.scrollY, anchor: seen ? { id: seen.id, top: seen.getBoundingClientRect().top } : null });
  };
  // Gradual loading: the next page is read when the end of the list comes near; the button stays for anyone who prefers it.
  const sentinel = useRef(null);
  const wantMore = useRef(null), busyMore = useRef(false);
  wantMore.current = async () => {
    if (busyMore.current) return;
    if (list.length > shown) { patch(n => n.set("n", String(shown + PAGE6))); return; }
    if (!onMore || !hasMore) return;
    busyMore.current = true;
    try { await onMore(); patch(n => n.set("n", String(shown + PAGE6))); } finally { busyMore.current = false; }
  };
  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) wantMore.current?.(); }, { rootMargin: "700px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [status, list.length, shown, hasMore]);
  // The latest address, not the one of the render that made this function: the gradual loading finishes later and must not undo what the reader did meanwhile (an opened thread, a space).
  const latest = useRef(params); latest.current = params;
  // A gradual load that finishes after the reader left for the main chat must not pull the address back to the stream.
  const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const patch = useCallback((fn, replace = true) => { if (!alive.current) return; const next = new URLSearchParams(latest.current); fn(next); setParams(next, { replace, preventScrollReset: true }); }, [setParams]);
  const openThread = useCallback(id => { openedHere.current = true; const row = document.getElementById(anchorOf(id)); savedY.current = row ? { id: row.id, top: row.getBoundingClientRect().top } : null; patch(n => n.set("thread", id), false); }, [patch]);
  const closeThread = useCallback(() => {
    if (openedHere.current) { openedHere.current = false; history.back(); } else patch(n => n.delete("thread"));
  }, [patch]);
  const returnTo = useCallback(() => document.getElementById(anchorOf(threadId))?.querySelector("[data-open-thread]") || document.getElementById(anchorOf(threadId)), [threadId]);
  const openNumber = n => patch(nx => { nx.set("room", "depth"); nx.set("num", String(n)); }, false);
  const setRoom = r => patch(n => { n.set("room", r); n.delete("thread"); });

  return <Reply6Context.Provider value={replyApi}><section className={`r29 rt t4 t6${SPACES_ON ? " t6-one" : ""}`} dir="rtl" lang="he" data-mode={mode} data-room={room} data-look={SPACES_ON ? (SPACES_LOOKS && params.get("look") === "c" ? "c" : "auto") : undefined} data-community-mode={live ? "stream-live" : "tour6-preview"}>
    <header className="t6-masthead">
      <span className="rt-gleam" aria-hidden="true" />
      <p className="rt-seal"><span aria-hidden="true">◆</span> קהילת הרמז <span aria-hidden="true">◆</span></p>
      <h1>{room === "square" || room === "researcher" ? "כיכר החוקרים" : room === "depth" ? "העמקה במחקר" : SPACES_ON && space !== DEFAULT_SPACE ? SPACE_TITLES[space] : "הגילויים של כולנו"}</h1>
    </header>
    {SPACES_ON && room === "front" && <CommunitySpacesBar current={space} fresh={marks.chat.n + marks.remez.n > 0} onChat={() => { leave(); looked(["chat"]); }} />}
    {SPACES_LOOKS && room === "front" && <p className="cs-looks" role="group" aria-label="חלופות עיצוב (תצוגה מקדימה)"><span>תצוגה</span>
      {[["", "ברירת מחדל · א׳ בנייד, ב׳ במחשב"], ["c", "פנקס · אפשרות עתידית"]].map(([id, name]) => <button key={id} type="button" className="t6-word" aria-pressed={(params.get("look") || "") === id} onClick={() => patch(n => (id ? n.set("look", id) : n.delete("look")))}>{name}</button>)}</p>}
    <div className="t6-bar">
      {rooms && <nav className="rt-chapters t4-rooms" aria-label="חדרים">
        {ROOMS6.map(([id, label]) => <button key={id} type="button" aria-current={id === room || (id === "square" && room === "researcher") ? "true" : undefined} onClick={() => setRoom(id)}>{label}</button>)}
      </nav>}
      {classic && !SPACES_ON && <Menu6 marks={marks} onChat={() => { leave(); looked(["chat"]); }} onRemez={() => { looked(["remez"]); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} />}
      {room === "front" && <div className="t6-mode" role="group" aria-label="צורת תצוגה" data-on={mode}>
        <i aria-hidden="true" />
        {MODES6.map(m => <button key={m.id} type="button" className={WORD_BTN} aria-pressed={m.id === mode} onClick={() => patch(n => n.set("mode", m.id))}>{m.label}</button>)}
      </div>}
    </div>

    {room === "front" && <>
      <div className="t3-site t4-site">
        <button type="button" className={WORD} role="switch" aria-checked={showSite} onClick={() => patch(n => (showSite ? n.set("site", "0") : n.delete("site")))}><i aria-hidden="true" /><span>פרסומי האתר</span><b>{showSite ? "מוצגים" : "מוסתרים"}</b></button>
      </div>
      <div className="t6-layout">
        <main className="t6-main" id="rt-main" data-few={SPACES_ON && list.length < 3 ? "true" : undefined}>
          {who && <p className="t6-filter" role="status">שיחות של {who} <button type="button" className="r29-btn" onClick={() => patch(n => { n.delete("who"); n.delete("n"); })}>הצגת כולן</button>
            {whoSlug && <Link className="r29-btn is-primary" to={`/community/researcher/${encodeURIComponent(whoSlug)}`}>הדף של {who}</Link>}</p>}
          {days.map(d => <section key={d.key} className="t6-day-block" aria-label={dayLabel(d.key)}>
            <h2 className="t6-day"><span>{dayLabel(d.key)}</span></h2>
            {d.list.map(u => <Unit key={u.id} unit={u} mode={mode} onOpen={openThread} onNumber={openNumber} findings={findings} />)}
          </section>)}
          {notice && <p className="t6-notice" role="status">{notice} {onMore && <button type="button" onClick={onMore}>ניסיון נוסף</button>}</p>}
          {status === "loading" && <Loading6 />}
          {status === "error" && <p className="t4-empty" role="alert">לא הצלחנו לטעון את השיחות כרגע. {onMore && <button type="button" onClick={onMore}>ניסיון נוסף</button>} {classic && <Link to="/community" onClick={leave}>אפשר לעבור לצ׳אט הקלאסי.</Link>}</p>}
          {(list.length > shown || (hasMore && status !== "loading")) && <p className="t6-more" ref={sentinel}><button type="button" className="r29-btn" onClick={() => wantMore.current?.()}>עוד שיחות</button></p>}
          {list.length === 0 && status === "ready" && <p className="t4-empty">אין הודעות להצגה.</p>}
        </main>
        <aside className="t6-aside" aria-label="כותבים ושעות">
          <div className="t6-writerlist" role="group" aria-label="סינון לפי כותב">
            <button type="button" className={WORD} aria-pressed={!who} onClick={() => patch(n => { n.delete("who"); n.delete("n"); })}>כולם</button>
            {writers.slice(0, 14).map(w => <button key={w.key} type="button" className={WORD} aria-pressed={who === w.name} onClick={() => patch(n => { n.set("who", w.name); n.delete("n"); })}>{w.name}<small>{w.n}</small></button>)}
          </div>
          <p className="t6-square"><Link className={WORD} to="/community/researchers">כיכר החוקרים והכותבים</Link></p>
          {asideExtra && (SPACES_ON
            ? <details className="t6-clock t6-clock-fold"><summary className="t6-word" data-action-id="talk.clock">שעון הפעילות</summary>{asideExtra}</details>
            : <div className="t6-clock">{asideExtra}</div>)}
        </aside>
      </div>
    </>}

    {rooms && room !== "front" && rooms(room, { patch, params, setRoom })}

    <ReplyHost6 target={target} mode={mode6} loginHref={`/login?returnTo=${encodeURIComponent(communityAccountReturnHref(window.location))}`} scope={open ? "sheet" : undefined} onCancel={() => setTarget(null)} onSend={sendReply} />
    {open && <Thread6 key={open.id} unit={open} note={threadState && threadState.id === open.id ? threadState : null} onClose={closeThread} returnTo={returnTo} restoreY={() => { const y = savedY.current; savedY.current = null; return y; }} />}
  </section></Reply6Context.Provider>;
}
