// 337 · שלוש חלופות מלכותיות לדף טופיק חי. אותם נתונים ואותם חלקים, שלוש דרכים להיכנס אליהם.
import React, { useEffect, useRef, useState } from "react";
import { topicRecordTitle2029 } from "../../lib/research/topicLive2029.js";
import { GemExpression2029 } from "../experience2029/GemOperand2029.jsx";
import { picture } from "../research/RealityHallParts2029.jsx";
import { NumberLink2029 } from "../research/ResearchNumbers2029.jsx";
import { methodLabel } from "../../lib/gematria.js";
import { nowLabel2029 } from "../../lib/research/gematriaTime2029.js";
import { Chapter, Chosen, Ciphers, Crown, Events, Findings, Journey, Letters, Methods, Newest, OlderFindings, Part, People, Phrases, Records, Tree, YearPhrases } from "./TopicLiveParts2029.jsx";

const FIRST = 4;
// כשהביטוי הפותח הוא השם של הטופיק, האותיות הגדולות הן הכותרת והשם אינו נכתב פעמיים
const spoken = ({ opening, name }) => opening?.phrase === name;

/** נבחרים בגודל מלא, והשאר בלחיצה. חזרה לתיעוד מאוחר פותחת את כולם. */
function Picks({ docs, view, stage, first = FIRST }) {
  const [all, setAll] = useState(false), shown = all || docs.findIndex((doc) => stage.keeps(doc)) >= first ? docs : docs.slice(0, first), left = docs.length - shown.length;
  return <>{shown.map((doc) => <Chosen key={doc.id} doc={doc} view={view} stage={stage} />)}{left > 0 && <p className="tl29-more"><button type="button" className="r29-btn" onClick={() => setAll(true)}>{left === 1 ? "עוד נבחר אחד" : `עוד ${left} נבחרים`}</button></p>}</>;
}

/** עלות השחר: קריאה אחת מלמעלה למטה. מתחילים בלילה, במה שמוסתר בין האותיות, והדף מאיר ככל שמתקדמים בו.
 *  נפרדים זה מזה: האסנס (פרקים וגימטריות בלי שנה), העת הזאת, אוצר התיעודים, וגימטריות של שנים אחרות. טופיק שעוד לא נכתבו לו פרקים מוצג עם הנבחרים שלו. */
export function TopicDawn2029({ view, stage, hrefFor, year, change }) {
  const { essence, now, history } = view.places;
  if (!essence.length) return <DawnPlain view={view} stage={stage} hrefFor={hrefFor} year={year} change={change} />;
  const fresh = view.thisTime.slice(0, 8).filter(({ kind }) => kind === "record").map(({ item }) => item).filter((doc) => !view.chosen.includes(doc));
  return (
    <div className="tl29-dawn">
      <div className="tl29-night"><Letters opening={view.opening} /><Crown view={view} quiet={spoken(view)} /></div>
      <Methods view={view} />
      {essence.map((chapter, i) => <Chapter key={chapter.key} chapter={chapter} view={view} stage={stage} eager={i === 0} />)}
      <Part name="phrases" title="הגימטריות"><Phrases view={view} /></Part>
      <Part name="now" title="העת הזאת" className="tl29-now">
        <p className="tl29-note"><bdi>{nowLabel2029(view.now)}</bdi></p>
        {view.thisYear.length > 0 && <YearNow items={view.thisYear} />}
        {now.length > 0 && <Picks docs={now} view={view} stage={stage} first={2} />}
        {view.thisTime.length > 0 ? <Newest view={view} stage={stage} items={view.thisTime} limit={8} anchor={(doc) => fresh.includes(doc)} /> : <p className="tl29-none">השנה עוד לא נוסף כאן חומר. מה שיאושר יופיע לבד.</p>}
      </Part>
      {history.length > 0 && <Part name="history" title="אוצר התיעודים">
        <p className="tl29-note">התאריך הוא של התיעוד. הוא אינו הופך את הגימטריה שבו לשייכת לאותה שנה.</p>
        <Picks docs={history} view={view} stage={stage} first={2} />
      </Part>}
      {view.events.length > 0 && <Part name="events" title="סביב אירועים">
        <p className="tl29-note">בביטויים האלה אין שנה, ולכן הם אינם תלויי שנה. מועד האירוע ותאריך התיעוד רשומים בנפרד.</p>
        <Events view={view} stage={stage} hrefFor={hrefFor} />
      </Part>}
      {(view.years.length > 0 || view.written.other.length > 0) && <Part name="years" title="גימטריות של שנים אחרות">
        <p className="tl29-note">ביטויים שהשנה כתובה בהם, בעבר או בעתיד.</p>
        <YearPhrases view={view} year={year} change={change} open />
        {(view.written.other.length > 0 || view.card.findings.caveat) && <div className="tl29-findings"><OlderFindings view={view} />{view.card.findings.caveat && <p className="tl29-note">{view.card.findings.caveat}</p>}</div>}
      </Part>}
      <Part name="records" title="כל התיעודים"><Records view={view} stage={stage} hrefFor={hrefFor} skip={[...view.chosen, ...fresh]} /></Part>
      <DawnEnd view={view} stage={stage} hrefFor={hrefFor} />
    </div>
  );
}
const YearNow = ({ items }) => <ul className="tl29-sums is-now">{items.map((one) => <li key={one.id + one.method}><GemExpression2029 phrase={one.phrase} value={one.value} method={one.method} /> = <NumberLink2029 className="tl29-value" value={one.value} phrase={one.phrase} method={one.method} /> <small>{[methodLabel(one.method), one.credit].filter(Boolean).join(", ")}</small></li>)}</ul>;
const DawnEnd = ({ view, stage, hrefFor }) => (
  <>
    <div className="tl29-pair"><Part name="people" title="החוקרים"><People view={view} /></Part><Part name="ciphers" title="הצפנים"><Ciphers view={view} /></Part></div>
    <Part name="tree" title="בעץ האחד"><Tree view={view} hrefFor={hrefFor} /></Part>
    <Part name="journey" title="המסע" className="tl29-sunrise"><Journey view={view} stage={stage} hrefFor={hrefFor} /></Part>
  </>
);

