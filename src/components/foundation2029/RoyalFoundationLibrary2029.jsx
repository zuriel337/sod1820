// ROYAL FOUNDATION · the live library (ZURIEL 337, 23.12.2026; package 16). OWNER PREVIEW ONLY.
// It draws the registry (royalFoundationRegistry2029.js) with the REAL components of the site, on the real frame and the real themes. It owns no part:
// a specimen that looks wrong here is wrong in its owner. No product entry, route or chunk imports this file (test/royal-foundation-registry-337.test.mjs).
import React, { useCallback, useEffect, useRef, useState } from "react";
import Sod2029Shell, { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import NavigationIcon2029, { ICON_CATALOG } from "../experience2029/NavigationIcon2029.jsx";
import RoyalTile2029 from "../experience2029/RoyalTile2029.jsx";
import RoyalRow2029 from "../experience2029/RoyalRow2029.jsx";
import RoyalSheet2029 from "../experience2029/RoyalSheet2029.jsx";
import Timeline2029 from "../experience2029/Timeline2029.jsx";
import FeatureClosedNotice2029 from "../experience2029/FeatureClosedNotice2029.jsx";
import DiscoveryGateMark2029 from "../experience2029/DiscoveryGateMark2029.jsx";
import ElsRotatingMatrixCard2029 from "../experience2029/ElsRotatingMatrixCard2029.jsx";
import { RazielSeal } from "../experience2029/RoyalMotion2029.jsx";
import { GemEquation2029, GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { MethodSymbol } from "../gematria2029/RoyalMethods2029.jsx";
import NumberSky from "../number2029/RoyalHeroArt2029.jsx";
import ResearchOrbit2029 from "../research/ResearchOrbit2029.jsx";
import CanonicalProgress from "../CanonicalProgress.jsx";
import WaitingLine from "../WaitingLine.jsx";
import ShareActions from "../ShareActions.jsx";
import { use2029Palette } from "../../lib/palette2029.js";
import { setThemePreset, useThemePreset } from "../../lib/themePreset2029.js";
import { setExperienceMode, useExperienceMode } from "../../lib/experiencePreset2029.js";
import { MOTION } from "../../lib/designTokens.js";
import { buildPublicTimeline } from "../../lib/research/timeline2029.js";
import { ACTIONS, COLOR_ROLES, FOUNDATION_PARTS, ROOMS, STATES, WORLD_SYSTEMS } from "../experience2029/royalFoundationRegistry2029.js";
import { setNightProposal, useNightProposal } from "./nightProposal2029.js";
import SpatialMethodStage2029 from "../gematria2029/SpatialMethodStage2029.jsx";
import { gematriaTraceToFinding } from "../../lib/research/gematriaTrace.js";
import ENGINE_STEPS from "../../../docs/reviews/royal-foundation-library-337-20261223/engine-steps.json";
import RoyalBehaviours2029 from "./RoyalBehaviours2029.jsx";
import RoyalCensus2029 from "./RoyalCensus2029.jsx";
import RoyalNight2029 from "./RoyalNight2029.jsx";
import RoyalLanguage2029 from "./RoyalLanguage2029.jsx";
import RoyalRemnants2029 from "./RoyalRemnants2029.jsx";
import RoyalStoryRoom2029 from "./RoyalStoryRoom2029.jsx";
import { royalScenes2029 } from "../../lib/royalArtKit2029.js";
import "../experience2029/royal2029.css";
import "../experience2029/personalArea2029.css";
import "./royalFoundationLibrary2029.css";
import "./royalCensus2029.css";

for (const [name, value] of Object.entries(royalScenes2029())) document.documentElement.style.setProperty(name, value); // the scenes of the palace by name

const PART = Object.fromEntries(FOUNDATION_PARTS.map(item => [item.id, item]));
const ART = import.meta.glob("../../../docs/reviews/royal-foundation-library-337-20261223/art/*.webp", { eager: true, query: "?url", import: "default" });
const art = name => ART[`../../../docs/reviews/royal-foundation-library-337-20261223/art/${name}.webp`] || null;

const SECTIONS = [
  ["behaviours", "התנהגויות"], ["story", "חלון הסטורי"], ["remnants", "שרידי העיצוב הישן"], ["language", "שפה אחת, חמישה חדרים"], ["night", "לילה בספיר"], ["census", "מפקד הרכיבים"],
  ["colors", "צבעים"], ["symbols", "סמלים"], ["gems", "ביטוי ומספר"], ["actions", "פעולות"], ["parts", "רכיבים"],
  ["materials", "חומרים"], ["windows", "חלוניות"], ["moves", "מעברים"], ["rooms", "החדרים"], ["world", "מערכות העולם"],
];
const THEMES = [["dark", "לילה"], ["light", "יום"], ["parchment", "קלף"]];
const MODES = [["royal", "מלכות"], ["observatory", "מצפה"]];

const goTo = id => {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(`rfl-${id}`)?.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "start" });
};

