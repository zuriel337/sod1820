// 337 · שלוש חלופות מלכותיות לדף טופיק חי. אותם נתונים ואותם חלקים, שלוש דרכים להיכנס אליהם.
import React, { useEffect, useRef, useState } from "react";
import { topicRecordTitle2029 } from "../../lib/research/topicLive2029.js";
import { picture } from "../research/RealityHallParts2029.jsx";
import { NumberLink2029 } from "../research/ResearchNumbers2029.jsx";
import { Chosen, Ciphers, Crown, Findings, Journey, Letters, Newest, Part, People, Phrases, Records, Tree } from "./TopicLiveParts2029.jsx";

const FIRST = 4;
// כשהביטוי הפותח הוא השם של הטופיק, האותיות הגדולות הן הכותרת והשם אינו נכתב פעמיים
const spoken = ({ opening, name }) => opening?.phrase === name;

/** עלות השחר: קריאה אחת מלמעלה למטה. מתחילים בלילה, במה שמוסתר בין האותיות, והדף מאיר ככל שמתקדמים בו. */
export function TopicDawn2029({ view, stage, hrefFor }) {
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
      <Part name="phrases" title="הגימטריות"><Phrases view={view} /></Part>
      <Part name="records" title="התיעודים"><Records view={view} stage={stage} hrefFor={hrefFor} skip={[...view.chosen, ...fresh]} /></Part>
      <div className="tl29-pair"><Part name="people" title="החוקרים"><People view={view} /></Part><Part name="ciphers" title="הצפנים"><Ciphers view={view} /></Part></div>
      <Part name="tree" title="בעץ האחד"><Tree view={view} hrefFor={hrefFor} /></Part>
      <Part name="journey" title="המסע" className="tl29-sunrise"><Journey view={view} stage={stage} hrefFor={hrefFor} /></Part>
    </div>
  );
}

const GATES = [["chosen", "נבחרים", "הנבחרים"], ["new", "חדש", "החדש ביותר"], ["records", "תיעודים", "התיעודים"], ["phrases", "גימטריות", "הגימטריות"], ["people", "חוקרים", "החוקרים"], ["ciphers", "צפנים", "הצפנים"], ["tree", "העץ", "בעץ האחד"], ["journey", "מסע", "המסע"]];
/** השעון: המספר במרכז, ושמונה שערים סביבו. שער אחד פתוח בכל רגע, והבחירה נשמרת בכתובת. */
export function TopicClock2029({ view, stage, hrefFor, part, change }) {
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
              : open === "phrases" ? <Phrases view={view} step={16} /> : open === "people" ? <People view={view} /> : open === "ciphers" ? <Ciphers view={view} />
                : open === "tree" ? <Tree view={view} hrefFor={hrefFor} /> : <Journey view={view} stage={stage} hrefFor={hrefFor} />}
        </Part>
      </div>
    </div>
  );
}

/** הפרגוד: הווילון נפתח על התיעוד הנבחר, ומתחתיו שולחן המחקר שבו הכול גלוי יחד. */
export function TopicVeil2029({ view, stage, hrefFor, at, change }) {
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
        <div>{view.chosen.map((one, i) => <button key={one.id} type="button" aria-pressed={i === index} aria-label={`נבחר ${i + 1}, ${topicRecordTitle2029(one)}`} onClick={() => go(i)}><img src={picture(one, 160)} alt="" loading="lazy" decoding="async" /></button>)}</div>
        <button type="button" className="r29-btn is-quiet" onClick={() => go(index + 1)}>הבא</button>
      </div>}
      <div className="tl29-table">
        <Part name="new" title="החדש ביותר"><Newest view={view} stage={stage} limit={6} anchor={(one) => fresh.includes(one)} /></Part>
        <Part name="phrases" title="הגימטריות"><Letters opening={view.opening} /><Phrases view={view} step={6} /></Part>
        <div><Part name="people" title="החוקרים"><People view={view} /></Part><Part name="ciphers" title="הצפנים"><Ciphers view={view} /></Part></div>
      </div>
      <Findings view={view} />
      <Part name="tree" title="בעץ האחד"><Tree view={view} hrefFor={hrefFor} /></Part>
      <Part name="journey" title="המסע"><Journey view={view} stage={stage} hrefFor={hrefFor} /></Part>
      <Part name="records" title="התיעודים"><Records view={view} stage={stage} hrefFor={hrefFor} skip={[doc, ...fresh]} /></Part>
    </div>
  );
}
