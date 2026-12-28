import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./footer2029.css";
import { useAuth } from "../../lib/AuthContext.jsx";
import { closedAreaFlag } from "../../lib/closedAreas2029.js";
import { useLockRefreshOnReturn } from "../../lib/lockRefresh2029.js";
import { useLiveLocks } from "../../lib/featureState.js";
import { trackWhatsappJoin } from "../../lib/tracking.js";
import { PUBLIC_READING_RELEASE, publicReadingLinkState2029, publicReadingPath } from "../../lib/publicReadingRelease2029.js";
import { BRAND_LOCKUP_NAV_2029 } from "../../lib/brandAssets2029.js";
import { NewsletterSignup2029 } from "../StayUpdatedCTA.jsx";
import NavigationIcon from "./NavigationIcon2029.jsx";
import { hues } from "./RoyalMotion2029.jsx";
import {
  SITE_LINK_GROUPS, siteLinkById, siteLinksForFooterGroup,
} from "../../../supabase/functions/_shared/siteLinkRegistry.js";

// Smart Footer for the 2029 shell: the end of the page, never fixed, never a second bottom navigation.
// Every link comes from the one SITE_LINK_REGISTRY_V1 and its presentation state from the same router the
// pages use (`publicReadingPath`): a route that is closed is shown as "בבנייה", never as an active link.

const NAV_GROUPS = ["discover", "research", "personal", "info"];

// The royal footer (ZURIEL 28.12.2026): one group at a time, "כלים" first. The registry stays as it is (Raziel reads it too); only what the
// footer itself says differently is written here: two shorter names, which entries stand before "לכל …", and the menu's own icon and hue.
const TAB_LABELS = { research: "כלים" };
const FOOTER_LABELS = { gematria: "מחשבון גימטריה" };
const LEAD = { research: ["gematria", "number", "heichal", "els"], discover: ["posts", "dimension-five", "or-geula", "community-chat"] };
const MORE_LABELS = { research: "לכל הכלים", discover: "לכל שערי הגילוי" };
const QUICK_LINKS = [["privacy", "פרטיות"], ["contact", "צור קשר"], ["map", "מפת האתר"]];
const MARKS = {
  posts: ["posts", "posts"], "dimension-five": ["layers", "els"], "or-geula": ["spark", "home"], "community-chat": ["conversation", "community"],
  electricity: ["action", "calculator"], archive: ["journal", "books"], findings: ["discovery", "world"],
  heichal: ["heichal", "heichal"], world: ["world", "world"], gematria: ["calculator", "calculator"], number: ["number", "number"],
  els: ["els", "els"], "beit-midrash": ["study", "study"], "research-tools": ["tools", "study"], codes: ["books", "books"],
  profile: ["personal", "home"], "my-research": ["save", "world"], notifications: ["signal", "community"],
  start: ["door", "home"], community: ["community", "community"], contact: ["mail", "posts"], privacy: ["privacy", "books"], map: ["map", "world"],
};
// Line marks for the four outside addresses, drawn here once: one weight, the text colour, no provider artwork.
const SOCIAL_MARKS = {
  whatsapp: <><path d="M4 20l1.3-3.9A8.5 8.5 0 1 1 8.3 19Z"/><path d="M9 8.500c0 3.7 2.8 6.5 6.5 6.500l.6-1.9-2-1-1 .9a5 5 0 0 1-2.1-2.100l.9-1-1-2Z"/></>,
  instagram: <><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.7"/><path d="M16.5 7.500h.01"/></>,
  facebook: <path d="M10.5 21v-7.500H8V10h2.500V8a4 4 0 0 1 4-4H17v3.400h-1.800c-.8 0-1.2.4-1.2 1.200V10h2.900l-.5 3.500H14V21"/>,
  tiktok: <path d="M13 4v11.200a3.6 3.6 0 1 1-3.6-3.600M13 4c.3 2.9 2.1 4.7 5 5"/>,
};
function SocialMark({ item }) {
  return SOCIAL_MARKS[item.id]
    ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{SOCIAL_MARKS[item.id]}</svg>
    : <span aria-hidden="true">{item.glyph}</span>;
}
// Jerusalem behind the name: the wall, David's citadel, domes and cypresses in one thin line. Decoration only.
function JerusalemLine() {
  return <svg className="f29-city" viewBox="0 0 300 96" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d="M0 95V72h6v-6h7v6h7v-6h7v6h7v-6h7v6h5V30h-4v-8h6v5h5v-5h6v5h5v-5h6v8h-4v42h5v-6h7v6h7v-6h7v6h6V56h26v16"/>
    <path d="M52 40h20M59 50v7h6v-7a3 3 0 0 0-6 0ZM62 22v-9m0 0 6 2-6 2"/>
    <path d="M112 56a13 13 0 0 1 26 0M125 43v-6M138 72V62h22v10M160 72V48h34v24M160 48a17 17 0 0 1 34 0M177 31v-8M168 58v7M177 58v7M186 58v7"/>
    <path d="M194 72h7v-6h7v6h7v-6h7v6h5V52h30v20h6v-6h7v6h7v-6h7v6h7v-6h7v6M227 52v-5h5v3h5v-3h6v3h5v-3h5v5"/>
    <path d="M234 95V76a8 8 0 0 1 16 0v19M242 68v27M206 60c-5-6-4-17 0-24 4 7 5 18 0 24Zm0 0v6M150 60c-4-5-3-13 0-19 3 6 4 14 0 19Zm0 0v2M278 64c-4-5-3-14 0-20 3 6 4 15 0 20Zm0 0v2"/>
    <path d="M0 95h300M10 82h14M34 88h12M84 82h14M118 86h16M150 81h14M186 87h16M212 80h10M262 84h16"/>
  </svg>;
}