// The colour a person really sees: read from the page after the frame resolved it, not from a table.
const paint = value => {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.fillStyle = value; g.fillRect(0, 0, 1, 1);
  return [...g.getImageData(0, 0, 1, 1).data];
};
const light = rgb => rgb.slice(0, 3).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const hex = rgb => `#${rgb.slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("")}`;

function Section({ id, title, lead, children }) {
  return <section className="rfl-section" id={`rfl-${id}`} aria-labelledby={`rfl-${id}-t`} data-library-section={id}>
    <header><h2 id={`rfl-${id}-t`}>{title}</h2>{lead ? <p>{lead}</p> : null}</header>
    {children}
  </section>;
}

function Owner({ part, named = false }) {
  return <details className="rfl-owner"><summary>{named ? `איך משתמשים: ${part.name}` : "איך משתמשים"}</summary>
    <p>{part.extend}</p>
    <code dir="ltr">{part.owner || "אין עדיין רכיב"}</code>
    {part.on && part.on !== "main" ? <p>עדיין בענף <code dir="ltr">{part.on}</code></p> : null}
  </details>;
}

function Piece({ id, wide = false, children }) {
  const part = PART[id];
  return <article className={`rfl-piece${wide ? " is-wide" : ""}`} data-part={id}>
    <div className="rfl-stage">{children}</div>
    <div className="rfl-words">
      <h3>{part.name}{part.kind === "room" ? <small>צורה של חדר</small> : null}</h3>
      <p>{part.use}</p>
      <Owner part={part} />
    </div>
  </article>;
}

// ─── the bar: theme, display mode, room light ───────────────────────────────────────────────────────────────────────────────────────────────
function useRoomLight(room) {
  useEffect(() => {
    const root = document.querySelector(".sod29-root");
    if (!root || !room) return undefined;
    const names = ["data-room", "data-illumination"], before = names.map(name => root.getAttribute(name));
    root.setAttribute("data-room", room.id); root.setAttribute("data-illumination", String(room.light));
    return () => names.forEach((name, i) => before[i] == null ? root.removeAttribute(name) : root.setAttribute(name, before[i]));
  }, [room]);
}

