// 337 · חדרי העולם על העץ האחד: אותו עץ של דף החוקר, אותו מעבר ימינה ושמאלה, ואותו גזע שיורד עם החומר. כל חדר הוא ענף, מציג חומר אמיתי ופותח את היכולת הקיימת שלו.
// הענף הפתוח נשמר בכתובת (?room=), ולכן חזרה אחורה, רענון ושיתוף מגיעים לאותו מקום.
// אין כאן מנוע, מאגר או ניווט חדש: כל קישור מוביל לכתובת שכבר קיימת, וחזרה אחורה מחזירה לאותו מקום.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { COLLECTIVE_READ_ADMITTED_2029, COMMUNITY_STREAM_ADMITTED_2029, loadWorldRealm2029, readZviLens2029, ZVI_READINGS } from "../../lib/research/worldRealm2029.js";
import { currentYears2029, yearLabel2029 } from "../../lib/research/gematriaTime2029.js";
import TreeStage2029 from "../tree2029/TreeStage2029.jsx";
import TreeWalk2029, { TreeTrunk2029 } from "../tree2029/TreeWalk2029.jsx";
import { NumberLink2029 } from "./ResearchNumbers2029.jsx";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { communityStreamHref } from "../../lib/community/communityStreamLocation2029.js";
import { returnDecision, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { contributorSourceLibraryHref, worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { treasuryRiverOffered2029 } from "../../lib/research/realityTreasury2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { galThumb } from "../../lib/img.js";
import DesignCompare2029 from "../contributor2029/hall/DesignCompare2029.jsx";
import { RESEARCHER_HALLS_REVIEW } from "../contributor2029/hall/hallSwitch2029.js";
import { InsightSaid2029 } from "./InsightLeaf2029.jsx";
import RevelationAxis2029 from "./RevelationAxis2029.jsx";
import RoyalGaugeSlot2029, { gaugeDrawing } from "../gauges2029/RoyalGaugeSlot2029.jsx";
import "../experience2029/royal2029.css";
import "./realityTreasury2029.css";
import "./worldRealm2029.css";

// פרסום תובנה: הדגמה בפריוויו בלבד. בחבילת שחרור הדגל כבוי, והמסך וההדגמה אינם נכללים בה.
const InsightDesk2029 = RESEARCHER_HALLS_REVIEW ? React.lazy(() => import("./InsightDesk2029.jsx")) : null;
const Axis2029 = React.lazy(() => import("./Revelation2029.jsx"));
const readDemo = () => import("../../lib/research/insightDemo2029.js").then((m) => m.openInsightCase2029().then(() => m));

function useNear(read) {
  const ref = useRef(null);
  const [state, setState] = useState(null);
  useEffect(() => {
    let alive = true;
    const start = () => read().then((value) => alive && setState(value), () => alive && setState([]));
    if (typeof IntersectionObserver === "undefined") { start(); return () => { alive = false; }; }
    const watch = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { watch.disconnect(); start(); } }, { rootMargin: "300px" });
    watch.observe(ref.current);
    return () => { alive = false; watch.disconnect(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, state];
}

const readArrivals = () => import("../../lib/research/worldGroupSource.js").then((m) => m.fetchGroupSourceArrivals({ limit: 6 }))
  .then((items) => items.filter((item) => item.fullText && communityStreamHref(item)).slice(0, 2));
// "נחקר": כמה חוקרים שונים נגעו במספר. הקורא הקיים מחזיר רק מספר שלושה חוקרים ומעלה, בלי שמות.
// הוא סורק את כל האוספים (2.3 שניות במסד, 23.12.2026), ולכן נקרא רק בלחיצה ולא בכל כניסה לעולם.
const readResearched = () => import("../../lib/supabaseApi2029.js").then(async (m) => {
  const found = await m.getTopCollective(3, 5);
  const counts = await Promise.all(found.map((row) => m.getCollectiveCount("number", row.entity_ref)));
  return found.map((row, i) => ({ ...row, researchers: counts[i] })).filter((row) => row.researchers);
});
const readCiphers = () => import("../../lib/research/publicLibraryContinuity2029.js").then((m) => m.fetchPublicLibrary2029({ kind: "codes", collection: "latest", limit: 12 }))
  .then(({ items }) => items.filter((item, i) => items.findIndex((other) => other.title === item.title) === i).slice(0, 3));

const messageHref = (item) => (COMMUNITY_STREAM_ADMITTED_2029 ? communityStreamHref(item) : worldChannelOccurrenceHref(item.sourceRef, { at: item.arrivalAt }));

const Icon = ({ name }) => <NavigationIcon2029 name={name} size={24} />;
// שמונת הענפים, בסדר שבו עוברים ביניהם. השם והסימן כאן, והחדר לוקח אותם מכאן.
const Roots = gaugeDrawing(() => import("./WorldRoots2029.jsx")), ROOTS_HEIGHT = "clamp(76px, calc((760px - 100vw) * 999), 120px)";
const ROOMS = { stream: ["זרם המציאות", "gallery"], river: [Axis2029 ? "נהרות הרמזים" : "נהר הרמזים", "signal"], time: [Axis2029 ? "ציר ההתגלות" : "העת הזאת", "now"], series: ["סדרות ומשפחות", "hash"], topics: ["שערי הנושאים", "door"], numbers: ["מספרים וצפנים", "cipher"], community: ["הקהילה", "community"], journeys: ["מסעות", "journey"] };
const At = React.createContext(null);

const Room = React.forwardRef(function Room({ id, title, wide = false, branch = null, children, doors }, ref) {
  const at = React.useContext(At), [, icon] = ROOMS[id];
  return <section ref={ref} id={`world-room-${id}`} hidden={Boolean(at) && at !== id} className="wr29-room" data-room={id} data-wide={wide || undefined} data-branch={branch || undefined} aria-labelledby={`world-room-${id}-name`}>
    <span className="r29-medal wr29-node" aria-hidden="true"><Icon name={icon} /></span>
    <h3 id={`world-room-${id}-name`}>{title}</h3>
    <div className="wr29-live">{children}</div>
    <p className="wr29-doors">{doors}</p>
  </section>;
});

function Picture({ doc }) {
  const value = doc.primaries[0], full = formatFullContentCardDate(doc.date.iso);
  const words = doc.name.trim() || doc.description.replace(/<[^>]*>/g, " ").split("\n").map((line) => line.trim()).find(Boolean); // תמונה אינה מוצגת בלי הטקסט שלה
  return <figure className="tr29-doc">
    <Link className="tr29-doc-open" to={`/reality#doc=${doc.id}`} aria-label={`תיעוד ${value}${full ? `, ${full.hebrew}` : ""}, לפתיחה`}>
      <img src={galThumb({ thumb_url: doc.thumbUrl, image_url: doc.url }, 640)} alt="" loading="lazy" decoding="async" /></Link>
    <figcaption><b dir="ltr"><GemValue2029 value={value} /></b>{words ? <strong className="wr29-words">{words}</strong> : null}{full ? <time dateTime={doc.date.iso} title={doc.date.basis}><span>{full.hebrew}</span></time> : null}</figcaption>
  </figure>;
}

/** העולם, או כתיבת תובנה במקומו: כל אחד מהם מסך שלם, והחזרה מהכתיבה היא לזרם. */
export default function WorldRealm2029(props) {
  const [params, setParams] = useSearchParams(), step = InsightDesk2029 && params.get("room") === "stream" ? params.get("insight") : null;
  const lens = params.get("room") === "topics" && ZVI_READINGS.find(item => item.id === params.get("zvi"));
  if (lens) return <ZviReading key={lens.id} lens={lens} go={zvi => setParams({ room: "topics", zvi })} />;
  if (!step) return <Realm {...props} />;
  const to = (more) => setParams([...[...params].filter(([key]) => key !== "insight"), ...more], { preventScrollReset: true, state: { worldRoom: true } });
  return <div className="r29 tr29 wr29" dir="rtl" data-tree="yes" data-writing="yes">
    <React.Suspense fallback={<div className="wr29-hold"><CanonicalProgress compact title="פותח את כתיבת התובנה" /></div>}><InsightDesk2029 step={step} go={(next) => to([["insight", next]])} leave={() => to([])} /></React.Suspense></div>;
}

function Realm({ onSearch }) {
  const [realm, setRealm] = useState(null);
  const [community, arrivals] = useNear(readArrivals);
  const [researched, setResearched] = useState();
  const askResearched = () => { setResearched(null); readResearched().then(setResearched, () => setResearched([])); };
  const [library, ciphers] = useNear(readCiphers);
  useEffect(() => {
    let alive = true;
    loadWorldRealm2029({ client: getPublicResearchClient() }).then((next) => alive && setRealm(next));
    return () => { alive = false; };
  }, []);
  // null = עוד נטען. ריק = הקריאה לא ענתה, וזה נאמר במקום להיראות כמו "אין חומר".
  const show = (value, draw, Tag = "span") => (value === null ? null : value.length ? draw(value) : <Tag className="wr29-quiet">לא נטען כרגע. אפשר להיכנס מהקישור שמתחת.</Tag>);
  const part = (key, draw, tag) => show(realm ? realm[key] || [] : null, draw, tag);
  // ההדגמה של הפריוויו מופיעה רק אצל מי שפרסם אותה בדפדפן שלו, ובאותם מקומות של תיעוד רגיל
  const [demo, setDemo] = useState(null);
  useEffect(() => {
    if (!RESEARCHER_HALLS_REVIEW) return undefined;
    let stop = () => {}, alive = true;
    readDemo().then((m) => { if (!alive) return; const tell = (draft) => setDemo(m.insightDemoDoc2029(draft)); tell(); stop = m.watchInsightDemo2029(tell); });
    return () => { alive = false; stop(); };
  }, []);
  const stream = useMemo(() => (realm?.docs ? (demo ? [demo, ...realm.docs.filter((doc) => doc.id !== demo.id).slice(0, 2)] : realm.docs) : realm ? [] : null), [realm, demo]);
  const line = useMemo(() => (realm?.axis ? [...(demo ? [demo] : []), ...realm.axis.filter((doc) => doc.id !== demo?.id)] : realm ? [] : null), [realm, demo]);
  const near = useMemo(() => [...new Set((line || []).map((doc) => doc.primaries?.[0]).filter(Number.isSafeInteger))].slice(0, 7), [line]); // המספרים של התיעודים האחרונים בזרם, וכל אחד מהם פותח את הציר שלו
  const [params, setParams] = useSearchParams(), room = ROOMS[params.get("room")] ? params.get("room") : null;
  const go = (id) => { const next = [...params].filter(([key]) => !["room", "view", "axis", "insight"].includes(key)); setParams(ROOMS[id] ? [...next, ["room", id]] : next, { preventScrollReset: true, state: { worldRoom: true } }); };
  // מה תלוי על כל ענף: אותו חומר שהחדר מציג. תמונה נטענת רק כשהענף שלה פתוח, והמקום שלה שמור מראש.
  const wings = useMemo(() => {
    const hung = {
      stream: stream?.map((doc) => ({ key: doc.id, picture: room === "stream" && doc.url ? galThumb({ thumb_url: doc.thumbUrl, image_url: doc.url }, 320) : null, label: String(doc.primaries[0]), href: `/reality#doc=${doc.id}`, say: `תיעוד ${doc.primaries[0]}, לפתיחה` })),
      river: realm?.family?.map((n, i) => ({ key: String(n), weight: .5 + i * .25, draw: <GemValue2029 value={n}><bdi>{n}</bdi></GemValue2029> })),
      time: realm?.time?.map((now) => ({ key: String(now.value), weight: 1, draw: <GemValue2029 value={now.value} phrase={now.phrase} method={now.methodKey || now.method}><bdi>{now.value}</bdi><span>{now.phrase}</span></GemValue2029> })),
      series: realm?.series?.map((row) => ({ key: row.id, name: row.name, pick: () => document.getElementById(`world-series-${row.id}`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }) })),
      topics: realm?.topics?.map((topic) => ({ key: topic.slug, label: topic.value === null ? null : String(topic.value), name: topic.name, href: `/topic/${encodeURIComponent(topic.slug)}` })),
      numbers: ciphers?.map((item) => ({ key: String(item.id), name: item.title, href: item.href })),
      community: arrivals?.map((item) => ({ key: String(item.id), name: item.creator, href: messageHref(item) })),
      journeys: [{ key: "878", weight: 1, draw: <NumberLink2029 value={878} phrase="משיח" method="מילוי"><bdi>878</bdi><span>משיח</span></NumberLink2029> }],
    };
    // לעולם אין כאן מונה: העלים הם אור בלבד, ומספר מופיע רק על מה שתלוי בענף.
    return Object.entries(ROOMS).map(([id, [title, icon]]) => ({ id, title, count: 54, mark: <span className="r29-medal" aria-hidden="true"><Icon name={icon} /></span>, fruits: hung[id] || [] }));
  }, [realm, stream, ciphers, arrivals, room]);
  const within = (id, more = {}) => { const next = [...params].filter(([key]) => !["room", "view", "axis", "insight"].includes(key)); return `?${new URLSearchParams([...next, ["room", id], ...Object.entries(more)])}`; };
  const axis = room === "time" && params.get("axis") === "1";
  return <div className="r29 tr29 wr29 tree-space" dir="rtl" data-tree="yes" data-world-return-pending={realm ? undefined : ""} aria-busy={!realm}>
    <section className="wr29-tree" aria-label="עץ העולם">
      <TreeStage2029 label="ענפי העולם" wings={wings} focus={room} onFocus={go} seed="1820" ready={Boolean(realm)} heart={<GemValue2029 value={1820} className="r29-medal" data-long />} />
      <TreeWalk2029 label="מעבר בין ענפי העולם" walk={[{ id: "all", title: "כל העולם" }, ...wings]} here={room || "all"} go={go} />
    </section>
    {room ? null : <RoyalGaugeSlot2029 screen="world" drawing={Roots} height={ROOTS_HEIGHT} />}
    <At.Provider value={room}><div className="wr29-rooms" data-one={room ? "yes" : undefined}><TreeTrunk2029 />
    <Room id="stream" title="זרם המציאות" wide doors={<><Link to="/reality">לכל התיעודים</Link>{InsightDesk2029 && <Link to={within("stream", { insight: demo ? "life" : "words" })} state={{ worldRoom: true }}>{demo ? "התובנה באתר" : "תובנה חדשה"}</Link>}{InsightDesk2029 && <Link to={within("stream", { insight: "tracks" })} state={{ worldRoom: true }}>שני המסלולים והעץ</Link>}</>}>
      <div className="wr29-pictures">{show(stream, (docs) => docs.map((doc) => (doc.url ? <Picture key={doc.id} doc={doc} /> : <InsightSaid2029 key={doc.id} doc={doc} by={doc.credit || null} />)))}</div>
    </Room>

    <Room id="river" title={Axis2029 ? "נהרות הרמזים" : "נהר הרמזים"} branch="start" doors={<><Link to="/reality#family=16&view=river">לתיעודי משפחת 16</Link>
      {treasuryRiverOffered2029("family:14") && <Link to="/reality#family=14&view=river">נהר 14, מועמד</Link>}<Link to="/reality#look=book&set=14-45&important=1&view=river">נהר 14 עם 45</Link><Link to="/reality#look=book&topic=lotto&view=river">נהר הלוטו</Link></>}>
      <div className="wr29-river"><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">{["is-glow", "is-bank", "is-water", "is-light", "is-light "].map((line) => <path key={line} className={line.trim()} d="M0 62C40 62 50 36 90 40S150 66 190 56S250 34 300 44" />)}</svg>
        {part("family", (family) => family.map((n, i) => <span key={n} style={{ "--i": i }}>
        <GemValue2029 value={n} className="r29-medal" data-long={n > 999 || undefined} /></span>))}</div>
    </Room>

    {/* ציר ההתגלות הוא הענף, והעת הזאת היא החלון שלו להווה. אותו מזהה חדר, כדי שכל קישור קיים ימשיך להיפתח. */}
    <Room id="time" title={ROOMS.time[0]} branch="end" doors={<><Link to="/#hl29-now">לכל גילויי השנה</Link><Link to="/timeline">{Axis2029 ? "לציר המלא" : "ציר האירועים והשנים"}</Link></>}>
      {room === "time" && Axis2029 && <nav className="wr29-inner" aria-label="מה רואים בציר ההתגלות"><Link to={within("time")} state={{ worldRoom: true }} preventScrollReset aria-current={axis ? undefined : "true"}>העת הזאת</Link><Link to={within("time", { axis: 1 })} state={{ worldRoom: true }} preventScrollReset aria-current={axis ? "true" : undefined}>לאורך השנים</Link></nav>}
      {axis && Axis2029 ? <React.Suspense fallback={<div className="wr29-hold" />}><Axis2029 compact />{near.length > 0 && <p className="wr29-near"><b>צירים של מספרים מהזרם</b>{near.map((n) => <Link key={n} to={`/timeline?number=${n}`}><bdi>{n}</bdi></Link>)}</p>}{line?.length > 0 && <details className="wr29-days"><summary>התיעודים האחרונים לפי יום</summary><RevelationAxis2029 docs={line} /></details>}</React.Suspense> : <div className="wr29-time">{part("time", ([now]) => <><b dir="ltr"><GemValue2029 value={now.value} phrase={now.phrase} method={now.methodKey || now.method} /></b>
        <span><GemExpression2029 phrase={now.phrase} value={now.value} method={now.methodKey || now.method} /></span>
        <small>שנת {yearLabel2029({ calendar: "hebrew", year: currentYears2029().hebrew })}{now.method === "רגיל" ? "" : `, ${now.method}`}</small></>)}</div>}
    </Room>

    <Room id="series" title="סדרות ומשפחות" wide doors={<><Link to="/world?view=explore">לכל המספרים והמילים</Link>{import.meta.env.VITE_MAP_READING_RELEASE === "true" && <Link to="/world?view=reality-map">מפת המציאות</Link>}<Link to="/world?view=access">כל הידע בעולם</Link></>}>
      <ul className="wr29-series">{part("series", (series) => series.map((row) => <li key={row.id} id={`world-series-${row.id}`}><span>{row.name}</span>
        <span dir="ltr">{row.numbers.map((n, i) => <GemValue2029 key={n} value={n} style={{ "--g": (i / (row.numbers.length - 1)).toFixed(2) }} />)}</span></li>), "li")}</ul>
    </Room>

    <Room id="topics" title="שערי הנושאים" wide doors={<><Link to={within("topics", { zvi: ZVI_READINGS[0].id })}>אוצר צבי</Link><Link to="/world?view=connections">לכל הנושאים</Link></>}>
      <nav className="wr29-gates" aria-label="שערי הנושאים">{part("topics", (topics) => topics.map((topic) => <Link key={topic.slug} to={`/topic/${encodeURIComponent(topic.slug)}`}>
        <span className="r29-medal" data-long={topic.value > 999 || undefined} aria-hidden="true">{topic.value ?? <NavigationIcon2029 name="graph" size={24} />}</span><span>{topic.name}</span></Link>))}</nav>
    </Room>

    <Room ref={library} id="numbers" title="מספרים וצפנים" branch="start" doors={<><Link to="/codes">לספריית הצפנים</Link><Link to="/gematria">למחשבון</Link></>}>
      <form className="wr29-ask" onSubmit={onSearch}><input className="r29-input" name="q" type="search" maxLength={160} required placeholder="מספר או ביטוי" aria-label="מספר או ביטוי" />
        <button className="r29-btn is-gold" type="submit">חיפוש</button></form>
      <p className="wr29-names">{show(ciphers, (items) => items.map((item) => <Link key={item.id} to={item.href}>{item.title}</Link>))}</p>
    </Room>

    <Room ref={community} id="community" title="הקהילה" branch="end" doors={<><Link to="/community/chat">לשיחה</Link><Link to="/community/researchers">לחוקרים</Link></>}>
      {COLLECTIVE_READ_ADMITTED_2029 && <div className="wr29-researched" aria-live="polite">{researched === undefined ? <button type="button" className="r29-btn is-quiet" onClick={askResearched}>מה הקהילה חוקרת</button>
        : researched === null ? <CanonicalProgress compact title="קורא את המספרים שהקהילה חוקרת" />
          : <ul aria-label="מספרים שהקהילה חוקרת">{show(researched, (rows) => rows.map((row) => <li key={row.entity_ref}><GemValue2029 value={Number(row.entity_ref)} className="r29-medal"
            data-long={Number(row.entity_ref) > 999 || undefined} /><small>{row.researchers} חוקרים</small></li>), "li")}</ul>}</div>}
      <ul className="wr29-voices">{show(arrivals, (items) => items.map((item) => <li key={item.id}><Link to={messageHref(item)}>
        <span>{item.label}</span><small><b>{item.creator}</b> {recordTimeLabel(item.arrivalAt)}</small></Link></li>), "li")}</ul>
    </Room>

    <Room id="journeys" title="מסעות" wide doors={<Link to="/world?view=explore&kind=spatial">מסע במרחב</Link>}>
      <p className="wr29-path"><NumberLink2029 value={878} phrase="משיח" method="מילוי"><b dir="ltr">878</b><span>לתוך המילוי של משיח</span></NumberLink2029></p>
    </Room>
    </div></At.Provider>
    <DesignCompare2029 world />
  </div>;
}

function ZviReading({ lens, go }) {
  const entry = useRef(null), location = useLocation();
  useEffect(() => {
    if (returnDecision().returning) return undefined;
    const frame = requestAnimationFrame(() => {
      entry.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const [data, setData] = useState(null), [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const [{ fetchWorldPublicFindingById }, { sourcePassageDigest }, { METHODS, normalizeForCalc }] = await Promise.all([
        import("../../lib/research/worldPublicFindingReader.js"), import("../../lib/research/contributorSourcePassages.js"),
        import("../../lib/gematria.js"),
      ]);
      const proof = await readZviLens2029(lens, fetchWorldPublicFindingById, sourcePassageDigest);
      if (!active) return;
      const values = proof.complete && lens.values ? lens.lines.map((line, n) => {
        const method = METHODS.find(item => item.key === (lens.methods?.[n] ?? "רגיל"));
        return { value: method.fn(normalizeForCalc(line)), method: method.key };
      }) : null;
      setData({ ...proof, values });
    };
    load().catch(() => active && setData({ error: true }));
    return () => { active = false; };
  }, [lens, attempt]);
  const place = location.pathname + location.search + location.hash;
  const focus = (id) => { if (id !== lens.id) go(id); };
  const nextReading = ZVI_READINGS.find(item => item.id === lens.continuation);
  const state = worldReturnLinkState(place);
  return <div ref={entry} className="r29 tr29 wr29 wr29-reading" dir="rtl" data-tree="yes" data-world-return-pending={!data ? "reading" : undefined}>
    <nav className="wr29-doors" aria-label="מקום הקריאה">
      <Link to="/world?room=topics">שערי הנושאים</Link>
      <Link to={contributorSourceLibraryHref("tzvi-opoc")} state={state}>ספריית צבי</Link>
    </nav>
    <h2>אוצר צבי</h2>
    <nav className="wr29-inner" aria-label="ענפי המחקר של צבי">
      {ZVI_READINGS.map(item => <Link key={item.id} to={"/world?room=topics&zvi=" + item.id}
        aria-current={lens === item ? "page" : undefined}>{item.title}</Link>)}
    </nav>
    <article id={"world-zvi-" + lens.id} data-world-return-anchor aria-live="polite" aria-busy={!data}>
      {!data ? <CanonicalProgress compact title="פותח את הממצאים והמקורות" /> : data.error ?
        <p role="alert">הקריאה נקטעה. <button type="button" data-action-id="world.readerretry" className="r29-btn is-quiet" onClick={() => { setData(null); retry(n => n + 1); }}>טעינה חוזרת של המדורים</button></p> :
        <>
          {data.complete ? <>
            {lens.station ? <p className="wr29-quiet">מכפרה לנחמה · חלק {lens.station} מתוך 5</p> : null}
            <h3>{lens.question}</h3>
            <p className="wr29-quiet">{lens.citation}</p>
            <div className="wr29-verse">
              {lens.lines.map((line, n) => <div key={line + n}>
                {data.values ? <>{lens.methods ? <small>{data.values[n].method}</small> : null}<GemExpression2029 phrase={line} method={data.values[n].method} value={data.values[n].value} />
                  <GemValue2029 className="r29-medal" value={data.values[n].value} phrase={line} method={data.values[n].method} /></>
                  : <bdi>{line}</bdi>}
              </div>)}
            </div>
            {data.values ? <p className="wr29-quiet">{lens.methods ? "השוואת שיטות" : "גימטריה רגילה"} · חושב במנוע האתר</p> : null}
            <p className="wr29-reading-note">{lens.note}</p>
            {nextReading ? <div className="wr29-doors">
              <Link to={"/world?room=topics&zvi=" + nextReading.id}>בהמשך הדרשה · {nextReading.question}</Link>
            </div> : null}
          </> : <p>ההשוואה אינה זמינה כרגע. אפשר להמשיך אל המקורות הזמינים בספרייה.</p>}
          {data.rows.length ? <section className="wr29-witness" aria-label="הממצאים ומקורותיהם">
            <h4>{data.sources.length === 1 ? "הודעת מקור אחת" : "שתי הודעות מקור"}</h4>
            <div className="wr29-doors">
              {data.sources.map(({ row, label, sourceHref }) => <Link key={row.sourceRef} state={state} to={sourceHref}>
                {data.sources.length === 1 ? "פתיחת מקור בספריית צבי" : "למקור · " + label}</Link>)}
            </div>
            <p className="wr29-quiet">ממצאים שחולצו מההודעות · לעיון במחקר ובאימות</p>
            <div className="wr29-doors">{data.rows.map(({ row, label }) =>
              <Link key={row.sourceId} state={state} to={row.canonicalFindingHref}>ממצא · {label}</Link>)}</div>
          </section> : null}
        </>}
    </article>
    <TreeWalk2029 label="מעבר בין קריאות באוצר צבי" walk={ZVI_READINGS} here={lens.id} go={focus} />
  </div>;
}
