// Royal Community tour v2 — the three complete community alternatives (337, 24.12.2026). PREVIEW ONLY. Props in, markup out.
//   נהר האור   one scroll, a thread of light, finding after finding on open ground; a voice filter
//   המגילה     one page at a time, swiped; the numbers struck large; margin notes in a sheet
//   כיפת הגילויים  every finding is a star; two findings holding one number are joined; the chosen star opens in the middle
import React, { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { dayLabel } from "../../lib/community/communityRoyal2029.js";
import { days, voicesOf, skyView, sourceOf, relationsOf } from "../../lib/community/communityRoyalTour2029.js";
import { Scene, Num, Voice, Credit, Verified, TreeMark, when } from "./RoyalTourParts2029.jsx";
import { Ago } from "./RoyalT3Ago2029.jsx";
import { Plate } from "./RoyalTourRhythm2029.jsx";

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// ── 1. the river ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const PLATES = ["clock", "board", "spiral"];
export function River({ entries, viewer, stat = "crown" }) {
  const [voice, setVoice] = useState("all");
  const [shown, setShown] = useState(16);
  const voices = useMemo(() => voicesOf(entries), [entries]);
  const list = useMemo(() => (voice === "all" ? entries : entries.filter(e => e.source === voice)), [entries, voice]);
  const part = list.slice(0, shown);
  return <div className="rt-river">
    <nav className="rt-voices" aria-label="סינון לפי מקור">
      <button type="button" className="r29-chip" aria-pressed={voice === "all"} onClick={() => { setVoice("all"); setShown(16); }}>הכול</button>
      {voices.map(v => <button key={v.id} type="button" className="r29-chip" data-hue={v.hue} aria-pressed={voice === v.id} onClick={() => { setVoice(v.id); setShown(16); }}><i className="rt-dot" aria-hidden="true" />{v.label}</button>)}
    </nav>
    {(groups => groups.map((d, gi) => <React.Fragment key={d.key}><section className="rt-day">
      <h2 className="rt-dayname"><span>{dayLabel(d.key)}</span></h2>
      <ol className="rt-thread">{d.list.map((e, i) => <li key={e.id}><Scene entry={e} entries={entries} viewer={viewer} lead={i === 0 && (e.image || e.numbers.length > 0)} /></li>)}</ol>
    </section>{stat === "plates" && voice === "all" && PLATES.map((p, k) => (Math.min(k * 2, groups.length - 1) === gi ? <Plate key={p} id={p} /> : null))}</React.Fragment>))(days(part))}
    {shown < list.length && <p className="rt-moreline"><button type="button" className="r29-btn is-primary" onClick={() => setShown(n => n + 16)}>עוד {Math.min(16, list.length - shown)} ממצאים</button></p>}
    {list.length === 0 && <p className="rt-empty">אין כרגע ממצאים מהמקור הזה.</p>}
  </div>;
}

// ── 2. the scroll ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export function Scroll({ entries, viewer, stat = "crown" }) {
  const pages = useMemo(() => {
    const list = entries.slice(0, 24);
    if (stat !== "plates") return list;
    return [...list.slice(0, 5), { id: "plate-clock", plate: "clock" }, ...list.slice(5, 11), { id: "plate-board", plate: "board" }, ...list.slice(11, 17), { id: "plate-spiral", plate: "spiral" }, ...list.slice(17)];
  }, [entries, stat]);
  const [at, setAt] = useState(0);
  const [margin, setMargin] = useState(false);
  const track = useRef(null);
  const go = i => {
    const n = Math.max(0, Math.min(pages.length - 1, i)), el = track.current?.children[n];
    if (el) { el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", inline: "center", block: "nearest" }); setAt(n); }
  };
  useEffect(() => {
    const el = track.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(es => { const hit = es.filter(x => x.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (hit) setAt(Number(hit.target.dataset.i)); }, { root: el, threshold: [0.55, 0.8] });
    [...el.children].forEach(c => io.observe(c));
    return () => io.disconnect();
  }, [pages]);
  const cur = pages[at]?.plate ? null : pages[at];
  const near = cur ? relationsOf(cur, entries) : [];
  return <div className="rt-scroll" onKeyDown={e => { if (e.key === "ArrowLeft") go(at + 1); else if (e.key === "ArrowRight") go(at - 1); }}>
    <ol className="rt-pages" ref={track} tabIndex={0} aria-label="דפי המגילה">
      {pages.map((e, i) => e.plate ? <li key={e.id} data-i={i} className="rt-page is-plate" aria-label={`דף ${i + 1} מתוך ${pages.length}`}><Plate id={e.plate} /></li> : <li key={e.id} data-i={i} className="rt-page" data-kind={e.kind} data-hue={sourceOf(e.source).hue} data-art={e.image ? "yes" : undefined} aria-label={`דף ${i + 1} מתוך ${pages.length}`}>
        {e.image && <img className="rt-page-art" src={e.image} alt="" loading={i < 2 ? "eager" : "lazy"} decoding="async" />}
        <div className="rt-page-in">
          <p className="rt-top"><Voice id={e.source} /><Ago iso={e.at} occurred={e.occurredAt} /></p>
          {e.numbers.length > 0 ? <p className="rt-numbers" aria-label="מספרים בממצא">{e.numbers.map(n => <Num key={n} n={n} size="xxl" />)}</p> : <p className="rt-ornament" aria-hidden="true"><span>◆</span></p>}
          <h3 className="rt-title">{e.title}</h3>
          {e.body && <p className="rt-body">{e.body}</p>}
          <p className="rt-foot"><Credit entry={e} />{e.sealed && <Verified />}</p>
          {e.tree && <p className="rt-treeline"><TreeMark tree={e.tree} /></p>}
        </div>
      </li>)}
    </ol>
    <div className="rt-scroll-nav">
      <button type="button" className="rt-step" onClick={() => go(at - 1)} disabled={at === 0} aria-label="הדף הקודם"><Icon name="back" size={18} /></button>
      <ol className="rt-beads" aria-hidden="true">{pages.map((e, i) => <li key={e.id}><button type="button" tabIndex={-1} data-hue={e.plate ? "gold" : sourceOf(e.source).hue} aria-current={i === at ? "true" : undefined} onClick={() => go(i)} /></li>)}</ol>
      <button type="button" className="rt-step" onClick={() => go(at + 1)} disabled={at === pages.length - 1} aria-label="הדף הבא"><span style={{ display: "inline-flex", transform: "scaleX(-1)" }}><Icon name="back" size={18} /></span></button>
    </div>
    <p className="rt-scroll-count">{at + 1} מתוך {pages.length}{cur && <> · <button type="button" className="rt-more" aria-expanded={margin} onClick={() => setMargin(v => !v)}>הערות בשוליים</button></>}</p>
    {margin && cur && <aside className="rt-sheet" aria-label="הערות בשוליים">
      <h4>{cur.title}</h4>
      {near.length > 0 ? <ul>{near.map(({ entry: e, shared }) => <li key={e.id}><Num n={shared[0]} size="s" /><span>{e.title}</span><Voice id={e.source} /></li>)}</ul> : null}
      {viewer.admin && cur.occurredAt && <p className="rt-fine">תאריך המקור: {when(cur.occurredAt)}</p>}
      {cur.link && <p><a className="rt-go" href={cur.link}>{cur.link.startsWith("/community/chat") ? "לדיון בקהילה" : "לפתיחה"}</a></p>}
      {viewer.admin && <p className="rt-fine">מנהל · {cur.gate.sourceRef}</p>}
    </aside>}
  </div>;
}

// ── 3. the dome ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const W = 100, H = 118;
export function Sky({ entries, viewer, stat = "crown" }) {
  const sky = useMemo(() => skyView(entries), [entries]);
  const first = useMemo(() => (sky.stars.slice(0, 12).sort((a, b) => b.entry.numbers.length - a.entry.numbers.length)[0] || sky.stars[0]).id, [sky]);
  const [id, setId] = useState(first);
  const chosen = sky.stars.find(s => s.id === id) || sky.stars[0];
  const mine = new Set(relationsOf(chosen.entry, entries, 12).map(r => r.entry.id));
  return <div className="rt-sky">
    <figure className="rt-dome">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="כיפת הגילויים: כל כוכב הוא ממצא">
        <defs>
          <radialGradient id="rt-glow"><stop offset="0" stopColor="currentColor" stopOpacity=".9" /><stop offset=".45" stopColor="currentColor" stopOpacity=".22" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient>
        </defs>
        {sky.bands.map((b, i) => <g key={b.id} className="rt-band" data-hue={b.hue}><line x1="4" x2="96" y1={19 + (i + 0.35) * (72 / sky.bands.length)} y2={19 + (i + 0.35) * (72 / sky.bands.length)} /><text x="96" y={17.4 + (i + 0.35) * (72 / sky.bands.length)} textAnchor="start">{b.label}</text></g>)}
        {sky.links.map(l => <g key={l.from.id + l.to.id} className={"rt-link" + (l.from.id === chosen.id || l.to.id === chosen.id ? " is-on" : "")}><line x1={l.from.x} y1={l.from.y} x2={l.to.x} y2={l.to.y} /><text x={(l.from.x + l.to.x) / 2} y={(l.from.y + l.to.y) / 2 - 1.2} textAnchor="middle">{l.n}</text></g>)}
        {sky.stars.map(s => <g key={s.id} className="rt-star" data-hue={s.hue} data-on={s.id === chosen.id || mine.has(s.id) || undefined} role="button" tabIndex={0} aria-pressed={s.id === chosen.id}
          aria-label={`${s.entry.title} · ${sourceOf(s.entry.source).label}`} onClick={() => setId(s.id)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setId(s.id); } }}>
          <circle className="rt-star-halo" cx={s.x} cy={s.y} r={s.r * 4.4} fill="url(#rt-glow)" />
          <circle className="rt-star-core" cx={s.x} cy={s.y} r={s.r} />
          {(s.entry.numbers.length > 0 || s.entry.image) && <path className="rt-star-ray" d={`M${s.x - s.r * 2.8} ${s.y}H${s.x + s.r * 2.8}M${s.x} ${s.y - s.r * 2.8}V${s.y + s.r * 2.8}`} />}
          <circle className="rt-star-hit" cx={s.x} cy={s.y} r="4.2" />
        </g>)}
        <text className="rt-axis" x="95" y={H - 3} textAnchor="start">הכי חדש</text>
        <text className="rt-axis" x="5" y={H - 3} textAnchor="end">הכי ישן</text>
      </svg>
    </figure>
    <div className="rt-plate"><Scene key={chosen.id} entry={chosen.entry} entries={entries} viewer={viewer} lead startOpen /></div>
    {stat === "plates" && <div className="rt-sky-plates">{PLATES.map(p => <Plate key={p} id={p} />)}</div>}
  </div>;
}