function Bar({ room, setRoom, proposal }) {
  const theme = useThemePreset(), mode = useExperienceMode();
  return <div className="rfl-bar" role="group" aria-label="איך רואים את הספרייה">
    <div role="group" aria-label="ערכת צבע">{THEMES.map(([id, name]) =>
      <button key={id} type="button" aria-pressed={theme === id} onClick={() => setThemePreset(id)}>{name}</button>)}</div>
    <div role="group" aria-label="מצב תצוגה">{MODES.map(([id, name]) =>
      <button key={id} type="button" aria-pressed={mode === id} onClick={() => setExperienceMode(id)}>{name}</button>)}</div>
    {theme === "dark" ? <div role="group" aria-label="חומר הרכיבים בלילה">{[[false, "חומר היום"], [true, "חומר מוצע"]].map(([value, name]) =>
      <button key={name} type="button" aria-pressed={proposal === value} onClick={() => setNightProposal(value)}>{name}</button>)}</div> : null}
    <label>אור של חדר
      <select value={room?.id || ""} onChange={event => setRoom(ROOMS.find(item => item.id === event.target.value) || null)}>
        <option value="">ברירת מחדל</option>
        {ROOMS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
  </div>;
}

// ─── 1 · colours: a stained-glass window, one pane for every role ───────────────────────────────────────────────────────────────────────────
function Colors({ room, proposal }) {
  const palette = use2029Palette(), theme = useThemePreset(), mode = useExperienceMode();
  const [picked, setPicked] = useState("brandGold"), [seen, setSeen] = useState({});
  useEffect(() => {
    // After the frame applied the new theme and room, measure what is really on the screen.
    const timer = setTimeout(() => {
      const root = document.querySelector(".rfl"); if (!root) return;
      const style = getComputedStyle(root), probe = document.createElement("i"); root.append(probe);
      const read = value => { probe.style.color = ""; probe.style.color = value; return paint(getComputedStyle(probe).color); };
      const ground = read("var(--bg,var(--s29-page))");
      setSeen(Object.fromEntries(COLOR_ROLES.map(role => {
        const wired = Boolean(style.getPropertyValue(role.token).trim());
        const rgb = read(wired ? `var(${role.token})` : palette[role.key]);
        return [role.key, { wired, value: hex(rgb), ratio: contrast(rgb, ground) }];
      })));
      probe.remove();
    }, 260);
    return () => clearTimeout(timer);
  }, [palette, theme, mode, room, proposal]);
  const role = COLOR_ROLES.find(item => item.key === picked), now = seen[picked];
  return <Section id="colors" title="צבעים" lead="צבע הוא תפקיד, לא קישוט. לחדר מותר לבחור אור, ולתפקיד נשארת אותה משמעות.">
    <div className="rfl-window" role="group" aria-label="תפקידי הצבע" data-part="color">
      {COLOR_ROLES.map(item => <button key={item.key} type="button" aria-pressed={picked === item.key} onClick={() => setPicked(item.key)}
        style={{ "--pane": `var(${item.token},${palette[item.key]})` }}><i aria-hidden="true" /><span>{item.name}</span></button>)}
    </div>
    <div className="rfl-reading" aria-live="polite">
      <strong>{role.name}</strong><span>{role.use}</span>
      {now ? <span><code dir="ltr">{now.value}</code></span> : null}
      {now && role.text ? <span data-contrast={now.ratio.toFixed(2)}>קריאות {now.ratio.toFixed(1)} מתוך 4.5 הנדרש</span> : null}
      {now && !now.wired ? <span className="rfl-gap">קיים בפלטה, עדיין לא מחובר למסגרת</span> : null}
    </div>
    <p className="rfl-measure">{Object.values(seen).length ? `${COLOR_ROLES.filter(item => item.text && seen[item.key]?.ratio >= 4.5).length} מתוך ${COLOR_ROLES.filter(item => item.text).length} צבעי הטקסט קריאים במסך הזה, לפי מדידה` : "מודד את הצבעים…"}</p>
  </Section>;
}

// ─── 2 · symbols ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const GROUPS = [...new Set(ICON_CATALOG.map(icon => icon.group))];
function Symbols() {
  const [group, setGroup] = useState(GROUPS[0]), [picked, setPicked] = useState(null);
  const shown = ICON_CATALOG.filter(icon => icon.group === group);
  const icon = shown.find(item => item.name === picked) || shown[0];
  return <Section id="symbols" title="סמלים" lead={`${ICON_CATALOG.length} סמלים, וכל אחד אומר דבר אחד בכל האתר.`}>
    <div className="rfl-tabs" role="group" aria-label="קבוצות סמלים">{GROUPS.map(name =>
      <button key={name} type="button" aria-pressed={group === name} onClick={() => { setGroup(name); setPicked(null); }}>{name}</button>)}</div>
    <div className="rfl-symbols" data-part="symbols">{shown.map(item =>
      <button key={item.name} type="button" aria-pressed={icon.name === item.name} onClick={() => setPicked(item.name)}>
        <NavigationIcon2029 name={item.name} size={34} /><span>{item.label}</span></button>)}</div>
    <div className="rfl-reading" aria-live="polite"><strong>{icon.label}</strong><span>{icon.description}</span><code dir="ltr">{icon.name}</code></div>
  </Section>;
}

// ─── 3 · gems: number, expression and the method families ──────────────────────────────────────────────────────────────────────────────────
const METHODS = ["רגיל", "סידורי", "אתבש", "אלבם", "גדול", "מילוי", "ריבוע", "משולש", "מסתתר"];
function Gems() {
  return <Section id="gems" title="ביטוי ומספר" lead="בכל מקום שיש גימטריה, הביטוי והמספר הם שני פקדים נפרדים, ושניהם פותחים את אותה חלונית.">
    <div className="rfl-equation" data-part="gem"><GemEquation2029 phrase="משיח" value={358} method="רגיל" /></div>
    <p className="rfl-inline">ככה זה נראה בתוך משפט: <GemExpression2029 phrase="נחש" value={358} method="רגיל">נחש</GemExpression2029> שווה <GemValue2029 value={358} phrase="נחש" method="רגיל">358</GemValue2029>, כמו משיח.</p>
    <ul className="rfl-methods" data-part="method-symbol" aria-label="סמלי השיטות">{METHODS.map(name =>
      <li key={name} data-rf-method={name} className="rf-pair"><i aria-hidden="true"><MethodSymbol methodKey={name} /></i><span>{name}</span></li>)}</ul>
    <div className="rfl-words"><h3>{PART["method-symbol"].name}</h3><p>הגוון נקבע לפי משפחת השיטה, לא לפי החדר. ערכים מחשב רק מנוע הגימטריה.</p><Owner part={PART.gem} named /><Owner part={PART["method-symbol"]} named /></div>
  </Section>;
}

// ─── 4 · actions and their states ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const LOOK = {
  ready: {}, pressed: { "aria-pressed": true }, busy: { "aria-busy": true }, success: { "data-state": "success" }, error: { "data-state": "error" },
  locked: { disabled: true }, building: { disabled: true }, members: {}, empty: { disabled: true },
};
const SAY = { ready: "שמירה", pressed: "נשמר אצלך", busy: "שומר… 2 שנ׳", success: "נשמר", error: "לא נשמר. לנסות שוב", locked: "השמירה סגורה", building: "ייפתח בקרוב", members: "כניסה כדי לשמור", empty: "אין מה לשמור" };
function Actions() {
  const [state, setState] = useState("ready"), now = STATES.find(item => item.id === state);
  return <Section id="actions" title="פעולות" lead="לכל פעולה שם אחד, סמל אחד ומשמעות אחת. איפה היא יושבת ואיך היא נראית, כל חדר מחליט.">
    <ul className="rfl-actions">{ACTIONS.map(action => <li key={action.id} data-action-id={action.id}>
      <NavigationIcon2029 name={action.icon} size={26} /><div><strong>{action.name}</strong><p>{action.meaning}</p></div></li>)}</ul>
    <h3 className="rfl-sub">המצבים של פעולה</h3>
    <div className="rfl-tabs" role="group" aria-label="מצבי הפעולה">{STATES.map(item =>
      <button key={item.id} type="button" aria-pressed={state === item.id} onClick={() => setState(item.id)}>{item.name}</button>)}</div>
    <div className="rfl-state" data-library-state={state} aria-live="polite">
      <button type="button" className="r29-btn is-primary" {...LOOK[state]}><span className="r29-btn-icon"><NavigationIcon2029 name={state === "members" ? "personal" : "save"} size={20} /></span>{SAY[state]}</button>
      <p>{now.rule}</p>
    </div>
  </Section>;
}

