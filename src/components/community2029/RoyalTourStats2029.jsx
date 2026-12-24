// Royal Community tour v2 — the numbers, drawn as royal figures rather than charts (337, 24.12.2026). PREVIEW ONLY. Props in, markup out.
// The three statistics-library figures are used as they are (frozen by their owner on 23.12.2026). The coins and the orbs draw the public
// aggregates frozen on 24.12.2026. A figure the canonical reader cannot yet give is NEVER drawn as a zero: the manager sees it named "not available yet";
// the visitor sees nothing in its place. Frozen is said to be frozen, always.
import React from "react";
import CommunityRoyalFigures2029 from "./CommunityRoyalFigures2029.jsx";
import { STATS, tourPhoto } from "../../lib/community/communityRoyalTour2029.js";
import { nf } from "./RoyalTourParts2029.jsx";
import { FindingsCoins, StageList, SampleNote } from "./RoyalTourMetrics2029.jsx";

const MON = new Intl.DateTimeFormat("he-IL", { timeZone: "UTC", day: "numeric", month: "long" });
const dm = d => MON.format(new Date(d + "T12:00:00Z"));

export default function Stats({ viewer, metrics = null }) {
  const top = Math.max(...STATS.numbers.map(n => n.events), 1);
  const orbs = STATS.numbers.map((n, i) => ({ ...n, r: 6.5 + 9 * Math.sqrt(n.events / top), x: [24, 58, 38, 78][i % 4], y: [38, 30, 70, 64][i % 4] }));
  return <div className="rt-stats">
    <FindingsCoins view={metrics} />
    <section className="rt-section" aria-labelledby="rt-st1">
      <h2 id="rt-st1">בספרייה</h2>
      <ul className="rt-coins">{STATS.discovery.map(d => <li key={d.id} data-hue={d.hue}><b>{nf(d.value)}</b><span>{d.label}</span></li>)}</ul>
      <p className="rt-fine">קפוא ב־{dm(STATS.frozenOn)}. מספרים כפי שמסר הקורא הציבורי, לא חיים.</p>
    </section>
    <section className="rt-section" aria-labelledby="rt-st2">
      <h2 id="rt-st2">המספרים של החודש</h2>
      <figure className="rt-orbs">
        <svg viewBox="0 0 100 96" role="group" aria-label="המספרים שנפתחו הכי הרבה בחודש האחרון">
          {orbs.map((o, i) => <a key={o.n} href={o.href} className="rt-orb" style={{ "--i": i }}>
            <circle className="rt-orb-halo" cx={o.x} cy={o.y} r={o.r * 1.5} /><circle className="rt-orb-core" cx={o.x} cy={o.y} r={o.r} />
            <text className="rt-orb-n" x={o.x} y={o.y + 0.5} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: Math.max(4.4, o.r * 0.62) }}>{o.n}</text>
            <text className="rt-orb-e" x={o.x} y={o.y + o.r + 4.4} textAnchor="middle">{nf(o.events)} פתיחות</text></a>)}
        </svg>
        <figcaption>גודל כדור הוא מספר הפתיחות של המספר. {dm(STATS.season.from)} עד {dm(STATS.season.to)}, קפוא.</figcaption>
      </figure>
    </section>
    <CommunityRoyalFigures2029 />
    {viewer.admin && <section className="rt-section rt-admin-block" aria-labelledby="rt-st3">
      <h2 id="rt-st3">חמשת שלבי הממצא (מנהל)</h2>
      <p className="rt-fine">כל שלב נספר לחוד ואין מחברים ביניהם. עד שהקורא הקנוני של חבילה 20א יופעל, אף שלב אינו מצויר כאפס.</p>
      <SampleNote view={metrics} />
      <StageList view={metrics} />
      <p className="rt-fine">נשמר: מספר חוקרים במספר, בביטוי או בנושא יבוא רק מ־entity_collective_count. ליד מונה כותבים ״אושרו מחקרית״, לא ״הגיעו לשלב״. קובץ הספרייה הקפוא חסר הודעה אחת מ־23.12.</p>
    </section>}
    <p className="rt-fine rt-photo">צילום הממצאים: {dm(tourPhoto.frozenOn)} · {tourPhoto.mode}</p>
  </div>;
}
