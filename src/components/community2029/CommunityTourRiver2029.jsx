// Chapter 1 — the river of discoveries, three alternatives over the same real public rows: the river (one current), the pearl (one finding at the
// centre) and the lanes (one lane per source). Nothing is sent or written; the like / reply / source actions stay with the real surface.
import React, { useMemo, useState } from "react";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { TOUR_FAMILIES, familyOf, itemsOf, familyCounts, riverDays, lanesView } from "../../lib/community/communityTour2029.js";
import { dayLabel, timeLabel } from "../../lib/community/communityRoyal2029.js";
import { NumberLink } from "./CommunityFindings2029.jsx";
import { Chip, Coins, Dates, FamilyMark, FindingBody, Ladder, Medal, Verification, dateText } from "./CommunityTourParts2029.jsx";

export function SourceFilter({ items, family, onFamily }) {
  const counts = useMemo(() => familyCounts(items), [items]);
  return <div className="ct-filter" role="group" aria-label="סינון לפי מקור">
    <Chip pressed={family === "all"} onClick={() => onFamily("all")} count={items.length}>כל המקורות</Chip>
    {TOUR_FAMILIES.map(f => counts[f.id] ? <Chip key={f.id} hue={f.hue} pressed={family === f.id} onClick={() => onFamily(f.id)} count={counts[f.id]}>{f.short}</Chip> : null)}
  </div>;
}

// 1A — the river: a single sapphire current down the page, a gold pearl wherever a finding arrived.
function FlowView({ items }) {
  const days = useMemo(() => riverDays(items), [items]);
  if (!days.length) return <p className="ct-empty">אין ממצאים במקור הזה.</p>;
  let n = 0;
  return <ol className="ct-flow" aria-label="נהר הגילויים">
    {days.map(day => <li key={day.key} className="ct-day">
      <h3 className="ct-dayname"><span>{dayLabel(day.key)}</span><small>{day.items.length} ממצאים</small></h3>
      <ol>{day.items.map(item => <li key={item.id} className="ct-drop" style={{ "--i": Math.min(n++, 12) }} data-r29-kind={familyOf(item.family).hue}>
        <span className="ct-bead" aria-hidden="true" />
        <FindingBody item={item} />
      </li>)}</ol>
    </li>)}
  </ol>;
}

// 1B — the pearl: the chosen finding is large and alone; the rest wait as small pearls to swipe through.
function PearlView({ items }) {
  const [at, setAt] = useState(0);
  const i = Math.min(at, Math.max(0, items.length - 1)), item = items[i];
  if (!item) return <p className="ct-empty">אין ממצאים במקור הזה.</p>;
  const f = familyOf(item.family), first = item.numbers[0];
  return <div className="ct-pearl" data-r29-kind={f.hue}>
    <article className="ct-stage" key={item.id} aria-live="polite">
      <p className="ct-stage-top"><FamilyMark family={item.family} /><time dateTime={item.stages.intake.at}>{dateText(item.stages.intake.at)} · {timeLabel(item.stages.intake.at)}</time></p>
      <div className="ct-halo" aria-hidden="true"><i /><i /><i /></div>
      {first ? <div className="ct-bigcoin"><NumberLink value={first} /></div> : <div className="ct-bigcoin is-none" aria-hidden="true"><Icon name="spark" size={44} /></div>}
      <h3 className="ct-stage-title">{item.title}</h3>
      <p className="ct-stage-by"><Medal name={item.credit} hue={f.hue} size={30} /> {item.credit}{!item.identity.canonical && <span className="ct-asis">שם כפי שבמקור</span>}</p>
      <p className="ct-excerpt">{item.text}</p>
      {item.numbers.length > 1 && <Coins numbers={item.numbers.slice(1)} label="מספרים נוספים בממצא" />}
      <Dates item={item} /><Verification item={item} /><Ladder item={item} />
    </article>
    <ul className="ct-swipe" aria-label="פנינים נוספות">
      {items.map((it, k) => <li key={it.id}><button type="button" className="ct-mini" data-r29-kind={familyOf(it.family).hue} aria-current={k === i ? "true" : undefined} aria-label={`${it.credit}: ${it.title}`} onClick={() => setAt(k)}>
        <Medal name={it.credit} hue={familyOf(it.family).hue} size={34} glow={k === i} />
        <b>{it.numbers[0] ?? "·"}</b><small>{it.credit}</small>
      </button></li>)}
    </ul>
  </div>;
}

// 1C — the lanes: every source on its own current, all of them in view together; tap a coin to open it below.
function LanesView({ items }) {
  const lanes = useMemo(() => lanesView(items), [items]);
  const [pick, setPick] = useState(null);
  const chosen = items.find(i => i.id === pick) || null;
  if (!lanes.length) return <p className="ct-empty">אין ממצאים במקור הזה.</p>;
  return <div className="ct-lanes">
    {lanes.map(l => <section key={l.family.id} className="ct-lane" data-r29-kind={l.family.hue} aria-label={l.family.label}>
      <h3><FamilyMark family={l.family.id} /><small>{l.items.length}</small></h3>
      <ul>{l.items.map(it => <li key={it.id}>
        <button type="button" className="ct-lane-item" aria-pressed={pick === it.id} onClick={() => setPick(pick === it.id ? null : it.id)}>
          <span className="ct-lane-num">{it.numbers[0] ?? "·"}</span>
          <span className="ct-lane-name">{it.credit}</span>
          <time dateTime={it.stages.intake.at}>{dateText(it.stages.intake.at)?.slice(0, -5)}</time>
        </button>
      </li>)}</ul>
    </section>)}
    <div className="ct-lane-detail" aria-live="polite">
      {chosen ? <article className="ct-detail" data-r29-kind={familyOf(chosen.family).hue}><FindingBody item={chosen} /></article>
        : <p className="ct-empty">בחרו מטבע בנתיב כדי לפתוח את הממצא כאן.</p>}
    </div>
  </div>;
}

export default function ChapterRiver({ items, alt }) {
  const [family, setFamily] = useState("all");
  const shown = useMemo(() => itemsOf(items, family), [items, family]);
  return <>
    <SourceFilter items={items} family={family} onFamily={setFamily} />
    {alt === "flow" && <FlowView items={shown} />}
    {alt === "pearl" && <PearlView items={shown} key={family} />}
    {alt === "lanes" && <LanesView items={shown} key={family} />}
  </>;
}