// Which group is open, and whether its full list is shown, belong to the visit of the page: coming back finds the footer as it was left, a
// change of search or fragment on the same page keeps it, and every new page opens on the tools.
const FRESH = Object.freeze({ tab: "research", open: Object.freeze({}) });
const visits = new Map();
let latest = null;
function useFooterDoors() {
  const { key, pathname } = useLocation();
  const [, redraw] = useState(0);
  const view = visits.get(key) || (latest?.pathname === pathname ? latest.view : FRESH);
  useEffect(() => {
    visits.set(key, view); latest = { pathname, view };
    if (visits.size > 80) visits.delete(visits.keys().next().value);
  }, [key, pathname, view]);
  return [view, (next) => { visits.set(key, next); latest = { pathname, view: next }; redraw((n) => n + 1); }];
}

function FooterDoors({ options }) {
  const [view, setView] = useFooterDoors();
  const root = useRef(null);
  const held = useRef(null);
  // The control the reader pressed stays under the finger: a list that opens or closes moves only what is below it.
  const change = (control, next) => {
    const panels = root.current?.querySelector(".f29-panels");
    held.current = control ? { control, top: control.getBoundingClientRect().top } : null;
    if (panels) panels.style.minHeight = "";
    setView(next);
  };
  useLayoutEffect(() => {
    const was = held.current; held.current = null;
    if (!was?.control.isConnected) return;
    const moved = () => was.control.getBoundingClientRect().top - was.top;
    const follow = () => { if (Math.abs(moved()) > 1) window.scrollBy({ top: moved(), behavior: "instant" }); };
    follow();
    // The page became shorter than the place it is read from: keep just enough height, or the browser moves the reader up and the tabs jump.
    const panels = root.current?.querySelector(".f29-panels"), missing = moved();
    if (panels && missing > 1) { panels.style.minHeight = `${Math.ceil(panels.offsetHeight + missing)}px`; follow(); }
  });
  const choose = (group, control) => { if (group !== view.tab) change(control, { ...view, tab: group }); };
  const onKeyDown = (event) => {
    const at = NAV_GROUPS.indexOf(view.tab), last = NAV_GROUPS.length - 1;
    const next = { Home: 0, End: last, ArrowLeft: at === last ? 0 : at + 1, ArrowRight: at === 0 ? last : at - 1 }[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    const control = event.currentTarget.querySelectorAll('[role="tab"]')[next];
    choose(NAV_GROUPS[next], control); control?.focus({ preventScroll: true });
  };
  return (
    <nav className="f29-nav" aria-label="ניווט תחתון" ref={root}>
      <div className="f29-tabs" role="tablist" aria-label="קבוצות הקישורים" onKeyDown={onKeyDown} style={{ "--f29-at": NAV_GROUPS.indexOf(view.tab) }}>
        {NAV_GROUPS.map((group) => (
          <button key={group} type="button" role="tab" data-action-id="footer.group" id={`f29-t-${group}`} aria-selected={view.tab === group} aria-controls={`f29-p-${group}`}
            tabIndex={view.tab === group ? 0 : -1} onClick={(event) => choose(group, event.currentTarget)}>{TAB_LABELS[group] || SITE_LINK_GROUPS[group]}</button>
        ))}
        <i className="f29-gem" aria-hidden="true" />
      </div>
      <div className="f29-panels">
        {NAV_GROUPS.map((group) => {
          const all = siteLinksForFooterGroup(group).map((item) => FOOTER_LABELS[item.id] ? { ...item, label: FOOTER_LABELS[item.id] } : item);
          const lead = LEAD[group] ? LEAD[group].map((id) => all.find((item) => item.id === id)).filter(Boolean) : all;
          const rest = all.filter((item) => !lead.includes(item));
          const open = view.open[group] === true;
          const row = (item) => <FooterLink key={item.id} item={item} state={footerLinkState(item, options)} />;
          return (
            <div key={group} id={`f29-p-${group}`} className="f29-panel" role="tabpanel" aria-labelledby={`f29-t-${group}`} hidden={view.tab !== group}>
              <ul>{lead.map(row)}</ul>
              {rest.length ? <>
                <ul id={`f29-m-${group}`} hidden={!open}>{rest.map(row)}</ul>
                <button type="button" data-action-id="footer.more" aria-expanded={open} aria-controls={`f29-m-${group}`}
                  onClick={(event) => change(event.currentTarget, { ...view, open: { ...view.open, [group]: !open } })}>{open ? "הצג פחות" : MORE_LABELS[group]}</button>
              </> : null}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

// The "מימד חמש" row (ZURIEL 29.11.2026, 337), first in the footer, as in the old footer (where it showed on every page but the Home). Its code and its read
// load only when the reader comes within a screen and a half of the footer; until then its place is kept, so nothing moves.
// Not on the Home (as in the old footer), the Heichal or the Bible code (ZURIEL 29.11.2026): those are research areas, not reading.
export function footerDimensionFiveRoute(pathname) {
  let path = String(pathname || "/");
  try { path = decodeURIComponent(path); } catch { /* keep the address as it is */ }
  path = path.replace(/\/+$/, "") || "/";
  if (path === "/" || path === "/2029") return false;
  return !/^\/(?:2029\/)?(?:code|els|heichal|היכל|findings)(?:\/|$)/.test(path);
}
const DimensionFiveRow2029 = React.lazy(() => import("./DimensionFiveRow2029.jsx"));
function DimensionFiveSlot2029() {
  const ref = useRef(null);
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (near || !ref.current) return undefined;
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { setNear(true); observer.disconnect(); } }, { rootMargin: "150% 0px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [near]);
  const held = <div ref={ref} className="f29-d5-slot" data-dimension-five-slot="pending" aria-hidden="true" />;
  return near ? <React.Suspense fallback={held}><DimensionFiveRow2029 /></React.Suspense> : held;
}

// States in which a link is a real, working destination for the viewer.
const ACTIVE_STATES = new Set(["public", "continuation", "account", "service-closed", "post-lookup"]);

export function footerLinkState(item, { isAdmin = false, hallAdmitted = false, areaClosed = null } = {}) {
  if (item.id === "heichal") return hallAdmitted ? "active" : "closed"; // the live switch, not the static address
  if (item.external) return "active";
  if (areaClosed?.(item.href)) return isAdmin ? "admin" : "closed"; // the same live switch the menu and the page itself follow
  const state = publicReadingLinkState2029(item.href, { isAdmin });
  if (state === "admin-view") return isAdmin ? "admin" : "closed";
  return ACTIVE_STATES.has(state) ? "active" : "closed";
}


export function footerRouteFamily(pathname) {
  const path = String(pathname || "/");
  if (path === "/" || path === "/2029") return "home";
  if (/^\/(?:2029\/)?posts?(?:\/|$)/.test(path) || /^\/(?:category|tag)\//.test(path)) return "post";
  if (/^\/(?:2029\/)?number(?:\/|$)/.test(path)) return "number";
  if (/^\/world(?:\/|$)/.test(path)) return "world";
  if (/^\/(?:2029\/)?(?:gematria|calculator)(?:\/|$)/.test(path) || path.startsWith("/community/calculator")) return "gematria";
  if (/^\/community(?:\/|$)/.test(path)) return "community";
  if (/^\/(?:books?|codes?)(?:\/|$)/.test(path)) return "library";
  // A historical single-segment Post slug is what the router calls "post-lookup"; /privacy, /map, /contact ... are not.
  return publicReadingPath(path) === "post-lookup" ? "post" : "default";
}


const OPEN_UNDER_CONSTRUCTION = new Set(["world", "els"]);

// The whole row opens the address: the link's own area covers the row, and the icon and the arrow are signs beside it.
function RowMark({ id }) {
  const [name, hue] = MARKS[id] || ["door", "home"];
  return <i className="f29-mark" style={{ "--f29-hue": hues[hue] }} aria-hidden="true"><NavigationIcon name={name} size={23} /></i>;
}
const RowArrow = () => <svg className="f29-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg>;

function FooterLink({ item, state }) {
  const mark = <RowMark id={item.id} />;
  if (state === "closed") {
    return <li className="f29-closed"><span>{item.label}</span><small>בבנייה</small>{mark}</li>;
  }
  const badge = state === "admin" ? <small className="f29-admin">למנהל</small> : null;
  if (item.external) {
    return <li><a className="f29-link" href={item.href} target="_blank" rel="noopener noreferrer"
      onClick={item.tracking === "whatsapp-join" ? () => trackWhatsappJoin("footer") : undefined}>
      {item.label}<span className="f29-sr"> (נפתח בלשונית חדשה)</span></a>{mark}<RowArrow /></li>;
  }
  // Preview can mark unfinished links; the public release already resolves the read state above.
  const building = !PUBLIC_READING_RELEASE && OPEN_UNDER_CONSTRUCTION.has(item.id) ? <small className="f29-admin">בבנייה</small> : null;
  return <li><Link className="f29-link" to={item.href}>{item.label}</Link>{badge}{building}{mark}<RowArrow /></li>;
}

// Joining the community group is a real entry point of the system (carried over from the Legacy footer), not a
// "tracking" feature; the join counter stays an internal measurement and never drives the label.
function WhatsappJoin({ item }) {
  return <a className="f29-join" href={item.href} target="_blank" rel="noopener noreferrer"
    onClick={() => trackWhatsappJoin("footer")}>
    <SocialMark item={item} /> עדכונים בוואטסאפ<span className="f29-sr"> — הצטרפות לקבוצה (נפתח בלשונית חדשה)</span>
  </a>;
}

export default function Footer2029({ hallAdmitted = false } = {}) {
  const { pathname } = useLocation();
  const { isAdmin } = useAuth();
  useLockRefreshOnReturn();
  const locks = useLiveLocks();
  const options = { isAdmin: isAdmin === true, hallAdmitted, areaClosed: (href) => closedAreaFlag(href, locks) !== null };
  const isHome = pathname === "/" || pathname === "/2029";
  // ZURIEL 2.12.2026: the mailing-list and WhatsApp-group sign-up strip is hidden inside the personal area. A member's own channels are set
  // there (the channel row, explicit consent, cancel); a strip of sign-up buttons looked like that setting and is not.
  const inPersonalArea = /^\/2029\/me(?:\/|$)/.test(pathname);
  const social = siteLinksForFooterGroup("social");
  const whatsapp = siteLinkById("whatsapp");

  return (
    <footer className="f29" aria-label="תחתית האתר" data-footer-2029="smart">
      <div className="f29-wrap">
        {footerDimensionFiveRoute(pathname) ? <DimensionFiveSlot2029 key={pathname} /> : null}
        <section className="f29-brand" aria-label="סוד 1820">
          <JerusalemLine />
          <p className="f29-name">
            <img src={BRAND_LOCKUP_NAV_2029.src} width="74" height="74" alt="" loading="lazy" decoding="async" draggable="false" />
            <strong>סוד 1820</strong>
          </p>
          <p className="f29-line">כי לה׳ המלוכה - אתר רמזי הגאולה הגדול בעולם</p>
        </section>

        {/* The "להמשיך מכאן" suggestion row left the footer (ZURIEL 19.11.2026) and does not come back. */}
        <FooterDoors options={options} />

        <div className="f29-rule" aria-hidden="true" />
        {inPersonalArea ? null : (
        <section className="f29-updates" aria-label="עדכונים">
          {/* Compact strip (ZURIEL 5.11.2026): email updates + joining the WhatsApp group, one line, no card.
              On Home the page already carries its own updates section, so only the WhatsApp entry is shown there. */}
          {!isHome ? (
            <NewsletterSignup2029 variant="compact" submitLabel="עדכונים במייל">
              {whatsapp ? <WhatsappJoin item={whatsapp} /> : null}
            </NewsletterSignup2029>
          ) : (
            <div className="sod29-action-row">
              <strong className="sod29-updates-title">עדכונים</strong>
              {whatsapp ? <WhatsappJoin item={whatsapp} /> : null}
            </div>
          )}
        </section>
        )}

        <ul className="f29-social" aria-label="רשתות חברתיות וקהילה">
          {social.filter((item) => !(inPersonalArea && item.tracking === "whatsapp-join")).map((item) => (
            <li key={item.id}>
              <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label={`${item.label} (נפתח בלשונית חדשה)`} title={item.label}
                onClick={item.tracking === "whatsapp-join" ? () => trackWhatsappJoin("footer") : undefined}>
                <SocialMark item={item} />
              </a>
            </li>
          ))}
        </ul>

        <ul className="f29-quick" aria-label="קישורי שירות">
          {QUICK_LINKS.map(([id, label]) => {
            const item = siteLinkById(id);
            return <li key={id}>{footerLinkState(item, options) === "active" ? <Link to={item.href}>{label}</Link> : <span>{label}</span>}</li>;
          })}
        </ul>

        <div className="f29-meta">
          <span>© {new Date().getFullYear()} סוד 1820 כי לה׳ המלוכה · כל הזכויות שמורות</span>
        </div>
      </div>
    </footer>
  );
}