function DawnPlain({ view, stage, hrefFor, year, change }) {
  const [all, setAll] = useState(false);
  const picked = all || view.chosen.findIndex((doc) => stage.keeps(doc)) >= FIRST ? view.chosen : view.chosen.slice(0, FIRST);
  const fresh = view.newest.slice(0, 7).filter(({ kind }) => kind === "record").map(({ item }) => item).filter((doc) => !picked.includes(doc));
  return (
    <div className="tl29-dawn">
      <div className="tl29-night"><Letters opening={view.opening} /><Crown view={view} quiet={spoken(view)} /></div>
      <Findings view={view} />
      <Part name="chosen" title="הנבחרים">
        {picked.map((doc, i) => <Chosen key={doc.id} doc={doc} view={view} stage={stage} eager={i === 0} />)}
        {picked.length < view.chosen.length && <p className="tl29-more"><button type="button" className="r29-btn" onClick={() => setAll(true)}>עוד {view.chosen.length - picked.length} נבחרים</button></p>}
      </Part>
      <Part name="new" title="החדש ביותר"><Newest view={view} stage={stage} anchor={(doc) => fresh.includes(doc)} /></Part>
      <Part name="phrases" title="הגימטריות"><Phrases view={view} year={year} change={change} /></Part>
      <Part name="records" title="התיעודים"><Records view={view} stage={stage} hrefFor={hrefFor} skip={[...view.chosen, ...fresh]} /></Part>
      <DawnEnd view={view} stage={stage} hrefFor={hrefFor} />
    </div>
  );
}

