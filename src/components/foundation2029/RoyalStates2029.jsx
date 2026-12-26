// OWNER PREVIEW ONLY · the states that still have no design decision (ZURIEL 337, 26.12.2026), three drafts for each, on the real frame.
// The loading above them is the real component of the site. No product entry imports this file (test/royal-foundation-registry-337.test.mjs).
import React, { useState } from "react";
import Sod2029Shell from "../experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { setThemePreset, useThemePreset } from "../../lib/themePreset2029.js";
import { choose, copyChoices, useChoices } from "./libraryChoice2029.js";
import { STATE_CHOICES } from "./stateChoices2029.js";
import DAY from "../books2029/royal/walk/art/hall-day-wide.webp?url";
import { royalScenes2029 } from "../../lib/royalArtKit2029.js";
import "../experience2029/royal2029.css";
import "./royalFoundationLibrary2029.css";
import "./royalStates2029.css";

for (const [name, value] of Object.entries(royalScenes2029())) document.documentElement.style.setProperty(name, value); // the scenes of the palace by name

const THEMES = [["dark", "לילה"], ["light", "יום"], ["parchment", "קלף"]];
const Fade = () => <defs><linearGradient id="rsx-line" gradientUnits="userSpaceOnUse" x1="0" x2="340"><stop stopColor="var(--s29-brand-gold)" stopOpacity="0"/><stop offset=".28" stopColor="var(--s29-brand-gold)"/><stop offset=".72" stopColor="var(--s29-brand-gold)"/><stop offset="1" stopColor="var(--s29-brand-gold)" stopOpacity="0"/></linearGradient></defs>;
const Gem = ({ x, y, size = 6, lit, ...rest }) => <path {...rest} className={`rsx-gem${lit ? " is-lit" : ""} ${rest.className || ""}`} d={`M${x} ${y - size}l${size} ${size}-${size} ${size}-${size}-${size}Z`} />;

// ─── drawings: one thread, one arch, one sky ───
const Thread = ({ broken }) => <svg className="rsx-art" width="340" height="52" viewBox="0 0 340 52" aria-hidden="true"><Fade />
  {broken ? <><path className="rsx-fade" d="M0 14H138q6 0 9 7" /><path className="rsx-fade" d="M340 14H202q-6 0-9 7" /><g className="rsx-fall" key="fall"><Gem x={170} y={40} /></g></>
    : <><path className="rsx-fade" d="M0 26H158M182 26H340" /><Gem x={170} y={26} size={7} /></>}</svg>;
const Arch = ({ closed, error }) => <svg className="rsx-art" width="150" height="190" viewBox="0 0 150 190" aria-hidden="true">
  <defs><linearGradient id="rsx-in" x2="0" y2="1"><stop stopColor="var(--s29-brand-gold)" stopOpacity=".04"/><stop offset="1" stopColor="var(--s29-brand-gold)" stopOpacity=".32"/></linearGradient>
    <radialGradient id="rsx-under"><stop stopColor="var(--s29-brand-gold)" stopOpacity=".7"/><stop offset="1" stopColor="var(--s29-brand-gold)" stopOpacity="0"/></radialGradient></defs>
  <path strokeWidth="2" d="M12 186V88C12 46 46 22 75 5c29 17 63 41 63 83v98" /><path strokeWidth="1" opacity=".55" d="M22 186V90c0-35 28-56 53-72 25 16 53 37 53 72v96" />
  {closed ? <><path fill="var(--s29-panel)" strokeWidth="1" opacity=".96" d="M26 186V91c0-32 26-52 49-67 23 15 49 35 49 67v95Z" /><path strokeWidth="1" d="M75 24v162M34 104h32v66H34Zm50 0h32v66H84Z" opacity=".6" />
      <ellipse cx="75" cy="187" rx="84" ry="7" fill="url(#rsx-under)" stroke="none" /><path strokeWidth="2.5" d="M28 186h94" /></>
    : <><path fill="url(#rsx-in)" stroke="none" d="M26 186V91c0-32 26-52 49-67 23 15 49 35 49 67v95Z" /><path stroke="none" fill="url(#rsx-in)" opacity=".7" d="m26 186h98l26 18H0Z" /></>}
  {error ? <Gem className="rsx-fall" x={75} y={136} size={8} /> : null}</svg>;
const STARS = [[24, 70], [78, 28], [132, 62], [188, 22], [240, 58], [296, 34]];
const Sky = ({ broken }) => <svg className="rsx-art" width="320" height="96" viewBox="0 0 320 96" aria-hidden="true">
  <path strokeWidth="1" opacity=".5" d={broken ? "M24 70 78 28 132 62M188 22l52 36 56-24" : "M24 70 78 28"} strokeDasharray={broken ? undefined : "2 6"} />
  {STARS.map(([x, y], i) => <Gem key={x} x={x} y={y} size={i === 1 ? 6 : 3.5} lit={broken || i === 1} />)}</svg>;
