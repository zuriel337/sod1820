import { WorldBranchTrail } from "./WorldBranchTrail2029.jsx";
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useReturnPlace } from "../../lib/returnPlace2029.js";
import { recallNumberForEntry, rememberNumberForEntry, wasReturnedEntry } from "../../lib/historyEntryMemory2029.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { numberReadingReturnHref } from "../../lib/research/numberExpressionFocus.js";
import {
  NUMBER_MATERIAL_LABELS, NUMBER_WORLD_ANCHOR, WORLD_NUMBER_ANCHOR, numberWorldFocus,
  numberWorldHref, numberWorldReturnAnchor, numberWorldScope, safeNumberWorldReturn, worldOrbitReturnHref,
} from "../../lib/research/numberWorldMaterial2029.js";
import ContentCardDate2029, { renderFindingCardDate } from "./ContentCardDate2029.jsx";
import ZviFindingCards2029 from "./ZviFindingCards2029.jsx";
import NumberMaterialOrbit2029, { restrict, uncertain, useNumberWorldMaterial } from "./NumberMaterialOrbit2029.jsx";
import WaitingLine from "../WaitingLine.jsx";

const previewOpen = import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true";
const WorldSeries = React.lazy(() => import("./WorldSeries2029.jsx"));
const PAGE_SIZE = 8;
const keys = Object.keys(NUMBER_MATERIAL_LABELS);
const rowAnchor = (row) => `${WORLD_NUMBER_ANCHOR}-${String(row.id).replace(":", "-")}`;

function ReadStatus({ state, retry, admin }) {
  if (!state) return <WaitingLine>טוען חומר ציבורי לפי המספר…</WaitingLine>;
  const { data, error } = state;
  if (!error && !data?.failures.length && !data?.unavailable && !data?.needingReview) return null;
  return <div role="status">
    {error || data?.failures.length ? <p>תקלה בטעינה{data?.failures.length ? " · " + data.failures.map((key) => NUMBER_MATERIAL_LABELS[key]).join(", ") : ""}
      {" "}<button type="button" onClick={retry}>נסה שוב</button></p> : null}
    {data?.unavailable ? <p>{admin ? "יש ממצאים בלי מקור שניתן לאמת בקורא הציבורי. נדרשת בדיקת מזהה המקור והרשאתו." : "לחלק מהרשומות לא נמצא מקור שניתן להציג."}</p> : null}
    {admin && data?.gaps ? <ul aria-label="פערי קריאה לביקורת מנהל">
      {data.gaps.policy ? <li>מדיניות הצגה · {data.gaps.policy} רשומות לא עברו את כללי הקורא הציבורי.</li> : null}
      {data.gaps.unsupportedSourceRefs ? <li>חסר קישור · {data.gaps.unsupportedSourceRefs} ממצאים עם סוג מקור ללא יעד מדויק בקורא הקיים.</li> : null}
      {data.gaps.unavailableSourceRows ? <li>מקור לא התקבל · ב־{data.gaps.unavailableSourceRows} ממצאים הקורא הציבורי לא החזיר את המקור. נדרשת בדיקת הרשאה או קיום הרשומה.</li> : null}
    </ul> : null}
  </div>;
}

