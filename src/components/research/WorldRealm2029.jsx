// 337 · חדרי העולם. גזע אחד של זהב, העץ האחד, ועליו שמונה חדרים שכל אחד מציג חומר אמיתי ופותח את היכולת הקיימת שלו.
// אין כאן מנוע, מאגר או ניווט חדש: כל קישור מוביל לכתובת שכבר קיימת, וחזרה אחורה מחזירה לאותו מקום.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { COLLECTIVE_READ_ADMITTED_2029, COMMUNITY_STREAM_ADMITTED_2029, loadWorldRealm2029 } from "../../lib/research/worldRealm2029.js";
import { currentYears2029, yearLabel2029 } from "../../lib/research/gematriaTime2029.js";
import { NumberLink2029 } from "./ResearchNumbers2029.jsx";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { communityStreamHref } from "../../lib/community/communityStreamLocation2029.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { treasuryRiverOffered2029 } from "../../lib/research/realityTreasury2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { galThumb } from "../../lib/img.js";
import "../experience2029/royal2029.css";
import "./realityTreasury2029.css";
import "./worldRealm2029.css";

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

const Room = React.forwardRef(function Room({ id, icon, title, wide = false, branch = null, children, doors }, ref) {
  return <section ref={ref} id={`world-room-${id}`} className="wr29-room" data-room={id} data-wide={wide || undefined} data-branch={branch || undefined} aria-labelledby={`world-room-${id}-name`}>
    <span className="r29-medal wr29-node" aria-hidden="true"><NavigationIcon2029 name={icon} size={24} /></span>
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

export default function WorldRealm2029({ onSearch }) {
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
  return <div className="r29 tr29 wr29" dir="rtl" data-world-return-pending={realm ? undefined : ""} aria-busy={!realm}>
    <Room id="stream" icon="gallery" title="זרם המציאות" wide doors={<Link to="/reality">לכל התיעודים</Link>}>
      <div className="wr29-pictures">{part("docs", (docs) => docs.map((doc) => <Picture key={doc.id} doc={doc} />))}</div>
    </Room>

    <Room id="river" branch="start" icon="signal" title="נהר הרמזים" doors={<><Link to="/reality#family=16&view=river">לתיעודי משפחת 16</Link>
      {treasuryRiverOffered2029("family:14") && <Link to="/reality#family=14&view=river">נהר 14, מועמד</Link>}<Link to="/reality#look=book&set=14-45&important=1&view=river">נהר 14 עם 45</Link><Link to="/reality#look=book&topic=lotto&view=river">נהר הלוטו</Link></>}>
      <div className="wr29-river"><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">{["is-glow", "is-bank", "is-water", "is-light", "is-light "].map((line) => <path key={line} className={line.trim()} d="M0 62C40 62 50 36 90 40S150 66 190 56S250 34 300 44" />)}</svg>
        {part("family", (family) => family.map((n, i) => <span key={n} style={{ "--i": i }}>
        <GemValue2029 value={n} className="r29-medal" data-long={n > 999 || undefined} /></span>))}</div>
    </Room>

    <Room id="time" branch="end" icon="now" title="העת הזאת" doors={<><Link to="/#hl29-now">לכל גילויי השנה</Link><Link to="/timeline">ציר האירועים והשנים</Link></>}>
      <div className="wr29-time">{part("time", ([now]) => <><b dir="ltr"><GemValue2029 value={now.value} phrase={now.phrase} method={now.methodKey || now.method} /></b>
        <span><GemExpression2029 phrase={now.phrase} value={now.value} method={now.methodKey || now.method} /></span>
        <small>שנת {yearLabel2029({ calendar: "hebrew", year: currentYears2029().hebrew })}{now.method === "רגיל" ? "" : `, ${now.method}`}</small></>)}</div>
    </Room>

    <Room id="series" icon="hash" title="סדרות ומשפחות" wide doors={<><Link to="/world?view=explore">לכל המספרים והמילים</Link><Link to="/world?view=access">כל הידע בעולם</Link></>}>
      <ul className="wr29-series">{part("series", (series) => series.map((row) => <li key={row.id}><span>{row.name}</span>
        <span dir="ltr">{row.numbers.map((n, i) => <GemValue2029 key={n} value={n} style={{ "--g": (i / (row.numbers.length - 1)).toFixed(2) }} />)}</span></li>), "li")}</ul>
    </Room>

    <Room id="topics" icon="door" title="שערי הנושאים" wide doors={<Link to="/world?view=connections">לכל הנושאים</Link>}>
      <nav className="wr29-gates" aria-label="שערי הנושאים">{part("topics", (topics) => topics.map((topic) => <Link key={topic.slug} to={`/topic/${encodeURIComponent(topic.slug)}`}>
        <span className="r29-medal" data-long={topic.value > 999 || undefined} aria-hidden="true">{topic.value ?? <NavigationIcon2029 name="graph" size={24} />}</span><span>{topic.name}</span></Link>))}</nav>
    </Room>

    <Room ref={library} id="numbers" branch="start" icon="cipher" title="מספרים וצפנים" doors={<><Link to="/codes">לספריית הצפנים</Link><Link to="/gematria">למחשבון</Link></>}>
      <form className="wr29-ask" onSubmit={onSearch}><input className="r29-input" name="q" type="search" maxLength={160} required placeholder="מספר או ביטוי" aria-label="מספר או ביטוי" />
        <button className="r29-btn is-gold" type="submit">חיפוש</button></form>
      <p className="wr29-names">{show(ciphers, (items) => items.map((item) => <Link key={item.id} to={item.href}>{item.title}</Link>))}</p>
    </Room>

    <Room ref={community} id="community" branch="end" icon="community" title="הקהילה" doors={<><Link to="/community/chat">לשיחה</Link><Link to="/community/researchers">לחוקרים</Link></>}>
      {COLLECTIVE_READ_ADMITTED_2029 && <div className="wr29-researched" aria-live="polite">{researched === undefined ? <button type="button" className="r29-btn is-quiet" onClick={askResearched}>מה הקהילה חוקרת</button>
        : researched === null ? <CanonicalProgress compact title="קורא את המספרים שהקהילה חוקרת" />
          : <ul aria-label="מספרים שהקהילה חוקרת">{show(researched, (rows) => rows.map((row) => <li key={row.entity_ref}><GemValue2029 value={Number(row.entity_ref)} className="r29-medal"
            data-long={Number(row.entity_ref) > 999 || undefined} /><small>{row.researchers} חוקרים</small></li>), "li")}</ul>}</div>}
      <ul className="wr29-voices">{show(arrivals, (items) => items.map((item) => <li key={item.id}><Link to={messageHref(item)}>
        <span>{item.label}</span><small><b>{item.creator}</b> {recordTimeLabel(item.arrivalAt)}</small></Link></li>), "li")}</ul>
    </Room>

    <Room id="journeys" icon="journey" title="מסעות" wide doors={<Link to="/world?view=explore&kind=spatial">מסע במרחב</Link>}>
      <p className="wr29-path"><NumberLink2029 value={878} phrase="משיח" method="מילוי"><b dir="ltr">878</b><span>לתוך המילוי של משיח</span></NumberLink2029></p>
    </Room>
  </div>;
}
