import { WorldBranchTrail } from "./WorldBranchTrail2029.jsx";
// A series is a lens on the existing World material reader. Resolve the
// exact active row before requesting a member, including on a shared URL.
import React, { useEffect, useLayoutEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { canPopWorldReturn, holdPlace, returnDecision } from "../../lib/historyEntryMemory2029.js";
import { NUMBER_MATERIAL_LABELS, WORLD_NUMBER_ANCHOR, numberWorldHref } from "../../lib/research/numberWorldMaterial2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { readRealmSeries2029, seriesMember2029 } from "../../lib/research/worldRealm2029.js";
import { restrict, uncertain, useNumberWorldMaterial } from "./NumberMaterialOrbit2029.jsx";
import WaitingLine from "../WaitingLine.jsx";
import "./worldRealm2029.css";

const indexHref = "/world?room=series";

export default function WorldSeries2029({ sequence, value, kind, researcher, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  useEffect(() => {
    let live = true;
    readRealmSeries2029(getPublicResearchClient()).then(
      result => { if (live) setRows(result); },
      () => { if (live) setRows(false); }
    );
    return () => { live = false; };
  }, []);

  const member = rows && seriesMember2029(rows, sequence, value);
  const [state, retry] = useNumberWorldMaterial(value, Boolean(member));
  // Wait for the real heading, not the suspense fallback. On POP or a
  // finding permalink, let the shared entry/row restorer own the scroll.
  useLayoutEffect(() => {
    if (!rows || returnDecision().returning || (location.hash && location.hash !== "#" + WORLD_NUMBER_ANCHOR)) return;
    const section = document.getElementById(WORLD_NUMBER_ANCHOR);
    if (!section) return;
    section.querySelector("h2")?.focus({ preventScroll: true });
    const base = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    return holdPlace(NaN, { anchor: { id: section.id, base } });
  }, [rows, location.key, location.hash]);
  if (rows === null) return <WaitingLine>פותח את הסדרה בעולם…</WaitingLine>;
  if (!member) return <section className="sod29-section" role="status">
    {rows === false ? <p>הסדרות לא נטענו. <Link reloadDocument replace to={location.pathname + location.search + location.hash}>לטעינה מחדש של הסדרה</Link></p>
      : <p>המספר לא נמצא בסדרה המבוקשת ברשימת הסדרות הזמינות.</p>}
    <Link to={indexHref}>לסדרות ולמשפחות בעולם</Link>
  </section>;

  const { series, index, also } = member;
  const data = state?.data;
  const back = indexHref + "#world-series-" + series.id;
  const href = (n, tab = kind, person = "", id = series.id) => {
    const target = new URL(numberWorldHref({ value: n, kind: tab, researcher: person }), window.location.origin);
    target.searchParams.set("sequence", id);
    return target.pathname + target.search + target.hash;
  };
  return <section className="sod29-section wr29-series-reading" id={WORLD_NUMBER_ANCHOR} data-world-return-pending={state ? undefined : ""} aria-label="סדרות ומשפחות בעולם">
    <WorldBranchTrail branch="families" />
    <header className="sod29-section-head">
      <div><div className="sod29-kicker">סדרות ומשפחות · מספר {index + 1} מתוך {series.numbers.length}</div>
        <h2 tabIndex={-1}>{series.name}</h2></div>
      <Link className="sod29-action" to={back} state={{ sodEntryArrival: "exact_return" }} onClick={event => {
        if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const from = location.state?.returnTo;
        if (canPopWorldReturn(from, location.state) && from.endsWith("#world-series-" + series.id)) {
          event.preventDefault();
          navigate(-1);
        }
      }}>חזרה לסדרות ולמשפחות</Link>
    </header>
    <nav className="wr29-sequence" dir="ltr" aria-label={series.name}>
      {series.numbers.map((n, i) => <Link key={i} to={href(n)}
        aria-current={i === index ? "step" : undefined}>{n}</Link>)}
    </nav>
    {also.length > 0 && <p className="wr29-related">{value} מופיע גם {also.length === 1 ? "בסדרה" : "בסדרות"} {also.map((row, i) =>
      <React.Fragment key={row.id}>{i ? " · " : ""}<Link to={href(value, kind, "", row.id)}>{row.name}</Link></React.Fragment>)}</p>}
    <nav className="sod29-actions" aria-label={`החומר של ${value} בעולם`}>
      {Object.entries(NUMBER_MATERIAL_LABELS).map(([tab, label]) => {
        const count = restrict(data, tab, researcher).length + (tab === "topics" ? restrict(data, "ordinaryTopics", researcher).length : 0);
        return <Link key={tab} className="sod29-action" aria-current={tab === kind ? "page" : undefined}
          to={href(value, tab, researcher)}>{tab === "topics" ? "התכנסויות ונושאים" : label}
          {data && !uncertain(data, tab) ? ` · ${count}` : ""}</Link>;
      })}
    </nav>
    {researcher && <Link to={href(value)}>כל החוקרים</Link>}
    {children(state, retry, href)}
  </section>;
}
