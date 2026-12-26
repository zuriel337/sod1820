// OWNER PREVIEW ONLY · ten shared behaviours, each with a few forms (ZURIEL 337, 24.12.2026: one royal system of parts AND behaviours, functional unity, free design).
// Every form of a behaviour draws the SAME hook (royalBehaviourLogic2029.js). Changing the form never changes what happens, what is said or which keys work.
// Open ground, centred rows, no boxes and no stones. The names, the rules and the owners are data: BEHAVIOURS in royalFoundationRegistry2029.js.
import React, { useId, useState } from "react";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import LearnMark2029 from "../experience2029/LearnMark2029.jsx";
import { MethodSymbol } from "../gematria2029/RoyalMethods2029.jsx";
import { BEHAVIOURS, ROOMS } from "../experience2029/royalFoundationRegistry2029.js";
import WHERE from "../../../docs/reviews/royal-foundation-library-337-20261223/behaviours.json";
import { LABEL, lettersOf, useRoll, useStill, valueOf } from "./royalLanguageKit2029.js";
import { behaviourKey, choose, copyChoices, useChoices } from "./libraryChoice2029.js";
import {
  DESTINATIONS, DIMENSIONS, FAMILY, METHODS, NUMBER, SHARE_WHAT, SUBJECT, TOUR, useDimensionDemo, useFocusDemo, useGuideDemo, useKeepFocus, useLearnDemo, useOne, useResearchDemo, useReturnDemo, useSaveDemo, useSelectDemo, useShareDemo, useStepDemo,
} from "./royalBehaviourLogic2029.js";
import "./royalBehaviours2029.css";

const nameOf = method => LABEL[method] || method;
// Back points right, on points left. One drawing, so no room can get it wrong.
const Arrow = ({ on }) => <svg className="rfb-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={on ? "M19 12H5m6-6-6 6 6 6" : "M5 12h14m-6-6 6 6-6 6"} /></svg>;
const Number = ({ value, size }) => { const now = useRoll(value, useStill()); return <bdi className="rfb-number" data-size={size}>{now}</bdi>; };
const Letters = ({ phrase, method }) => <span className="rfb-letters">{lettersOf(phrase, method).map(item => <span key={item.at}><b>{item.c}</b><bdi>{item.v}</bdi></span>)}</span>;
const Say = ({ children }) => <p className="rfb-say" role="status">{children}</p>;

// ─── 1 · focus ───────────────────────────────────────────────────────────────────────────────────────
const FocusRibbon = ({ word, press, clear, keys }) => <div className="rfb-col" {...keys}>
  <Number value={NUMBER} size="xl" />
  <div className="rfb-ribbon" data-on={Boolean(word)}><p role="status">{word ? <>מתמקדים ב<b>{word}</b></> : "כל הביטויים של המספר"}</p>{word ? <button type="button" className="rfb-link" onClick={clear}>ללא מיקוד</button> : null}</div>
  <div className="rfb-row">{FAMILY.map(item => <button key={item} type="button" className="rfb-word" aria-pressed={word === item} onClick={() => press(item)}>{item}</button>)}</div>
  <div className="rfb-under">{word ? <Letters phrase={word} /> : null}</div>
</div>;

function FocusRing({ word, press, clear, keys }) {
  const turn = word ? -FAMILY.indexOf(word) * 120 : 0;
  return <div className="rfb-ring" style={{ "--turn": `${turn}deg` }} data-on={Boolean(word)} {...keys}>
    <svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="118" /><circle cx="150" cy="150" r="86" /><path d="M150 18v28" /></svg>
    <button type="button" className="rfb-heart" disabled={!word} aria-label={word ? "ללא מיקוד" : `המספר ${NUMBER}`} onClick={clear}><Number value={NUMBER} size="l" /><small>{word ? "ללא מיקוד" : "כל הביטויים"}</small></button>
    {FAMILY.map((item, i) => <span key={item} className="rfb-spoke" style={{ "--at": `${i * 120}deg` }}><button type="button" className="rfb-word" aria-pressed={word === item} onClick={() => press(item)}>{item}</button></span>)}
  </div>;
}

