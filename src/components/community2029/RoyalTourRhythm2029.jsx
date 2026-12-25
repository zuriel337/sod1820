// Royal Community tour v2 — the Royal Statistics figures set inside the community (337, 24.12.2026). PREVIEW ONLY. Props in, markup out.
// REUSE, not a rebuild: the week clock, the four-year board and the conversation spiral are the statistics library's own figures, as they already live in
// CommunityRoyalFigures2029.jsx; the coins are the tour's. Nothing here counts anything: the figures draw the library's frozen public aggregates, the coins
// draw numbers a public reader already returned, and a person's days on the board are the dates of the entries that person already holds on screen.
// Three ways to place them, chosen by ?st= : "crown" (a quiet crown of coins and one medallion), "plates" (plates set into the flow), "observatory" (a room of its own).
import React, { useEffect, useRef, useState } from "react";
import { WeekClock, FourYearBoard, ConversationSpiral } from "./CommunityRoyalFigures2029.jsx";
import { STATS, tourPhoto, STAT_MODES } from "../../lib/community/communityRoyalTour2029.js";
import { HeldCounts } from "./RoyalTourMetrics2029.jsx";
import { nf } from "./RoyalTourParts2029.jsx";

// ── a modal sheet (native <dialog>: focus trap, Escape and the backdrop come with it) ──────────────────────────────────────────────────────
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal?.(); return () => { try { d?.close?.(); } catch { /* already closed */ } }; }, []);
  return <dialog ref={ref} className="rt-dialog" aria-label={title} onClose={onClose} onClick={e => { if (e.target === ref.current) onClose(); }}>
    <div className="rt-dialog-in">
      <header><h2>{title}</h2><button type="button" className="rt-x" onClick={onClose} aria-label="סגירה">×</button></header>
      {children}
    </div>
  </dialog>;
}

// ── the figures, quiet: no caveats on the face (they live in the info sheet) ─────────────────────────────────────────────────────────────
export const FIGURES = Object.freeze({
  clock: Object.freeze({ id: "clock", label: "שעון השבוע" }),
  board: Object.freeze({ id: "board", label: "ארבע השנים" }),
  spiral: Object.freeze({ id: "spiral", label: "ספירלת השיחות" }),
});
export function Figure({ id, marks = null }) {
  return id === "clock" ? <WeekClock quiet /> : id === "board" ? <FourYearBoard quiet marks={marks} /> : <ConversationSpiral quiet />;
}
export const Plate = ({ id, marks = null }) => <section className="rt-plate-fig" data-fig={id} aria-label={FIGURES[id].label}><Figure id={id} marks={marks} /></section>;

// ── 1 · crown: coins and one medallion ───────────────────────────────────────────────────────────────────────────────────────────────────
const COIN_IDS = Object.freeze({ community: ["gematria", "replies"], square: ["writers", "replies"] });
export function Crown({ place, metrics, onOpen, slug }) {
  const coins = STATS.discovery.filter(d => (COIN_IDS[place] || []).includes(d.id));
  return <div className="rt-crownbar" data-place={place}>
    {place !== "researcher" && coins.length > 0 && <ul className="rt-coins is-slim">{coins.map(d => <li key={d.id} data-hue={d.hue}><b>{nf(d.value)}</b><span>{d.label}</span></li>)}</ul>}
    {place === "researcher" && metrics && <HeldCounts view={metrics} slug={slug} />}
    <button type="button" className="rt-medallion" onClick={onOpen} aria-label="הקהילה בשעות ובשנים"><span className="rt-mini" aria-hidden="true"><WeekClock quiet /></span><span>הקהילה בשעות</span></button>
  </div>;
}

// ── 3 · observatory: its own room, one large figure at a time ──────────────────────────────────────────────────────────────────────────
export function Observatory({ metrics, children }) {
  const [id, setId] = useState("clock");
  return <div className="rt-obs">
    {children}
    <div className="rt-obs-tabs" role="tablist" aria-label="ציורי המצפה">
      {Object.values(FIGURES).map(f => <button key={f.id} type="button" className="r29-chip" role="tab" aria-selected={id === f.id} onClick={() => setId(f.id)}>{f.label}</button>)}
    </div>
    <div className="rt-obs-stage" role="tabpanel"><Figure id={id} /></div>
  </div>;
}
export function Door({ onOpen }) {
  return <button type="button" className="rt-door" onClick={onOpen}><span className="rt-mini" aria-hidden="true"><WeekClock quiet /></span><span>המצפה</span></button>;
}

// ── what the three modes are, for the chooser's tooltip only ───────────────────────────────────────────────────────────────────────────────
export { STAT_MODES, tourPhoto };
