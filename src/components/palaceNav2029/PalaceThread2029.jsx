// Three doors, three acts, one map (ZURIEL 337, 26.12.2026): the name in the bar opens the map of the palace, the golden thread opens a small menu of the branch one
// stands in, and the menu button opens the menu of the site, which is not touched. The small menu and the palace are files of their own and load only for a touch.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import StepArrow2029 from "../experience2029/StepArrow2029.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { prefersReducedMotion } from "../../lib/spatial/gpuCapability.js";
import { beside, carry, threadOf } from "../../lib/palaceNav2029/palaceMap.js";
import { loadInside, set, usePalaceNav } from "../../lib/palaceNav2029/usePalaceNav.js";
import RoomHelp from "../RoomHelp.jsx";
import { Down } from "./Down2029.jsx";
import "./palaceThread2029.css";
// A file that did not arrive closes its own door and leaves the page as it is; the next touch asks for it again.
const door = (load, shut) => { let Part = null, asked = null; const warm = () => (asked ||= load().then(m => { Part = m.default; }, () => { asked = null; })); function Door(props) { const [, again] = useState(0); useEffect(() => { let on = true; if (!Part) warm().then(() => { if (!on) return; if (Part) again(n => n + 1); else shut(); }); return () => { on = false; }; }, []); return Part ? <Part {...props} /> : props.waiting || null; } return [Door, () => { void warm(); }]; };
const [Branch, warmMenu] = door(() => import("./PalaceMenu2029.jsx"), () => set({ menu: false })), [Over, warmMap] = door(() => import("./PalaceOver2029.jsx"), () => set({ over: false }));
const open = () => { loadInside(); set({ over: true, menu: false }); }, said = n => (n.short && n.short !== n.title ? <><span className="kg-short">{n.short}</span><span className="kg-full">{n.title}</span></> : n.title);

/** The name of the place, in the bar of the frame: it opens the map of the palace. While the thread is in sight it says the space, and the thread says the
 *  way inside it, so a name is not said twice; when the page is scrolled it says the room itself. */