const FocusInPlace = ({ word, press, keys }) => <div className="rfb-col is-reading" {...keys}>
  <p className="rfb-text">{FAMILY.map((item, i) => <React.Fragment key={item}>{i === 0 ? "" : i === FAMILY.length - 1 ? " " : ", "}<button type="button" className="rfb-inline" aria-expanded={word === item} onClick={() => press(item)}>{i === FAMILY.length - 1 ? "ו" : ""}{item}</button></React.Fragment>)} עולים לאותו מספר, <bdi>{NUMBER}</bdi>.</p>
  <div className="rfb-under" data-thread={Boolean(word)}>{word ? <Letters phrase={word} /> : <span className="rfb-hint">לוחצים על מילה, והיא נפתחת במקומה</span>}</div>
</div>;

// ─── 2 · selection ───────────────────────────────────────────────────────────────────────────────────
const Result = ({ value, result }) => <p className="rfb-result"><span>{SUBJECT}, {nameOf(value)}</span><Number value={result} size="l" /></p>;
const SelectWords = one => <div className="rfb-col"><Result {...one} />
  <div className="rfb-row" role="radiogroup" aria-label="שיטה" ref={one.box}>{METHODS.map(key => <button key={key} className="rfb-word" {...one.item(key)}>{nameOf(key)}</button>)}</div></div>;
const SelectMedals = one => <div className="rfb-col"><Result {...one} />
  <div className="rfb-row is-medals" role="radiogroup" aria-label="שיטה" ref={one.box}>{METHODS.map(key => <button key={key} className="rfb-medal" {...one.item(key)}><i><MethodSymbol methodKey={key} /></i><span>{nameOf(key)}</span></button>)}</div></div>;
const SelectThread = one => <div className="rfb-col"><Result {...one} />
  <div className="rfb-thread" role="radiogroup" aria-label="שיטה" ref={one.box} style={{ "--n": METHODS.length, "--at": METHODS.indexOf(one.value) }}>{METHODS.map(key => <button key={key} {...one.item(key)}><i /><span>{nameOf(key)}</span><bdi>{valueOf(SUBJECT, key)}</bdi></button>)}</div></div>;

// ─── 3 · back and on ─────────────────────────────────────────────────────────────────────────────────
const Station = ({ item }) => <div className="rfb-station"><strong>{item.word}</strong><Number value={item.value} size="l" /></div>;
const StepArrows = step => <div className="rfb-col" {...step.keys}>
  <div className="rfb-steps"><button type="button" className="rfb-round" disabled={step.first} aria-label="התחנה הקודמת" onClick={step.back}><Arrow /></button><Station item={step.list[step.at]} /><button type="button" className="rfb-round" disabled={step.last} aria-label="התחנה הבאה" onClick={step.next}><Arrow on /></button></div>
  <Say><b>{step.says}</b> {step.edge}</Say></div>;
const StepNeighbours = step => { const before = step.list[step.at - 1], after = step.list[step.at + 1]; return <div className="rfb-col" {...step.keys}>
  <div className="rfb-steps is-wide">
    <button type="button" className="rfb-peek" disabled={!before} aria-label={before ? `אחורה, ${before.word}` : "זו התחנה הראשונה"} onClick={step.back}><Arrow />{before ? <span>{before.word}</span> : <span>תחילת הדרך</span>}</button>
    <Station item={step.list[step.at]} />
    <button type="button" className="rfb-peek" disabled={!after} aria-label={after ? `קדימה, ${after.word}` : "זו התחנה האחרונה"} onClick={step.next}>{after ? <span>{after.word}</span> : <span>סוף הדרך</span>}<Arrow on /></button></div>
  <Say><b>{step.says}</b></Say></div>; };
