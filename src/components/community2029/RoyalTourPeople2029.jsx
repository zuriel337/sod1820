// Royal Community tour v2 — the researchers' square and the researcher's page (337, 24.12.2026). PREVIEW ONLY. Props in, markup out.
// The counts are the public readers' own (frozen on 24.12.2026); what each one "holds" is derived from the entries on this page. Nothing here
// ranks people or invents a measure: a count that is zero is left out, and an absent figure is never drawn as a zero.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { researchers, voicesOf, MEASURES, sourceOf, tourPhoto } from "../../lib/community/communityRoyalTour2029.js";
import { Scene, Num, initialOf, nf } from "./RoyalTourParts2029.jsx";
import { HeldCounts } from "./RoyalTourMetrics2029.jsx";

const MON = new Intl.DateTimeFormat("he-IL", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const dayText = d => (d ? MON.format(new Date(d + "T12:00:00Z")) : null);

// ── the square ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export function Square({ entries, viewer, onOpen, metrics = null }) {
  const rs = useMemo(() => researchers(entries), [entries]);
  const voices = useMemo(() => voicesOf(entries), [entries]);
  const max = Math.max(...rs.map(r => r.total), 1);
  const sum = rs.reduce((n, r) => n + r.total, 0);
  const [pick, setPick] = useState({ kind: "person", id: rs[0]?.slug });
  const person = pick.kind === "person" ? rs.find(r => r.slug === pick.id) : null;
  const voiceEntries = pick.kind === "voice" ? entries.filter(e => e.source === pick.id) : [];
  const R1 = 25, R2 = 43;
  const at = (i, n, r) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
  return <div className="rt-square">
    <figure className="rt-ring">
      <svg viewBox="0 0 100 100" role="group" aria-label="כיכר החוקרים">
        <circle className="rt-orbit" cx="50" cy="50" r={R1} /><circle className="rt-orbit is-outer" cx="50" cy="50" r={R2} />
        {voices.map((v, i) => { const [x, y] = at(i + 0.5, voices.length, R2); return <g key={v.id} className="rt-bead" data-hue={v.hue} data-on={(pick.kind === "voice" && pick.id === v.id) || undefined} role="button" tabIndex={0}
          aria-pressed={pick.kind === "voice" && pick.id === v.id} aria-label={`${v.label}: ${v.n}`} onClick={() => setPick({ kind: "voice", id: v.id })} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick({ kind: "voice", id: v.id }); } }}>
          <circle className="rt-bead-core" cx={x} cy={y} r={1.5 + Math.sqrt(v.n) * 0.32} /><circle className="rt-bead-hit" cx={x} cy={y} r="4" /></g>; })}
        {rs.map((r, i) => { const [x, y] = at(i, rs.length, R1), rad = 5.2 + 4.2 * Math.sqrt(r.total / max), c = 2 * Math.PI * (rad + 1.7), on = pick.kind === "person" && pick.id === r.slug;
          return <g key={r.slug} className="rt-person" data-on={on || undefined} role="button" tabIndex={0} aria-pressed={on} aria-label={`${r.name}: ${nf(r.total)}`} onClick={() => setPick({ kind: "person", id: r.slug })}
            onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick({ kind: "person", id: r.slug }); } }}>
            <circle className="rt-person-ring" cx={x} cy={y} r={rad + 1.7} strokeDasharray={`${c * (0.25 + 0.75 * (r.total / max))} ${c}`} transform={`rotate(-90 ${x} ${y})`} />
            <circle className="rt-person-core" cx={x} cy={y} r={rad} /><text className="rt-person-letter" x={x} y={y + 1.8} textAnchor="middle">{initialOf(r.name)}</text>
            <text className="rt-person-name" x={x} y={y + rad + 5} textAnchor="middle">{r.name}</text></g>; })}
        <text className="rt-hub" x="50" y="48" textAnchor="middle">הכיכר</text><text className="rt-hub-n" x="50" y="54.5" textAnchor="middle">{nf(sum)}</text>
      </svg>
      <figcaption>בפנים החוקרים, בחוץ הקולות שמהם הגיע החומר. {nf(sum)} פריטים ציבוריים בשמם, כפי שנקראו ב־{dayText(tourPhoto.frozenOn)}.</figcaption>
    </figure>
    <div className="rt-stage" aria-live="polite">
      {person && <>
        <header className="rt-stage-head"><span className="rt-initial is-big" aria-hidden="true">{initialOf(person.name)}</span>
          <div><h3>{person.name}</h3><p>{MEASURES.filter(m => person.parts[m.id]).map(m => `${nf(person.parts[m.id])} ${m.label}`).join(" · ")}</p></div>
          <button type="button" className="rt-go" onClick={() => onOpen(person.slug)}>לדף החוקר</button></header>
        <HeldCounts view={metrics} slug={person.slug} />
        {person.numbers.length > 0 && <p className="rt-numbers">{person.numbers.map(n => <Num key={n} n={n} size="m" />)}</p>}
        {person.entries.slice(0, 3).map(e => <Scene key={e.id} entry={e} entries={entries} viewer={viewer} />)}
        {person.entries.length === 0 && <p className="rt-empty">הצילום הזה אינו מחזיק פריט ציבורי בשמו. כל הפריטים שלו נמצאים בקורא ציבורי אחר.</p>}
      </>}
      {pick.kind === "voice" && <>
        <header className="rt-stage-head"><span className="rt-voice-big" data-hue={sourceOf(pick.id).hue} aria-hidden="true"><i /></span><div><h3>{sourceOf(pick.id).label}</h3><p>{sourceOf(pick.id).form} · {voiceEntries.length} ממצאים בצילום</p></div></header>
        {voiceEntries.slice(0, 3).map(e => <Scene key={e.id} entry={e} entries={entries} viewer={viewer} />)}
      </>}
    </div>
  </div>;
}