const Key = () => <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="4.5" /><path d="M12 13v8m0-3h3" /></svg>;

// ─── 1 · nothing to show, or it failed ───
const NOTHING = { empty: ["עוד אין כאן ממצאים", "הממצא הראשון שתשמרו למספר הזה יופיע כאן.", "לחיפוש ראשון"], error: ["הממצאים לא נטענו", "השרת לא ענה. מה ששמרתם לא נפגע.", "לנסות שוב"] };
function Nothing({ look }) {
  const [kind, setKind] = useState("empty"), error = kind === "error", [title, text, action] = NOTHING[kind], Art = { "א": Thread, "ב": Arch, "ג": Sky }[look];
  return <><div className="rsx-kinds" role="group" aria-label="מצב">{[["empty", "ריק"], ["error", "שגיאה"]].map(([id, name]) => <button key={id} type="button" className="r29-chip" aria-pressed={kind === id} onClick={() => setKind(id)}>{name}</button>)}</div>
    <div className={`rsx-stage${error ? " is-error" : ""}`}><div className="rsx-say" role={error ? "alert" : "status"}><Art key={kind} broken={error} closed={error} error={error} /><h3>{title}</h3><p>{text}</p>
      <button type="button" className={`r29-btn${error ? " is-primary" : ""}`}>{action}</button></div></div></>;
}

// ─── 2 · closed, being built, locked ───
const Closed = ({ look, night }) => <div className="rsx-stage">
  {look === "ג" ? <div className="rsx-room" style={{ backgroundImage: night ? "var(--art-scene-hall)" : `url(${DAY})` }} /> : null}
  <div className="rsx-say">{look === "א" ? <Arch closed /> : look === "ב" ? <div className="rsx-seal"><span><Key /></span></div> : null}
    <h3>מעבדת המשפט עוד נבנית</h3><p>החדר ייפתח כשהבדיקות שלו יסתיימו. בינתיים אפשר לחקור במעבדת הגילוי.</p><button type="button" className="r29-btn">למעבדת הגילוי</button></div></div>;

// ─── 3 · this needs an account ───
const Account = ({ look }) => { const act = <div className="rsx-row"><button type="button" className="r29-btn is-primary">כניסה או הרשמה</button><button type="button" className="rsx-quiet">להמשיך בלי חשבון</button></div>;
  return <div className="rsx-stage">{look === "א" ? <div className="rsx-inline"><p><strong>המסלול נשמר במכשיר הזה.</strong><br />עם חשבון הוא ימשיך גם בטלפון.</p>{act}</div>
    : <div className="rsx-say">{look === "ב" ? <div className="rsx-seal"><span><NavigationIcon2029 name="personal" size={38} /></span></div> : null}
      <h3>{look === "ב" ? "המקום שלך בארמון" : "כאן יחכו הדברים שלך"}</h3>
      {look === "ג" ? <ul className="rsx-waiting"><li>השמורים</li><li>המסלולים</li><li>המעקבים</li></ul> : <p>השמורים, המסלולים והמעקבים, בכל מכשיר.</p>}{act}</div>}</div>; };

// ─── 4 · no such page ───
const Lost = ({ look, night }) => <div className="rsx-stage">
  {look === "א" ? <div className="rsx-hall" style={{ backgroundImage: night ? "var(--art-scene-hall)" : `url(${DAY})`, ...(night ? { filter: "none" } : null) }} /> : null}
  <div className="rsx-say">{look === "ג" ? <Gem2 /> : null}<h3>הדרך הזאת לא מובילה לחדר</h3><p>הכתובת הוחלפה או נכתבה אחרת.</p>
    {look === "א" ? <form className="rsx-find" role="search" onSubmit={event => event.preventDefault()}><input aria-label="חיפוש באתר" placeholder="מה חיפשתם?" /><button type="submit" className="r29-btn is-primary">חיפוש</button></form> : null}
    {look === "ג" ? <a className="rsx-quiet" href="#/">לדף הבית</a> : <nav className="rsx-map" aria-label="חדרים קרובים"><a href="#/">הבית</a><a href="#/world">העולם</a><a href="#/heichal">ההיכל</a><a href="#/community">הקהילה</a></nav>}</div></div>;
const Gem2 = () => <svg className="rsx-art" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><Gem x={20} y={20} size={10} lit /></svg>;