const StepPath = step => <div className="rfb-col" {...step.keys}>
  <Station item={step.list[step.at]} />
  <ol className="rfb-path" style={{ "--n": step.list.length, "--at": step.at }}>{step.list.map((item, i) => <li key={item.word}><button type="button" aria-current={i === step.at ? "step" : undefined} aria-label={`תחנה ${i + 1}, ${item.word}`} onClick={() => step.go(i)}><i /><span>{item.word}</span></button></li>)}</ol>
  <Say><b>{step.says}</b> {step.edge}</Say></div>;

// ─── 4 · exact return ────────────────────────────────────────────────────────────────────────────────
function Finds({ demo, head }) {
  if (demo.open !== null) { const item = demo.list[demo.open]; return <div className="rfb-scroller is-open" {...demo.keys}>{head(item)}<Station item={item} /><Letters phrase={item.word} /></div>; }
  return <div className="rfb-scroller" ref={demo.box} tabIndex={-1}><p className="rfb-hint">גוללים, פותחים ממצא וחוזרים</p><ul>{demo.list.map((item, i) => <li key={item.word}><button type="button" data-row={i} data-mark={demo.mark === i || undefined} onClick={() => demo.enter(i)}><span>{item.word}</span><bdi>{item.value}</bdi></button></li>)}</ul></div>;
}
const ReturnNamed = demo => <Finds demo={demo} head={() => <button type="button" className="rfb-back" onClick={demo.back}><Arrow />חזרה לממצאים</button>} />;
const ReturnTrail = demo => <Finds demo={demo} head={item => <nav className="rfb-trail" aria-label="איפה אני"><button type="button" onClick={demo.back} aria-label="חזרה לממצאים"><Arrow />ממצאים</button><i aria-hidden="true" /><b>{item.word}</b></nav>} />;
const ReturnGlimpse = demo => <Finds demo={demo} head={() => <button type="button" className="rfb-glimpse" onClick={demo.back} aria-label="חזרה לממצאים, לאותה שורה"><Arrow /><span>{[-1, 0, 1].map(by => demo.list[demo.open + by]).filter(Boolean).map(entry => <em key={entry.word} data-here={entry === demo.list[demo.open] || undefined}>{entry.word}</em>)}</span></button>} />;

// ─── 5 · what is this ────────────────────────────────────────────────────────────────────────────────
const MILUI = <>בשיטת מילוי כותבים את שם האות במלואו. <b>מ</b> נכתבת <b>מם</b>, ולכן ערכה <bdi>{valueOf("מם")}</bdi> ולא <bdi>{valueOf("מ")}</bdi>.</>;
const Milui = ({ children }) => <p className="rfb-result"><span>{SUBJECT}, {children}</span><Number value={valueOf(SUBJECT, "מילוי")} size="l" /></p>;
const LearnButton = () => <div className="rfb-col"><Milui>מילוי</Milui><div className="rfb-real"><LearnMark2029 label="מה זה מילוי?" ariaLabel="מה זה מילוי?"><p>{MILUI}</p></LearnMark2029></div></div>;
const LearnWord = ({ open, button, toggle, keys }) => { const id = useId(); return <div className="rfb-col" {...keys}><Milui><button type="button" ref={button} className="rfb-term" aria-expanded={open} aria-controls={id} aria-label="מילוי, מה זה?" onClick={toggle}>מילוי</button></Milui>
  <div className="rfb-under is-text" id={id} data-thread={open}>{open ? <p>{MILUI}</p> : <span className="rfb-hint">המילה עצמה נלחצת</span>}</div></div>; };
const LearnLayer = ({ open, button, toggle, keys }) => <div className="rfb-col" {...keys}>
  <div className="rfb-layer" data-on={open}><span><Milui>מילוי</Milui>{open ? <em>הביטוי, השיטה והערך</em> : null}</span><span><Letters phrase={SUBJECT} method="מילוי" />{open ? <em>כל אות וערך השם המלא שלה</em> : null}</span></div>
  <button type="button" ref={button} className="rfb-link" aria-expanded={open} onClick={toggle}>{open ? "לסגור את ההסבר" : "מה זה?"}</button></div>;

