// 337 · Three reversible readings of the same World. The URL is the choice.
// Branches are doors to existing rooms, never identities or edges in the tree.
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import WaitingLine from "../WaitingLine.jsx";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { loadWorldRealm2029 } from "../../lib/research/worldRealm2029.js";
import { researcherGuideHref } from "../../lib/research/worldResearcherReading2029.js";
import { contributorSourceLibraryHref } from "../../lib/research/worldContributorSourceLocator.js";
import { filterWorldPeopleAndSources } from "../../lib/research/worldPeopleSourcesProjection.js";
import { WORLD_PEOPLE_PAGE_SIZE } from "../../lib/research/worldPublicPeopleIndex.js";
import { numberWorldHref, NUMBER_MATERIAL_LABELS } from "../../lib/research/numberWorldMaterial2029.js";
import { fullContentCardDateLabel } from "../../lib/research/contentCardDate2029.js";
import { holdPlace, wasReturnedEntry, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { galThumb } from "../../lib/img.js";
import "../experience2029/royal2029.css";
import "./realityTreasury2029.css";
import "./worldHierarchyPreview2029.css";

const orders = { branches: "לפי ענפים", story: "מהמציאות", lens: "מנושא למספר" };
const paths = [
  ["topics", "נושאים וחיבורים", "garden"],
  ["families", "סדרות ומשפחות", "hash"],
  ["people", "חוקרים וכותבים", "community"],
  ["sources", "מקורות ותיעודים", "books"],
  ["discoveries", "גילויים ומחקרים", "signal"],
];

function here(order, options = {}) {
  return "/world?" + new URLSearchParams({ view: "sources", order, ...options }) + "#world-order";
}
const topicHref = topic => "/topic/" + encodeURIComponent(topic.slug);
const docHref = doc => "/reality#doc=" + encodeURIComponent(doc.id);
const documentTitle = doc => doc.name?.trim() || doc.description?.replace(/<[^>]*>/g, " ").trim().split("\n")[0] || "תיתיעודים מהזרם";
function DocumentDate({ doc }) {
  const label = fullContentCardDateLabel(doc.date?.iso);
  const received = !label && fullContentCardDateLabel(doc.arrived);
  if (!label && !received) return null;
  return <time dateTime={label ? doc.date.iso : doc.arrived}>{label || "נוסף לזרם · " + received}</time>;
}
const imageCount = n => n === 1 ? "תמונה אחת" : n + " תמונות";

function Door({ to, children, exact = false, ...attrs }) {
  const { pathname, search, hash } = useLocation();
  return <Link {...attrs} to={to} state={{ ...worldReturnLinkState(pathname + search + hash), ...(exact && { sodEntryArrival: "exact_return" }) }}>{children}</Link>;
}

function Branches({ order, realm, current, index }) {
  const glimpses = {
    topics: realm?.topics?.slice(0, 2).map(t => t.name).join(" · ") || "שערי הנושאים וההתכנסויות",
    families: realm?.series?.slice(0, 2).map(s => s.name).join(" · ") || "משפחות מספרים ונהרות הרמזים",
    people: index?.people?.length ? index.people.length + " חוקרים וכותבים" : "לכל חוקר, כתביו ומקורותיו",
    sources: "גלריות · ספרים · פסוקים · הודעות",
    discoveries: "ממצאים · שפות · צפנים · שיטות",
  };
  return <nav className="wo29-branches" aria-label="ענפי הידע">
    {paths.map(([id, title, icon]) => <Link key={id} to={here(order, { path: id })} aria-current={current === id ? "page" : undefined}>
      <span className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={icon} size={24} /></span>
      <span><strong>{title}</strong><small>{glimpses[id]}</small></span>
      <span aria-hidden="true">←</span>
    </Link>)}
  </nav>;
}

function Researchers({ index, loading, error, params, order }) {
  const navigate = useNavigate();
  const location = useLocation();
  const writer = params.get("writer") || "";
  // Router transitions can finish after the next keystroke. Keep the text synchronous.
  const [typed, setTyped] = useState(writer);
  useEffect(() => {
    if (!location.state?.worldOrderSearch) setTyped(writer);
  }, [writer, location.state]);
  const find = (name, page = 1) => here(order, { path: "people", ...(name && { writer: name }), ...(page > 1 && { page }) });
  const rows = filterWorldPeopleAndSources({ people: index?.people || [] }, { query: typed })
    .people.sort((a, b) => a.displayName.localeCompare(b.displayName, "he") || a.slug.localeCompare(b.slug));
  const size = WORLD_PEOPLE_PAGE_SIZE;
  const pages = Math.ceil(rows.length / size);
  const page = Math.max(1, Math.min(pages, Math.trunc(Number(params.get("page"))) || 1));
  return <>
    <label className="wo29-search">חיפוש לפי שם
      <input name="writer" value={typed} maxLength={96} type="search" placeholder="שם חוקר או כותב"
        onChange={event => {
          const value = event.currentTarget.value;
          setTyped(value);
          navigate(find(value), { replace: true, preventScrollReset: true, state: { worldOrderSearch: true } });
        }} />
    </label>
    {writer && <Link to={find("")}>לכל החוקרים והכותבים</Link>}
    {loading && !index ? <WaitingLine>פותח את ספריית החוקרים…</WaitingLine>
      : error && !rows.length ? <p role="status">ספריית החוקרים אינה זמינה כרגע.</p>
      : <><p role="status">{rows.length ? "מוצגים " + ((page - 1) * size + 1) + "–" + Math.min(page * size, rows.length) + " מתוך " + rows.length : "אין התאמות בחומר הציבורי שנטען"}</p>
        <ul className="wo29-people">{rows.slice((page - 1) * size, page * size).map(person => {
          const guided = person.slug === researcherGuideHref.split("/").at(-1);
          const back = "?" + new URLSearchParams({ returnTo: location.pathname + location.search + location.hash });
          return <li key={person.slug}>
            <strong>{person.displayName}</strong>
            <span>{person.role}</span>
            <nav aria-label={"קריאה אצל " + person.displayName}>
              <Door to={(guided ? researcherGuideHref : person.href) + back}>{guided ? "לאוצר המחקר" : "לדף החוקר"}</Door>
              <Door to={contributorSourceLibraryHref(person.slug)}>למקורות</Door>
              {guided && <Door to={researcherGuideHref + back + "#guide-methods"}>לשיטות המחקר</Door>}
            </nav>
          </li>;
        })}</ul>
        {pages > 1 && <nav className="wo29-line" aria-label="דפי חוקרים">
          {page > 1 && <Link to={find(writer, page - 1)}>לעמוד הקודם</Link>}
          <span>עמוד {page} מתוך {pages}</span>
          {page < pages && <Link to={find(writer, page + 1)}>לעמוד הבא</Link>}
        </nav>}
      </>}
    <Door to="/community/researchers">לכל דפי הכותבים בקהילה</Door>
  </>;
}

function Branch({ path, realm, ...props }) {
  if (path === "people") return <Researchers {...props} />;
  if (path === "topics") return <>
    <nav className="wo29-line"><Door to="/world?view=connections">חיפוש בכל הנושאים</Door><Door to="/world?view=access&family=convergence">התכנסויות</Door></nav>
    <ul className="wo29-list">{realm?.topics?.map(t => <li key={t.slug}><Door to={topicHref(t)}><strong>{t.name}</strong><span>{imageCount(t.count)}</span></Door></li>)}</ul>
  </>;
  if (path === "families") return <>
    <nav className="wo29-line"><Door to="/world?room=series">כל הסדרות והמשפחות בעולם</Door><Door to="/world?room=river">נהרות הרמזים</Door></nav>
    <ul className="wo29-list">{realm?.series?.map(s => <li key={s.id}><Door exact to={"/world?room=series#world-series-" + encodeURIComponent(s.id)}>
      <strong>{s.name}</strong><bdi dir="ltr">{s.numbers.join(" · ")}</bdi>
    </Door></li>)}</ul>
  </>;
  if (path === "sources") return <>
    <nav className="wo29-line"><Door to="/reality">זרם המציאות</Door><Door to="/gallery">גלריות</Door>
      <Door to="/world?view=explore&kind=books">ספרים</Door><Door to="/world?view=access&family=verse">פסוקים</Door>
      <Door to="/world?view=access&family=message">הודעות</Door><Door to="/world?view=sources#world-public-content-map">מפת המקורות</Door>
    </nav>
    <ul className="wo29-list">{realm?.docs?.map(doc => <li key={doc.id}><Door to={docHref(doc)}><strong>{documentTitle(doc)}</strong><DocumentDate doc={doc} /></Door></li>)}</ul>
  </>;
  return <nav className="wo29-line">
    <Door to="/world?view=findings">כל הממצאים</Door><Door to="/world?view=access&family=research">מחקרים</Door>
    <Door to="/world?view=explore&kind=languages">שפות</Door><Door to="/world?view=explore&kind=numbers">מספרים ומילים</Door>
    <Door to="/world?room=numbers">צפנים</Door><Door to="/world?room=time">העת הזאת</Door>
    <Door to="/world?room=journeys">מסעות</Door><Door to="/world?view=live">חדש בעולם</Door>
  </nav>;
}

function Reading({ order, realm, item }) {
  const story = order === "story";
  const rows = story ? realm?.docs : realm?.topics;
  const keyOf = row => String(story ? row.id : row.slug);
  const active = item ? rows?.find(row => keyOf(row) === item) : rows?.[0];
  if (realm === null) return <WaitingLine>פותח את הקריאה בעולם…</WaitingLine>;
  if (!active) return <p role="status">{item ? "הבחירה אינה בין הפריטים המוצגים כעת." : "הקריאה אינה זמינה כרגע."}{" "}
    {item && rows?.length ? <Link to={here(order)}>חזרה לבחירה</Link> : <Door to={story ? "/reality" : "/world?view=connections"}>לכל החומר</Door>}</p>;

  const value = story ? active.primaries?.[0] : active.value;
  const numeric = /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value));
  const title = story ? documentTitle(active) : active.name;
  return <div className="wo29-reading">
    <div className="wo29-main">
      {story && active.url && <Door className="wo29-original" to={docHref(active)} aria-label={"פתיחת התיעוד · " + title}>
        <img src={galThumb({ thumb_url: active.thumbUrl, image_url: active.url }, 640)} alt="" decoding="async" />
      </Door>}
      <div>
        {!story && numeric && <span className="r29-medal wo29-number"><bdi>{value}</bdi></span>}
        <h3>{title}</h3>
        {story ? <DocumentDate doc={active} /> : <span>{imageCount(active.count)} בנושא</span>}
        <Door className="wo29-primary" to={story ? docHref(active) : topicHref(active)}>{story ? "לתיעוד המקורי" : "לקריאת הנושא"} ←</Door>
      </div>
    </div>
    {numeric && <nav className="wo29-values" aria-label="עיון לפי ערך מספרי">
      <strong>חיפוש בעולם לפי המספר <bdi>{value}</bdi></strong>
      <div className="wo29-line">{Object.entries(NUMBER_MATERIAL_LABELS).map(([kind, label]) =>
        <Door key={kind} to={numberWorldHref({ value, kind })}>{label}</Door>)}</div>
    </nav>}
    <nav className="wo29-choices" aria-label={story ? "בחירת תיעוד" : "בחירת נושא"}>
      <strong>{story ? "תיעודים מהזרם" : "מעבר בין נושאים"}</strong>
      {rows.map(row => <Link key={keyOf(row)} aria-current={active === row ? "true" : undefined} to={here(order, { item: keyOf(row) })}>
        <bdi>{story ? row.primaries?.[0] : row.value}</bdi>
        <span>{story ? documentTitle(row) : row.name}</span>
      </Link>)}
      <Door to={story ? "/reality" : "/world?view=connections"}>{story ? "לכל התיעודים" : "לכל הנושאים"} ←</Door>
    </nav>
  </div>;
}