// ─── 5 · the fields a browser draws by itself ───
const Fields = ({ look }) => { const [name] = useState(() => `m${Math.random().toString(36).slice(2, 7)}`);
  return <div className="rsx-stage"><form className="rsx-form" data-look={look} onSubmit={event => event.preventDefault()}>
    <label className="f-field">שיטה<span className="f-chevron"><select defaultValue="1"><option value="1">רגיל</option><option value="2">מילוי</option><option value="3">אטב״ש</option></select></span></label>
    <label className="f-field">מרחק הדילוג<input type="range" defaultValue="40" /></label>
    <fieldset><legend>מקור</legend><div>{["תורה", "נביאים", "כתובים"].map((label, i) => <label className="f-pick" key={label}><input type="radio" name={name} defaultChecked={!i} />{label}</label>)}</div></fieldset>
    <fieldset><legend>תצוגה</legend><div><label className="f-pick"><input type="checkbox" defaultChecked />להציג ניקוד</label><label className="f-pick"><input type="checkbox" />רק מאומתים</label></div></fieldset></form></div>; };

const DRAWS = { nothing: Nothing, closed: Closed, account: Account, lost: Lost, fields: Fields };
function Choice({ item, night, index }) {
  const picked = useChoices()[`state:${item.id}`], [look, setLook] = useState(picked || "א"), Draw = DRAWS[item.id], current = item.looks.find(one => one.key === look);
  return <section className="rsx-set" id={`rsx-${item.id}`} aria-labelledby={`rsx-${item.id}-t`} data-state-choice={item.id}>
    <header><h2 id={`rsx-${item.id}-t`}>{item.name}</h2><p>{item.where}</p></header>
    <div className="rsx-looks" role="group" aria-label={`חלופות: ${item.name}`}>{item.looks.map(one => <button key={one.key} type="button" aria-pressed={look === one.key} onClick={() => setLook(one.key)}>{one.key}. {one.name}{one.key === item.advice ? <small>המלצה</small> : null}</button>)}</div>
    <Draw look={look} night={night} key={item.id === "fields" ? look : undefined} />
    <p>{current.say}</p>
    <div className="rsx-row"><button type="button" className={`r29-btn${picked === look ? " is-primary" : ""}`} aria-pressed={picked === look} onClick={() => choose(`state:${item.id}`, look)}>{picked === look ? `נבחר: ${current.name}` : `לבחור את ${current.name}`}</button></div>
  </section>;
}

function States() {
  const theme = useThemePreset(), mine = useChoices(), done = STATE_CHOICES.filter(item => mine[`state:${item.id}`]).length, [said, setSaid] = useState("");
  return <div className="rsx r29" dir="rtl" data-library="royal-states">
    <div className="rfl"><div className="rfl-bar" role="group" aria-label="ערכת צבע"><div>{THEMES.map(([id, name]) => <button key={id} type="button" aria-pressed={theme === id} onClick={() => setThemePreset(id)}>{name}</button>)}</div></div></div>
    <section className="rsx-set" aria-labelledby="rsx-wait-t"><header><h2 id="rsx-wait-t">הטעינה החדשה</h2><p>אין כאן מה לבחור. זה הרכיב הקיים, מצויר מחדש: האור עומד בחלק שבאמת הושלם, ובלי נתון אמיתי הוא רק נע.</p></header>
      <CanonicalProgress title="פותח את המקור" detail="המילים נשארות במרכז." phase="קורא את הפוסט" />
      <CanonicalProgress compact title="סורק את ספר שמות" phase="סריקה" current={2} total={5} steps={[{ label: "בראשית", state: "done" }, { label: "שמות", state: "active" }]} />
      <CanonicalProgress expectedLong title="מחפש צופן בתורה" phase="בודק מטריצה" steps={[{ label: "קורא מקורות", state: "done" }, { label: "בודק מטריצה", state: "active" }, { label: "מחבר ממצאים" }, { label: "מכין תצוגה" }]} engagement={[{ title: "מה בודקים עכשיו", detail: "כל מרחק דילוג בתורה, פעם אחת." }, { title: "אפשר להמשיך לעיין", detail: "התוצאה תופיע כאן כשתהיה מוכנה." }]} />
    </section>
    {STATE_CHOICES.map((item, index) => <Choice key={item.id} item={item} index={index} night={theme === "dark"} />)}
    <section className="rsx-set"><header><h2>{done === STATE_CHOICES.length ? "הכול נבחר" : `נבחרו ${done} מתוך ${STATE_CHOICES.length}`}</h2><p>הבחירות נשמרות בדפדפן הזה בלבד. מעתיקים ומדביקים בשיחה.</p></header>
      <div className="rsx-row"><button type="button" className="r29-btn is-primary" onClick={async () => setSaid(await copyChoices())}>להעתיק את הבחירות</button></div><p role="status">{said}</p></section>
  </div>;
}
export default function RoyalStates2029() {
  return <Sod2029Shell surface="world" introVariant="compact" symbol={<NavigationIcon2029 name="shapes" />} eyebrow="Royal Foundation" title="חמש בחירות אחרונות" description="מצבים שעוד לא הוחלט איך הם נראים. שלוש חלופות לכל אחד, על הארמון עצמו."><States /></Sod2029Shell>;
}