export function NumberWorldSummary2029({ value }) {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const focus = numberWorldFocus(location.hash);
  const [opened, setOpened] = useState(Boolean(focus));
  const [near, setNear] = useState(false);
  const [chosen, setChosen] = useState(null);
  const researcher = chosen ?? focus?.researcher ?? "";
  const section = useRef(null);
  const [state, retry] = useNumberWorldMaterial(value, opened || Boolean(focus));
  const data = state?.data;

  useEffect(() => {
    if (!previewOpen || !section.current || near || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setNear(true); setOpened(true); observer.disconnect(); }
    }, { rootMargin: "200px" });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [near]);

  useEffect(() => {
    if (!focus || !state) return;
    const target = document.getElementById(numberWorldReturnAnchor(focus.kind, focus.researcher)) || section.current;
    target?.scrollIntoView({ block: "center" });
  }, [location.hash, state]); // hash owns the exact return locator

  const link = (kind, slug) => {
    const hash = "#" + numberWorldReturnAnchor(kind, slug);
    return numberWorldHref({ value, kind, researcher: slug, returnTo: numberReadingReturnHref({ ...location, hash }) });
  };

  return <section ref={section} id={NUMBER_WORLD_ANCHOR} className="zvi-research" aria-label="המספר בעולם">
    <header className="sod29-section-head">
      <h3>המספר בעולם</h3>
      {!opened && !focus ? <button className="sod29-action" type="button" onClick={() => setOpened(true)}>הצג חומר ציבורי</button> : null}
    </header>
    {opened || focus ? <ReadStatus state={state} retry={retry} admin={isAdmin} /> : null}
    {data ? <>
      {data.people.length ? <label>חוקר או מקור החומר <select value={researcher} onChange={(event) => {
        setChosen(event.target.value);
      }}>
        <option value="">כולם</option>
        {data.people.map((person) => <option key={person.slug} value={person.slug}>{person.displayName}</option>)}
      </select></label> : null}
      <div className="sod29-actions">
        {keys.map((kind) => {
          const count = restrict(data, kind, researcher).length;
          const alsoTopics = kind === "topics" && restrict(data, "ordinaryTopics", researcher).length > 0;
          if (!count && !alsoTopics) return null;
          return <Link className="sod29-action" key={kind} id={numberWorldReturnAnchor(kind, researcher)} to={link(kind, researcher)}>
            {NUMBER_MATERIAL_LABELS[kind]} · {uncertain(data, kind) ? `לפחות ${count}` : count}{alsoTopics ? " ונושאים" : ""}
          </Link>;
        })}
      </div>
      {!keys.some((key) => restrict(data, key, researcher).length) && !restrict(data, "ordinaryTopics", researcher).length
        && !data.failures.length ? <p>לא נמצאו פריטים ציבוריים בחתך המספר הזה.</p> : null}
    </> : null}
  </section>;
}

export default function WorldNumberMaterial2029() {
  const location = useLocation();
  const scope = numberWorldScope(location.search);
  if (!scope) return <p role="status">חתך המספר אינו תקין.</p>;
  const sequence = new URLSearchParams(location.search).get("sequence");
  if (sequence !== null) return <React.Suspense fallback={<WaitingLine>פותח את הסדרה בעולם…</WaitingLine>}>
    <WorldSeries {...scope} sequence={sequence}>
      {(state, retry, seriesHref) => <NumberWorldItems2029 key={location.search} {...scope}
        state={state} retry={retry} seriesHref={seriesHref} inline />}
    </WorldSeries>
  </React.Suspense>;
  return <Reading key={`${scope.value}/${scope.kind}/${scope.researcher}`} {...scope} />;
}

function Reading({ value, kind, researcher }) {
  const location = useLocation();
  const [state, retry] = useNumberWorldMaterial(value);
  const data = state?.data;
  const params = new URLSearchParams(location.search);
  const numberPage = `/number/${value}#${numberWorldReturnAnchor(kind, researcher)}`;
  const fromNumber = safeNumberWorldReturn(params.get("returnTo"), value);
  const returnToNumber = fromNumber || numberPage;
  const orbit = params.get("orbit");
  const orbitReturn = worldOrbitReturnHref(orbit);
  const activePerson = data?.people.find((person) => person.slug === researcher);
  return <section className="sod29-section" id={WORLD_NUMBER_ANCHOR} aria-label="חתך מספר בעולם">
    <WorldBranchTrail branch="discoveries" />
    <header className="sod29-section-head"><div><h2>{value} בעולם · {NUMBER_MATERIAL_LABELS[kind]}</h2>
      {activePerson ? <p>מקור החומר או השיוך המתועד · {activePerson.displayName}</p> : null}</div>
      <Link className="sod29-action" to={returnToNumber}>{fromNumber ? "חזרה לדף" : "לדף המספר"} {value}</Link>
    </header>
    <NumberMaterialOrbit2029 value={value} active={kind} researcher={researcher}
      data={data} returnToNumber={returnToNumber} orbit={orbit} />
    <div className="sod29-actions">
      {orbitReturn ? <Link className="sod29-action" to={orbitReturn}>חזרה לממצא בעיגול</Link> : null}
      {researcher ? <Link className="sod29-action" to={numberWorldHref({ value, kind, returnTo: returnToNumber, orbit })}>כל החוקרים</Link> : null}
    </div>
    <NumberWorldItems2029 key={kind} value={value} kind={kind} researcher={researcher} orbit={orbit} state={state} retry={retry} />
  </section>;
}

