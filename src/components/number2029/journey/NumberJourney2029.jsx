// The journey of a number: one station at a time, each with its own drawing, the words that explain it and the way onward.
// It receives what the number page has already loaded and mounts only when the reader opens it (React.lazy). Every drawing loads when
// its station is reached. The place in the journey stays in the address (#masa-gilui), so a refresh or a shared link opens the same station.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GemExpression2029, GemValue2029 } from "../../experience2029/GemOperand2029.jsx";
import { use2029Shell } from "../../experience2029/Sod2029Shell.jsx";
import { useExperienceMode } from "../../../lib/experiencePreset2029.js";
import { readJourneyExtras } from "./journeyExtras2029.js";
import { ledger, scene } from "./journeyReading2029.js";
import { KINDS, kindOf, methodsOf, numberJourneyStations, stationFace } from "./journeyStations2029.js";
import { numberPageHref as numberHref } from "../../../lib/research/numberPageAddress.js";
import { nightVars } from "./journeyNight2029.js";
import "../../experience2029/royal2029.css";
import "./numberJourney2029.css";

const ART = {
  weave: () => import("./art/weave.js"), prism: () => import("./art/prism.js"), strands: () => import("./art/strands.js"), steps: () => import("./art/steps.js"), figures: () => import("./art/figures.js"),
  codex: () => import("./art/codex.js"), leaf: () => import("./art/leaf.js"), skip: () => import("./art/skip.js"),
  tree: () => import("./art/tree.js"), river: () => import("./art/river.js"),
};
const SCENES = new Set(["weave", "prism", "codex"]);
const HASH = /^#masa-([a-z]+)$/;
const kindInAddress = () => (typeof window === "undefined" ? null : HASH.exec(window.location.hash)?.[1] || null);
const prefersCalm = () => (typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false });

// The expression and the number of a title are the site's own two gematria controls (Design V2 §14.15, rule 11).
function Title({ text, gem, open }) {
  if (!gem) return text;
  const { phrase, value, method } = gem, own = (extra) => ({ phrase, value, method, onOpen: open, ...extra });
  const marks = [[phrase, <GemExpression2029 key="e" {...own()} />], [String(value), <GemValue2029 key="v" {...own()} />]]
    .map(([word, node]) => ({ word, node, at: text.lastIndexOf(word) })).filter((m) => m.at >= 0).sort((a, b) => a.at - b.at);
  const out = [];
  let from = 0;
  for (const m of marks) { if (m.at < from) continue; out.push(text.slice(from, m.at), m.node); from = m.at + m.word.length; }
  return <>{out}{text.slice(from)}</>;
}

function Stage({ id, art, picture, label, endless, onSay, onItem, children }) {
  const frame = useRef(null), host = useRef(null), view = useRef(null), latest = useRef(null);
  const [state, setState] = useState("loading");
  const [near, setNear] = useState(true);
  latest.current = { picture, label, onSay, onItem };
  const paint = () => {
    const { picture: p, label: spoken } = latest.current;
    return view.current?.show(SCENES.has(art) ? { scene: scene({ ...p, label: spoken }) } : p);
  };
  // Only the river moves by itself; it stops while it is out of sight.
  useEffect(() => {
    if (!endless || typeof IntersectionObserver === "undefined") { setNear(true); return undefined; }
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "120px 0px" });
    io.observe(frame.current);
    return () => io.disconnect();
  }, [endless, id]);
  useEffect(() => {
    if (!near) return undefined;
    let alive = true;
    // Every drawing gets a box of its own: a slow one that was left behind can only clear itself.
    const box = document.createElement("div");
    box.className = "nj-host";
    host.current.append(box);
    setState("loading");
    ART[art]().then((m) => m.create(box, {
      calm: prefersCalm(), onSay: (a, b) => alive && latest.current.onSay(a, b), onItem: (a) => alive && latest.current.onItem(a),
    })).then(async (v) => {
      if (!alive) { v.destroy(); return; }
      view.current = v;
      await paint();
      if (alive) setState("ready");
    }).catch(() => { if (alive) setState("failed"); });
    return () => { alive = false; view.current?.destroy(); view.current = null; box.remove(); };
  }, [id, art, near]); // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } paint(); }, [picture]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={frame} className={`nj-stage nj-${art}`} data-state={state}>
    <div ref={host} />
    {state === "ready" ? null : <p className="nj-wait" role="status">{state === "loading" ? "פותח את הציור" : "הציור לא נפתח. ההסבר והמעבר בין התחנות עובדים."}</p>}
    {children}
  </div>;
}

