// Royal Journeys · the Grove (עץ המסע): the studio's research and composition room, grown from the living World (337).
// Loaded only when the studio opens it (React.lazy). A topic or a number is a seed; each kind of material the World holds
// for it grows as a branch, as thick as what it holds; the person picks leaves, or asks for a proposal, and decides.
// Nothing is copied or listed here: the existing readers (createSiteJourneySources) answer at the moment of reading, so
// whatever the World adds tomorrow grows here tomorrow. Two modes: "grow" (pick material) and "buds" (what is new for a
// journey that already exists: suggestions only, nothing enters it until its owner accepts).
import React, { useEffect, useMemo, useRef, useState } from "react";
import RoyalSheet2029 from "../experience2029/RoyalSheet2029.jsx";
import ElsOperationMeter2029 from "../experience2029/ElsOperationMeter2029.jsx";
import { MATERIAL_GROUPS, composeFromPicks, proposeFromMaterial, suggestExtensions, materialToStation } from "../../lib/journeys2029/journeyWorld2029.js";
import { MARKS, STATION_TYPES } from "../../lib/journeys2029/journeyModel2029.js";
import "./journeyGrove2029.css";

const COVERAGE = { live: "חי", waiting: "ממתין", empty: "עוד ריק" };
const KIND = { ...Object.fromEntries(Object.entries(STATION_TYPES).map(([k, v]) => [k, v.label])), journey: "מסע", cipher: "צופן", person: "חוקר" };
const seedKey = (s) => (s.number != null ? `n:${s.number}` : `t:${s.topic.slug}`);
const seedLabel = (s) => (s.number != null ? String(s.number) : s.topic.highlight?.[0] ? `${s.topic.highlight[0]} · ${s.topic.title}` : s.topic.title);

function useRun() {
  const [phase, setPhase] = useState(null);
  const run = async (label, task) => { setPhase(label); try { return await task(); } finally { setPhase(null); } };
  return [phase, run];
}

// One honest line under a piece of material: when, by whom, new, its time, and where it may go.
function Meta({ m }) {
  const time = m.extra?.time;
  return <small className="jg-meta">
    {[m.date, m.credit, m.isNew && "חדש", m.chosen && "נבחר בטופיק", m.extra?.method && m.extra.method !== "רגיל" && `בשיטת ${m.extra.method}`].filter(Boolean).join(" · ")}
    {time?.kind === "now" ? <span className="jg-time" data-time="now">העת הזאת{time.label ? ` · ${time.label}` : ""}</span> : null}
    {time?.kind === "other" ? <span className="jg-time" data-time="other">{time.ahead ? "שנה שתבוא" : "שנה אחרת"}{time.label ? ` · ${time.label}` : ""}</span> : null}
    {m.gated ? <span className="jg-where">אפשר כבר במסע אישי. במסע ציבורי, רק אחרי שער המקור</span> : null}
    {m.privateOnly ? <span className="jg-where">במסע אישי בלבד</span> : null}
  </small>;
}

function Chip({ mark }) {
  return MARKS[mark] ? <span className="j29-chip" data-mark={mark} title={MARKS[mark].label}>{MARKS[mark].short}</span> : null;
}

