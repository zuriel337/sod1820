// Out of the book and into the world, and back to the same line. Every way here comes from ways.js; this page only shows it.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loadTorahRoom } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { LENSES } from "../../../src/components/books2029/royal/museumModel2029.js";
import { AHAVAT_FINDINGS_2029 } from "../../../src/data/ahavatTorahMuseum2029.js";
import { loadRoyalLibrary } from "../../../src/data/royalLibrary2029.js";
import { detectWebGLSupport } from "../../../src/lib/spatial/gpuCapability.js";
import { Dock, Lights, to, useCalm } from "../walk/frame.jsx";
import { bookOf, specOf, verseOf } from "./spec.js";
import { PLACES, RELATIONS, findingOf, he, homeOf, journeyFrom, stateOf, waysOut } from "./ways.js";
import { createWorld } from "./worldScene.js";
import "./world.css";
const ICON = { back: "M9 5L16 12L9 19", next: "M15 5L8 12L15 19", tree: "M12 21V11M12 15L7 11M12 13L17 9M12 4A3 3 0 1 1 12 10A3 3 0 1 1 12 4M6 7.5A2.2 2.2 0 1 1 6 11.9A2.2 2.2 0 1 1 6 7.5M18 5.5A2.2 2.2 0 1 1 18 9.9A2.2 2.2 0 1 1 18 5.5", number: "M6 21V10Q6 3 12 3Q18 3 18 10V21ZM10 9L12.5 8V17", books: "M4 5H8V20H4ZM10 4H14V20H10ZM16.5 5L20 6V20H16.5Z", cipher: "M5 4H19V20H5ZM12 4V20M8.5 8V8.01M15.5 8V8.01M8.5 12V12.01M15.5 12V12.01M8.5 16V16.01M15.5 16V16.01", people: "M8 5.5A2.6 2.6 0 1 1 8 10.7A2.6 2.6 0 1 1 8 5.5M16 5.5A2.6 2.6 0 1 1 16 10.7A2.6 2.6 0 1 1 16 5.5M3 20Q3 14 8 14Q13 14 13 20M13.5 14.6Q21 13 21 20", time: "M12 4A8 8 0 1 1 12 20A8 8 0 1 1 12 4M12 8V12L15 14", verse: "M6 4V20M18 4V20M6 6H18V18H6ZM9 10H15M9 13.5H15" };
const Icon = ({ id }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[id]} /></svg>, NAME = Object.fromEntries(PLACES.map(p => [p.id, p]));
const relationOf = item => RELATIONS[item.relation], clean = title => (title.startsWith("sefer-") ? bookOf(title).title : title);
// A way out that lives on the site opens through the preview's "continue on the site" page; `data-key` is where the focus returns.
const Out = ({ href, id, children, className }) => (href ? <Link className={className} data-key={id} to={href}>{children}</Link> : null);
const Tag = ({ item }) => <em className="ww-tag" data-relation={item.relation}>{relationOf(item).name}</em>;
function Lines({ lines, item }) {
  if (!lines) return null; const all = lines.rows[item.subject] || [], rows = all.map(([slug, page], row) => ({ slug, page, row })).filter(r => r.slug === item.slug).slice(0, 2), src = new URL(`${import.meta.env.BASE_URL === "./" ? "./" : "/"}book-data/royal-lines.${item.subject}.webp`, document.baseURI).href;
  return <span className="ww-lines">{rows.map(r => <span key={r.row}><i role="img" aria-label={`השורה כפי שנדפסה, ${bookOf(item.slug).title} עמוד ${r.page}`} style={{ "--strip": `url("${src}")`, "--row": r.row, "--rows": all.length }} /><small>עמוד {r.page}</small></span>)}</span>;
}
function Item({ place, item, lines, room, bare }) {
  if (place === "number") return <li className="ww-number">{!bare && <p><Tag item={item} />{item.why}.</p>}{item.equals.length > 0 && <ul className="ww-equals" aria-label={`ביטויים ששווים ${he(item.n)} בגימטריה רגילה`}>{item.equals.map(e => <li key={e.text}><Out id={`e-${e.text}`} href={e.href}>{e.text}</Out></li>)}</ul>}
    <p className="ww-do"><Out id={item.id} href={item.href} className="ww-open">לדף המספר {he(item.n)}</Out>{item.tens.map(t => <Out key={t.n} id={`t${t.n}`} href={t.href}>{he(t.n)}, אותן ספרות</Out>)}</p></li>;
  if (place === "verse") { const v = room && verseOf(room, item.ref); return <li><p className="ww-verse">{v ? `״${v.text}״` : "הפסוק נפתח…"}</p><p className="ww-do"><Out id={item.id} href={item.href} className="ww-open">{v ? v.name : "הפסוק"} בעולם</Out></p></li>; }
  if (place === "books") { const b = bookOf(item.slug); return <li><Link className="ww-row" data-key={item.id} to={to("hall", `shelf=${item.slug}&subject=${item.subject}`)}><b>{b.title}</b><small>{item.why}. {item.pages.length === 1 ? `עמוד ${item.pages[0]}` : `${item.pages.length} עמודים`}</small><Lines lines={lines} item={item} /></Link></li>; }
  return <li><Out id={item.id} href={item.href} className="ww-row"><span className="ww-head"><b>{item.title}</b><Tag item={item} /></span><small>{item.why}{item.line && `. ${item.line}`}{item.date && `, ${item.date.slice(8, 10)}.${item.date.slice(5, 7)}.${item.date.slice(0, 4)}`}{item.count && `. ${he(item.count)} מסמכים, ${Object.keys(item.years)[0]} עד ${Object.keys(item.years).at(-1)}`}</small></Out></li>;
}
let kept = null; // which control was used to leave, so that the way back ends on it
export default function World({ light, setLight, search }) {
  const q = new URLSearchParams(search), go = useNavigate(), location = useLocation(), calm = useCalm(), finding = findingOf(q.get("from")) || AHAVAT_FINDINGS_2029[0], at = NAME[q.get("at")] ? q.get("at") : null, still = q.has("still");
  const steps = useMemo(() => journeyFrom(finding), [finding]), step = q.has("j") ? Math.max(0, Math.min(steps.length - 1, Number(q.get("j")) || 0)) : null, now = step == null ? null : steps[step], ways = useMemo(() => waysOut(finding), [finding]);
  const [room, setRoom] = useState(null), [lines, setLines] = useState(null), [fault, setFault] = useState(() => !detectWebGLSupport()), [ready, setReady] = useState(false), [rest, setRest] = useState("home"), [choose, setChoose] = useState(false);
  const host = useRef(null), scene = useRef(null), panel = useRef(null), signs = useRef(null), drawn = useRef(null), here = ways.find(w => w.id === at), place = now ? (now.place === "home" ? null : now.place) : here ? at : null;
  const address = useCallback(more => { const next = new URLSearchParams(); next.set("surface", "books-royal-world"); next.set("from", more.from || finding.id); if (more.at) next.set("at", more.at); if (more.j != null) next.set("j", more.j); return { search: `?${next}` }; }, [finding]);
  const open = useCallback((more, replace) => { setChoose(false); go(address(more), { replace: Boolean(replace), state: location.state }); }, [go, address, location.state]);
  useEffect(() => { let on = true; loadTorahRoom().then(r => on && setRoom(r), () => on && setRoom(false)); loadRoyalLibrary().then(l => on && setLines(l.lines), () => {}); return () => { on = false; }; }, []);
  const act = useRef(null); act.current = id => { if (id === "page") open({}); else if (now) return; else open({ at: id }); };
  useEffect(() => {
    if (fault || room == null) return undefined; let on = true, world; setReady(false); drawn.current = null;
    try { world = createWorld(host.current, { light, calm: calm || still, onRest: id => on && setRest(id), onPick: id => on && act.current(id), onMove: (where, t) => { const box = signs.current; if (!box) return; const seen = where === "home" ? Math.max(0, t * 4 - 3) : 0; box.style.opacity = seen; box.style.visibility = seen ? "visible" : "hidden"; if (seen) for (const [id, x, y, born] of world.where()) { const el = box.querySelector(`[data-sign=${id}]`); if (el) { el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`; el.style.opacity = born; } } } }); } catch { setFault(true); return undefined; }
    scene.current = world; window.__world = world; world.ready.then(() => on && setReady(true), () => on && setFault(true)); return () => { on = false; world.stop(); scene.current = null; };
  }, [light, calm, fault, room == null]); // eslint-disable-line
  // The valley is built from the finding; a journey only changes what a place is showing.
  useEffect(() => {
    const world = scene.current; if (!ready || !world) return; const fresh = drawn.current?.finding !== finding.id;
    if (fresh) { world.show({ page: finding.page, spring: finding.id === "print" ? [410.7 / 1020, 1016.4 / 1310] : [.52, .4], places: specOf(ways, room) }, Boolean(at || now)); if (!drawn.current && !at && !now && !calm && !still) { world.go("page", { jump: true }); world.go("home", { slow: 3.6 }); } else world.go("home", { jump: !drawn.current }); }
    if (now) {
      const change = drawn.current?.held || {}, want = {}; for (const s of steps.slice(0, step + 1)) if (s.n != null && s.place !== "home") want[s.place] = s.n; for (const [id, n] of Object.entries(want)) if (change[id] !== n || fresh) { const spec = specOf(waysOut(finding, undefined, [n]), room)[id]; if (spec) world.set(id, spec); }
      world.arc(steps.slice(1, step + 1).map(s => [steps[s.from].place, s.place])); drawn.current = { finding: finding.id, held: { ...change, ...want } };
    } else { if (drawn.current?.held) { world.arc(null); const spec = specOf(ways, room); for (const id of Object.keys(drawn.current.held)) if (spec[id]) world.set(id, spec[id]); } drawn.current = { finding: finding.id, held: null }; }
    const goal = place || "home"; if (world.at !== goal) world.go(goal, { jump: fresh && Boolean(at || now) });
  }, [ready, finding, place, step, room]); // eslint-disable-line
  useEffect(() => { const el = panel.current, box = host.current; if (!el || !box) return undefined; const fitTo = () => { const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), wide = Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) / b.width, tall = Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)) / b.height; scene.current?.cover(...(wide < .05 ? [0, .06] : wide < .75 ? [Math.min(.6, wide), .06] : [0, Math.min(.72, tall)])); }; fitTo(); const watch = new ResizeObserver(fitTo); watch.observe(el); watch.observe(box); return () => watch.disconnect(); }, [ready, place, choose]);
  useEffect(() => { const key = e => { if (e.key !== "Escape") return; if (choose) setChoose(false); else if (place || now) open({}); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [choose, place, now, open]);
  // Leaving remembers the control; returning puts the focus back on it.
  useEffect(() => { if (!kept || kept.address !== search) return undefined; const wait = setTimeout(() => { panel.current?.querySelector(`[data-key="${CSS.escape(kept.key)}"]`)?.focus({ preventScroll: false }); kept = null; }, 60); return () => clearTimeout(wait); }, [search, room, lines]);
  const leave = e => { const key = e.target.closest?.("a[data-key]")?.dataset.key; if (key) kept = { key, address: search }; }, lens = LENSES.find(l => l.id === finding.go.lens), back = location.state?.back || { to: to("museum", homeOf(finding)), name: lens.title };
  const stepWays = now?.n != null ? waysOut(finding, undefined, [now.n]) : ways, item = now && (now.place === "verse" ? stepWays.find(w => w.id === "verse")?.items[0] : stepWays.find(w => w.id === now.place)?.items.find(i => i.id === now.item)), title = now ? (now.place === "verse" && room ? verseOf(room, now.ref).name : clean(now.title)) : place ? NAME[place].name : finding.title;
  const kinds = place && !now ? [...new Set(here.items.map(i => i.relation))].filter(r => r !== "verse") : now?.relation && now.relation !== "verse" ? [now.relation] : [];
  return <div className="rg29 rw ww" data-place={place || undefined} data-choose={choose || undefined} data-still={still ? "" : undefined} data-rest={rest === (place || "home") ? 1 : 0}>
    <header className="rg-top"><h1><small>{place || now ? `אהבת תורה, עמוד ${finding.page}` : <Link className="ww-home" to={back.to}><Icon id="back" />חזרה אל {back.name}</Link>}</small>{place && !now ? finding.title : now ? "מסע שנבנה לבד" : "מן הספר אל העולם"}</h1><Lights light={light} setLight={setLight} /></header>
    <main className="rg-stage" aria-label="העולם שמחוץ לספר"><div className="rw-view" ref={host} data-ready={ready ? 1 : 0} />
      {!ready && !fault && <p className="rg-wait" role="status">המרפסת נפתחת…</p>}{fault && <div className="ww-flat" aria-hidden="true" />}
      <div className="rw-signs ww-signs" ref={signs}>{!fault && !now && ways.map(w => <button key={w.id} type="button" data-sign={w.id} tabIndex={-1} aria-hidden="true" onClick={() => open({ at: w.id })}>{w.name}</button>)}</div></main>
    <section className="rg-say rw-say ww-say" ref={panel} onClickCapture={leave}>
      {choose ? <div className="ww-list"><h2>ממה יוצאים?</h2><ul className="ww-items">{AHAVAT_FINDINGS_2029.map(f => { const n = waysOut(f).length; return <li key={f.id}><button type="button" className="ww-row" aria-pressed={f.id === finding.id} onClick={() => open({ from: f.id })}><span className="ww-head"><b>{f.title}</b><em>{f.value}</em></span><small>עמוד {f.page}. {n === 1 ? "דרך אחת" : `${n} דרכים`}</small></button></li>; })}</ul><p className="ww-do"><button type="button" onClick={() => setChoose(false)}>לסגור</button></p></div>
        : now ? <div className="ww-step"><h2>{title}</h2><p aria-live="polite">{now.why}</p>{item && <ul className="ww-items ww-one">{now.place === "verse" || now.place === "books" || now.place === "number" ? <Item bare {...{ place: now.place, item, lines, room }} /> : <li><p className="ww-do"><Tag item={now} /><Out id={item.id} href={item.href}>לפתוח את המקום הזה</Out></p></li>}</ul>}</div>
          : place ? <div className="ww-list"><h2>{here.name}<small>{here.ask}</small></h2><ul className="ww-items">{here.items.map(i => <Item key={i.id} {...{ place, item: i, lines, room }} />)}</ul>{here.node && <p className="ww-do"><Out id="node" href={here.node} className="ww-open">לעמוד ליד המספר בעולם</Out></p>}</div>
            : <><h2>{finding.title}</h2><p><b>{finding.value}</b>, {stateOf(finding)}. {ways.length === 1 ? "דרך אחת יוצאת" : `${ways.length} דרכים יוצאות`} מעמוד {finding.page}, לפי הקשרים שכבר קיימים.</p></>}
      {kinds.length > 0 && !choose && <p className="ww-means">{kinds.map(r => <span key={r}><b>{RELATIONS[r].name}.</b> {RELATIONS[r].means}</span>)}</p>}
      {!choose && <div className="rg-do ww-act">{now ? <><button type="button" className="rw-step" aria-label="לצעד הקודם" disabled={!step} onClick={() => open({ j: step - 1 }, true)}><Icon id="back" /></button><ol className="ww-line" aria-label={`צעד ${step + 1} מתוך ${steps.length}`}>{steps.map((s, i) => <li key={s.key + i} data-on={i <= step ? 1 : undefined} />)}</ol>{step + 1 < steps.length ? <button type="button" className="rg-main" onClick={() => open({ j: step + 1 }, true)}>הלאה</button> : <button type="button" className="rg-main" onClick={() => open({})}>סוף המסע</button>}<button type="button" className="ww-quiet" onClick={() => open({})}>לצאת</button></>
        : place ? <button type="button" className="rg-main ww-return" onClick={() => open({})}><Icon id="back" />חזרה לעמוד {finding.page}</button>
          : <><button type="button" className="rg-main" onClick={() => open({ j: 0 })}>לתת למסע להיבנות</button><button type="button" className="rw-second" onClick={() => setChoose(true)}>ממצא אחר</button></>}</div>}
      {!now && !choose && <nav className="ww-ways" aria-label="הדרכים שיוצאות מן הממצא">{ways.map(w => <button key={w.id} type="button" aria-current={w.id === at ? "page" : undefined} onClick={() => open({ at: w.id }, Boolean(at))}><Icon id={w.id} />{w.short}<small aria-label={`${w.items.length} קשרים`}>{w.items.length}</small></button>)}</nav>}
    </section>
    <Dock now="world" /></div>;
}
