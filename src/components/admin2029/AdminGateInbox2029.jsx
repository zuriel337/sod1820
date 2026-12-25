// Gate: הודעות ואישורים — the ONE place where everything that waits for a decision is read and decided (ZURIEL 25.12.2026, 337, message 189).
// One open list, by type, urgency and date. A row opens to the person's own words, the writer, the source and a direct link to the place it came from, and only
// there are the decisions offered. Every reader and every writer is the existing one of its domain (lib/admin2029/decisionCentre2029.js); the server checks the
// administrator inside each of them. Nothing here is sent by itself, and a reply by e-mail opens the administrator's own mail program.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import supabase, { adminNotifyGet } from "../../lib/supabaseApi2029.js";
import { DECISION_TYPES, ORDERS, SOURCE_NAMES, TYPE_SOURCES, URGENCY, WAITING_TYPES, approvable, approveComments, buildCentre, decide, decisionReaders, decisionWriters, orderItems } from "../../lib/admin2029/decisionCentre2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { Fold, ReadState, Reading, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const SourceFeed2029 = lazy(() => import("./room/SourceFeed2029.jsx"));   // the raw feed of every source, on demand only
const ICONS = { faults: "issue", messages: "conversation", comments: "community", contributions: "graph", hints: "discovery", ciphers: "cipher", recommendations: "signal", mail: "mail" };
const SOURCES = ["messages", "issues", "reports", "contributions", "held", "hints", "ciphers", "command", "suggestions", "mail", "imported"];
const FIRST = { all: 6, one: 20 }, STEP = 20;
const urgencyLabel = id => URGENCY.find(row => row.id === id)?.label;