// ---------------------------------------------------------------- seeds: topics from the World, or a number
function Seeds({ sources, seeds, setSeeds, onGrow }) {
  const [query, setQuery] = useState(""), [num, setNum] = useState("");
  const [page, setPage] = useState({ items: [], total: null, hasMore: false, offset: 0 });
  const [phase, run] = useRun();
  const ask = useRef(0);
  useEffect(() => {
    const me = ++ask.current;
    const t = setTimeout(() => run("קורא טופיקים מהעולם", () => sources.topics({ query, limit: 24 }))
      .then((r) => me === ask.current && setPage({ ...r, offset: (r.items || []).length }), () => me === ask.current && setPage({ items: [], total: 0, hasMore: false, offset: 0, failed: true })), query ? 300 : 0);
    return () => clearTimeout(t);
  }, [sources, query]); // eslint-disable-line react-hooks/exhaustive-deps
  const more = () => run("קורא עוד טופיקים", () => sources.topics({ query, limit: 24, offset: page.offset }))
    .then((r) => setPage((p) => ({ ...r, items: [...p.items, ...(r.items || [])], offset: p.offset + (r.items || []).length })));
  const on = (key) => seeds.some((s) => seedKey(s) === key);
  const toggle = (seed) => setSeeds((list) => (on(seedKey(seed)) ? list.filter((s) => seedKey(s) !== seedKey(seed)) : [...list, seed].slice(-4)));
  return <div className="jg-seeds">
    <ElsOperationMeter2029 phase={phase} />
    <p className="j29-note">בחרו טופיק אחד או כמה מהעולם, או מספר. כל מה שהעולם יודע עליהם יצמח כענפים.</p>
    <div className="j29-bar">
      <input className="j29-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש טופיק: שם, נושא או מספר" aria-label="חיפוש טופיק" />
      <form className="jg-num" onSubmit={(e) => { e.preventDefault(); const n = Number(num); if (Number.isSafeInteger(n) && n > 0) toggle({ number: n }); setNum(""); }}>
        <input inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, "").slice(0, 7))} placeholder="מספר" aria-label="זרע ממספר" />
        <button type="submit" className="j29-btn" disabled={!num}>לשתול</button>
      </form>
    </div>
    {page.failed ? <p className="j29-error">רשימת הטופיקים לא נקראה. נסו שוב בעוד רגע, או התחילו ממספר.</p> : null}
    <ul className="jg-seedlist" aria-label="טופיקים מהעולם">{page.items.map((t, i) => {
      const seed = { topic: t }, pressed = on(seedKey(seed));
      return <li key={t.slug}><button type="button" className="jg-seed" aria-pressed={pressed} style={{ "--i": i % 12 }} onClick={() => toggle(seed)}>
        {t.highlight?.[0] ? <b>{t.highlight[0]}</b> : null}<span>{t.title}</span>
        {t.approvedAt ? <small>{t.approvedAt}</small> : null}</button></li>;
    })}</ul>
    {!page.items.length && !phase && !page.failed ? <p className="j29-note">{query ? "לא נמצא טופיק כזה. נסו מילה אחרת, או מספר." : "אין עדיין טופיקים ציבוריים."}</p> : null}
    {page.hasMore ? <button type="button" className="j29-btn" data-kind="quiet" onClick={more} disabled={Boolean(phase)}>עוד טופיקים</button> : null}
    <div className="jg-ground" aria-label="נשתל" aria-live="polite">{seeds.length ? seeds.map((s) => <button key={seedKey(s)} type="button" className="jg-root"
      onClick={() => toggle(s)} aria-label={`הסרת ${seedLabel(s)}`}><b>{seedLabel(s)}</b><i aria-hidden="true">×</i></button>)
      : <span className="j29-note">עוד לא נשתל דבר.</span>}</div>
    <div className="jg-dock"><button type="button" className="j29-btn" data-kind="primary" disabled={!seeds.length} onClick={onGrow}>
      {seeds.length > 1 ? `להצמיח ${seeds.length} עצים` : "להצמיח עץ"}</button></div>
  </div>;
}

// ---------------------------------------------------------------- the tree of one seed: a branch per kind of material
function Tree({ material, picks, onOpen }) {
  const groups = MATERIAL_GROUPS.map((g) => ({ ...g, items: material?.groups?.[g.id] || [], status: material?.coverage?.[g.id] || "waiting" }));
  const W = 360, cx = 180, gap = 42, H = 100 + groups.length * gap;
  return <svg className="jg-tree" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="ענפי החומר">
    <path className="jg-trunk" d={`M${cx} ${H} C${cx - 6} ${H - 120} ${cx + 6} 150 ${cx} 30`} />
    {groups.map((g, i) => {
      const right = i % 2 === 0, y = 62 + i * gap, x = right ? 300 : 60, by = y + 24, tip = x + (right ? -56 : 56);
      const width = g.status === "waiting" ? 1.5 : 2.5 + Math.sqrt(g.items.length) * 2.2;
      return <g key={g.id} className="jg-branch" data-status={g.status} style={{ "--i": i }}>
        <path d={`M${cx} ${by} C${cx + (right ? 40 : -40)} ${by - 4} ${tip + (right ? 6 : -6)} ${y + 8} ${tip} ${y}`} strokeWidth={width} />
        {g.items.slice(0, 6).map((m, k) => { const t = 0.3 + k * 0.12;
          return <circle key={m.key} cx={cx + (tip - cx) * t} cy={by + (y - by) * t - (k % 2 ? 7 : -7)} r={picks.has(m.key) ? 6.5 : 4.5}
            className="jg-leaf" data-new={m.isNew || undefined} data-on={picks.has(m.key) || undefined} />; })}
        <foreignObject x={x - 58} y={y - 18} width="116" height="36">
          <button type="button" className="jg-tag" onClick={() => onOpen(g.id)} aria-label={`${g.label}: ${g.status === "waiting" ? "ממתין לבעליו" : `${g.items.length} פריטים`}`}>
            {g.label}<b>{g.status === "waiting" ? "ממתין" : g.items.length}</b></button>
        </foreignObject>
      </g>;
    })}
    <rect x={cx - 38} y={H - 44} width="76" height="30" rx="15" className="jg-plate" />
    <text x={cx} y={H - 23} className="jg-plate-t">{material?.root ?? material?.topic?.title?.slice(0, 8) ?? ""}</text>
  </svg>;
}