// ─── 5 · parts ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const TIMES = buildPublicTimeline([
  { id: "a", label: "הביטוי נרשם לראשונה", date: "2019-03-21", temporalRole: "first_seen" },
  { id: "b", label: "פוסט על אותו מספר", date: "2024-10-03", temporalRole: "published" },
  { id: "c", label: "מקור בלי תאריך", date: null },
], { currentId: "b" });
function Parts() {
  const [on, setOn] = useState(true), [kind, setKind] = useState("post"), [note, setNote] = useState("");
  return <Section id="parts" title="רכיבים" lead="אלה הרכיבים החיים של האתר. כולם לחיצים.">
    <div className="rfl-pieces">
      <Piece id="button"><div className="rfl-line"><button type="button" className="r29-btn is-primary">פתיחה</button><button type="button" className="r29-btn is-gold">גילוי</button><button type="button" className="r29-btn is-quiet">אחר כך</button></div></Piece>
      <Piece id="chip"><div className="rfl-line">{[["post", "posts", "פוסטים"], ["channel", "signal", "ערוצים"], ["group", "community", "קהילה"]].map(([id, icon, name]) =>
        <button key={id} type="button" className="r29-chip" data-r29-kind={id} aria-pressed={kind === id} onClick={() => setKind(id)}><span className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={icon} /></span>{name}</button>)}</div></Piece>
      <Piece id="badge"><div className="rfl-line"><span className="r29-badge is-new">חדש</span><span className="r29-badge is-updated">עודכן</span><span className="r29-badge is-pinned">נעוץ</span><span className="r29-badge">סדרה</span></div></Piece>
      <Piece id="medal"><div className="rfl-line">{["world", "books", "community"].map(name => <span key={name} className="r29-medal" style={{ "--r29-medal": "58px" }} aria-hidden="true"><NavigationIcon2029 name={name} /></span>)}</div></Piece>
      <Piece id="coin"><div className="rfl-line"><span className="r29-coin"><b>358</b></span><span className="r29-coin"><b>1820</b></span></div></Piece>
      <Piece id="field"><div className="rfl-form"><div className="r29-field"><label htmlFor="rfl-note">הערה</label><input id="rfl-note" className="r29-input" value={note} onChange={event => setNote(event.target.value)} placeholder="כותבים כאן" /></div>
        <button type="button" role="checkbox" aria-checked={on} className="r29-check" onClick={() => setOn(v => !v)}><span className="r29-check-box" aria-hidden="true">{on ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5L20 7" /></svg> : null}</span>להודיע לי כשיש חדש</button></div></Piece>
      <Piece id="row" wide><div className="rfl-rows"><RoyalRow2029 icon="journey" title="המסעות שלי" hint="המשך מהתחנה האחרונה" onPress={() => {}} /><RoyalRow2029 icon="books" title="הספרים שלי" hint="הדף האחרון שנפתח" state="building" reason="עוד לא נפתח" /></div></Piece>
      <Piece id="tile"><div className="rfl-tile"><RoyalTile2029 variant="wide" icon="search" title="חיפוש בפסוקים" hint="בכל התנ״ך" action="כניסה" onClick={() => {}} testId="library" /></div></Piece>
      <Piece id="share"><ShareActions type="page" url="https://www.sod1820.co.il/" title="סוד 1820" variant="icon" force /></Piece>
      <Piece id="closed"><FeatureClosedNotice2029 compact state={{ blocked: true, message: "" }} title="מעבדה לדוגמה" /></Piece>
      <Piece id="timeline" wide><Timeline2029 rows={TIMES} surface="number" /></Piece>
      <Piece id="progress" wide><CanonicalProgress title="מחפש בתנ״ך" detail="סורק את ספר שמות" phase="סריקה" current={2} total={5} compact /></Piece>
      <Piece id="waitingLine" wide><WaitingLine>טוען את הפרקים האחרונים…</WaitingLine></Piece>
    </div>
    <h3 className="rfl-sub">משותפים שמופיעים רק עם חומר אמיתי</h3>
    <ul className="rfl-list">{["reaction", "person", "issue"].map(id => <li key={id} data-part={id}><strong>{PART[id].name}</strong><span>{PART[id].use}</span><Owner part={PART[id]} /></li>)}</ul>
  </Section>;
}

// ─── 6 · materials ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function Materials() {
  return <Section id="materials" title="חומרים" lead="שלושה חומרים ואור אחד. הקרקע הפתוחה היא ברירת המחדל, ומשטח בא רק כשיש לו תפקיד.">
    <div className="rfl-materials" data-part="materials">
      <figure><div className="r29-hall" aria-hidden="true" /><figcaption><strong>אולם</strong>רגע אחד חשוב במסך</figcaption></figure>
      <figure><div className="r29-hall" data-r29-surface="front" aria-hidden="true" /><figcaption><strong>זכוכית ספיר</strong>כלי וחלונית קדמית</figcaption></figure>
      <figure><div className="r29-card is-open" aria-hidden="true" /><figcaption><strong>שורה מוארת</strong>פריט שנבחר מתוך רשימה</figcaption></figure>
      <figure><div className="rfl-open" aria-hidden="true"><span className="r29-rule">◆</span></div><figcaption><strong>קרקע פתוחה וחוט זהב</strong>כל השאר</figcaption></figure>
    </div>
    <div className="rfl-words" data-part="room-light"><h3>{PART["room-light"].name}</h3><p>בחר חדר בשורה שלמעלה, וכל הספרייה תואר באור שלו. הרכיבים נשארים אותם רכיבים.</p><Owner part={PART.materials} named /><Owner part={PART["room-light"]} named /></div>
  </Section>;
}