// ─── 6 · guidance ────────────────────────────────────────────────────────────────────────────────────
const Scene = ({ on, here }) => <div className="rfb-scene" data-on={on}>
  <div data-lit={here === "number"}><Number value={NUMBER} size="l" /></div><div data-lit={here === "methods"} className="rfb-row">{METHODS.map(key => <span key={key}>{nameOf(key)}</span>)}</div>
  <div data-lit={here === "family"} className="rfb-row">{FAMILY.map(item => <span key={item}>{item}</span>)}</div><div data-lit={here === "save"}><NavigationIcon2029 name="save" size={24} /></div></div>;
const Walk = ({ demo }) => <div className="rfb-walk"><button type="button" className="rfb-round" disabled={demo.first} aria-label="לתחנה הקודמת" onClick={demo.back}><Arrow /></button><button type="button" className="rfb-link" onClick={demo.stop}>לצאת</button><button type="button" className="rfb-round" aria-label={demo.last ? "לסיים" : "לתחנה הבאה"} onClick={demo.next}>{demo.last ? <NavigationIcon2029 name="save" size={20} /> : <Arrow on />}</button></div>;
const Begin = ({ demo }) => <button type="button" className="r29-btn is-gold" onClick={demo.start}>{demo.begin}</button>;
const GuideLight = demo => <div className="rfb-col" {...demo.keys}><Scene on={demo.on} here={demo.words?.[0]} /><Say>{demo.on ? <><b>{demo.words[1]}.</b> {demo.words[2]}</> : null}</Say>{demo.on ? <Walk demo={demo} /> : <Begin demo={demo} />}</div>;
const GuideSpine = demo => <div className="rfb-col" {...demo.keys}>
  <ol className="rfb-spine" data-on={demo.on}>{TOUR.map(([id, title, text], i) => <li key={id} data-here={demo.at === i || undefined} data-past={demo.on && i < demo.at || undefined}><i /><strong>{title}</strong>{demo.at === i ? <p>{text}</p> : null}</li>)}</ol>
  <Say>{demo.says}</Say>{demo.on ? <Walk demo={demo} /> : <Begin demo={demo} />}</div>;
const GuideWhisper = demo => <div className="rfb-col" {...demo.keys}><Scene here={demo.words?.[0]} />
  {demo.on ? <div className="rfb-whisper"><button type="button" className="rfb-round" disabled={demo.first} aria-label="לתחנה הקודמת" onClick={demo.back}><Arrow /></button><p role="status">{demo.words[2]}<small>{demo.says}</small></p><button type="button" className="rfb-round" aria-label={demo.last ? "לסיים" : "לתחנה הבאה"} onClick={demo.next}><Arrow on /></button></div> : <Begin demo={demo} />}
  {demo.on ? <button type="button" className="rfb-link" onClick={demo.stop}>לצאת</button> : null}</div>;

// ─── 7 · share ───────────────────────────────────────────────────────────────────────────────────────
const What = ({ what }) => <div className="rfb-row" role="radiogroup" aria-label="מה לשתף" ref={what.box}>{SHARE_WHAT.map(item => <button key={item} className="rfb-word is-small" {...what.item(item)}>{item}</button>)}</div>;
const Ways = ({ demo }) => <div className="r29-btn-group"><button type="button" className="r29-btn is-quiet" onClick={() => demo.send("וואטסאפ")}>וואטסאפ</button><button type="button" className="r29-btn is-quiet" onClick={() => demo.send("טלגרם")}>טלגרם</button><button type="button" className="r29-btn is-quiet" onClick={demo.copy}>העתקה</button></div>;
const ShareCard = demo => <div className="rfb-col"><What what={demo.what} /><figure className="rfb-postcard"><figcaption><bdi>{demo.text}</bdi><small>sod1820.co.il</small></figcaption></figure><Ways demo={demo} /><Say>{demo.said}</Say></div>;
const ShareLine = demo => <div className="rfb-col"><What what={demo.what} /><p className="rfb-message"><bdi>{demo.text}</bdi></p><Ways demo={demo} /><Say>{demo.said}</Say></div>;
const ShareFan = demo => { const [open, setOpen] = useState(false); return <div className="rfb-col"><What what={demo.what} /><p className="rfb-message"><bdi>{demo.text}</bdi></p>
  <div className="rfb-fan" data-open={open}>{[["וואטסאפ", () => demo.send("וואטסאפ")], ["העתקה", demo.copy], ["טלגרם", () => demo.send("טלגרם")]].map(([name, run], i) => <button key={name} type="button" className="r29-btn" hidden={!open} style={{ "--i": i - 1 }} onClick={run}>{name}</button>)}<button type="button" className="rfb-seal" aria-expanded={open} onClick={() => setOpen(value => !value)}><NavigationIcon2029 name="share" size={26} /><span>שיתוף</span></button></div><Say>{demo.said}</Say></div>; };