export default function NumberJourney2029({ value, reader = "guest", ready = true, station: controlled, onStation, onClose, ...material }) {
  const navigate = useNavigate(), shell = use2029Shell();
  const research = useExperienceMode() === "observatory";
  const [extras, setExtras] = useState(null);
  const [own, setOwn] = useState(kindInAddress);
  const [chosen, setChosen] = useState(null);
  const [form, setForm] = useState("triangle");
  const [said, setSaid] = useState(null);
  const heading = useRef(null), rail = useRef(null), moved = useRef(false);

  useEffect(() => {
    let alive = true;
    setExtras(null);
    readJourneyExtras(Number(value), reader).then((x) => { if (alive) setExtras(x); });
    return () => { alive = false; };
  }, [value, reader]);

  const { expression, method, regularExpressions, families, verses, topics, relations, mediaItems } = material;
  const settled = Boolean(ready && extras);
  const stations = useMemo(() => (settled ? numberJourneyStations({ value, expression, method, regularExpressions, families, verses, topics, relations, mediaItems, ...extras }) : []),
    [settled, value, expression, method, regularExpressions, families, verses, topics, relations, mediaItems, extras]);

  const wanted = controlled ?? own;
  const at = Math.max(0, stations.findIndex((s) => kindOf(s) === wanted));
  const now = stations[at] || null, next = stations[at + 1] || null, back = stations[at - 1] || null;
  const face = useMemo(() => (now ? stationFace(now, chosen, form) : null), [now, chosen, form]);

  const go = useCallback((s) => {
    const kind = kindOf(s);
    moved.current = true;
    setChosen(null); setSaid(null); setOwn(kind); onStation?.(kind, s);
    if (controlled !== undefined) return;
    // The page keeps its own history entry, so moving between stations never reloads or remounts it.
    try { window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#masa-${kind}`); } catch { /* The station itself stays open. */ }
  }, [controlled, onStation]);

  useEffect(() => {
    const read = () => { const kind = kindInAddress(); if (kind) { setChosen(null); setSaid(null); setOwn(kind); } };
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    const row = rail.current, li = row?.children[at];
    if (li) row.scrollTo({ left: li.offsetLeft - (row.clientWidth - li.offsetWidth) / 2, behavior: moved.current && !prefersCalm().matches ? "smooth" : "auto" });
    if (moved.current && !row?.contains(document.activeElement)) heading.current?.focus({ preventScroll: true });
  }, [at, stations.length]);

  const keys = (e) => {
    const s = stations[at + ({ ArrowLeft: 1, ArrowRight: -1 }[e.key] || 0)];
    if (!s || s === now) return;
    e.preventDefault(); go(s);
    requestAnimationFrame(() => rail.current?.children[stations.indexOf(s)]?.firstChild?.focus());
  };
  const item = (a) => {
    if (face?.turn && a.m) { setSaid(null); setChosen(a.m); return; }
    // A gematria opens the site's one number window. Without a shell around it, the number's page.
    const n = a.v || (a.phrase ? Number(value) : null);
    if (!a.href && n && shell?.openNumber) {
      shell.openNumber({ type: "number", id: String(n), label: String(n), resultValue: n, ...(a.phrase ? { expression: a.phrase, ...(a.k ? { method: a.k } : null) } : null) });
      return;
    }
    const href = a.href || (a.phrase ? numberHref(a.phrase) : a.v && a.v !== Number(value) ? numberHref(a.v) : null);
    if (href) navigate(href);
  };

  if (!settled) return <section style={nightVars} className="nj29 r29" aria-busy="true" aria-label="המסע"><div className="nj-rail" /><div className="nj-stage"><p className="nj-wait" role="status">אוסף את תחנות המסע</p></div><div className="nj-text" /></section>;
  if (!now) return <section style={nightVars} className="nj29 r29 nj-none" aria-label="המסע"><p>עדיין אין באתר חומר שאפשר לבנות ממנו מסע ל־{value}.</p>{onClose ? <button type="button" className="r29-btn is-quiet" onClick={onClose}>חזרה לדף המספר</button> : null}</section>;

  return <section style={nightVars} className="nj29 r29" aria-label={`המסע של ${value}`} data-station={kindOf(now)}>
    <ol className="nj-rail" ref={rail} onKeyDown={keys}>
      {stations.map((s, i) => <li key={s.station_key} className={i < at ? "past" : i === at ? "now" : undefined}>
        <button type="button" aria-current={i === at ? "step" : undefined} onClick={() => go(s)}><i aria-hidden="true" /><span>{KINDS[kindOf(s)]}</span></button>
      </li>)}
    </ol>
    <Stage key={now.station_key} id={now.station_key} art={face.art} picture={face.picture} label={`${face.title}. ${face.text}`} endless={face.endless} onSay={(a, b) => setSaid(b ? `${a}. ${b}` : a)} onItem={item}>
      {face.forms ? <div className="nj-methods nj-forms" role="group" aria-label="צורת התצוגה">{face.forms.list.map(([k, l]) => <button type="button" key={k} aria-pressed={k === face.forms.now} onClick={() => { setSaid(null); setForm(k); }}>{l}</button>)}</div> : null}
    </Stage>
    <div className="nj-text">
      <h2 ref={heading} tabIndex={-1}><Title text={face.title} gem={face.gem} open={shell?.openNumber ? null : () => navigate(numberHref(face.gem.value))} /></h2>
      <p className="nj-say" aria-live="polite">{said || face.text}</p>
      {face.turn ? <div className="nj-methods" role="group" aria-label="שיטת קריאה">{methodsOf(face.turn.phrase).map((m) => <button type="button" key={m.k} aria-pressed={m.k === face.turn.k} onClick={() => { setSaid(null); setChosen(m.k); }}>{m.l}</button>)}</div> : null}
      {face.facts ? <ul className="nj-facts">{face.facts.map((f) => <li key={f}>{f}</li>)}</ul> : null}
      <div className="nj-step r29-btn-group">
        {next ? <button type="button" className="r29-btn is-primary" onClick={() => go(next)}>הבא: {KINDS[kindOf(next)]}</button> : onClose ? <button type="button" className="r29-btn is-primary" onClick={onClose}>חזרה לדף המספר</button> : back ? <button type="button" className="r29-btn is-primary" onClick={() => go(stations[0])}>מההתחלה</button> : null}
        {back ? <button type="button" className="r29-btn is-quiet" onClick={() => go(back)}>הקודם: {KINDS[kindOf(back)]}</button> : null}
      </div>
      {face.more ? <Link className="nj-link" to={face.more.href}>{face.more.label}</Link> : null}
      {research && face.read?.ok ? <div className="nj-ledger"><h3>החישוב המלא</h3><ul>{ledger(face.read).slice(0, 40).map((r, i) => <li key={i}><b>{r[0]}</b><span>{r[1]}</span><i>{r[2]}</i></li>)}<li><b>יחד</b><span /><i>{face.read.total}</i></li></ul></div> : null}
    </div>
  </section>;
}
