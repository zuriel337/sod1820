// Royal Community — acceptance tour, version 6 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). PREVIEW ONLY (owner-review build).
// The same front as the live stream (RoyalT6Front2029), over the frozen rows of the public readers, with the review rooms (the researchers' square, depth) and the week clock.
// URL: /community?view=tour6[&mode=stream|chat][&room=front|square|depth|researcher][&site=0][&who=<name>][&thread=<id>][&n=<more>][&num=<number>][&r=<slug>]
import React, { useMemo } from "react";
import { tourEntries, researchers, communityEntries } from "../../lib/community/communityRoyalTour2029.js";
import { dayKey } from "../../lib/community/communityRoyal2029.js";
import { normalizeCommunityRow } from "../../lib/community/communityArchive.js";
import streamSnapshot from "../../lib/community/communityStreamSnapshot2029.json" with { type: "json" };
import { admitMail, admitChat, fromEntry } from "../../lib/community/communityRoyalTour6.js";
import Front6 from "./RoyalT6Front2029.jsx";
import { FindingLine6, numbersOfUnit } from "./RoyalT6FindingLine2029.jsx";
import { HallSquare } from "./RoyalT4Hall2029.jsx";
import Researcher from "./RoyalT3Researcher2029.jsx";
import Findings from "./RoyalTourFindings2029.jsx";
import { WeekClock } from "./CommunityRoyalFigures2029.jsx";
import { useMetrics } from "./RoyalTourMetrics2029.jsx";

const FINDINGS = Object.freeze({ numbersOf: numbersOfUnit, Line: FindingLine6 });
const SEO = Object.freeze({ title: "סיור קבלה — קהילת הרמז", description: "סיור קבלה פרטי.", path: "/community?view=tour6", noindex: true });

// The stream: real mail (every row admitted one by one), real community messages with their replies, and the public sources of the "now" window.
// The hand-entered sample rows of the first tour (gm-, cm-, ml-) are not part of it.
function useStream() {
  return useMemo(() => {
    const mail = streamSnapshot.mail.map(admitMail);
    const chat = [...streamSnapshot.chat, ...streamSnapshot.chatReplies].map(r => admitChat(r, normalizeCommunityRow));
    const now = tourEntries().filter(e => !/^(ml|gm|cm)-/.test(e.id) && e.source !== "mail").map(fromEntry);
    return [...mail, ...chat, ...now].filter(Boolean);
  }, []);
}

export default function CommunityRoyalTour6() {
  const all = useMemo(() => tourEntries(), []);
  const people = useMemo(() => communityEntries(all), [all]);
  const messages = useStream();
  const metrics = useMetrics({ manager: false, wantsSample: false });
  const rooms = (room, { patch, params, setRoom }) => {
    const slug = params.get("r") || researchers(people)[0]?.slug;
    const depthNumber = Number(params.get("num")) || 1237;
    if (room === "square") return <main className="t4-main" id="rt-main"><HallSquare entries={people} onOpen={s => patch(n => { n.set("room", "researcher"); n.set("r", s); })} /></main>;
    if (room === "researcher") {
      const marks = new Set(people.filter(e => e.slug === slug).map(e => String(dayKey(e.at)).slice(0, 10)));
      return <main className="t4-main" id="rt-main"><Researcher entries={people} viewer={{}} slug={slug} look="hall" metrics={metrics} marks={marks} onPick={s => patch(n => n.set("r", s))} onSquare={() => setRoom("square")} /></main>;
    }
    return <main className="t6-depth" id="rt-main">
      <p className="t6-depth-note">רשימות המחקר: לפי מספר, לפי חוקר ולפי נושא. הן להעמקה, ואינן חלק מזרם ההודעות.</p>
      <Findings number={depthNumber} onNumber={n => patch(nx => nx.set("num", String(n)))} viewer={{}} />
      <h2 className="t6-depth-h">לפי חוקר</h2>
      <p className="t6-chips">{researchers(people).map(r => <button key={r.slug} type="button" onClick={() => patch(n => { n.set("room", "researcher"); n.set("r", r.slug); })}>{r.name}</button>)}</p>
      <h2 className="t6-depth-h">לפי נושא</h2>
      <p className="t6-chips">{all.filter(e => e.source === "convergence" && e.link).map(e => <a key={e.id} href={e.link}>{e.title}</a>)}</p>
    </main>;
  };
  return <Front6 messages={messages} rooms={rooms} asideExtra={<WeekClock quiet />} findings={FINDINGS} seo={SEO} />;
}