function Leaves({ group, material, picks, toggle, onClose }) {
  const g = MATERIAL_GROUPS.find((x) => x.id === group);
  const items = material?.groups?.[group] || [], status = material?.coverage?.[group] || "waiting";
  // Inline in the room (not a second dialog over the first): one dialog keeps one Escape and one focus trap.
  return <section className="jg-leaves" aria-labelledby="jg-leaves-title">
    <header><h3 id="jg-leaves-title">{g.label}</h3><span className="j29-chip" data-coverage={status}>{COVERAGE[status]}</span></header>
    {status === "waiting" ? <p className="j29-note">הענף הזה יצמח מעצמו כשיגיע {g.waits || "הקורא שלו"}. אין כאן קורא חלופי.</p> : null}
    {status === "empty" ? <p className="j29-note">עוד אין כאן חומר. מה שיתווסף בעולם יופיע כאן מעצמו.</p> : null}
    <ul>{items.map((m) => <li key={m.key}><label className="jg-leafrow" data-on={picks.has(m.key) || undefined}>
      <input type="checkbox" checked={picks.has(m.key)} onChange={() => toggle(m)} />
      <span><b>{m.title}</b> <span className="j29-chip">{KIND[m.type] || m.type}</span> <Chip mark={m.mark} /><Meta m={m} /></span>
    </label></li>)}</ul>
    <div className="j29-actions"><button type="button" className="j29-btn" data-kind="primary" onClick={onClose}>חזרה לעץ · {picks.size} נבחרו</button></div>
  </section>;
}

