import React, { useId, useMemo, useState } from "react";
import { publicSpeakerName } from "../../lib/publicIdentity.js";
import { PLACE_LABEL } from "../../lib/community/commentContextActions2029.js";
import "../experience2029/royal2029.css";
import "./unifiedCommentRoom2029.css";

// THE comment room of every place (ZURIEL 24.12.2026, 337). The Community chat is its reference: flat rows on hairlines, a quiet action line, replies under
// a thin line, ONE inline composer. No panel, no boxed comment, no coloured edge, no second «write a comment» button where the bar offers «תגובה»:
// the bar focuses this composer (composerRef). It draws nothing about WHERE it is placed; the place only names itself.
// Data comes in as plain rows (the same record is the community message): {id,parentId,author,verified,text,at,likes,liked,from?,kind?,title?,gematria?,image?} (roomRow of communityDiscussion2029 builds them; kind is the reader's word, e.g. «רמז»). `from` is the place the
// comment was written in when it is shown somewhere else: «נכתב ב…» with an exact link. Writing and likes go out through callbacks, so a place that is not
// enabled for writing (communityDiscussion2029 PLACE_WRITE) simply passes no onSend and the room says so, instead of offering a box the server would refuse.
// "כאן" (337, 25.12.2026) brings its own composer above the list (composer + onReplyTo), what the list says while it is empty (status) and the row's own links (extra);
// a writer's addition that still waits (waiting) says so and takes no like and no answer.
const when = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const REPLIES_SHOWN = 2;

function Row({ c, reply, onLike, onReply, from, extra }) {
  const name = publicSpeakerName(c.author) || "חבר הקהילה";
  const ok = c.at && Number.isFinite(Date.parse(c.at));
  return <li className={`ucr-row${reply ? " is-reply" : ""}`} id={`ucr-${c.id}`} data-comment-id={c.id}>
    <span className="ucr-avatar" aria-hidden="true">{name.trim().slice(0, 1)}</span>
    <div className="ucr-main">
      <p className="ucr-who"><strong>{name}</strong>{c.verified ? <span className="ucr-seal" title="חוקר מאומת" aria-label="חוקר מאומת">✓</span> : null}
        {ok ? <time dateTime={c.at}>{when.format(new Date(c.at))}</time> : null}</p>
      {c.kind ? <p className="ucr-kind" data-kind={c.kind}>{c.kind}</p> : null}
      {c.title ? <p className="ucr-title" dir="auto">{c.title}</p> : null}
      {c.gematria ? <p className="ucr-gem" dir="auto">{c.gematria.value !== null ? <b className="ucr-gem-n">{c.gematria.value}</b> : null}{c.gematria.claim ? <span>{c.gematria.claim}</span> : null}{c.gematria.method ? <small>{c.gematria.method}</small> : null}</p> : null}
      {c.text ? <p className="ucr-text" dir="auto">{c.text}</p> : null}
      {c.image ? <a className="ucr-img" href={c.image} target="_blank" rel="noopener noreferrer"><img src={c.image} alt={c.title || c.kind || "תמונה מהקהילה"} loading="lazy" decoding="async" /></a> : null}
      {c.waiting ? <p className="ucr-wait">ממתין לאישור. עוד לא ציבורי.</p> : null}
      <div className="ucr-actions">
        {c.waiting ? null : <button type="button" className="ucr-act" aria-pressed={Boolean(c.liked)} onClick={() => onLike?.(c.id)} aria-label={`לייק, ${c.likes || 0}`}>
          <span aria-hidden="true">{c.liked ? "♥" : "♡"}</span>{c.likes ? <b className="ucr-n">{c.likes}</b> : null}</button>}
        {onReply && !c.waiting ? <button type="button" className="ucr-act" onClick={() => onReply(c)}>תגובה</button> : null}
        {c.from && c.from.id !== from?.id ? <a className="ucr-from" href={c.from.href}>נכתב ב{c.from.label}</a> : null}
        {extra?.(c)}
      </div>
    </div>
  </li>;
}