// ─── 7 · windows ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function Windows() {
  const shell = use2029Shell(), [open, setOpen] = useState(false), close = useCallback(() => setOpen(false), []);
  return <Section id="windows" title="חלוניות" lead="חלונית נפתחת מעל המקום שבו נמצאים. סוגרים אותה, וחוזרים לאותה נקודה.">
    <div className="rfl-line is-start">
      <button type="button" className="r29-btn is-primary" onClick={() => setOpen(true)}>חלונית שאלה</button>
      <button type="button" className="r29-btn is-quiet" onClick={() => shell?.openNumber?.({ type: "number", id: "358", label: "358", resultValue: 358, expression: "משיח", method: "רגיל" })}>חלונית הגימטריה</button>
      <button type="button" className="r29-btn is-quiet" onClick={() => shell?.openCapability?.("number", { type: "number", id: "358", label: "358", resultValue: 358 }, { window: true })}>חלונית המספר</button>
      <button type="button" className="r29-btn is-quiet" onClick={() => shell?.openTools?.()}>חלונית הכלים</button>
    </div>
    <ul className="rfl-rules"><li>המיקוד נכנס לחלונית ונשאר בה</li><li>מקש Escape, לחיצה בחוץ או כפתור הסגירה סוגרים</li><li>הדף מאחור לא זז</li><li>בסגירה חוזרים לכפתור שפתח</li></ul>
    <div className="rfl-words" data-part="sheet"><h3>{PART.sheet.name}</h3><p>{PART.sheet.use}</p><Owner part={PART.sheet} /></div>
    {open ? <RoyalSheet2029 titleId="rfl-sheet" onClose={close} data-sheet="library"><h2 id="rfl-sheet">להוסיף למסע?</h2><p>התחנה תישמר במסע ״משיח ונחש״.</p>
      <div className="r29-btn-group"><button type="button" className="r29-btn is-primary" onClick={close}>הוספה</button><button type="button" className="r29-btn is-quiet" onClick={close}>ביטול</button></div></RoyalSheet2029> : null}
  </Section>;
}