export function NumberWorldItems2029({ value, kind, researcher = "", orbit, state, retry, inline = false, seriesHref }) {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const data = state?.data;
  // The orbit on the World front already has an entry owner. The dedicated
  // number and sequence readers need the same return behavior on their routes.
  const ownsPlace = !inline || Boolean(seriesHref);
  useReturnPlace({ active: ownsPlace, entryKey: location.key, ready: Boolean(state) });
  const pageKey = "world:number-items:" + kind;
  const [limit, setLimit] = useState(() => ownsPlace ? recallNumberForEntry(pageKey) || PAGE_SIZE : PAGE_SIZE);
  useEffect(() => {
    if (ownsPlace) rememberNumberForEntry(pageKey, limit);
  }, [ownsPlace, pageKey, limit, location.key]);
  const path = location.pathname + location.search;
  const returnTo = (row) => `${path}#${rowAnchor(row)}`;
  const items = restrict(data, kind, researcher);
  const ordinary = kind === "topics" ? restrict(data, "ordinaryTopics", researcher) : [];
  const imprecise = kind === "sources" ? restrict(data, "imprecisePosts", researcher) : [];
  useEffect(() => {
    if (!data || (ownsPlace && wasReturnedEntry())) return;
    const index = items.findIndex((row) => returnTo(row).endsWith(location.hash) && location.hash !== `#${WORLD_NUMBER_ANCHOR}`);
    if (index >= limit) { setLimit(Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE); return; }
    if (inline && !location.hash.startsWith(`#${WORLD_NUMBER_ANCHOR}-`)) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [data, limit, location.hash, ownsPlace]); // restore the observed item after its page renders
  return <section id="world-number-items" data-world-return-pending={ownsPlace && !state || undefined} aria-label={NUMBER_MATERIAL_LABELS[kind]}>
    {inline ? <h2>{NUMBER_MATERIAL_LABELS[kind]} · {value}</h2> : null}
    <ReadStatus state={state} retry={retry} admin={isAdmin} />
    {data ? <>
      {!items.length && !ordinary.length && !imprecise.length && !uncertain(data, kind) ? <p>אין פריטים ציבוריים בחתך הזה.</p> : null}
      {items.length > 0 && kind === "findings" ? <ZviFindingCards2029 rows={items.slice(0, limit)} claimedNumber={value}
        returnTo={returnTo} itemId={rowAnchor} renderDate={renderFindingCardDate} /> : null}
      {kind === "people" ? <div className="sod29-world-public-material-grid">{items.slice(0, limit).map((person) => <article key={person.slug}>
        <h3>{person.displayName}</h3>
        <Link to={person.href}>דף החוקר</Link>
        <div className="sod29-actions">{keys.filter((key) => key !== "people").map((key) => {
          const count = restrict(data, key, person.slug).length;
          return count ? <Link key={key} className="sod29-action" to={seriesHref ? seriesHref(value, key, person.slug) : numberWorldHref({ value, kind: key, researcher: person.slug, orbit,
            returnTo: `/number/${value}#${numberWorldReturnAnchor(key, person.slug)}` })}>
            {NUMBER_MATERIAL_LABELS[key]} · {uncertain(data, key) ? `לפחות ${count}` : count}</Link> : null;
        })}</div>
      </article>)}</div> : null}
      {!["findings", "people"].includes(kind) ? <MaterialItems items={items.slice(0, limit)} returnTo={returnTo} /> : null}
      {items.length > limit ? <button className="sod29-action" type="button" onClick={() => setLimit((current) => current + PAGE_SIZE)}>עוד פריטים ({items.length - limit})</button> : null}
      {ordinary.length ? <details open={previewOpen || undefined}><summary>נושאים נוספים שמציינים את {value} ({ordinary.length})</summary>
        <MaterialItems items={ordinary.slice(0, limit)} returnTo={returnTo} />
        {ordinary.length > limit ? <button type="button" onClick={() => setLimit((current) => current + PAGE_SIZE)}>עוד נושאים</button> : null}</details> : null}
      {imprecise.length ? <details open={previewOpen || undefined}><summary>פוסטים עם כתובת לקריאה ({imprecise.length})</summary>
        <p>ברשומות האלה נשמר קישור לפוסט ונדרש אימות נוסף של כתובת היחידה בתוכו.</p>
        <MaterialItems items={imprecise.slice(0, limit)} returnTo={returnTo} />
        {imprecise.length > limit ? <button type="button" onClick={() => setLimit((current) => current + PAGE_SIZE)}>עוד פוסטים</button> : null}</details> : null}
    </> : null}
  </section>;
}

function MaterialItems({ items, returnTo }) {
  return <div className="sod29-world-public-material-grid">{items.map((row) => <article key={row.id} id={rowAnchor(row)}>
    <ContentCardDate2029 label={row.dateLabel || "נרשם"} value={row.createdAt} />
    <h3>{row.title}</h3>
    {row.href?.startsWith("/world?view=source-occurrence")
      ? <Link to={row.href} state={{ returnTo: returnTo(row) }}>פתיחה</Link>
      : <a href={row.href} target="_blank" rel="noreferrer">פתיחה ↗</a>}
  </article>)}</div>;
}

export function NumberWorldEvidence2029({ value }) {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const [state, retry] = useNumberWorldMaterial(value);
  const data = state?.data;
  const returnTo = numberReadingReturnHref({ ...location, hash: "#number-deep-view" });
  const materials = (kind) => numberWorldHref({ value, kind, returnTo });
  return <div className="zvi-research">
    <ReadStatus state={state} retry={retry} admin={isAdmin} />
    {data ? <>
      <div className="sod29-actions">
        {data.findings.length ? <Link className="sod29-action primary" to={materials("findings")}>ממצאים ציבוריים · {data.findings.length}</Link> : null}
        {data.findings.some((row) => row.storedEngineVerified) ? <span className="sod29-chip">
          עם סימון אימות מנוע · {data.findings.filter((row) => row.storedEngineVerified).length}</span> : null}
        {data.topics.length ? <Link className="sod29-action" to={materials("topics")}>התכנסויות · {data.topics.length}</Link> : null}
        {data.ordinaryTopics.length ? <Link className="sod29-action" to={materials("topics")}>נושאים · {data.ordinaryTopics.length}</Link> : null}
        {data.sources.length ? <Link className="sod29-action" to={materials("sources")}>מקורות מדויקים · {data.sources.length}</Link> : null}
        {data.media.length ? <Link className="sod29-action" to={materials("media")}>מדיה · {data.media.length}</Link> : null}
      </div>
      {data.findings.length ? <ZviFindingCards2029 rows={data.findings.slice(0, 3)} claimedNumber={value}
        returnTo={location.pathname + location.search + "#number-deep-view"} renderDate={renderFindingCardDate} /> : null}
      {data.findings.length === 0 && !data.failures.includes("findings") ? <p>קורא הממצאים הציבורי לא החזיר ממצאים למספר הזה.</p> : null}
    </> : null}
  </div>;
}