// ─── 8 · save ────────────────────────────────────────────────────────────────────────────────────────
const SaveFoot = ({ demo }) => <><Say>{demo.says}</Say><p className="rfb-row is-foot"><label><input type="checkbox" checked={demo.bad} onChange={event => demo.setBad(event.target.checked)} />לנסות גם כשהשרת לא עונה</label>{demo.phase === "saved" || demo.phase === "failed" ? <button type="button" className="rfb-link" onClick={demo.reset}>מההתחלה</button> : null}</p></>;
const savePress = demo => ({ type: "button", onClick: demo.press, "aria-busy": demo.phase === "busy" || undefined, "data-phase": demo.phase });
const Kept = () => <div className="rfb-station"><strong>{SUBJECT}</strong><Number value={NUMBER} size="l" /></div>;
const SaveButton = demo => <div className="rfb-col"><Kept /><button className="r29-btn is-gold rfb-save" {...savePress(demo)}><NavigationIcon2029 name={demo.phase === "failed" ? "issue" : "save"} size={20} />{demo.name}</button><SaveFoot demo={demo} /></div>;
const SaveMark = demo => <div className="rfb-col"><button className="rfb-page" {...savePress(demo)}><Kept /><i aria-hidden="true" /><span>{demo.name}</span></button><SaveFoot demo={demo} /></div>;
const SaveSeal = demo => <div className="rfb-col"><Kept /><button className="rfb-wax" {...savePress(demo)}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="44" pathLength="100" /></svg><span>{demo.name}</span></button><SaveFoot demo={demo} /></div>;