export function WorldOrder({ realm, index, loading, error }) {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const order = params.get("order");
  const path = paths.find(([id]) => id === params.get("path"));
  const node = useRef(null);
  const title = path?.[1] || ({ branches: "ענפי הידע", story: "מהמציאות למחקר", lens: "מהנושא אל המספר" })[order];
  const busy = realm === null || (path?.[0] === "people" && loading && !index);
  useEffect(() => {
    if (wasReturnedEntry() || location.state?.worldOrderSearch || location.hash !== "#world-order") return;
    let release;
    const frame = requestAnimationFrame(() => {
      node.current?.querySelector("h2")?.focus({ preventScroll: true });
      node.current?.scrollIntoView({ block: "start", behavior: "instant" });
      if (node.current) release = holdPlace(NaN, {
        anchor: { id: "world-order", base: parseFloat(getComputedStyle(node.current).scrollMarginTop) || 0 },
        settled: () => !node.current?.hasAttribute("data-world-return-pending"),
      });
    });
    return () => { cancelAnimationFrame(frame); release?.(); };
  }, [location.key, location.hash, location.state]);
  return <section className="r29 tr29 wo29" data-order={order} id="world-order" ref={node}
    data-world-return-pending={busy || undefined} dir="rtl" aria-label={title}>
    <nav className="wo29-switch" aria-label="השוואת שלוש חלופות לפנים העולם">
      {Object.entries(orders).map(([key, name], i) => <Link key={key} to={here(key)} aria-current={order === key ? "page" : undefined}>
        <span aria-hidden="true">{"אבג"[i]}</span>{name}
      </Link>)}
    </nav>
    <header>
      {path && <Link to={here(order)}>{order === "branches" ? "חזרה לענפי הידע" : "חזרה לקריאה"}</Link>}
      <h2 tabIndex={-1}>{title}</h2>
    </header>
    {path ? <Branch path={path[0]} loading={loading} error={error} index={index} realm={realm} params={params} order={order} />
      : order !== "branches" && <Reading realm={realm} order={order} item={params.get("item")} />}
    {(path || order !== "branches") && <h3 className="wo29-subtitle">ענפי הידע</h3>}
    <Branches order={order} realm={realm} index={index} current={path?.[0]} />
    <nav className="wo29-line" aria-label="המשך בעולם">
      <Door to="/world">לעץ העולם</Door>
      <Door to="/world?view=access">לכל הידע בעולם</Door>
      <Door to="/world#world-orbit">חיפוש ואינדקס</Door>
    </nav>
  </section>;
}

export default function WorldHierarchyPreview2029(props) {
  const [realm, setRealm] = useState(null);
  useEffect(() => {
    let alive = true;
    loadWorldRealm2029({ client: getPublicResearchClient() }).then(
      result => { if (alive) setRealm(result); },
      () => { if (alive) setRealm({}); }
    );
    return () => { alive = false; };
  }, []);
  return <WorldOrder {...props} realm={realm} />;
}