// ─── 8 · movement ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function Moves() {
  const [turn, setTurn] = useState(0), [gate, setGate] = useState(false), stage = useRef(null);
  useEffect(() => {
    if (!turn || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    [...stage.current.children].forEach((node, i) => node.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
      { duration: MOTION.duration.slow, delay: i * 70, easing: MOTION.easing.enter, fill: "backwards" }));
  }, [turn]);
  const names = [["fast", "לחיצה"], ["normal", "מעבר בין מצבים"], ["slow", "כניסה לתצוגה"], ["ambient", "אור ברקע"]];
  return <Section id="moves" title="מעברים" lead="תנועה מראה מאיפה באים ולאן הולכים. היא לא מזיזה כפתור ולא מעכבת קריאה.">
    <div className="rfl-moves">
      <div data-part="reveal"><div className="rfl-reveal" ref={stage}><b>מקור</b><b>ממצא</b><b>קשר</b><b>המשך</b></div><button type="button" className="r29-btn is-quiet" onClick={() => setTurn(v => v + 1)}>כניסה לתצוגה, שוב</button></div>
      <div data-part="motion"><div className="rfl-gate"><DiscoveryGateMark2029 open={gate} /></div><button type="button" className="r29-btn is-quiet" aria-pressed={gate} onClick={() => setGate(v => !v)}>פתיחת שער</button></div>
      <dl>{names.map(([key, name]) => <div key={key}><dt>{name}</dt><dd><bdi dir="ltr">{MOTION.duration[key]} ms</bdi></dd></div>)}</dl>
    </div>
    <p className="rfl-measure">מי שביקש במכשיר פחות תנועה מקבל את אותו מסך, עומד.</p>
    <div className="rfl-words"><Owner part={PART.reveal} named /><Owner part={PART.motion} named /></div>
  </Section>;
}