export default function AdminGateInbox2029({ onChanged, onTotal }) {
  const location = useLocation(), navigate = useNavigate();
  const asked = new URLSearchParams(location.search).get("type");
  const type = DECISION_TYPES.some(row => row.id === asked) ? asked : "all";
  const [sources, setSources] = useState({}), [reading, setReading] = useState(0);
  const [order, setOrder] = useState("urgency"), [withRead, setWithRead] = useState(false), [limits, setLimits] = useState({});
  const [open, setOpen] = useState(null), [busy, setBusy] = useState(null), [notice, setNotice] = useState(null), [gone, setGone] = useState(() => new Set());
  const alive = useRef(true), versions = useRef({}), options = useRef({ messages: {}, mail: {}, imported: {} }), list = useRef(null), focusNext = useRef(null);
  const readers = useMemo(() => decisionReaders(supabase), []), writers = useMemo(() => decisionWriters(supabase), []);

  const read = useCallback(async ids => {
    setReading(count => count + ids.length);
    await Promise.all(ids.map(async id => {
      const mine = versions.current[id] = (versions.current[id] || 0) + 1;
      const result = await Promise.resolve().then(() => readers[id](options.current[id])).then(data => ({ ok: true, data }), error => ({ ok: false, error }));
      if (!alive.current) return;
      setReading(count => count - 1);
      if (versions.current[id] === mine) setSources(now => ({ ...now, [id]: result }));
    }));
  }, [readers]);
  useEffect(() => { alive.current = true; read(SOURCES); return () => { alive.current = false; }; }, [read]);
  const reopen = useCallback((id, next) => { options.current[id] = { ...options.current[id], ...next }; return read([id]); }, [read]);
  // The letters and the old imports travel only when their list is opened; until then only their exact figures are read.
  const mailClosed = sources.mail?.ok && sources.mail.data.closed === true;
  useEffect(() => { if (type === "mail" && mailClosed) reopen("mail", { pages: 1 }); }, [type, mailClosed, reopen]);

  // A held message has its own decision path, so contributions are shown only once it is known which of them are held.
  const centre = useMemo(() => buildCentre(sources.held ? sources : { ...sources, contributions: undefined }), [sources]);
  useEffect(() => { if (centre.total != null) onTotal?.(centre.total); }, [centre.total, onTotal]);
  // What was saved is said for a while and then clears the view; what failed stays until it is answered.
  useEffect(() => { if (!notice || notice.error) return undefined; const timer = setTimeout(() => setNotice(null), 9000); return () => clearTimeout(timer); }, [notice]);
  const waitingFor = id => (id === "all" ? WAITING_TYPES.flatMap(row => TYPE_SOURCES[row.id]) : TYPE_SOURCES[id]).some(source => !sources[source]) || ["all", "comments", "contributions"].includes(id) && !sources.held;
  const value = id => { const known = id === "all" ? centre.total : centre.counts[id].value; return known != null ? fmt(known) : waitingFor(id) ? "…" : "—"; };

  const pick = useCallback(next => {
    setOpen(null); setNotice(null);
    if (withRead) { setWithRead(false); reopen("messages", { all: false }); reopen("mail", { all: false }); }
    navigate(`/admin?gate=inbox${next === "all" ? "" : `&type=${next}`}`, { replace: true });
  }, [navigate, withRead, reopen]);
  const listed = centre.items.filter(row => !gone.has(row.id) && (withRead || !row.read) && (type === "all" ? row.type !== "mail" : row.type === type));
  const groups = orderItems(listed, order);

  // One decision at a time; the row leaves only after the server agreed, its source is read again, and the next one opens in its place.
  const act = async (row, chosen, siblings) => {
    const at = siblings.findIndex(one => one.id === row.id), next = siblings[at + 1] || siblings[at - 1] || null;
    setBusy({ id: row.id, done: 0, total: 0 }); setNotice(null);
    try {
      await decide(row, chosen.id, writers, (done, total) => { if (alive.current) setBusy({ id: row.id, done, total }); });
      if (!alive.current) return;
      const back = ["read", "unread"].includes(chosen.id) ? { ...row, read: chosen.id === "read", actions: [{ id: chosen.id === "read" ? "unread" : "read" }] } : null;
      setNotice({ text: `${chosen.done}${row.author ? ` · ${row.author}` : ""}`, back });
      setGone(now => new Set(now).add(row.id)); setOpen(next?.id || null); focusNext.current = next?.id || null;
      onChanged?.();
      await refreshAfter(row);
    } catch (error) { if (alive.current) setNotice({ error: true, text: String(error?.message || error) }); }
    finally { if (alive.current) setBusy(null); }
  };
  const refreshAfter = async row => {
    await read(row.source === "contributions" || row.source === "held" ? ["contributions", "held"] : [row.source]);
    if (alive.current) setGone(now => { const left = new Set(now); left.delete(row.id); return left; });
  };
  const publishAll = async rows => {
    setBusy({ id: "comments:all", done: 0, total: rows.length }); setNotice(null); setOpen(null);
    try { const count = await approveComments(rows, writers, (done, total) => { if (alive.current) setBusy({ id: "comments:all", done, total }); }); if (alive.current) setNotice({ text: `${fmt(count)} תגובות פורסמו` }); }
    catch (error) { if (alive.current) setNotice({ error: true, text: String(error?.message || error) }); }
    finally { onChanged?.(); await read(["contributions", "held"]); if (alive.current) setBusy(null); }
  };
  const undo = async row => {
    setBusy({ id: row.id }); setNotice(null);
    try { await decide(row, row.actions[0].id, writers); onChanged?.(); await refreshAfter(row); if (alive.current) { setNotice({ text: "הוחזר כפי שהיה" }); setOpen(row.id); } }
    catch (error) { if (alive.current) setNotice({ error: true, text: String(error?.message || error) }); }
    finally { if (alive.current) setBusy(null); }
  };
  useEffect(() => {
    if (!focusNext.current) return;
    const head = list.current?.querySelector(`[data-decision="${CSS.escape(focusNext.current)}"] .adm29-item-head`);
    if (head) { focusNext.current = null; head.focus({ preventScroll: true }); head.scrollIntoView({ block: "nearest" }); }
  });

  const rowsOf = (rows, key, start) => {
    const limit = limits[key] || start, shown = rows.slice(0, limit), left = rows.length - shown.length;
    return <>
      <ul className="adm29-items">{shown.map(row => <Item key={row.id} row={row} open={open === row.id} onOpen={() => setOpen(open === row.id ? null : row.id)} mark={order !== "urgency" && row.urgency === "urgent"}
        busy={busy} onAct={chosen => act(row, chosen, rows)} />)}</ul>
      {left > 0 ? <button type="button" className="r29-btn is-quiet adm29-more" onClick={() => setLimits(now => ({ ...now, [key]: limit + STEP }))}>עוד {fmt(left)}</button> : null}
    </>;
  };
  // What the server counted beyond the page that was loaded belongs to its group, so the groups add up to the figure above them.
  const beyond = id => ({ calm: type === "mail" ? "mail" : "recommendations", person: "messages", recommendations: "recommendations", messages: "messages", mail: "mail" })[id];
  const groupCount = group => group.items.filter(row => !row.read).length + (beyond(group.id) && (type === "all" || type === beyond(group.id)) ? centre.counts[beyond(group.id)].more : 0);
  const box = type === "mail" ? centre.boxes.mail : type === "messages" || type === "faults" ? centre.boxes.messages : null, boxId = type === "mail" ? "mail" : "messages";
  const failed = centre.failed.filter(id => type === "all" ? id !== "mail" : TYPE_SOURCES[type].includes(id) || ["comments", "contributions"].includes(type) && id === "held");
  const settled = !waitingFor(type) && !(type === "mail" && mailClosed);

  return <div className="adm29-gate-body adm29-centre" data-admin-inbox="true" data-admin-place-approvals="true" ref={list}>
    <div className="adm29-float">
      {busy ? <Reading label={busy.total > 1 ? `שומר ${busy.done} מתוך ${busy.total}` : "שומר את ההחלטה"} /> : reading > 0 ? <Reading label={`קורא מה מחכה · ${SOURCES.length - Math.min(SOURCES.length, reading)}/${SOURCES.length} מקורות ענו`} /> : null}
      {notice ? <p className={`adm29-notice${notice.error ? " is-error" : ""}`} role={notice.error ? "alert" : "status"} data-admin-notice="true"><span>{notice.error ? `לא נשמר: ${notice.text}` : notice.text}</span>
        {notice.back ? <button type="button" className="adm29-link" disabled={Boolean(busy)} onClick={() => undo(notice.back)}>ביטול</button> : null}</p> : null}
    </div>

    <div className="adm29-types" role="group" aria-label="מה מחכה, לפי סוג">
      {[{ id: "all", label: "הכול" }, ...DECISION_TYPES].map(row => <button type="button" key={row.id} className="adm29-type" aria-pressed={type === row.id} data-beside={row.beside || undefined} data-decision-type={row.id} onClick={() => pick(row.id)}>
        <b dir="ltr">{value(row.id)}</b><span>{row.label}</span>
      </button>)}
    </div>

    <div className="adm29-tools">
      <label><span>סדר</span><select className="r29-input" value={order} onChange={event => setOrder(event.target.value)} data-decision-order="true">{ORDERS.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
      {box ? <button type="button" className="r29-chip" aria-pressed={withRead} disabled={reading > 0} data-admin-with-read="true" onClick={() => { const all = !withRead; setWithRead(all); reopen("messages", { all }); reopen("mail", { all }); }}>גם מה שנקרא</button> : null}
      <button type="button" className="r29-btn is-quiet" disabled={reading > 0 || Boolean(busy)} onClick={() => read(SOURCES)}>רענון</button>
    </div>

    {box ? <p className="adm29-note is-centred" data-admin-box={boxId}>{fmt(box.unread)} לא נקראו, מתוך {fmt(box.total)} שהתקבלו{type === "faults" ? " בטופסי האתר" : ""}.</p> : null}
    {failed.length ? <p className="adm29-warn" role="alert" data-admin-read-failed="true">לא ניתן לקרוא כרגע: {failed.map(id => SOURCE_NAMES[id]).join(", ")}. המספר אינו ידוע, ואין בכך הוכחה לאפס. <button type="button" className="adm29-link" onClick={() => read(failed)}>ניסיון חוזר</button></p> : null}

    {type === "comments" && approvable(listed).length > 1 ? <AllComments key={approvable(listed).length} rows={approvable(listed)} busy={Boolean(busy)} onAll={publishAll} /> : null}

    {groups.map(group => <section key={group.id} className="adm29-group" data-decision-group={group.id} aria-label={group.label || "הרשימה"}>
      {group.label && (type === "all" || groups.length > 1) ? <header><h3>{group.label}<b dir="ltr">{fmt(groupCount(group))}</b></h3>{group.note ? <p className="adm29-note">{group.note}</p> : null}</header> : null}
      {rowsOf(group.items, `${type}:${group.id}`, type === "mail" ? 1000 : type === "all" && groups.length > 1 ? FIRST.all : FIRST.one)}
    </section>)}
    {!groups.length && settled && !failed.length ? <p className="adm29-empty">{type === "all" ? "אין כרגע דבר שמחכה להכרעה." : `אין כרגע ${DECISION_TYPES.find(row => row.id === type).label} שמחכים.`}</p> : null}
    {(type === "all" || type === "recommendations") && centre.counts.recommendations.more ? <p className="adm29-note is-centred">עוד {fmt(centre.counts.recommendations.more)} המלצות של מטטרון ייכנסו לרשימה אחרי ההכרעה באלה.</p> : null}
    {type === "all" && centre.definitions ? <p className="adm29-note is-centred">{fmt(centre.definitions)} הגדרות של חוקרים ממתינות. אין עדיין מסך להכרעה בהן.</p> : null}
    {type === "mail" && settled && box ? <MailTools box={box} left={centre.counts.mail.more} pages={options.current.mail.pages || 1} busy={Boolean(busy)} newest={sources.mail?.data?.rows?.[0]?.received_at}
      onMore={pages => reopen("mail", { pages })}
      onAll={async upTo => { setBusy({ id: "mail:all" }); try { await writers.setAllMailRead(upTo); setNotice({ text: "כל המיילים סומנו כנקראו" }); onChanged?.(); await read(["mail"]); } catch (error) { setNotice({ error: true, text: String(error?.message || error) }); } finally { setBusy(null); } }} /> : null}

    <div className="adm29-quiet">
      {centre.guests?.length ? <Fold id="guests" title={`הודעות אורחים שכבר מוצגות באתר · ${fmt(centre.guests.length)}`}>{() => rowsOf(centre.guests.filter(row => !gone.has(row.id)), "guests", FIRST.one)}</Fold> : null}
      <Fold id="imported" start={asked === "imported"} seek={asked === "imported"} title={`תגובות שיובאו מהאתר הקודם · ${centre.imported ? fmt(centre.imported.total) : sources.imported ? "—" : "…"}`} onOpen={() => { if (options.current.imported.pages) return; reopen("imported", { pages: 1 }); }}>{() => <>
        {!centre.imported ? <p className="adm29-warn">הרשימה לא נקראה.</p> : centre.imported.closed ? <Reading label="פותח את התגובות" /> : <>
          <p className="adm29-note is-centred">אף אחד לא מחכה להן. אישור מפרסם את התגובה, והסתרה אינה מוחקת.</p>
          {rowsOf(centre.imported.items.filter(row => !gone.has(row.id)), "imported", 1000)}
          {centre.imported.total > centre.imported.items.length ? <button type="button" className="r29-btn is-quiet adm29-more" disabled={reading > 0} onClick={() => reopen("imported", { pages: options.current.imported.pages + 1 })}>עוד {fmt(centre.imported.total - centre.imported.items.length)}</button> : null}
        </>}</>}</Fold>
      <Fold id="sources" start={asked === "sources"} seek={asked === "sources"} title="כל המקורות: וואטסאפ, ערוצים, מועמדים מחקריים ותגובות">{() => <Suspense fallback={<Reading label="פותח את המקורות" />}><SourceFeed2029 initial={new URLSearchParams(location.search).get("source")} onType={pick} /></Suspense>}</Fold>
      <Fold id="channels" title="ערוצי ההתראה למנהל">{() => <Channels />}</Fold>
    </div>
  </div>;
}

// One row: what it is, who and when; opened, the full text, the way to its place, and the decisions.
function Item({ row, open, onOpen, mark, busy, onAct }) {
  const [sure, setSure] = useState(null);
  const mine = busy?.id === row.id, body = `item-${row.id.replace(/[^\w-]/g, "-")}`;
  // Where the title is only the beginning of the text, the text itself is shown, so nothing is read twice.
  const own = row.text && row.text.startsWith(row.title.replace(/…$/, ""));
  // A short comment is read whole in the list, so it can be decided there without opening it.
  const quick = !open && row.type === "comments" && !row.read && row.text.length <= 280 && !row.image;
  const press = chosen => { if (chosen.confirm && sure !== chosen.id) { setSure(chosen.id); return; } setSure(null); onAct(chosen); };
  const decisions = row.actions.map(chosen => <button type="button" key={chosen.id} className={`r29-btn ${chosen.tone === "primary" ? "is-primary" : "is-quiet"}`} disabled={Boolean(busy)} aria-busy={mine || undefined} onClick={() => press(chosen)} data-decide={chosen.id}>{sure === chosen.id ? "כן, למחוק" : ({
    read: "סימון כנקרא", unread: "סימון כלא נקרא", approve: "אישור", checked: "נבדקה", hide: "הסתרה", reject: "דחייה", accept: "קבלה", later: "אחר כך", publish: "אישור לספרייה", fine: "ההודעה תקינה", hideThread: "הסתרת השיחה", remove: "מחיקת ההודעה",
  })[chosen.word]}</button>);
  return <li className="adm29-item" data-decision={row.id} data-type={row.type} data-read={row.read || undefined} data-open={open || undefined} data-quick={quick || undefined}
    data-admin-message={row.source === "messages" ? row.ref.id : undefined} data-place-approval={row.source === "contributions" ? row.ref.id : undefined}>
    <button type="button" className="adm29-item-head" aria-expanded={open} aria-controls={open ? body : undefined} onClick={onOpen}>
      <NavigationIcon2029 name={ICONS[row.type]} size={20} />
      <span className="adm29-item-main">
        <strong dir="auto">{own && !open ? row.text : row.title}</strong>
        {!own && row.text && !open && row.source !== "suggestions" ? <span className="adm29-item-text" dir="auto">{row.text}</span> : null}
        <small>{mark ? <em>{urgencyLabel(row.urgency)}</em> : null}<span>{row.kind}</span>{row.author && row.author !== row.kind ? <span><bdi>{row.author}</bdi></span> : null}{row.where ? <span><bdi>{row.where}</bdi></span> : null}{row.at ? <span>{when(row.at)}</span> : null}{row.count > 1 ? <span>{fmt(row.count)} פעמים</span> : null}{row.read ? <span>נקרא</span> : null}</small>
      </span>
      <i aria-hidden="true" />
    </button>
    {quick ? <div className="r29-btn-group adm29-quick">{decisions}</div> : null}
    {open ? <div className="adm29-item-body" id={body}>
      {row.text ? (own && row.text === row.title ? null : <div className="adm29-item-full" dir="auto">{row.text}</div>) : null}
      {row.image ? <a className="adm29-item-image" href={row.image} target="_blank" rel="noopener noreferrer"><img src={row.image} alt={`התמונה שצורפה: ${row.title}`} loading="lazy" decoding="async" width="320" height="240" /></a> : null}
      <dl className="adm29-facts">
        {row.author ? <div><dt>מאת</dt><dd><bdi>{row.author}</bdi>{row.contact ? <> · <bdi dir="ltr">{row.contact}</bdi></> : null}</dd></div> : null}
        {row.at ? <div><dt>מתי</dt><dd>{recordTimeLabel(row.at, "full")}</dd></div> : null}
        {row.where ? <div><dt>מאיפה</dt><dd>{row.href ? <a href={row.href} target="_blank" rel="noopener noreferrer" data-decision-place="true"><bdi>{row.where}</bdi></a> : <bdi>{row.where}</bdi>}</dd></div> : null}
        {row.facts.map(([label, text]) => <div key={label}><dt>{label}</dt><dd><bdi>{text}</bdi></dd></div>)}
      </dl>
      {row.note ? <p className="adm29-note is-centred">{row.note}</p> : null}
      {row.actions.length || row.links.length ? <div className="r29-btn-group">
        {decisions}
        {row.links.map(link => <a key={link.href} className="r29-btn is-quiet" href={link.href} {...(link.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>{link.label}</a>)}
      </div> : null}
      {sure ? <p className="adm29-note is-centred" role="status">{row.actions.find(one => one.id === sure)?.confirm}</p> : null}
      <details className="adm29-tech"><summary>פרטים מתקדמים</summary><dl className="adm29-facts" dir="ltr">{row.tech.map(([label, text], index) => <div key={index}><dt><bdi>{label}</bdi></dt><dd><bdi>{String(text)}</bdi></dd></div>)}</dl></details>
    </div> : null}
  </li>;
}

// Every comment that is listed, in one decision and two presses; whoever should not appear is hidden first.
function AllComments({ rows, busy, onAll }) {
  const [sure, setSure] = useState(false);
  return <div className="adm29-all">
    <button type="button" className="r29-btn is-primary" disabled={busy} data-admin-comments-all="true" onClick={() => { if (!sure) { setSure(true); return; } setSure(false); onAll(rows); }}>{sure ? `כן, לפרסם ${fmt(rows.length)} תגובות` : "אישור כל התגובות"}</button>
    <p className="adm29-note is-centred" role="status">{sure ? "כל התגובות שברשימה יפורסמו באתר. את מה שלא מתאים כדאי להסתיר קודם." : "תגובות מתפרסמות במקום שבו נכתבו ואינן נכנסות לעץ."}</p>
  </div>;
}

function MailTools({ box, left, pages, busy, newest, onMore, onAll }) {
  const [sure, setSure] = useState(false);
  return <div className="adm29-tools">
    {left > 0 ? <button type="button" className="r29-btn is-quiet" disabled={busy} onClick={() => onMore(pages + 1)}>עוד {fmt(left)}</button> : null}
    {box.unread > 0 && newest ? <button type="button" className="r29-btn is-quiet" disabled={busy} data-admin-mail-all="true" onClick={() => { if (!sure) { setSure(true); return; } setSure(false); onAll(newest); }}>{sure ? `כן, לסמן ${fmt(box.unread)} כנקראו` : "סימון כולם כנקראו"}</button> : null}
  </div>;
}

const CHANNELS = { email: "מייל", push: "התראה בטלפון", whatsapp: "וואטסאפ", telegram: "טלגרם", site: "באתר" };
function Channels() {
  const channels = useAdminRead(adminNotifyGet, []);
  return <ReadState state={channels} label="ערוצי ההתראה">{rows => rows.length ? <ul className="adm29-rows">{rows.map(row => <li key={row.channel}><span>{CHANNELS[row.channel] || row.channel}<small>עודכן {when(row.updated_at)}</small></span><span>{row.enabled ? "פעיל" : "כבוי"}</span></li>)}</ul> : <p className="adm29-note is-centred">לא הוגדרו ערוצים.</p>}</ReadState>;
}
