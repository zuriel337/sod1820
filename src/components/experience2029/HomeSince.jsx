// "עדכונים אחרונים" of the Home (ZURIEL 28.12.2026): what is new since the last visit, on one golden thread of time and with no boxes.
// The rows are the shared ones (postLatestModels2029 over the one feed of the frame); the rules are lib/homeSince.js. "פתח עוד" still opens the whole list.
import React, { Suspense, lazy, useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import { awakeOf, followedAs, groupNews, homeNews, keepVisit, kindName, kindWords, plain, readVisit, writerOf } from "../../lib/homeSince.js";
import { useLiveLocks } from "../../lib/featureState.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { isAnon, onAnonChange } from "../../lib/privacy.js";
import { getVisitorId } from "../../lib/visitorId.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import WaitingLine from "../WaitingLine.jsx";
import "./homeSince.css";

const ago = at => recordTimeLabel(new Date(at).toISOString(), "relative");
const he = n => Number(n).toLocaleString("he-IL");
const FOLLOWS_WAIT = 1500;
const KnowledgeFollow = lazy(() => import("./KnowledgeFollow2029.jsx"));
// A book stands in the cover its registration carries (product.cover). Until the registration of the first book carries it, its cover is here, in two sizes
// made from the picture of the book room; these lines go when it does. A book without a cover is told in words alone.
const first = new URL("./art/cover-ahavat-torah-first.webp", import.meta.url).href; // under 4KB: the build puts it inside this file
const cover240 = new URL("./art/cover-ahavat-torah-240.webp", import.meta.url).href;
const cover320 = new URL("./art/cover-ahavat-torah-320.webp", import.meta.url).href;
const COVERS = { "book:ahavat-torah": { first, src: cover240, set: `${cover240} 240w, ${cover320} 320w` } };
const STIRS = ["scroll", "pointermove", "pointerdown", "touchstart", "keydown"];
let stirred = false;

/** The cover comes in two steps. The opening asks the network for nothing: a tiny picture of the same cover (under 1KB) is already in this file, in the full
    size of the place. The sharp one, in the width of the screen, is asked for once the reader moves. Nothing changes its size. */
function Cover({ cover, title }) {
  const { first: tiny, src, set } = typeof cover === "string" ? { src: cover } : cover, [sharp, setSharp] = useState(stirred);
  useEffect(() => {
    if (sharp) return undefined;
    const go = () => { stirred = true; setSharp(true); };
    STIRS.forEach(name => window.addEventListener(name, go, { once: true, passive: true }));
    return () => STIRS.forEach(name => window.removeEventListener(name, go));
  }, [sharp]);
  return <span className="hs337-pic is-book" aria-hidden="true"><span className="hs337-cover" style={tiny ? { backgroundImage: `url("${tiny}")` } : undefined}>
    {sharp ? <img src={src} srcSet={set} sizes="(min-width: 494px) 148px, max(108px, 30vw)" alt="" width="420" height="567" loading="lazy" decoding="async" /> : null}</span>
    <b>{title.split(" ").map(word => <i key={word}>{word}</i>)}</b></span>;
}

/** The follows of whoever is here, from the one shared read of the follow engine. null = not known yet. A first visit and private research ask nothing,
    and an answer that is late or failed leaves the general news: the list never changes its order under a reader. */
function useFollows(userId, ask, ready) {
  const [topics, setTopics] = useState(ask ? null : []);
  useEffect(() => {
    if (!ask) return undefined;
    let live = true;
    const settle = list => { if (live) setTopics(was => was ?? (Array.isArray(list) ? list : [])); };
    import("./postFollowShared2029.js").then(m => m.sharedFollowIO.read(userId ? { userId } : { visitorId: getVisitorId() })).then(prefs => settle(prefs?.topics), () => settle([]));
    return () => { live = false; };
  }, [ask, userId]);
  useEffect(() => {
    if (!ready || topics) return undefined;
    const id = setTimeout(() => setTopics(was => was ?? []), FOLLOWS_WAIT);
    return () => clearTimeout(id);
  }, [ready, topics]);
  return topics;
}

/** Books, gates and journeys from their own registration. null = on its way; a failed read tells nothing and holds nothing back. */
function useShelf() {
  const flags = useLiveLocks(), [shelf, setShelf] = useState(null);
  useEffect(() => {
    let live = true; const set = list => { if (live) setShelf(was => was && was.length === list.length ? was : list); };
    import("../../lib/bookNews2029.js").then(async m => { const books = m.bookNews(flags); set([...books, ...await m.journeyNews(flags).catch(() => [])]); }).catch(() => set([]));
    return () => { live = false; };
  }, [flags]);
  return shelf;
}

function Go({ x, updates, children, ...rest }) {
  const see = () => { if (x.model.row?.id) updates?.see?.(x.model.row); }, to = x.href || x.model.href;
  return /^[/#]/.test(to || "") ? <Link to={to} onClick={see} {...rest}>{children}</Link> : <a href={to} onClick={see} {...rest}>{children}</a>;
}
const by = x => { const name = writerOf(x.model.item); return name && x.follow !== name ? ` · ${name}` : ""; };
const Row = ({ x, updates }) => <li data-home-update-item={x.model.id} data-mine={x.follow ? "" : undefined}>
  <Go x={x} updates={updates}><strong>{x.model.title}</strong><small>{kindName(x.kind)}{by(x)}{x.follow ? ` · במעקב: ${x.follow}` : ""} · <time dateTime={x.at}>{ago(x.at)}</time></small></Go></li>;

/** Why this one is here: a follow of the reader, what was added, or a number that woke up in reality. No reason, no words. */
function Why({ x }) {
  const said = x.follow ? `כי בחרת לעקוב אחרי ${x.follow}` : null, added = x.added ? `מה נוסף: ${x.added}` : null;
  const woke = x.proof ? <>המספר <b>{x.proof.n}</b> תועד ב־{he(x.proof.days)} ימים שונים ב־{x.proof.span} הימים האחרונים</> : null;
  return <>{x.model.line ? <span className="hs337-why">{x.model.line}</span> : null}{said || added || woke ? <span className="hs337-why">{said}{said && (added || woke) ? <br /> : null}{added || woke}</span> : null}</>;
}

/** Several of one kind are one line. It opens in its place, and nothing is dropped. */
function Together({ line, updates }) {
  const [open, setOpen] = useState(false), n = line.items.length;
  return <li data-together={line.kind}>
    <button type="button" data-action-id="updates.together" aria-expanded={open} onClick={() => setOpen(v => !v)}>
      <strong><b>{he(n)}</b> {kindWords(line.kind, n)}</strong><small>{line.items.map(x => x.model.title).join(" · ")}</small></button>
    {open ? <ul>{line.items.map(x => <Row key={x.model.id} x={x} updates={updates} />)}</ul> : null}
  </li>;
}

function Said({ news }) {
  const n = news.count, many = <><b>{he(n)}</b> {n === 1 ? "חידוש" : "חידושים"} באתר</>;
  if (news.mode === "since") return <>{many} מאז הביקור האחרון</>;
  if (news.mode === "week") return <>{many} בשבוע האחרון</>;
  return news.mode === "seen" ? "אין חידוש באתר מאז הביקור האחרון" : "האחרונים שעלו לאתר";
}

/** One reader at a time: another account, a sign-out or private research begins from nothing, so nothing of the one before is ever drawn. */
export default function HomeSince(props) {
  const { user, loading } = useAuth(), [hidden, setHidden] = useState(isAnon);
  useEffect(() => onAnonChange(setHidden), []);
  return <News key={loading ? "" : hidden ? "private" : user?.id || "guest"} {...props} loading={props.loading || loading} userId={user?.id || null} hidden={hidden} known={!loading} />;
}

function News({ models: every, pictures, loading: reading, leadMedia, userId, hidden, known }) {
  const updates = useContext(SystemFeedContext2029), keeps = known && !hidden;
  const [visit] = useState(() => keeps ? readVisit(userId) : { since: null }), [groups, setGroups] = useState(null), [all, setAll] = useState(false);
  const topics = useFollows(userId, keeps && Boolean(userId || visit.known), !reading), shelf = useShelf(), loading = reading || !topics || !shelf;
  useEffect(() => {
    if (!keeps) return undefined;
    const keep = () => { if (document.visibilityState !== "visible") keepVisit(visit, userId); };
    keepVisit(visit, userId); document.addEventListener("visibilitychange", keep);
    return () => { document.removeEventListener("visibilitychange", keep); keepVisit(visit, userId); };
  }, [visit, keeps, userId]);
  const models = useMemo(() => topics && shelf ? [...shelf, ...every].map(model => ({ ...model, follow: followedAs(topics, model.subjects) })).filter(model => !model.shelf || model.follow) : [], [every, topics, shelf]);
  const news = useMemo(() => (loading ? null : homeNews(models, { since: visit.since, awake: awakeOf(pictures) })), [loading, models, pictures, visit]);
  // The groups come after the site's own news are on the screen, from the reader «עכשיו» already uses. Their line has its place, so nothing moves.
  const ready = Boolean(news?.lead);
  useEffect(() => {
    if (!ready) return undefined;
    let live = true;
    const read = () => import("../../lib/research/worldGroupSource.js").then(m => m.fetchGroupSourceArrivals({ limit: 40 })).then(list => { if (live) setGroups(list); }, () => {});
    const idle = typeof requestIdleCallback === "function", id = idle ? requestIdleCallback(read, { timeout: 3000 }) : setTimeout(read, 1200);
    return () => { live = false; if (idle) cancelIdleCallback(id); else clearTimeout(id); };
  }, [ready]);
  const talk = news ? groupNews(groups, news.mode === "seen" ? news.since : news.from) : null, lead = news?.lead, beyond = news?.beyond;
  // A book is known without the server, so it may stand here also when the rows were not read. Then that is said, and nothing is counted.
  const failed = updates?.error || updates?.siteUpdateSources?.error;
  // What the thread already tells is not told again in the open list.
  const told = new Set(news ? [lead, beyond, ...[...news.lines, ...news.earlier].flatMap(line => line.items), ...news.before].filter(Boolean).map(x => x.model.id) : []), rest = news ? models.filter(model => !told.has(model.id)).map(plain).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) : [];
  // One offer in the whole section: the number that woke up in reality, where it is told. It stays there for whoever follows it, so it is also the way out.
  const offer = hidden || !news ? null : [beyond, lead].find(x => x?.proof && (!x.follow || x.follow === `המספר ${x.proof.n}`));
  // In the open list: the new ciphers, and every number this reader follows. A guest has no other place to stop.
  const mine = hidden || !all ? [] : ["codes:new", ...(topics || []).filter(topic => /^number:[1-9]\d{0,5}$/.test(topic) && topic !== (offer && `number:${offer.proof.n}`))];
  const Big = ({ x, name, cover = x.model.cover || COVERS[x.model.id] }) => <div className={name} data-home-update-lead={x === lead ? x.model.id : undefined} data-home-update-item={x.model.id} data-mine={x.follow ? "" : undefined}>
    <Go x={x} updates={updates}>
      {cover ? <Cover cover={cover} title={x.model.title} /> : x.model.thumb && leadMedia ? <span className="hs337-pic">{leadMedia(x.model)}</span> : null}
      <span><small>{kindWords(x.kind)}{by(x)} · <time dateTime={x.at}>{ago(x.at)}</time></small><strong>{x.model.title}</strong><Why x={x} /></span></Go>
    {x === offer ? <div className="hs337-follow"><Suspense fallback={null}><KnowledgeFollow topic={`number:${x.proof.n}`} name={`המספר ${x.proof.n}`} /></Suspense></div> : null}
  </div>;
  const lines = list => list.map(line => line.items.length === 1 ? <Row key={line.kind} x={line.items[0]} updates={updates} /> : <Together key={line.kind} line={line} updates={updates} />);
  return <section className="hs337" aria-labelledby="hs337-title" aria-busy={loading} data-home-top-updates="live" data-living-front="true" data-news={news?.mode}>
    <h2 id="hs337-title">עדכונים אחרונים</h2>
    {loading ? <WaitingLine className="hs337-said">בודק מה התחדש מאז הביקור האחרון…</WaitingLine>
      : <p className="hs337-said" role="status">{failed ? every.length ? "חלק מהעדכונים לא נטענו כרגע." : "העדכונים לא נטענו כרגע." : lead ? <Said news={news} /> : "אין כרגע עדכונים זמינים."}</p>}
    {loading ? <div className="hs337-path" aria-hidden="true" /> : lead ? <div className="hs337-path">
      {Big({ x: lead, name: "hs337-lead" })}
      {beyond ? <><h3>{beyond.follow ? "מהמעקב שלך" : lead.follow ? "גילוי מחוץ למעקב שלך" : "גילוי מהמציאות"}</h3>{Big({ x: beyond, name: "hs337-lead hs337-beyond" })}</> : null}
      <ul>{lines(news.lines)}
        {talk ? <li data-together="groups"><Link to="/community"><strong><b>{he(talk.count)}{talk.more ? "+" : ""}</b> {talk.count === 1 ? "הודעה" : "הודעות"} בקבוצות המחקר</strong><small>{talk.names.join(" · ")}</small></Link></li> : null}</ul>
      {news.earlier.length ? <><h3>עוד מהשבוע</h3><ul>{lines(news.earlier)}</ul></> : null}
      {news.before.length ? <><h3>עוד מהאתר</h3><ul>{news.before.map(x => <Row key={x.model.id} x={x} updates={updates} />)}</ul></> : null}
      {all ? <ul className="hs337-all" aria-label="עדכונים קודמים">{rest.map(x => <Row key={x.model.id} x={{ ...x, follow: x.model.follow }} updates={updates} />)}</ul> : null}
      {mine.length ? <><h3>המעקבים שלך</h3><div className="hs337-follow"><Suspense fallback={null}>{mine.map(topic => <KnowledgeFollow key={topic} topic={topic} name={topic === "codes:new" ? "צפנים חדשים" : `המספר ${topic.slice(7)}`} />)}</Suspense></div></> : null}
      {hidden ? <p className="hs337-end">מחקר פרטי · בלי מעקבים ובלי זיכרון ביקור</p> : news.since && news.mode === "since" ? <p className="hs337-end">הביקור הקודם · {recordTimeLabel(new Date(news.since).toISOString())}</p> : null}
    </div> : null}
    {rest.length ? <button type="button" data-action-id="updates.all" data-post-latest-more="true" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? "סגור" : "פתח עוד"}</button> : null}
  </section>;
}