// ─── 9 · rooms: each one with its own art ──────────────────────────────────────────────────────────────────────────────────────────────────
const RINGS = ["פוסטים", "גלריה", "נושאים", "ספרים", "קהילה", "צפנים"];
function RoomArt({ id }) {
  const [ring, setRing] = useState("פוסטים");
  if (id === "number") return <div className="rfl-sky" data-part="number-sky"><NumberSky number={358} /><b>358</b></div>;
  if (id === "world") return <div data-part="rings"><ResearchOrbit2029 home={{ label: "העולם", displayLabel: "העולם", current: false }} items={RINGS.map(label => ({ label, key: label, current: ring === label }))} onSelect={item => setRing(item.key || "פוסטים")} /></div>;
  if (id === "els") return <div className="rfl-matrix" data-part="matrix"><ElsRotatingMatrixCard2029 /></div>;
  if (id === "raziel") return <div className="rfl-seal"><RazielSeal /></div>;
  const picture = art(id);
  if (picture) return <img src={picture} alt="" decoding="async" />;
  return <div className="rfl-arch" style={{ "--view": `var(--art-scene-${VIEW[id] || "horizon"}-tall)` }} aria-hidden="true"><NavigationIcon2029 name={SIGN[id] || "home"} size={64} /></div>;
}
const VIEW = { heichal: "hall", journey: "waves", me: "chat", community: "chat" }; // scenes of the art kit; every other room stands under the open horizon
const SIGN = { heichal: "heichal", journey: "journey", me: "personal", control: "depth", community: "community", posts: "posts", calculator: "calculator" };
const OF_ROOM = { world: ["tree", "reality-river"], heichal: ["heichal-tree"], me: ["palace-me"], control: ["observatory"] };
function Rooms({ room, setRoom }) {
  return <Section id="rooms" title="החדרים" lead="כאן נגמרת האחידות. לכל חדר צורה משלו, והספרייה רק זוכרת מי בנה אותה.">
    <div className="rfl-rooms">{ROOMS.map(item => <article key={item.id} data-library-room={item.id}>
      <div className="rfl-art"><RoomArt id={item.id} /></div>
      <h3>{item.name}</h3><p><strong>{item.form}.</strong> {item.note}</p>
      <button type="button" className="r29-btn is-quiet" aria-pressed={room?.id === item.id} onClick={() => setRoom(room?.id === item.id ? null : item)}>{room?.id === item.id ? "החזרת האור" : "האור של החדר"}</button>
      {(OF_ROOM[item.id] || []).map(id => <div key={id} data-part={id}><Owner part={PART[id]} named /></div>)}
    </article>)}</div>
  </Section>;
}

// ─── 10 · the World's systems ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
function World() {
  return <Section id="world" title="מערכות העולם" lead="כל אחת ממערכות החזון מקבלת כאן כניסה, סמל ובעלים. את הצורה קובע סשן העולם.">
    <ol className="rfl-world">{WORLD_SYSTEMS.map(item => <li key={item.id} data-world-system={item.id}><span className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={item.icon} /></span>
      <div><strong>{item.name}</strong><p>{item.note}</p></div></li>)}</ol>
    <div className="rfl-words" data-part="story-river"><h3>{PART["story-river"].name}</h3><p>{PART["story-river"].extend}</p><Owner part={PART["story-river"]} /></div>
  </Section>;
}

// ─── the parts of today that can stand alone inside the census. The steps are the engine's own (gematria_method_trace, 23.12.2026), kept in engine-steps.json ───
const STEPS = Object.fromEntries(Object.entries(ENGINE_STEPS).map(([key, value]) => [key, gematriaTraceToFinding(value, { inputText: "משיח" })?.projection?.dimensions?.trace || null]));
function MethodStages({ start = "רגיל", keys = Object.keys(ENGINE_STEPS) }) {
  const [key, setKey] = useState(start);
  return <><div className="rfl-tabs" role="group" aria-label="שיטה">{keys.map(name => <button key={name} type="button" aria-pressed={key === name} onClick={() => setKey(name)}>{name}</button>)}</div>
    <SpatialMethodStage2029 key={key} expression="משיח" methodKey={key} trace={STEPS[key]} expectedValue={ENGINE_STEPS[key].result} depth="S2" /></>;
}
const Symbols9 = () => <ul className="rfl-methods" aria-label="סמלי השיטות">{METHODS.map(name => <li key={name} data-rf-method={name} className="rf-pair"><i aria-hidden="true"><MethodSymbol methodKey={name} /></i><span>{name}</span></li>)}</ul>;
const Rings = () => { const [ring, setRing] = useState("פוסטים"); return <ResearchOrbit2029 home={{ label: "העולם", displayLabel: "העולם", current: false }} items={RINGS.map(label => ({ label, key: label, current: ring === label }))} onSelect={item => setRing(item.key || "פוסטים")} />; };
const LIVE = {
  "gem-method-symbols": () => <Symbols9 />, "method-stones": () => <Symbols9 />,
  "gem-method-stage": () => <MethodStages />, "method-display": () => <MethodStages />, "gem-milui": () => <MethodStages start="מילוי" keys={["מילוי"]} />, "gem-triangles": () => <MethodStages start="קדמי" keys={["קדמי", "ריבוע"]} />,
  "clickable-gematria": () => <GemEquation2029 phrase="משיח" value={358} method="רגיל" />,
  "number-opening": () => <div className="rfl-sky"><NumberSky number={358} /><b>358</b></div>,
  "discovery-timeline": () => <Timeline2029 rows={TIMES} surface="number" />,
  "relation-graph": () => <Rings />, "relations-graph": () => <Rings />,
  "els-home-entrance": () => <div className="rfl-matrix"><ElsRotatingMatrixCard2029 /></div>,
  "action-row": () => <ShareActions type="page" url="https://www.sod1820.co.il/" title="סוד 1820" variant="icon" force />,
};

