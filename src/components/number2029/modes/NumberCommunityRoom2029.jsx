import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../lib/AuthContext.jsx";
import { supabase } from "../../../lib/supabase.js";
import { publicSpeakerName } from "../../../lib/publicIdentity.js";
import { postCommentAuthorHref, readNumberCommunityComments } from "../../experience2029/postComments2029.js";
import "../../experience2029/royal2029.css";
import "./numberModes2029.css";

// The room at the bottom of the number page, tied to the Torat HaRemez community (ZURIEL 24.12.2026): it reads the one
// community record (research_contributions, origin community_2029) keyed to this number, with the reader posts already use.
// No second comments engine. Writing from a number page is not open yet: the server check for this target is not approved,
// so the room says so and sends the writer to the community itself. It reads when it comes near the screen.
const dateFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" });

export default function NumberCommunityRoom2029({ root }) {
  const auth = useAuth();
  const ownUserId = auth?.user?.id || null;
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  const [state, setState] = useState({ rows: [], loading: true, error: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (near || !ref.current || typeof IntersectionObserver === "undefined") { if (typeof IntersectionObserver === "undefined") setNear(true); return undefined; }
    const observer = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) setNear(true); }, { rootMargin: "600px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [near]);
  useEffect(() => {
    if (!near) return undefined;
    let alive = true;
    setState({ rows: [], loading: true, error: false });
    readNumberCommunityComments(root, supabase, ownUserId)
      .then((rows) => { if (alive) setState({ rows, loading: false, error: false }); })
      .catch(() => { if (alive) setState({ rows: [], loading: false, error: true }); });
    return () => { alive = false; };
  }, [near, root, ownUserId, attempt]);

  return <section ref={ref} className="nm-room" id="number-room" aria-labelledby="nm-room-title" data-number-room={root}>
    <header><h2 id="nm-room-title">חדר התגובות של {root}</h2><small>קהילת תורת הרמז</small></header>
    {state.loading ? <p role="status">טוען תגובות…</p>
      : state.error ? <p role="alert">התגובות לא נטענו כרגע. <button type="button" onClick={() => setAttempt((n) => n + 1)}>ניסיון נוסף</button></p>
        : state.rows.length ? <ol>{state.rows.map((row) => <li key={row.id} className={row.parentId ? "is-reply" : undefined}>
          <header>{(() => { const name = publicSpeakerName(row.author) || "חבר הקהילה", href = row.authorKey ? postCommentAuthorHref(row.authorKey) : null;
            return href ? <Link to={href}><strong>{name}</strong></Link> : <strong>{name}</strong>; })()}
            {row.date ? <time dateTime={row.date}>{dateFormat.format(new Date(row.date))}</time> : null}</header>
          <p dir="auto">{row.text}</p></li>)}</ol>
          : <p>עוד אין תגובות על {root}.</p>}
    <div className="nm-room-actions">
      <Link className="nm-go" to="/community/chat">לשיחה בקהילה ←</Link>
      <small>כתיבה מתוך דף המספר עדיין לא פתוחה.</small>
    </div>
  </section>;
}