function PlaceName() {
  const { kingdom, place, store } = usePalaceNav(), here = threadOf(kingdom, place).at(-1); if (!here || here.kind === "gate") return null;
  const space = here.kind === "service" ? kingdom.gate : place.path[0], shown = store.seen ? space : here;
  const bar = document.querySelector(".sod29-header-leading"); if (!bar) return null;
  return createPortal(<button type="button" className="kg-namebar" aria-haspopup="dialog" aria-label={`אתם ב${here.title}. פתיחת מפת הארמון`} onPointerEnter={warmMap} onFocus={warmMap} onClick={open}><b key={shown.id}>{shown.kind === "space" ? shown.title : shown.short || shown.title}</b><Down /></button>, bar);
}
/** One thin golden line. Each word on it is a door to that step. The line itself, and the lit word, open the small menu of the branch one stands in. */
function Thread({ preserveReturnFor }) {
  const { kingdom, place, address, store } = usePalaceNav(), nav = useRef(null), line = useRef(null), lit = useRef(null), [shut, closing] = useState(false), links = threadOf(kingdom, place).slice(1), here = place.node, id = here?.id;
  // The space is its own sign on the line; its name stands in the bar above. The first gate of a space is called a gate.
  const space = here?.kind === "service" ? kingdom.gate : place.path[0], rest = here?.kind === "service" ? links : links.slice(1), end = rest.at(-1), over = store.menu;
  const toggle = () => { if (over) { closing(true); setTimeout(() => { closing(false); set({ menu: false }); }, prefersReducedMotion() ? 0 : 170); } else { loadInside(); set({ menu: true }); } };
  const leave = useRef(toggle); leave.current = toggle;
  useEffect(() => { const el = line.current; if (!el) return undefined; el.scrollLeft = -el.scrollWidth;
    const edge = () => { const far = el.scrollWidth - el.clientWidth, at = Math.abs(el.scrollLeft); el.toggleAttribute("data-more-start", far > 2 && at > 2); el.toggleAttribute("data-more-end", far > 2 && at < far - 2); }; edge();
    const watch = new ResizeObserver(() => { el.scrollLeft = -el.scrollWidth; edge(); }); watch.observe(el); el.addEventListener("scroll", edge, { passive: true }); return () => { watch.disconnect(); el.removeEventListener("scroll", edge); }; }, [id]);
  // Whether the thread is in sight is known before the first drawing, so the name in the bar is written once and does not change under the eye.
  useLayoutEffect(() => { const el = nav.current; if (el) set({ seen: el.getBoundingClientRect().bottom > 56 }); }, [Boolean(here)]);
  useEffect(() => { const el = nav.current; if (!el) return undefined; const eye = new IntersectionObserver(([e]) => set({ seen: e.isIntersecting }), { rootMargin: "-56px 0px 0px" }); eye.observe(el); return () => { eye.disconnect(); set({ seen: false }); }; }, [Boolean(here)]);
  useEffect(() => { set({ menu: false }); }, [address]);
  useEffect(() => { if (!over) return undefined; const out = e => { if (!nav.current?.contains(e.target)) leave.current(); }, key = e => { if (e.key !== "Escape") return; leave.current(); setTimeout(() => lit.current?.focus({ preventScroll: true }), 190); };
    window.addEventListener("pointerdown", out, true); window.addEventListener("keydown", key); return () => { window.removeEventListener("pointerdown", out, true); window.removeEventListener("keydown", key); }; }, [over]);
  if (!here || here.kind === "gate") return null;
  // The pages of a book already name the part before and the part after.
  const { back, next } = here.href.startsWith("/book/") ? {} : beside(kingdom, here), go = href => ({ to: carry(href, address), onClick: () => preserveReturnFor?.(href) });
  const side = (n, to) => n && <Link className="kg-side" {...go(n.href)} aria-label={`${to === "previous" ? "הקודם" : "הבא"}: ${n.title}`} title={n.title}><StepArrow2029 to={to} /></Link>;
  return <nav ref={nav} className="kg-thread" data-open={over || undefined} onPointerEnter={warmMenu} onFocus={warmMenu} aria-label="איפה אני בארמון" onClick={e => { if (!e.target.closest("a,button,.kg-drop")) toggle(); }}>{side(back, "previous")}
    <ol ref={line}><li className="kg-sign"><Link {...go(space.href)} aria-label={space.title} title={space.title}><NavigationIcon2029 name={space.icon || "home"} size={15} /></Link></li>
      {rest.slice(0, -1).map(n => <li key={`${n.kind}:${n.id}`}><Link {...go(n.href)}>{said(n)}</Link></li>)}
      <li><button ref={lit} type="button" aria-current="location" aria-expanded={over} aria-controls="kg-drop" aria-label={`${end?.title || space.title}, אתם כאן. החדרים שליד`} onClick={toggle}>{end ? said(end) : "השער"}<Down /></button></li></ol>
    {side(next, "next")}{over && <Branch key={id} {...{ kingdom, place, go, shut }} close={toggle} />}</nav>;
}
/** What the frame holds: the name in the bar, the thread, and the "?" beside the name of the room, in the seat the page gives it (RoomTitle). */
export default function PalaceThread2029({ preserveReturnFor, seat, ...help }) {
  const { store } = usePalaceNav(), [, settle] = useState(false);
  // The first drawing: the readers of the shared state listen only after it, so what the thread has just measured is read once more here, before the eye sees it.
  useLayoutEffect(() => settle(true), []);
  useEffect(() => () => set({ over: false, menu: false }), []);
  return <><PlaceName /><Thread preserveReturnFor={preserveReturnFor} />{seat?.dataset.roomHelp && createPortal(<RoomHelp room={seat.dataset.roomHelp} {...help} />, seat)}{store.over && <Over waiting={<p className="kg-wait" role="status">הארמון נפתח…</p>} />}</>;
}