function Library() {
  const [room, setRoom] = useState(null), proposal = useNightProposal(), theme = useThemePreset(), mode = useExperienceMode();
  useRoomLight(room);
  useEffect(() => {
    const root = document.querySelector(".sod29-root");
    root?.toggleAttribute("data-rfl-proposal", proposal);
    return () => root?.removeAttribute("data-rfl-proposal");
  }, [proposal]);
  const shared = FOUNDATION_PARTS.filter(item => item.kind === "shared").length;
  return <div className="rfl r29" dir="rtl" data-library="royal-foundation">
    <Bar {...{ room, setRoom, proposal }} />
    <div className="rfl-top"><nav className="rfl-nav" aria-label="חלקי הספרייה">{SECTIONS.map(([id, name]) => <button key={id} type="button" onClick={() => goTo(id)}>{name}</button>)}</nav>
      <p>{shared} רכיבים משותפים, {FOUNDATION_PARTS.length - shared} צורות של חדרים</p>
      {theme === "dark" ? <p className="rfl-note">{proposal ? "עכשיו רואים את ההצעה: אותם רכיבים, בחומר הכחול של הארמון. שום דבר לא הוחל באתר." : "הרכיבים המשותפים עדיין צבועים בחום של העיצוב הקודם. אפשר לראות אותם גם בחומר הכחול של הארמון."} <button type="button" className="r29-btn is-quiet" onClick={() => setNightProposal(!proposal)}>{proposal ? "להחזיר את היום" : "להראות את ההצעה"}</button></p> : null}</div>
    <Section id="behaviours" title="התנהגויות" lead="עשר פעולות שחוזרות בכל הארמון. מה שקורה קבוע, והצורה חופשית: מנסים, מחליפים צורה ובוחרים."><RoyalBehaviours2029 /></Section>
    <Section id="story" title="חלון הסטורי, מחדש" lead="הסטורי של אור הגאולה בשפת הארמון. לוחצים על עגול ורואים אותו חי. באתר עדיין לא השתנה דבר."><RoyalStoryRoom2029 theme={theme} /></Section>
    <Section id="remnants" title="שרידי העיצוב הישן" lead="כל מה שנשאר מהעיצוב הקודם, לפני ואחרי. היכולת נשמרת תמיד, ורק המראה מוחלף. עיגול מלא מסמן ממצא בולט."><RoyalRemnants2029 onStory={() => goTo("story")} /></Section>
    <Section id="language" title="שפה אחת, חמישה חדרים" lead="מסע אחד, מ־358 אל 878. אותם רכיבים מתנהגים אותו דבר בכל חדר, ולכל חדר אור וחומר משלו."><RoyalLanguage2029 theme={theme} mode={mode} /></Section>
    <Section id="night" title="לילה: היום מול ספיר כהה" lead="אותם חדרים, אותו תוכן. גוררים את הקו ורואים מה מתחלף מחום לכחול. אושר עקרונית, ולא הוחל באתר."><RoyalNight2029 theme={theme} /></Section>
    <Section id="census" title="מפקד הרכיבים" lead="כל רכיב שעוצב: מה יש היום, מה כבר נבנה במקומו, ומה אני ממליץ. עיצובים שנדחו לא מוצגים."><RoyalCensus2029 live={LIVE} theme={theme} /></Section>
    <Colors room={room} proposal={proposal} /><Symbols /><Gems /><Actions /><Parts /><Materials /><Windows /><Moves /><Rooms room={room} setRoom={setRoom} /><World />
  </div>;
}

export default function RoyalFoundationLibrary2029() {
  return <Sod2029Shell surface="world" introVariant="compact" symbol={<NavigationIcon2029 name="shapes" />} eyebrow="Royal Foundation" title="ספריית הארמון"
    description="מה שמשותף לכל החדרים, ומה שנשאר חופשי."><Library /></Sod2029Shell>;
}
