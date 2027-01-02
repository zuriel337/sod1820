// "עדכונים אחרונים" of the Home (ZURIEL 28–29.12.2026, 2.1.2027): the two newest Posts and the newest unit always, what was not read, and the other rooms;
// Posts come with their pictures, never as bare lines of text; one golden thread, no boxes.
// The rows are the shared ones (postLatestModels2029 over the one feed of the frame); the rules are lib/homeSince.js. "פתח עוד" still opens the whole list.
import React, { Suspense, createContext, lazy, useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import { awakeOf, followedAs, groupNews, homeNews, keepRead, keepVisit, kindName, kindWords, lastPlace, mapPost337, plain, readPosts, readVisit, withUnit, writerOf } from "../../lib/homeSince.js";
import { useLiveLocks } from "../../lib/featureState.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { isAnon, onAnonChange } from "../../lib/privacy.js";
import { getVisitorId } from "../../lib/visitorId.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { keptUnitGlance, newestProvenPostId, readUnitGlance, registeredWords } from "../../lib/research/unitGlance2029.js";
import HomeFront337 from "./HomeFront337.jsx";
import HomeMapPost337 from "./HomeMapPost337.jsx";
import WaitingLine from "../WaitingLine.jsx";
import { thumb } from "../../lib/img.js";
import "./homeSince.css";

// A day with no hour is told as a day.
const ago = at => recordTimeLabel(/^\d{4}-\d{2}-\d{2}$/.test(at) ? at : new Date(at).toISOString(), "relative");
const he = n => Number(n).toLocaleString("he-IL");
const FOLLOWS_WAIT = 1500, UNIT_IDLE = 1500;
const KnowledgeFollow = lazy(() => import("./KnowledgeFollow2029.jsx"));
// The small cover of a book beside its line. Until the registration of the first book carries its cover, it is here: under 3KB, so the build puts it inside this
// file and the opening asks the network for nothing. A bundle that has no address of its own draws the line without the cover.
const COVERS = { "book:ahavat-torah": import.meta.url && new URL("./art/cover-ahavat-torah-first.webp", import.meta.url).href };

/** The follows of whoever is here, from the one shared read of the follow engine. null = not known yet. A first visit and private research ask nothing,
    and an answer that is late or failed leaves the general news: the list never changes its order under a reader. The second value is what is followed, whenever
    it was read: the way to stop a follow does not wait for the order. */
function useFollows(userId, ask, ready) {
  const [topics, setTopics] = useState(ask ? null : []), [followed, setFollowed] = useState([]);
  useEffect(() => {
    if (!ask) return undefined;
    let live = true;
    const settle = (list = []) => { if (live) { setFollowed(list); setTopics(was => was ?? list); } };
    import("./postFollowShared2029.js").then(m => m.sharedFollowIO.read(userId ? { userId } : { visitorId: getVisitorId() })).then(prefs => settle(Array.isArray(prefs?.topics) ? prefs.topics : []), () => settle());
    return () => { live = false; };
  }, [ask, userId]);
  useEffect(() => {
    if (!ready || topics) return undefined;
    const id = setTimeout(() => setTopics(was => was ?? []), FOLLOWS_WAIT);
    return () => clearTimeout(id);
  }, [ready, topics]);
  return [topics, followed];
}

/** What the newest unit says, from one read of its Post. It starts when the list is on the screen and the browser is free, so it never competes with the
    opening; until then the place of the unit is held. undefined = on its way, null = not to be had. A page change within five minutes has it at once. */
function useUnit(ready) {
  const [id] = useState(newestProvenPostId), [glance, setGlance] = useState(() => id ? keptUnitGlance(id) : null);
  useEffect(() => {
    if (!ready || glance !== undefined) return undefined;
    let live = true;
    const read = () => readUnitGlance(id).then(one => live && setGlance(one), () => live && setGlance(null));
    const idle = window.requestIdleCallback, wait = idle ? idle(read, { timeout: UNIT_IDLE }) : setTimeout(read, 200);
    return () => { live = false; if (idle) window.cancelIdleCallback(wait); else clearTimeout(wait); };
  }, [ready, glance, id]);
  return glance;
}

/** Books, gates and journeys from their own registration. null = on its way; a failed read tells nothing and holds nothing back. */
function useShelf() {
  const flags = useLiveLocks(), [shelf, setShelf] = useState(null);
  useEffect(() => {
    let live = true; const set = next => { if (live) setShelf(was => { const list = next(was); return was && JSON.stringify(was) === JSON.stringify(list) ? was : list; }); };
    import("../../lib/bookNews2029.js").then(async m => {
      const books = m.bookNews(flags), told = new Set(books.map(x => x.id));
      // A book that is not told any more leaves at once; it does not wait for the answer about the journeys. What was not changed keeps its place.
      set(was => was && was.filter(x => x.item.sourceKind === "journey" || told.has(x.id)));
      const journeys = await m.journeyNews(flags).catch(() => []); set(() => [...books, ...journeys]);
    }).catch(() => set(() => []));
    return () => { live = false; };
  }, [flags]);
  return shelf;
}

// Whose memory of reading is written: null while private research is on, or before it is known who is here.
const Reader = createContext(null);
function Go({ x, updates, children, ...rest }) {
  const reader = useContext(Reader);
  const see = () => { if (reader) keepRead(x.model.id, reader.userId); if (x.model.row?.id) updates?.see?.(x.model.row); }, to = x.href || x.model.href;
  return /^[/#]/.test(to || "") ? <Link to={to} onClick={see} {...rest}>{children}</Link> : <a href={to} onClick={see} {...rest}>{children}</a>;
}
const by = x => { const name = writerOf(x.model.item); return name && x.follow !== name ? ` · ${name}` : ""; };
// A Post that also has a new unit still has its own name: the feed's row carries the name of the unit.
const nameOf = x => x.kind === "grown" ? x.added || x.model.title : x.kind === "post" && x.model.item.label || x.model.title;
// A bounded copy of a row's own picture (Image law: one that fails to load is removed, and the original is never asked for instead).
function Shot({ src, className }) {
  const small = thumb(src, 160, 62), copies = small && small !== src ? `${small} 160w, ${thumb(src, 320, 62)} 320w` : undefined;
  return <img className={className} src={small || src} srcSet={copies} sizes={copies ? "(max-width: 699px) 45vw, 180px" : undefined} alt="" loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />;
}
const Row = ({ x, updates, children, cover = x.model.cover || COVERS[x.model.id], picture = cover ? null : x.model.thumb }) => <li data-home-update-item={x.model.id} data-mine={x.follow ? "" : undefined}>
  <Go x={x} updates={updates} className={cover || picture ? "has-cover" : undefined}>{cover ? <img className="hs337-cover" src={cover} alt="" width="36" height="49" loading="lazy" decoding="async" /> : picture ? <Shot className="hs337-cover is-picture" src={picture} /> : null}
    <strong>{nameOf(x)}</strong><small>{kindName(x.kind)}{by(x)}{x.follow ? ` · במעקב: ${x.follow}` : ""} · <time dateTime={x.at}>{ago(x.at)}</time></small>
    {x.proof ? <span className="hs337-why">המספר <b>{x.proof.n}</b> תועד ב־{he(x.proof.days)} ימים שונים ב־{x.proof.span} הימים האחרונים</span> : null}</Go>{children}</li>;
/** A Post that was not met yet is shown by its picture, whole, with its name under it. */
const Tile = ({ x, updates }) => <li data-home-update-item={x.model.id} data-mine={x.follow ? "" : undefined}>
  <Go x={x} updates={updates}>{x.model.thumb ? <span className="hs337-shot"><Shot src={x.model.thumb} /></span> : null}
    <strong>{nameOf(x)}</strong><small>{kindName(x.kind)}{x.follow ? ` · במעקב: ${x.follow}` : ""} · <time dateTime={x.at}>{ago(x.at)}</time></small></Go></li>;

const when = x => <time dateTime={x.at}>{ago(x.at)}</time>;

// The list could not be read: the rooms are open, and their place keeps the rest of the Home where it was.
const DOORS = [["/archive", "כל הפוסטים"], ["/books", "היכל הספרים"], ["/community", "קהילת המחקר"]];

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

/** Back to the last place: one line of the updates, and only when there is one. A Post that already leads the list is not offered twice. */
function Resume({ lead }) {
  const { context } = useResearch(), one = useMemo(() => lastPlace(context), [context]);
  if (!one || lead && one.href.split(/[?#]/)[0] === String(lead).split(/[?#]/)[0]) return null;
  return <Link className="hs337-resume" to={one.href} data-action-id="updates.resume" aria-label={`להמשיך מהמקום האחרון: ${one.name}${one.kind ? `, ${one.kind}` : ""}`}>
    <span>להמשיך</span><strong>{one.name}</strong>{one.kind ? <small>{one.kind}</small> : null}</Link>;
}

/** One reader at a time: another account, a sign-out or private research begins from nothing, so nothing of the one before is ever drawn. */
export default function HomeSince(props) {
  const { user, loading } = useAuth(), [hidden, setHidden] = useState(isAnon);
  useEffect(() => onAnonChange(setHidden), []);
  return <News key={loading ? "" : hidden ? "private" : user?.id || "guest"} {...props} loading={props.loading || loading} userId={user?.id || null} hidden={hidden} known={!loading} />;
}

function News({ models: every, pictures, loading: reading, leadMedia, userId, hidden, known }) {
  const updates = useContext(SystemFeedContext2029), keeps = known && !hidden, reader = useMemo(() => keeps ? { userId } : null, [keeps, userId]);
  const [visit] = useState(() => keeps ? readVisit(userId) : { since: null }), [groups, setGroups] = useState(null), [all, setAll] = useState(false);
  const asked = keeps && Boolean(userId || visit.known), [topics, followed] = useFollows(userId, asked, !reading), shelf = useShelf(), loading = reading || !topics || !shelf, glance = useUnit(!loading);
  useEffect(() => {
    if (!keeps) return undefined;
    const keep = () => { if (document.visibilityState !== "visible") keepVisit(visit, userId); };
    keepVisit(visit, userId); document.addEventListener("visibilitychange", keep);
    return () => { document.removeEventListener("visibilitychange", keep); keepVisit(visit, userId); };
  }, [visit, keeps, userId]);
  const models = useMemo(() => topics && shelf ? [...shelf, ...withUnit(every, glance)].map(model => ({ ...model, follow: followedAs(topics, model.subjects) })) : [], [every, topics, shelf, glance]);
  const news = useMemo(() => (loading ? null : homeNews(models, { since: visit.since, awake: awakeOf(pictures), read: reader && readPosts(userId) })), [loading, models, pictures, visit, reader, userId]);
  // The groups come after the site's own news are on the screen, from the reader «עכשיו» already uses. Their line has its place, so nothing moves.
  const any = Boolean(news && (news.post || news.unit || news.woke || news.others.length)), ready = any;
  useEffect(() => {
    if (!ready) return undefined;
    let live = true;
    const read = () => import("../../lib/research/worldGroupSource.js").then(m => m.fetchGroupSourceArrivals({ limit: 40 })).then(list => { if (live) setGroups(list); }, () => { if (live) setGroups([]); });
    const idle = typeof requestIdleCallback === "function", id = idle ? requestIdleCallback(read, { timeout: 3000 }) : setTimeout(read, 1200);
    return () => { live = false; if (idle) cancelIdleCallback(id); else clearTimeout(id); };
  }, [ready]);
  const talk = news ? groupNews(groups, news.mode === "seen" ? news.since : news.from) : null, post = news?.post, second = news?.second, unit = news?.unit, woke = news?.woke;
  // A book is known without the server, so it may stand here also when the rows were not read. Then that is said, and nothing is counted.
  const failed = updates?.error || updates?.siteUpdateSources?.error;
  // The words of the unit that is told, and never of another one.
  const said = glance === undefined ? undefined : glance && unit?.model.id === `post:${glance.postId}` && unit.unitId === glance.id ? glance : null;
  // What the thread already tells is not told again in the open list.
  const shown = news ? [post, second, unit, woke, ...news.unread, ...news.before, ...news.others.flatMap(line => line.items)].filter(Boolean).map(x => x.model) : null, map = mapPost337(updates?.mapDocuments337, shown);
  const told = new Set((shown || []).map(model => model.id).concat(map ? `post:${map.id}` : [])), rest = news ? models.filter(model => !told.has(model.id)).map(plain).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 20) : [];
  // One offer in the whole section: the number that woke up in reality, where it is told. It stays there for whoever follows it, so it is also the way out.
  const offer = !hidden && woke && (!woke.follow || woke.follow === `המספר ${woke.proof.n}`) ? woke : null;
  // In the open list: the new ciphers, and every number this reader follows. A guest has no other place to stop.
  const mine = hidden || !all ? [] : ["codes:new", ...followed.filter(topic => /^number:[1-9]\d{0,5}$/.test(topic) && topic !== (offer && `number:${offer.proof.n}`))];
  const front = { post, second, unit, glance: said, words: unit && registeredWords(unit.model.id.replace("post:", ""), unit.unitId), leadMedia, updates, Go, when, by };
  const lines = list => list.map(line => line.items.length === 1 ? <Row key={line.kind} x={line.items[0]} updates={updates} /> : <Together key={line.kind} line={line} updates={updates} />);
  return <><section className="hs337" aria-labelledby="hs337-title" aria-busy={loading} data-home-top-updates="live" data-living-front="true" data-news={news?.mode}>
    <h2 id="hs337-title">עדכונים אחרונים</h2>
    <div className="hs337-top">{loading ? <WaitingLine className="hs337-said">בודק מה התחדש מאז הביקור האחרון…</WaitingLine>
      : <p className="hs337-said" role="status">{failed ? every.length ? "חלק מהעדכונים לא נטענו כרגע." : "העדכונים לא נטענו כרגע." : any ? <Said news={news} /> : "אין כרגע עדכונים זמינים."}</p>}
      {keeps ? <Resume lead={post?.model.href} /> : null}</div>
    {failed && !loading && !post ? <ul className="hs337-doors">{DOORS.map(([to, name]) => <li key={to}><Link to={to}>{name}</Link></li>)}</ul> : null}
    {loading ? <div className="hs337-path" aria-hidden="true" /> : any ? <Reader.Provider value={reader}><div className="hs337-path" data-front={post || unit ? "" : undefined}>
      {post || unit ? <HomeFront337 {...front} front={news.front} /> : null}
      <div className="hs337-more">
      {news.unread.length + news.before.length ? <><h3>{news.unread.length ? "עוד לא קראת" : "פוסטים קודמים"}</h3><ul className="hs337-tiles" data-unread={news.unread.length || undefined}>{[...news.unread, ...news.before].map(x => <Tile key={x.model.id} x={x} updates={updates} />)}</ul></> : null}
      {woke || news.others.length || talk || !groups ? <><h3>בשאר חדרי האתר</h3><ul className="hs337-rooms">
        {woke ? <Row x={woke} updates={updates}>{woke === offer ? <div className="hs337-follow"><Suspense fallback={null}><KnowledgeFollow topic={`number:${woke.proof.n}`} name={`המספר ${woke.proof.n}`} /></Suspense></div> : null}</Row> : null}
        {lines(news.others)}
        {talk ? <li data-together="groups"><Link to="/community"><strong><b>{he(talk.count)}{talk.more ? "+" : ""}</b> {talk.count === 1 ? "הודעה" : "הודעות"} בקבוצות המחקר</strong><small>{talk.names.join(" · ")}</small></Link></li> : groups ? null : <li className="is-held" aria-hidden="true" />}</ul></> : null}
      {all ? <ul className="hs337-all" aria-label="עדכונים קודמים">{rest.map(x => <Row key={x.model.id} x={{ ...x, follow: x.model.follow }} updates={updates} />)}</ul> : null}
      {mine.length ? <><h3>המעקבים שלך</h3><div className="hs337-follow"><Suspense fallback={null}>{mine.map(topic => <KnowledgeFollow key={topic} topic={topic} name={topic === "codes:new" ? "צפנים חדשים" : `המספר ${topic.slice(7)}`} />)}</Suspense></div></> : null}
      {hidden ? <p className="hs337-end">מחקר פרטי · בלי מעקבים ובלי זיכרון ביקור</p> : news.since && news.mode === "since" ? <p className="hs337-end">הביקור הקודם · {recordTimeLabel(new Date(news.since).toISOString())}</p> : null}
      </div>{news.foot ? <HomeFront337 {...front} front={[news.foot]} className="hf-foot" /> : null}</div></Reader.Provider> : null}
    {rest.length || (any && asked) ? <button type="button" data-action-id="updates.all" data-post-latest-more="true" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? "סגור" : "פתח עוד"}</button> : null}
  </section><HomeMapPost337 post={map} /></>;
}