// ─── 9 · research ────────────────────────────────────────────────────────────────────────────────────
const isOn = (demo, kind) => kind === "path" ? undefined : demo[kind];
const ResearchFoot = ({ demo }) => <div className="rfb-row is-foot"><Say>{demo.said}</Say>{demo.before ? <button type="button" className="rfb-link" onClick={() => demo.act("undo")}>לבטל</button> : null}</div>;
const ResearchRow = demo => <div className="rfb-col"><Kept /><div className="r29-btn-group">{DESTINATIONS.map(([kind, icon, name]) => <button key={kind} type="button" className="r29-btn is-quiet" aria-pressed={isOn(demo, kind)} onClick={() => demo.act(kind)}><NavigationIcon2029 name={icon} size={20} />{name}</button>)}</div><ResearchFoot demo={demo} /></div>;
const ResearchPlus = demo => { const [open, setOpen] = useState(false); return <div className="rfb-col"><Kept />
  <div className="rfb-fan" data-open={open}>{DESTINATIONS.map(([kind, , name], i) => <button key={kind} type="button" className="r29-btn" hidden={!open} style={{ "--i": i - 1 }} aria-pressed={isOn(demo, kind)} onClick={() => { demo.act(kind); setOpen(false); }}>{name}</button>)}<button type="button" className="rfb-seal" aria-expanded={open} aria-label="להמשיך עם הממצא" onClick={() => setOpen(value => !value)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button></div><ResearchFoot demo={demo} /></div>; };
const ResearchThreads = demo => <div className="rfb-col"><Kept /><div className="rfb-threads">{DESTINATIONS.map(([kind, icon, name]) => <button key={kind} type="button" data-has={kind === "path" ? demo.path > 0 : demo[kind]} aria-pressed={isOn(demo, kind)} onClick={() => demo.act(kind)}><i aria-hidden="true" /><b><NavigationIcon2029 name={icon} size={24} />{kind === "path" && demo.path ? <bdi>{demo.path}</bdi> : null}</b><span>{name}</span></button>)}</div><ResearchFoot demo={demo} /></div>;

// ─── 10 · dimensions ─────────────────────────────────────────────────────────────────────────────────
const View = ({ of, word }) => of === "מספר" ? <Number value={valueOf(word)} size="xl" /> : of === "אותיות" ? <Letters phrase={word} />
  : of === "שיטות" ? <span className="rfb-letters is-words">{METHODS.map(key => <span key={key}><b>{nameOf(key)}</b><bdi>{valueOf(word, key)}</bdi></span>)}</span>
    : <span className="rfb-letters is-words">{FAMILY.filter(item => item !== word).map(item => <span key={item}><b>{item}</b><bdi>{valueOf(item)}</bdi></span>)}</span>;
const Words = ({ demo }) => <div className="rfb-row">{FAMILY.map(item => <button key={item} type="button" className="rfb-word is-small" aria-pressed={demo.word === item} onClick={() => demo.setWord(item)}>{item}</button>)}</div>;
const DimensionTabs = demo => <div className="rfb-col"><Words demo={demo} /><div className="rfb-view" key={demo.dim.value}><View of={demo.dim.value} word={demo.word} /></div><div className="rfb-row is-tabs" role="radiogroup" aria-label="מימד" ref={demo.dim.box}>{DIMENSIONS.map(item => <button key={item} {...demo.dim.item(item)}>{item}</button>)}</div></div>;
const DimensionDepth = demo => { const here = DIMENSIONS.indexOf(demo.dim.value); return <div className="rfb-col"><Words demo={demo} />
  <div className="rfb-depth" role="radiogroup" aria-label="מימד" ref={demo.dim.box}>{DIMENSIONS.map((item, i) => <button key={item} {...demo.dim.item(item)} style={{ "--away": Math.abs(i - here) }}><span>{item}</span>{i === here ? <View of={item} word={demo.word} /> : null}</button>)}</div></div>; };
const DimensionOrbit = demo => { const here = DIMENSIONS.indexOf(demo.dim.value); return <div className="rfb-col"><Words demo={demo} />
  <div className="rfb-orbit" role="radiogroup" aria-label="מימד" ref={demo.dim.box} style={{ "--turn": `${-here * 90}deg` }}><i aria-hidden="true" /><div key={demo.dim.value}><View of={demo.dim.value} word={demo.word} /></div>{DIMENSIONS.map((item, i) => <span key={item} style={{ "--at": `${i * 90}deg` }}><button {...demo.dim.item(item)} className="r29-btn">{item}</button></span>)}</div></div>; };

const DEMOS = {
  focus: [useFocusDemo, [["סרט", FocusRibbon], ["טבעת", FocusRing], ["במקום", FocusInPlace]]],
  select: [useSelectDemo, [["מדליונים", SelectMedals], ["מילים", SelectWords], ["נקודות על חוט", SelectThread]]],
  step: [useStepDemo, [["חצים", StepArrows], ["שכנים", StepNeighbours], ["שביל", StepPath]]],
  return: [useReturnDemo, [["כפתור בשם המקום", ReturnNamed], ["שובל", ReturnTrail], ["הצצה לאחור", ReturnGlimpse]]],
  learn: [useLearnDemo, [["כפתור, כמו היום", LearnButton], ["המילה נפתחת", LearnWord], ["שכבת הסבר", LearnLayer]]],
  guide: [useGuideDemo, [["אור נע", GuideLight], ["שדרה", GuideSpine], ["לחישה", GuideWhisper]]],
  share: [useShareDemo, [["גלויה", ShareCard], ["שורה", ShareLine], ["מניפה", ShareFan]]],
  save: [useSaveDemo, [["כפתור", SaveButton], ["סימנייה", SaveMark], ["חותם", SaveSeal]]],
  research: [useResearchDemo, [["שורה", ResearchRow], ["פלוס אחד", ResearchPlus], ["שלושה חוטים", ResearchThreads]]],
  dimension: [useDimensionDemo, [["לשוניות", DimensionTabs], ["עומק", DimensionDepth], ["מסלול", DimensionOrbit]]],
};
export const BEHAVIOUR_FORMS = Object.freeze(Object.fromEntries(Object.entries(DEMOS).map(([id, [, forms]]) => [id, forms.map(([name]) => name)])));

const MARK = { one: "משותף", own: "עותק משלו", none: "חסר" };
function Behaviour({ item }) {
  const [useLogic, forms] = DEMOS[item.id], logic = useLogic(), stage = useKeepFocus(), form = useOne(forms.map(([name]) => name)), Form = forms.find(([name]) => name === form.value)[1];
  const mine = useChoices()[behaviourKey(item.id)], where = WHERE[item.id], rooms = kind => ROOMS.filter(room => where.rooms[room.id] === kind).map(room => room.name);
  return <article className="rfb-one" data-behaviour={item.id} aria-label={item.name}>
    <header><h3>{item.name}</h3><p>{item.does}</p></header>
    <div className="rfb-stage" data-form={form.value} {...stage}><Form {...logic} /></div>
    <div className="rfb-row is-tabs" role="radiogroup" aria-label={`צורות של ${item.name}`} ref={form.box} data-forms>{form.list.map(name => <button key={name} {...form.item(name)}>{name}</button>)}</div>
    <div className="rfb-facts">
      <div><h4>קבוע בכל צורה</h4><ul>{item.same.map(text => <li key={text}>{text}</li>)}</ul></div>
      <div><h4>היום באתר</h4><dl>{Object.entries(MARK).map(([kind, name]) => rooms(kind).length ? <div key={kind} data-kind={kind}><dt>{name}</dt><dd>{rooms(kind).join(", ")}</dd></div> : null)}</dl><p>{where.fix}.</p></div>
    </div>
    <div className="rfb-pick"><h4 id={`rfb-pick-${item.id}`}>מה לאשר כברירת מחדל?</h4><div className="r29-btn-group" role="group" aria-labelledby={`rfb-pick-${item.id}`}>{[...form.list, "כל חדר בוחר", "אף אחת"].map(value => <button key={value} type="button" className="r29-btn is-quiet" aria-pressed={mine === value} onClick={() => choose(behaviourKey(item.id), value)}>{value}</button>)}</div></div>
  </article>;
}

export default function RoyalBehaviours2029() {
  const all = useOne(BEHAVIOURS.map(item => item.id)), mine = useChoices(), [said, say] = useState("");
  const item = BEHAVIOURS.find(entry => entry.id === all.value), picked = BEHAVIOURS.filter(entry => mine[behaviourKey(entry.id)]).length;
  return <div className="rfb">
    <div className="rfb-names" role="radiogroup" aria-label="עשר ההתנהגויות" ref={all.box}>{BEHAVIOURS.map(entry => <button key={entry.id} {...all.item(entry.id)} data-done={Boolean(mine[behaviourKey(entry.id)]) || undefined}><NavigationIcon2029 name={entry.icon} size={26} /><span>{entry.name}</span></button>)}</div>
    <Behaviour key={item.id} item={item} />
    {picked ? <div className="rfb-pick"><p role="status">בחרת ב־{picked} מתוך {BEHAVIOURS.length}. {said}</p><button type="button" className="r29-btn is-primary" onClick={async () => say(await copyChoices())}>להעתיק את הבחירות</button></div> : null}
  </div>;
}