// ── the researcher's page, upgraded ──────────────────────────────────────────────────────────────────────────────────────────────────────
export function ResearcherPage({ entries, viewer, slug, onPick, metrics = null }) {
  const rs = useMemo(() => researchers(entries), [entries]);
  const r = rs.find(x => x.slug === slug) || rs[0];
  if (!r) return null;
  const parts = MEASURES.filter(m => r.parts[m.id]);
  return <div className="rt-researcher">
    <nav className="rt-voices" aria-label="בחירת חוקר">{rs.map(x => <button key={x.slug} type="button" aria-pressed={x.slug === r.slug} onClick={() => onPick(x.slug)}>{x.name}</button>)}</nav>
    <header className="rt-hero">
      <span className="rt-initial is-hero" aria-hidden="true">{initialOf(r.name)}</span>
      <h2>{r.name}</h2>
      <p className="rt-fine">{r.firstAt ? `בקהילה מאז ${dayText(r.firstAt)}` : "תאריך ההצטרפות לא נרשם"}{r.lastAt ? ` · פריט אחרון ב־${dayText(r.lastAt)}` : ""}</p>
      {parts.length > 0 && <ul className="rt-held" aria-label="מה החוקר מחזיק">{parts.map(m => <li key={m.id} data-hue={m.hue}><b>{nf(r.parts[m.id])}</b><span>{m.label}</span></li>)}</ul>}
      <HeldCounts view={metrics} slug={r.slug} />
      <p className="rt-fine">מספרים כפי שהקורא הציבורי החזיר, קפואים ב־{dayText(tourPhoto.frozenOn)}.</p>
    </header>
    {r.numbers.length > 0 && <section className="rt-section" aria-labelledby="rt-r-n"><h3 id="rt-r-n">המספרים שלו</h3><p className="rt-numbers">{r.numbers.map(n => <Num key={n} n={n} size="l" />)}</p></section>}
    {r.book && <section className="rt-section rt-book" aria-labelledby="rt-r-b"><h3 id="rt-r-b">הספר</h3><p className="rt-booktitle">{r.book.title}</p><p className="rt-fine">{r.book.note}</p></section>}
    <section className="rt-section" aria-labelledby="rt-r-e"><h3 id="rt-r-e">הדרך</h3>
      {r.entries.length > 0 ? <ol className="rt-road">{r.entries.slice(0, 6).map((e, i) => <li key={e.id}><Scene entry={e} entries={entries} viewer={viewer} lead={i === 0 && (e.image || e.numbers.length > 0)} /></li>)}</ol>
        : <p className="rt-empty">בצילום הזה אין פריט ציבורי בשם החוקר.</p>}
    </section>
    <p className="rt-foot-links"><Link className="rt-go" to={r.href}>לדף הכותב הקיים באתר</Link></p>
  </div>;
}
