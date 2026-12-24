import React, { useEffect, useMemo, useState } from "react";
import { stationArt, stationTone } from "../../lib/journeys2029/journeyModel2029.js";
import { hebrewNumeral, letterParts, partsTotal } from "../../lib/journeys2029/journeyEngine2029.js";

// One station, one art (decision 4: house style per journey, design freedom per station, no uniform frame).
// Every art reads what it needs from the engine on view; nothing is stored as a result.

function useAsync(run, deps) {
  const [state, setState] = useState({ loading: true, value: null });
  useEffect(() => {
    let live = true;
    setState({ loading: true, value: null });
    Promise.resolve().then(run).then((value) => live && setState({ loading: false, value }), () => live && setState({ loading: false, value: null }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

const sel = (station) => station?.selection || {};
const phraseOf = (station) => sel(station).expression || (["phrase", "word", "letter"].includes(station?.entity_type) ? station.entity_ref : null);
const methodOf = (station) => sel(station).method || "רגיל";
function numberOf(station) {
  if (station?.entity_type === "number" || station?.entity_type === "convergence") return Number(station.entity_ref) || null;
  return null;
}

function useStationValue(station, engine) {
  const phrase = phraseOf(station), method = methodOf(station), direct = numberOf(station);
  return useAsync(async () => direct ?? (phrase ? engine.value(phrase, method) : null), [direct, phrase, method]);
}

const Wait = ({ children = "קורא מהמנוע…" }) => <div className="j29-art j29-art-wait" role="status">{children}</div>;

function Gate({ station, engine }) {
  const { loading, value } = useStationValue(station, engine);
  if (loading) return <Wait />;
  if (!value) return <div className="j29-art j29-page-art"><b>{station.label_key}</b><small className="j29-note" style={{ margin: 0 }}>{numberOf(station) || phraseOf(station) ? "המנוע לא החזיר ערך לתחנה הזו." : "הצורה הזו מציגה מספר או ביטוי. בחרו צורה אחרת לתחנה."}</small></div>;
  return <div className="j29-art j29-gate" aria-label={`המספר ${value}`}>
    <svg viewBox="0 0 200 200" aria-hidden="true">
      {[94, 78, 62].map((r, i) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth={i ? 0.8 : 1.6} strokeDasharray={i === 1 ? "2 5" : undefined} style={{ color: "var(--t)" }} />)}
      {Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return <line key={i} x1={100 + Math.cos(a) * 86} y1={100 + Math.sin(a) * 86} x2={100 + Math.cos(a) * 94} y2={100 + Math.sin(a) * 94} stroke="var(--t)" strokeWidth="1" />; })}
    </svg>
    <div style={{ display: "grid", justifyItems: "center" }}>
      <span className="j29-gate-n">{value}</span>
      <span className="j29-gate-h">{hebrewNumeral(value)}</span>
    </div>
  </div>;
}

function Letters({ station, engine }) {
  const phrase = phraseOf(station), method = methodOf(station);
  const { loading, value } = useStationValue(station, engine);
  const [open, setOpen] = useState(null);
  const parts = useMemo(() => (phrase ? letterParts(phrase, method) : null), [phrase, method]);
  if (!phrase) return <Gate station={station} engine={engine} />;
  if (loading) return <Wait />;
  const exact = parts && value != null && partsTotal(parts) === value;
  let i = 0;
  const flat = exact ? parts.flat() : [];
  const shown = open == null ? value : flat.slice(0, open + 1).reduce((s, l) => s + l.v, 0);
  return <div className="j29-art j29-letters">
    {exact ? <div className="j29-letters-row" dir="rtl">
      {parts.map((word, w) => <span className="j29-word" key={w}>{word.map((l) => { const n = i++; return <button type="button" key={n} className="j29-tile" style={{ "--i": n }}
        aria-pressed={open != null && n <= open} onClick={() => setOpen(open === n ? null : n)} aria-label={`${l.c}, ${l.v}`}>
        <b>{l.c}</b><small>{l.v}</small></button>; })}</span>)}
    </div> : <p className="j29-note">{phrase}</p>}
    <div className="j29-sum"><strong>{shown ?? "—"}</strong>
      <span className="j29-chip">{method === "קדמי" ? "משולש" : method}</span>
      {open != null ? <span className="j29-chip">עד האות {flat[open]?.c} · מתוך {value}</span> : null}
      {!exact && value != null ? <small className="j29-note">ערך המנוע. פירוק האותיות אינו מוצג בשיטה הזו.</small> : null}
    </div>
  </div>;
}

function Towers({ station, engine }) {
  const { loading: vl, value } = useStationValue(station, engine);
  const eq = useAsync(async () => (value ? engine.equals(value) : null), [value]);
  if (vl || eq.loading) return <Wait />;
  const list = (eq.value || []).filter((x) => x?.phrase).slice(0, 9);
  if (!value || list.length < 2) return <Gate station={station} engine={engine} />;
  return <div className="j29-art j29-towers">
    <div className="j29-towers-roof">{value}</div>
    <div className="j29-towers-row" role="list">
      {list.map((x) => { const parts = letterParts(x.phrase, x.method || "רגיל"); const ok = parts && partsTotal(parts) === value;
        return <div className="j29-tower" role="listitem" key={`${x.phrase}|${x.method}`}>
          <div className="j29-tower-body" aria-hidden="true">{ok ? parts.flat().map((l, k) => <span key={k} style={{ "--w": l.v }} />) : <span style={{ "--w": 1 }} />}</div>
          <small>{x.phrase}{x.method && x.method !== "רגיל" ? ` · ${x.method}` : ""}</small>
        </div>; })}
    </div>
  </div>;
}

function Prism({ station, engine }) {
  const phrase = phraseOf(station), method = methodOf(station);
  const prof = useAsync(async () => (phrase ? engine.profile(phrase) : null), [phrase]);
  if (!phrase) return <Gate station={station} engine={engine} />;
  if (prof.loading) return <Wait />;
  const rows = (prof.value || []).filter((r) => Number.isInteger(r.value) && r.value > 0).slice(0, 9);
  if (!rows.length) return <Letters station={station} engine={engine} />;
  const max = Math.max(...rows.map((r) => r.value));
  return <div className="j29-art j29-prism">
    <p className="j29-note" style={{ margin: 0, fontWeight: 700 }}>{phrase}</p>
    {rows.map((r) => <div className="j29-ray" key={r.methodKey} data-hit={r.methodKey === method}>
      <span>{r.label === "קדמי" ? "משולש" : r.label}</span><i style={{ "--r": Math.max(0.08, r.value / max) }} /><b>{r.value}</b></div>)}
  </div>;
}

function Scroll({ station }) {
  const text = sel(station).expression || station.reason || station.label_key;
  return <div className="j29-art j29-scroll"><p>{text}</p><small>{station.label_key}</small></div>;
}

function River({ station, engine }) {
  const topic = String(station.entity_ref || "").replace(/^topic:/, "");
  const value = Number(topic) || null;
  const mat = useAsync(async () => (value ? engine.material(value) : null), [value]);
  if (mat.loading) return <Wait />;
  const docs = (mat.value?.media || []).filter((d) => d.date).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 8);
  if (docs.length < 2) return <div className="j29-art j29-page-art"><b>{station.label_key}</b><small>אין עדיין שני מסמכים עם תאריך.</small></div>;
  const t = docs.map((d) => Date.parse(d.date)), span = Math.max(1, t[t.length - 1] - t[0]);
  return <div className="j29-art j29-river"><ol>
    {docs.map((d, k) => <li key={d.id} style={{ "--gap": k ? Math.round(6 + ((t[k] - t[k - 1]) / span) * 60) : 2 }}>
      <time dateTime={d.date}>{d.date.split("-").reverse().map(Number).join(".")}</time>{d.title || "מסמך"}</li>)}
  </ol></div>;
}

function Stars({ station, engine }) {
  const ref = String(station.entity_ref || "");
  const value = Number(sel(station).resultValue) || Number(ref) || null;
  const mat = useAsync(async () => (value ? engine.material(value) : null), [value]);
  if (mat.loading) return <Wait />;
  const nodes = [...(mat.value?.topics || []).map((t) => t.title || t.slug), ...(mat.value?.findings || []).map((f) => f.title)].filter(Boolean).slice(0, 8);
  if (nodes.length < 2) return <Gate station={station} engine={engine} />;
  const W = 320, H = 240, cx = W / 2, cy = H / 2;
  return <div className="j29-art j29-stars"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`קשרים שמורים של ${value}`}>
    {nodes.map((label, k) => { const a = (k / nodes.length) * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * 112, y = cy + Math.sin(a) * 86;
      return <g key={k}><line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--t)" strokeOpacity=".45" />
        <circle cx={x} cy={y} r="4.5" fill="var(--t)" /><text x={x} y={y + (y < cy ? -9 : 16)} textAnchor="middle">{label.length > 18 ? `${label.slice(0, 17)}…` : label}</text></g>; })}
    <circle cx={cx} cy={cy} r="20" fill="var(--t)" fillOpacity=".2" stroke="var(--t)" />
    <text x={cx} y={cy + 4} textAnchor="middle" style={{ font: "700 13px Rubik", fill: "var(--t)" }}>{value}</text>
  </svg></div>;
}

