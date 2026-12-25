// Royal Community — the review rooms (337, 24.12.2026): the researchers' square, a researcher's hall, the depth of the research (lists by number, researcher and topic) and the week clock.
// They rest on a dated photograph (frozen snapshots), not on live readers, until package 20A connects them. This module is compiled only in the owner-review build and is loaded on demand;
// every room says so on its face: «נתוני הדגמה».
import React, { useMemo } from "react";
import { tourEntries, researchers, communityEntries } from "../../lib/community/communityRoyalTour2029.js";
import { dayKey } from "../../lib/community/communityRoyal2029.js";
import { HallSquare } from "./RoyalT4Hall2029.jsx";
import Researcher from "./RoyalT3Researcher2029.jsx";
import Findings from "./RoyalTourFindings2029.jsx";
import { WeekClock } from "./CommunityRoyalFigures2029.jsx";
import { useMetrics } from "./RoyalTourMetrics2029.jsx";
import "./communityRoyalTour4.css";

export const DemoNote = ({ children }) => <p className="t6-demo" role="note"><b>נתוני הדגמה</b> · {children || "צילום קפוא של נתוני הסקירה, עד לחיבור חבילה 20א"}</p>;

export function ReviewClock() {
  return <><WeekClock quiet /><DemoNote>שעון השבוע</DemoNote></>;
}

export default function ReviewRooms({ room, ctx: { patch, params, setRoom } }) {
  const all = useMemo(() => tourEntries(), []);
  const people = useMemo(() => communityEntries(all), [all]);
  const metrics = useMetrics({ manager: false, wantsSample: false });
  const slug = params.get("r") || researchers(people)[0]?.slug;
  const depthNumber = Number(params.get("num")) || 1237;
  if (room === "square") return <main className="t4-main" id="rt-main"><DemoNote /><HallSquare entries={people} onOpen={s => patch(n => { n.set("room", "researcher"); n.set("r", s); })} /></main>;
  if (room === "researcher") {
    const marks = new Set(people.filter(e => e.slug === slug).map(e => String(dayKey(e.at)).slice(0, 10)));
    return <main className="t4-main" id="rt-main"><DemoNote /><Researcher entries={people} viewer={{}} slug={slug} look="hall" metrics={metrics} marks={marks} onPick={s => patch(n => n.set("r", s))} onSquare={() => setRoom("square")} /></main>;
  }
  return <main className="t6-depth" id="rt-main">
    <DemoNote />
    <p className="t6-depth-note">רשימות המחקר: לפי מספר, לפי חוקר ולפי נושא. הן להעמקה, ואינן חלק מזרם ההודעות.</p>
    <Findings number={depthNumber} onNumber={n => patch(nx => nx.set("num", String(n)))} viewer={{}} />
    <h2 className="t6-depth-h">לפי חוקר</h2>
    <p className="t6-chips">{researchers(people).map(r => <button key={r.slug} type="button" className="r29-chip" onClick={() => patch(n => { n.set("room", "researcher"); n.set("r", r.slug); })}>{r.name}</button>)}</p>
    <h2 className="t6-depth-h">לפי נושא</h2>
    <p className="t6-chips">{all.filter(e => e.source === "convergence" && e.link).map(e => <a key={e.id} className="r29-btn" href={e.link}>{e.title}</a>)}</p>
  </main>;
}