const GATES = [["chosen", "נבחרים", "הנבחרים"], ["new", "חדש", "החדש ביותר"], ["records", "תיעודים", "התיעודים"], ["phrases", "גימטריות", "הגימטריות"], ["people", "חוקרים", "החוקרים"], ["ciphers", "צפנים", "הצפנים"], ["tree", "העץ", "בעץ האחד"], ["journey", "מסע", "המסע"]];
/** השעון: המספר במרכז, ושמונה שערים סביבו. שער אחד פתוח בכל רגע, והבחירה נשמרת בכתובת. */
export function TopicClock2029({ view, stage, hrefFor, part, change, year }) {
  const open = GATES.some(([key]) => key === part) ? part : "chosen", at = GATES.findIndex(([key]) => key === open), body = useRef(null), asked = useRef(false);
  const hour = Math.floor(view.root / 100), minute = view.root % 100, clock = view.root >= 100 && hour >= 1 && hour <= 23 && minute < 60;
  useEffect(() => { if (asked.current && body.current.getBoundingClientRect().top > window.innerHeight * 0.62) body.current.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" }); }, [open]);
  return (
    <div className="tl29-clock">
      <div className="tl29-dialside">
        <Letters opening={view.opening} /><Crown view={view} medal={false} quiet={spoken(view)} />
        <div className="tl29-dial" style={{ "--turn": `${at * 45}deg` }}>
          <svg viewBox="0 0 400 400" aria-hidden="true" focusable="false">
            <circle className="is-rim" cx="200" cy="200" r="148" /><circle className="is-inner" cx="200" cy="200" r="104" />
            {Array.from({ length: 60 }, (_, i) => <line key={i} className={i % 5 ? undefined : "is-hour"} x1="200" x2="200" y1={i % 5 ? 60 : 58} y2={i % 5 ? 64 : 70} transform={`rotate(${i * 6} 200 200)`} />)}
            {clock && <><path className="is-hand" d="M196 200 200 122 204 200Z" transform={`rotate(${((hour % 12) + minute / 60) * 30} 200 200)`} /><path className="is-hand" d="M197 200 200 100 203 200Z" transform={`rotate(${minute * 6} 200 200)`} /></>}
          </svg>
          <i className="tl29-ray" aria-hidden="true" />
          <NumberLink2029 value={view.root} className="r29-medal tl29-heart" data-long={view.root > 999 || undefined} />
          {GATES.map(([key, short, name], i) => <button key={key} type="button" className="tl29-gate" aria-pressed={key === open} aria-label={name} style={{ "--at": `${i * 45}deg` }} onClick={() => { asked.current = true; change({ part: key }); }}><span className="r29-medal"><span>{short}</span></span></button>)}
        </div>
      </div>
      <div className="tl29-inside" ref={body}>
        <Part name={open} title={GATES[at][2]}>
          {open === "chosen" ? <>{view.chosen.map((doc, i) => <Chosen key={doc.id} doc={doc} view={view} stage={stage} eager={i === 0} />)}<Findings view={view} /></>
            : open === "new" ? <Newest view={view} stage={stage} limit={16} anchor={() => true} /> : open === "records" ? <Records view={view} stage={stage} hrefFor={hrefFor} />
              : open === "phrases" ? <Phrases view={view} step={16} year={year} change={change} /> : open === "people" ? <People view={view} /> : open === "ciphers" ? <Ciphers view={view} />
                : open === "tree" ? <Tree view={view} hrefFor={hrefFor} /> : <Journey view={view} stage={stage} hrefFor={hrefFor} />}
        </Part>
      </div>
    </div>
  );
}

/** הפרגוד: הווילון נפתח על התיעוד הנבחר, ומתחתיו שולחן המחקר שבו הכול גלוי יחד. */
export function TopicVeil2029({ view, stage, hrefFor, at, change, year }) {
  const index = Math.max(0, view.chosen.findIndex((doc) => doc.ids.includes(at))), doc = view.chosen[index], go = (n) => change({ at: view.chosen[(n + view.chosen.length) % view.chosen.length].id });
  const fresh = view.newest.slice(0, 6).filter(({ kind }) => kind === "record").map(({ item }) => item).filter((one) => one !== doc);
  return (
    <div className="tl29-veil">
      <Crown view={view} />
      {doc && <div className="tl29-stage">
        <i className="tl29-curtain" data-side="start" aria-hidden="true" /><i className="tl29-curtain" data-side="end" aria-hidden="true" />
        <Chosen key={doc.id} doc={doc} view={view} stage={stage} eager />
      </div>}
      {view.chosen.length > 1 && <div className="tl29-picks" role="group" aria-label="הנבחרים">
        <button type="button" className="r29-btn is-quiet" onClick={() => go(index - 1)}>הקודם</button>
        <div>{view.chosen.map((one, i) => <button key={one.id} type="button" aria-pressed={i === index} aria-label={`נבחר ${i + 1}, ${topicRecordTitle2029(one)}`} onClick={() => go(i)}>{one.url ? <img src={picture(one, 160)} alt="" loading="lazy" decoding="async" /> : i + 1}</button>)}</div>
        <button type="button" className="r29-btn is-quiet" onClick={() => go(index + 1)}>הבא</button>
      </div>}
      <div className="tl29-table">
        <Part name="new" title="החדש ביותר"><Newest view={view} stage={stage} limit={6} anchor={(one) => fresh.includes(one)} /></Part>
        <Part name="phrases" title="הגימטריות"><Letters opening={view.opening} /><Phrases view={view} step={6} year={year} change={change} /></Part>
        <div><Part name="people" title="החוקרים"><People view={view} /></Part><Part name="ciphers" title="הצפנים"><Ciphers view={view} /></Part></div>
      </div>
      <Findings view={view} />
      <Part name="tree" title="בעץ האחד"><Tree view={view} hrefFor={hrefFor} /></Part>
      <Part name="journey" title="המסע"><Journey view={view} stage={stage} hrefFor={hrefFor} /></Part>
      <Part name="records" title="התיעודים"><Records view={view} stage={stage} hrefFor={hrefFor} skip={[doc, ...fresh]} /></Part>
    </div>
  );
}
