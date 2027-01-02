import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { publicSpeakerName } from "../../lib/publicIdentity.js";
import { LIVE_ACTION_NAMES, joinLive, liveItemHref, liveRoomOfPath, liveState, readLive, removeLive, stopLive } from "../../lib/community/liveParticipation2029.js";
import "./liveStream2029.css";

// The live stream inside "כאן" and "עכשיו": what people who chose to join are looking at now, for this room or for the whole palace.
// While the stream is closed on the server nothing at all is drawn.
const REFRESH_MS = 60000;
const ago = at => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(at).getTime()) / 60000));
  if (minutes < 1) return "עכשיו";
  if (minutes < 60) return "לפני " + minutes + " דק׳";
  return "לפני " + Math.round(minutes / 60) + " שע׳";
};

export default function LiveStream2029({ onNavigate }) {
  const room = liveRoomOfPath(useLocation().pathname);
  const auth = useAuth();
  const uid = auth.user?.id && auth.user.is_anonymous !== true ? auth.user.id : null;
  const [me, setMe] = useState(null), [rows, setRows] = useState(null), [scope, setScope] = useState(room ? "room" : "palace");
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState("");
  const turn = useRef(0), own = useId();
  const wanted = scope === "room" ? room : null;

  useEffect(() => { let live = true; liveState().then(state => { if (live) setMe(state); }).catch(() => { if (live) setMe({ open: false }); }); return () => { live = false; }; }, [uid]);
  useEffect(() => { setScope(room ? "room" : "palace"); }, [room]);
  const read = useCallback(async () => {
    const now = ++turn.current;
    try { const next = await readLive(wanted); if (now === turn.current) { setRows(next); setProblem(""); } }
    catch { if (now === turn.current) setProblem("הזרם החי לא נטען."); }
  }, [wanted, uid]);
  useEffect(() => {
    if (!me?.open) return undefined;
    setRows(null); read();
    const timer = setInterval(() => { if (document.visibilityState === "visible") read(); }, REFRESH_MS);
    return () => { clearInterval(timer); turn.current++; };
  }, [me?.open, read]);

  if (!me?.open) return null;
  const act = async work => {
    setBusy(true); setProblem("");
    try { const state = await work(); if (state && typeof state === "object") setMe(state); setAsking(false); await read(); }
    catch { setProblem("הפעולה לא הושלמה. אפשר לנסות שוב."); }
    finally { setBusy(false); }
  };

  return <section className="r29-live" aria-labelledby={own + "title"}>
    <h3 id={own + "title"}>שידור חי</h3>
    {room ? <div className="r29-live-scope" role="group" aria-label="היקף השידור">
      <button type="button" className="r29-btn" aria-pressed={scope === "room"} onClick={() => setScope("room")}>בחדר הזה</button>
      <button type="button" className="r29-btn" aria-pressed={scope === "palace"} onClick={() => setScope("palace")}>בכל הארמון</button>
    </div> : null}

    {rows === null && !problem ? <p role="status">טוען את השידור…</p> : null}
    {rows && !rows.length ? <p>עדיין אין פעילות להצגה.</p> : null}
    {rows?.length ? <ul className="r29-live-list">{rows.map(item => {
      const href = liveItemHref(item), name = item.shown_name ? publicSpeakerName(item.shown_name) : "משתתף אנונימי";
      const text = item.masked ? "ביטוי אישי ••••" : item.label ?? item.number ?? item.ref;
      return <li key={item.id}>
        <span className="r29-live-what">{LIVE_ACTION_NAMES[item.action] || "פעילות"}</span>
        {href ? <Link to={href} onClick={onNavigate}><bdi>{text}</bdi></Link> : <bdi>{text}</bdi>}
        <span className="r29-live-who">{name} · {ago(item.at)}</span>
        {item.mine ? <button type="button" className="r29-live-remove" disabled={busy} onClick={() => act(async () => { await removeLive(item.id); })}>הסרה</button> : null}
      </li>;
    })}</ul> : null}

    {problem ? <p role="alert">{problem} <button type="button" className="r29-btn" onClick={read}>לנסות שוב</button></p> : null}

    {!uid ? <p>הקריאה פתוחה לכולם. ההצטרפות לשידור היא למחוברים.</p>
      : me.joined ? <p className="r29-live-me">השידור שלך פעיל{me.mode === "anonymous" ? " באנונימיות" : ""}.{" "}
          <button type="button" className="r29-btn" disabled={busy} onClick={() => act(() => stopLive())}>להפסיק ולהסיר את הפריטים שלי</button></p>
      : asking ? <div className="r29-live-join">
          <p>מההצטרפות והלאה, חיפושים וחישובים שהושלמו במחשבון, בצופן ובדפי מספר יוצגו לכל המבקרים למשך 24 שעות.</p>
          <p>ביטוי שמוקלד מוצג כפי שהוא, ולכן לא מקלידים שמות של אנשים אחרים. טלפון, דואר, מספרים ארוכים, תאריכים וכתובות אינם מוצגים.</p>
          <p>״מחקר פרטי״ עוצר את השידור. אפשר להפסיק בכל רגע, והפריטים שלך יוסרו מהזרם.</p>
          <div className="r29-live-choices">
            {me.public_name ? <button type="button" className="r29-btn" disabled={busy} onClick={() => act(() => joinLive("name"))}>להצטרף בשם {publicSpeakerName(me.public_name)}</button> : null}
            <button type="button" className="r29-btn" disabled={busy} onClick={() => act(() => joinLive("anonymous"))}>להצטרף באנונימיות</button>
            <button type="button" className="r29-btn" disabled={busy} onClick={() => setAsking(false)}>לא עכשיו</button>
          </div>
        </div>
      : <button type="button" className="r29-btn" onClick={() => setAsking(true)}>להצטרף לשידור</button>}
  </section>;
}