// ---------------------------------------------------------------- the whole room
export default function JourneyGrove2029({ sources, house, stations = [], root = null, mode = "grow", publicJourney = true, onAdd, onClose }) {
  const [seeds, setSeeds] = useState(() => (root ? [root] : []));
  const [step, setStep] = useState(mode === "buds" ? "grow" : "seeds");
  const [materials, setMaterials] = useState({}), [active, setActive] = useState(null);
  const [picks, setPicks] = useState(() => new Map()), [open, setOpen] = useState(null), [proposal, setProposal] = useState(null);
  const [phase, run] = useRun();

  const grow = async (list = seeds) => {
    setStep("grow");
    const out = {};
    for (const s of list) {
      const key = seedKey(s);
      out[key] = materials[key] || await run(`קורא את החומר של ${seedLabel(s)}`, () => sources.topicMaterial(s.number != null ? { number: s.number } : { slug: s.topic.slug, topic: s.topic }))
        .catch(() => null);
    }
    setMaterials(out); setActive(seedKey(list[0]));
  };
  useEffect(() => { if (mode === "buds" && root) grow([root]); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pickSet = useMemo(() => new Set(picks.keys()), [picks]);
  const toggle = (m) => setPicks((p) => { const n = new Map(p); if (n.has(m.key)) n.delete(m.key); else n.set(m.key, m); return n; });
  const numbers = seeds.filter((s) => s.number != null).map((s) => s.number);
  const have = new Set(stations.map((s) => `${s.entity_type}:${s.entity_ref}`));
  const fresh = (list) => list.filter((s) => s && !have.has(`${s.entity_type}:${s.entity_ref}`));
  const addPicks = () => { onAdd(fresh(composeFromPicks([...picks.values()], { numbers: stations.length ? [] : numbers, house }))); onClose(); };
  const propose = () => setProposal(fresh(proposeFromMaterial(Object.values(materials), { numbers: stations.length ? [] : numbers, house, publicOnly: publicJourney }))
    .map((s) => ({ station: s, keep: true })));
  const material = materials[active];
  const buds = mode === "buds" ? suggestExtensions({ stations, material, limit: 12 }) : [];

  return <RoyalSheet2029 titleId="jg-title" onClose={onClose}><div className="j29 jg" data-house={house}>
    <ElsOperationMeter2029 phase={phase} />
    <header className="jg-head">
      {step === "grow" && mode === "grow" ? <button type="button" className="j29-btn" data-kind="quiet" onClick={() => { setStep("seeds"); setProposal(null); }} aria-label="חזרה לבחירת זרעים">›</button> : null}
      <h2 id="jg-title">{mode === "buds" ? "ניצנים חדשים" : step === "seeds" ? "עץ המסע · בחירת זרעים" : "עץ המסע"}</h2>
    </header>

    {step === "seeds" ? <Seeds sources={sources} seeds={seeds} setSeeds={setSeeds} onGrow={() => grow()} /> : null}

    {open && material ? <Leaves group={open} material={material} picks={pickSet} toggle={toggle} onClose={() => setOpen(null)} /> : null}

    {step === "grow" && mode === "grow" && !proposal && !open ? <>
      {seeds.length > 1 ? <nav className="jg-trees" aria-label="העצים">{seeds.map((s) => <button key={seedKey(s)} type="button" className="j29-btn" aria-pressed={active === seedKey(s)}
        onClick={() => { setActive(seedKey(s)); setOpen(null); }}>{seedLabel(s)}</button>)}</nav> : null}
      {material === null ? <p className="j29-error">החומר של הזרע הזה לא נקרא. נסו שוב.</p> : null}
      {material ? <>
        <p className="j29-note">כל ענף הוא סוג של חומר, ועוביו לפי כמה שיש בו. עלה ירוק הוא חדש. געו בענף כדי לבחור ממנו.
          {material.pendingReview ? " חלק מהחומר עוד ממתין לבדיקה ואינו מוצג." : ""}</p>
        <Tree material={material} picks={pickSet} onOpen={setOpen} />
      </> : null}
      <div className="jg-dock">
        <button type="button" className="j29-btn" data-kind="primary" disabled={!picks.size} onClick={addPicks}>להוסיף {picks.size || ""} תחנות</button>
        <button type="button" className="j29-btn" disabled={!Object.values(materials).some(Boolean)} onClick={propose}>הציעו לי מסע</button>
      </div>
    </> : null}

    {proposal ? <>
      <p className="j29-note">הצעה מתוך החומר: מכל סוג כמה פריטים, הנבחרים והחדשים קודם. במסע ציבורי לא מוצעים חוקרים וצפנים עד שער המקור. השאירו רק מה שמתאים.</p>
      {proposal.length ? <div className="j29-proposal">{proposal.map((p, i) => <label key={p.station.station_key}>
        <input type="checkbox" checked={p.keep} onChange={(e) => setProposal((list) => list.map((x, k) => (k === i ? { ...x, keep: e.target.checked } : x)))} />
        <span><b>{p.station.label_key}</b> <span className="j29-chip">{KIND[p.station.entity_type] || p.station.entity_type}</span> <Chip mark={p.station.representation?.mark} /></span>
      </label>)}</div> : <p className="j29-note">אין מה להציע מעבר למה שכבר במסע.</p>}
      <div className="jg-dock">
        <button type="button" className="j29-btn" data-kind="primary" disabled={!proposal.some((p) => p.keep)}
          onClick={() => { onAdd(proposal.filter((p) => p.keep).map((p) => p.station)); onClose(); }}>להוסיף את המסומנות</button>
        <button type="button" className="j29-btn" data-kind="quiet" onClick={() => setProposal(null)}>חזרה לעץ</button>
      </div>
    </> : null}

    {mode === "buds" ? <>
      <p className="j29-note">מה שיש בעולם וטרם נכנס למסע. אלה הצעות בלבד: דבר לא נכנס עד שתוסיפו. מסע שפורסם נשאר כפי שהוא עד שתפרסמו שוב.</p>
      {material === null ? <p className="j29-error">החומר לא נקרא. נסו שוב.</p> : null}
      {material && !buds.length ? <p className="j29-note">אין כרגע ניצנים חדשים.</p> : null}
      <ul className="jg-buds">{buds.map((m) => <li key={m.key}><span><b>{m.title}</b> <span className="j29-chip">{KIND[m.type] || m.type}</span> <Chip mark={m.mark} /><Meta m={m} /></span>
        <button type="button" className="j29-btn" onClick={() => onAdd(fresh([materialToStation(m, { house })]))}>להוסיף</button></li>)}</ul>
      <div className="jg-dock"><button type="button" className="j29-btn" data-kind="quiet" onClick={onClose}>סגירה</button></div>
    </> : null}

  </div></RoyalSheet2029>;
}