export default function UnifiedCommentRoom2029({ place, rows, onLike, onSend, composerRef, demo = false, guest = false, loginHref = "/login", composer, onReplyTo, extra, heading, status }) {
  const id = useId();
  const [text, setText] = useState(""), [replyTo, setReplyTo] = useState(null), [open, setOpen] = useState(() => new Set());
  const roots = useMemo(() => rows.filter(r => !r.parentId), [rows]);
  const kids = useMemo(() => { const m = new Map(); for (const r of rows) if (r.parentId) m.set(r.parentId, [...(m.get(r.parentId) || []), r]); return m; }, [rows]);
  const total = rows.filter(row => !row.waiting).length;   // what everyone sees; a writer's waiting addition is not counted
  const answer = composer ? onReplyTo : onSend ? c => { setReplyTo(c); composerRef?.current?.focus(); } : null;
  const send = e => {
    e.preventDefault();
    const body = text.trim();
    if (!body || !onSend) return;
    onSend({ text: body, parentId: replyTo?.id || null });
    setText(""); setReplyTo(null);
  };
  return <section className="ucr r29" aria-label="תגובות" data-place-type={place.type} data-place-id={place.id} data-demo={demo ? "true" : undefined}>
    {composer}
    <h2 className="ucr-head">{heading || "תגובות"}{total ? <span className="ucr-count">{total}</span> : null}{heading ? null : <small>ב{PLACE_LABEL[place.kind || place.type] || "מקום"} הזה</small>}</h2>
    {roots.length ? <ol className="ucr-list">
      {roots.map(r => {
        const all = kids.get(r.id) || [], shown = open.has(r.id) ? all : all.slice(0, REPLIES_SHOWN);
        return <li key={r.id} className="ucr-thread">
          <ol className="ucr-one"><Row c={r} onLike={onLike} onReply={answer} from={place} extra={extra} /></ol>
          {all.length ? <ol className="ucr-replies">
            {shown.map(k => <Row key={k.id} c={k} reply onLike={onLike} onReply={answer ? () => answer(r) : null} from={place} extra={extra} />)}
            {all.length > shown.length ? <li className="ucr-more"><button type="button" className="ucr-act" onClick={() => setOpen(s => new Set(s).add(r.id))}>עוד {all.length - shown.length} תגובות בשרשור</button></li> : null}
          </ol> : null}
        </li>;
      })}
    </ol> : status || <p className="ucr-empty">עדיין אין תגובות כאן. אפשר להיות הראשונים.</p>}
    {composer ? null : guest ? <p className="ucr-guest"><a className="r29-btn is-primary" href={loginHref}>התחברות כדי להגיב</a><span>אפשר לקרוא ולעשות לייק גם בלי חשבון.</span></p>
      : onSend ? <form className="ucr-composer" onSubmit={send} aria-label="כתיבת תגובה">
        {replyTo ? <p className="ucr-replying" role="status">משיבים ל{publicSpeakerName(replyTo.author) || "חבר הקהילה"} <button type="button" className="ucr-act" onClick={() => setReplyTo(null)}>ביטול</button></p> : null}
        <label className="ucr-sr" htmlFor={id}>התגובה שלך</label>
        <textarea id={id} ref={composerRef} rows={1} dir="auto" maxLength={6000} value={text} placeholder="כתיבת תגובה…" onChange={e => setText(e.target.value)} />
        <button type="submit" className="r29-btn is-primary" disabled={!text.trim()}>שלח</button>
      </form> : <p className="ucr-closed">הכתיבה במקום הזה עדיין לא נפתחה.</p>}
    {demo ? <p className="ucr-demo">נתוני הדגמה · מה שנכתב כאן נשאר בדפדפן ואינו נשלח</p> : null}
  </section>;
}