// The calculation a document carries, computed by the engine on view (never a stored result).
function FrameCalc({ station, engine }) {
  const v = useStationValue(station, engine);
  return <p className="j29-frame-calc">{sel(station).expression} · {methodOf(station)} = <b>{v.value ?? "…"}</b></p>;
}

function Frame({ station, engine }) {
  const img = useAsync(async () => engine.media(station.entity_ref), [station.entity_ref]);
  return <div className="j29-art j29-frame">{sel(station).expression ? <FrameCalc station={station} engine={engine} /> : null}<div className="j29-frame-inner">
    {img.value?.src ? <img src={img.value.src} alt={img.value.alt || station.label_key} loading="lazy" decoding="async" width={img.value.width || undefined} height={img.value.height || undefined} />
      : <div><b style={{ font: "700 18px var(--j29-display)" }}>{station.label_key}</b><br /><small className="j29-note">{station.entity_type === "video" ? "סרטון" : "תמונה"} במקור באתר</small></div>}
  </div></div>;
}

const PageArt = ({ station }) => <div className="j29-art j29-page-art"><b style={{ font: "700 17px var(--j29-display)" }}>{station.label_key}</b>
  <small className="j29-note" style={{ margin: 0 }}>{station.href ? "פתיחה במקום המדויק באתר" : "מקור"}</small></div>;

const ARTS = { gate: Gate, letters: Letters, towers: Towers, prism: Prism, scroll: Scroll, river: River, stars: Stars, frame: Frame, page: PageArt };

export default function StationArt2029({ station, engine }) {
  const Art = ARTS[stationArt(station)] || PageArt;
  return <div className="j29-art-host" data-tone={stationTone(station)} data-motion={station?.representation?.motion || undefined}>
    <Art station={station} engine={engine} />
  </div>;
}
