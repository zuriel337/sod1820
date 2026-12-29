import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { contributorSourceLibraryHref } from "../../lib/research/worldContributorSourceLocator.js";
import { researcherGuideHref } from "../../lib/research/worldResearcherReading2029.js";
import { numberPageHref } from "../../lib/research/numberPageAddress.js";
import { comparisons19, readingPaths19, readDiscoveryGroups } from "../../lib/research/worldDiscoveryReading2029.js";
import { worldInteriorHref } from "./WorldBranchTrail2029.jsx";
import "./worldDiscoveryReading2029.css";

const format = n => n.toLocaleString("he-IL");
const key = s => String(s || "").normalize("NFD").replace(/[\u0591-\u05bd\u05bf\u05c1-\u05c7"'״׳]/gu,"").toLowerCase().trim();
const perPage = 16;
const stories = [
  [74,"מדמעה לחסד","מה מקבלים כשמצרפים חסד לשש דמעות?"],
  [14,"מחיה להדס","שלוש פעמים חיה, פעם אחת הדס"],
  [1658,"שדה מואב ומשיח","שתי לשונות בערך אחד"],
  [7929,"כתיב השופר","קריאה בויקרא כה, ט"],
  [2171,"ישועת ותשפ״ו","בין מילה לציון שנה"],
  [4130,"אשה וכפור","השוואת שני ביטויים"],
];

function Door({ to, children, ...props }) {
  const loc = useLocation();
  return <Link {...props} to={to} state={worldReturnLinkState(loc.pathname + loc.search + loc.hash)}>{children}</Link>;
}

function Details({ group }) {
  const { items } = group;
  const sources = new Map();
  for (const x of items) {
    if (!sources.has(x.sourceId)) sources.set(x.sourceId, []);
    sources.get(x.sourceId).push(x);
  }
  return <section className="wd19-evidence" aria-label="תולדות הגילוי">
    <h3>{sources.size === 1 ? "מקור אחד" : format(sources.size) + " מקורות"} · {items.length === 1 ? "רשומה אחת" : format(items.length) + " רשומות"}</h3>
    {[...sources.values()].map((entries,i) => <section key={entries[0].sourceId}>
      <h4>מקור {i+1} · {entries[0].at && new Date(entries[0].at).toLocaleDateString("he-IL")}</h4>
      {entries.map(x => <div key={x.id}>
        <small>{x.extension ? "רכיב משלים" : x === group.head ? "ממצא מרכזי" : "נוסח נוסף"} · {[x.contributor,x.kindLabel,x.roleLabel,x.statusLabel].filter(Boolean).join(" · ")}</small>
        {(x !== group.head || x.originalStatement !== group.head.title) && <p dir="auto">{x.originalStatement}</p>}
        <nav className="wo29-line" aria-label="העמקה ברשומה">
          <Door to={x.sourceHref}>המקור המדויק</Door>
          <Door to={x.findingHref}>קריאת הממצא</Door>
          {Number.isSafeInteger(x.value) && x.value>0 && <Door to={numberPageHref(x.value)}>מספר {x.value}</Door>}
          {typeof x.method === "string" && <span>שיטה · {x.method}</span>}
        </nav>
      </div>)}
    </section>)}
  </section>;
}

export default function WorldDiscoveryReading({ author, stamp, params }) {
  const navigate = useNavigate();
  const [attempt, retry] = useState(0);
  const [lead,setLead] = useState(null);
  const [groups, setGroups] = useState(null);
  const [progress, setProgress] = useState([]);
  const [failed, setFailed] = useState(false);
  const zvi = author.slug === "tzvi-opoc";
  const search = params.get("writer") || "";
  const [typed,setTyped] = useState(search);
  const location = useLocation();
  useEffect(()=>{
    if (!location.state?.worldOrderSearch) setTyped(search);
  },[search,location.state]);
  const page = Math.max(1, parseInt(params.get("page"),10) || 1);
  const link = (id, q=search, n=page) => worldInteriorHref("branches", {
    path:"people", item: author.slug + (id ? "~" + id : ""), ...(q && {writer:q}), ...(n>1 && {page:n}),
  });
  useEffect(() => {
    const controller = new AbortController();
    setLead(null);
    setProgress([]);
    setFailed(false);
    readDiscoveryGroups(author, controller.signal, (n,total)=>setProgress([n,total]), setLead)
      .then(result => { if (!controller.signal.aborted) setGroups(result); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [author.id, author.slug, attempt]);
  const byStamp = useMemo(() => {
    const index = new Map();
    for (const g of groups || lead || []) for (const entry of g.items) index.set(entry.stamp,g);
    return index;
  }, [groups,lead]);
  const selected = byStamp.get(stamp);
  const featured = new Map();
  for (const [k,title,sub] of stories) {
    const g = byStamp.get(readingPaths19[k]);
    if (g && !featured.has(g)) featured.set(g,[title,sub]);
  }
  const filtered = useMemo(() => {
    const query = key(search);
    return !query ? (groups || []).filter(g => !featured.has(g)) : (groups || []).filter(g => g.items.some(x =>
      key([x.title,x.originalStatement,x.value,x.method,x.contributor].join(" ")).includes(query)));
  }, [groups,search]);
  const pages = Math.ceil(filtered.length/perPage);
  const current = Math.max(1,Math.min(page,pages));
  const comparisons = comparisons19.filter(([, ,ids]) => ids.length && ids.every(id => byStamp.has(id)));
  const guide = zvi ? researcherGuideHref : author.href;
  const back = "?returnTo=" + encodeURIComponent(link(stamp));
  const checking = progress.length && progress[0] === progress[1];
  return <div className="wd19" data-world-return-pending={!groups && !selected && !failed || undefined}>
    <nav className="wo29-line" aria-label="דרכי הקריאה">
      {stamp && <Door to={link()}>חזרה לגילויים</Door>}
      <Door to={guide + back}>{zvi ? "ענפים וסודות" : "דף החוקר"}</Door>
      {zvi && <Door to={guide + back + "#guide-methods"}>שיטות המחקר</Door>}
      <Door to={contributorSourceLibraryHref(author.slug)}>ספריית המקורות</Door>
    </nav>
        {!stamp && !search && featured.size > 0 && <nav className="wd19-paths" aria-label="שבילי קריאה">
          {[...featured].map(([g,[title,sub]])=><Door key={g.head.id} to={link(g.head.stamp)}>
            <strong>{title}</strong><span>{sub}</span></Door>)}
        </nav>}
    {failed ? <p role="alert">הקריאה לא הושלמה. <button type="button" data-action-id="world.readingretry" onClick={()=>retry(n=>n+1)}>לטעון מחדש</button></p>
      : !groups && !selected ? <CanonicalProgress compact title={checking ? "בודק את המקורות והנוסחים" : "קורא את הממצאים הציבוריים"}
        current={checking ? null : progress[0]} total={checking ? null : progress[1]} />
      : stamp ? selected ? <article>
        {featured.has(selected) && <p>{featured.get(selected)[0]}</p>}
        <h3 dir="auto">{selected.head.title}</h3>
        <Details group={selected} />
      </article> : <p role="status">הממצא אינו זמין בחתך הציבורי הנוכחי.</p>
      : !groups.length ? <p>אין כעת ממצאים עם מקור תואם בחתך הזה. אפשר להמשיך אל ספריית המקורות.</p>
      : <>
        <p className="wd19-census">{format(groups.length)} גילויים בתצוגה · {format(byStamp.size)} רשומות ציבוריות</p>
        <div className="wo29-line">
          <label className="wo29-search">חיפוש בכל הנוסחים
            <input type="search" maxLength={96} value={typed} placeholder="ביטוי, ערך או שיטה"
              onChange={event=>{
                const value = event.currentTarget.value;
                setTyped(value);
                navigate(link(null,value,1),{replace:true,preventScrollReset:true,state:{worldOrderSearch:true}});
              }} />
          </label>
          {search && <Door to={link(null,"",1)}>לכל הגילויים</Door>}
        </div>
        {comparisons.length>0 && !search && <details>
          <summary>כיווני מחקר להשוואה · {comparisons.length}</summary>
          {comparisons.map(([title,why,ids])=><section key={title}>
            <h4>{title}</h4><p>{why}</p>
            <nav className="wo29-line">{[...new Set(ids.map(id=>byStamp.get(id)))].map(g=>
              <Door key={g.head.id} to={link(g.head.stamp)}>{g.head.title}</Door>)}</nav>
          </section>)}
        </details>}
        {search && <p role="status">{format(filtered.length)} תוצאות עבור ״{search}״</p>}
        {!search && featured.size>0 && <h3>יתר הגילויים</h3>}
        <ol className="wd19-rows">
          {filtered.slice((current-1)*perPage,current*perPage).map(({head,items})=><li key={head.id}>
            <Door to={link(head.stamp)} data-world-return-control={"discovery:"+head.stamp}>
              <span dir="auto">{head.title}</span>
              <small>{[head.kindLabel,head.statusLabel,items.length>1 ? format(items.length)+" רשומות" : "לממצא ולמקור"].filter(Boolean).join(" · ")} ←</small>
            </Door>
          </li>)}
        </ol>
        {pages>1 && <nav className="wo29-line" aria-label="דפי גילויים">
          {current>1 && <Door to={link(null,search,current-1)}>הקודם</Door>}
          <span>{current} מתוך {pages}</span>
          {current<pages && <Door to={link(null,search,current+1)}>הבא</Door>}
        </nav>}
      </>}
  </div>;
}
