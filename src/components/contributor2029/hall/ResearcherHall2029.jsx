// The researcher's hall: the page's own view drawn by one of the directions. Review only (hallSwitch2029); each direction and its style load when it is chosen.
import React, { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { HALL_DIRECTIONS } from "./hallSwitch2029.js";
import { hallModel2029 } from "./hallModel2029.js";
import { Title } from "./HallParts2029.jsx";
import CanonicalProgress from "../../CanonicalProgress.jsx";
import "./hall2029.css";

const HALLS = {
  1: React.lazy(() => import("./HallClock2029.jsx")), 2: React.lazy(() => import("./HallRiver2029.jsx")), 3: React.lazy(() => import("./HallGates2029.jsx")),
  4: React.lazy(() => import("./HallStone2029.jsx")), 5: React.lazy(() => import("./HallSky2029.jsx")), 6: React.lazy(() => import("./HallScroll2029.jsx")),
  7: React.lazy(() => import("./HallFirmamentRiver2029.jsx")),
};
const PEOPLE = [["tzvi-opoc", "צבי"], ["shachar-kandro", "קנדרו"], ["yaniv-levi", "יניב לוי"], ["shimon-haimov", "שמעון"]];

export default function ResearcherHall2029({ view, hall }) {
  const model = useMemo(() => hallModel2029(view), [view]), { pathname } = useLocation(), Hall = HALLS[hall];
  const reading = <div className="rh-reading"><Title model={model} /><CanonicalProgress compact title="קורא את כל חומרי החוקר" /></div>;
  return <div className="rh" data-tone={model.tone} data-direction={hall}>
    <nav className="rh-choice" aria-label="כיוונים לבחירה">
      <p>{HALL_DIRECTIONS.map(([key, name, line]) => <Link key={key} to={`${pathname}?hall=${key}`} replace aria-current={key === hall ? "page" : undefined} title={line}>{name}</Link>)}<Link to={pathname} replace>הדף הקיים</Link></p>
      <p>{PEOPLE.map(([slug, name]) => <Link key={slug} to={`/community/researcher/${slug}?hall=${hall}`} aria-current={pathname.endsWith(`/${slug}`) ? "page" : undefined}>{name}</Link>)}</p>
    </nav>
    {view.opening ? reading : <React.Suspense fallback={reading}><Hall key={model.name} model={model} /></React.Suspense>}
  </div>;
}
