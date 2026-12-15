import React, { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GemValue2029 } from "./GemOperand2029.jsx";
import "./river16Story2029.css";

// Editorial captions from River16. This view is mounted only for the admitted gallery family.
const Family = React.lazy(() => import("./media/river16/Family.jsx"));
const sources = [
  "https://www.calcalist.co.il/local_news/article/rjetl9xage",
  "https://www.walla.co.il/news/israel/383964988",
  "https://israelielections.com/social/2026-12-09/",
];
const values = [16, 160, 1600, 16];
const copy = [
  [
    ["שוב ושוב, 16 מופיע במציאות","הטקס בכנסת נקבע ל־16:00","כלכליסט","10 בנובמבר · השבעת הכנסת","שעת הפתיחה שנקבעה לטקס בכנסת ה־26."],
    ["מהשעה אל הגשם","160% מהממוצע לתקופה","וואלה","7 בדצמבר · משקעים","כמות המשקעים בישראל הגיעה ל־160% מהממוצע לתקופה."],
    ["ומה הופיע בחישוב הגיוס?","הפרש של 1,600 לפי עמית סגל","ארכיון הפוסט","9 בדצמבר · חישוב של עמית סגל","בחישוב על מתווה הגיוס הופיעה תוספת של 1,600 מתגייסים חרדים."],
    ["16 · 160 · 1,600","את הדמיון אנחנו קוראים כרמז","לכל המקורות"]
  ], [
    ["16 keeps appearing in reality","The Knesset ceremony was set for 16:00","Calcalist","10 November · Knesset","The opening of the 26th Knesset was set for 16:00."],
    ["From time to rainfall","160% of the average for the period","Walla","7 December · Rainfall","Rainfall in Israel reached 160% of the average for the period."],
    ["What did the calculation show?","A difference of 1,600, per Amit Segal","Post archive","9 December · Amit Segal","Segal calculated an additional 1,600 ultra-Orthodox recruits."],
    ["16 · 160 · 1,600","We read the pattern as a hint","All sources"]
  ]
];
const icons = [
  <><circle cx="14" cy="14" r="11"/><path d="M14 5v9l6 3.5"/></>,
  <path d="M14 2Q5 12 5 17a9 9 0 0 0 18 0Q23 12 14 2M9 17q0 4 4 5"/>,
  <path d="M6 3h16v22H6zM10 9h8M10 14h8M10 19h5"/>
];

export default function River16Story2029({ family, hidden, browse }) {
  const [en, language] = useState(false);
  const [step, setStep] = useState(0);
  const [open, expand] = useState(false);
  const [paused, stop] = useState(false);
  const [focus, reading] = useState(false);
  const trigger = useRef(null);
  const start = useRef(null);
  const rows = copy[Number(en)];
  const value = values[step];
  const location = useLocation();
  const navigate = useNavigate();
  const match = /^#river16(?:-(10|[0-9]))?$/.exec(location.hash);
  function back() {
    if (location.state?.river16Return) navigate(-1);
    else navigate({pathname:location.pathname, search:location.search, hash:""}, {replace:true,preventScrollReset:true});
  }
  const hold = match || paused || hidden || open || focus;
  const label = (he, english) => en ? english : he;
  const move = delta => setStep(s => (s + delta + rows.length) % rows.length);
  function close() {
    expand(false);
    trigger.current?.focus({ preventScroll: true });
    trigger.current?.scrollIntoView({block:"nearest"});
  }
  return <section className="river16-story" data-discovery-ticker={family.id} lang={en?"en":"he"} dir={en?"ltr":"rtl"}
    aria-label={label("זרם המציאות","Reality Stream")}
    onKeyDown={e => { if (!match && open && e.key === "Escape") close(); }}
    onFocus={e => reading(e.target.matches(":focus-visible"))}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) reading(false); }}>
    {match && <React.Suspense fallback={<span role="status">{label("פותח תחנות…","Loading…")}</span>}>
      <Family index={Number(match[1] ?? -1)} en={en} back={back} href={family.href}/>
    </React.Suspense>}
    <div id="r16-ticker" className={hold?"hold":""}>
      <div className="r16-tabs">
        <strong>{label("זרם המציאות","Reality Stream")}</strong>
        <button onClick={browse}>{label("עוד בעת הזאת","More discoveries")}</button>
        <button className="r16-lang r29-btn is-icon is-quiet" aria-label={label("English","עברית")} onClick={() => language(!en)}>{label("EN","עב")}</button>
      </div>
      <div id="r16-tease" onTouchStart={e => start.current=e.touches[0].clientX}
        onTouchEnd={e => { const dx=e.changedTouches[0].clientX-start.current; if(Math.abs(dx)>42) move(dx>0?1:-1); }}>
        <GemValue2029 id="r16-gem" value={value}><b dir="ltr" style={{fontSize:step===2?"5.6cqw":step===1?"7cqw":"9cqw"}}>{value.toLocaleString("en-US")}</b></GemValue2029>
        <button ref={trigger} aria-expanded={open} aria-controls="r16-river" onClick={() => expand(!open)}>
          <span key={step} className="r16-line"><strong>{rows[step][0]}</strong><span id="r16-example">{rows[step][1]}</span></span>
          <span id="r16-ask">{open ? label("סגירת הנהר","Close stream") : label("איפה עוד הופיע 16?","Where else did 16 appear?")} {open?"⌃":"⌄"}</span>
        </button>
      </div>
      <div className="r16-tools">
        <button aria-label={label("הקודם","Previous")} onClick={()=>move(-1)}>{label("→","←")}</button>
        <span className="r16-dots">{rows.map((_,i)=><i key={i} className={step===i?"lit":""}/>)}</span>
        <button aria-label={label("הבא","Next")} onClick={()=>move(1)}>{label("←","→")}</button>
        {step===3 ? <Link preventScrollReset state={{river16Return:true}} to={location.search+"#river16"}>{rows[step][2]}</Link> : <a href={sources[step]} target="_blank" rel="noopener noreferrer">{rows[step][2]} ←</a>}
        <button className="r29-btn is-icon is-quiet" aria-label={paused?label("המשך","Play"):label("השהיה","Pause")} onClick={()=>stop(!paused)}><span><svg viewBox="0 0 16 16" aria-hidden="true"><path d={paused?"M4 2L14 8L4 14Z":"M3 2H6V14H3ZM10 2H13V14H10Z"}/></svg></span></button>
      </div>
      <div key={step} id="r16-timer" onAnimationEnd={()=>{if(!hold) move(1);}}/>
    </div>
    <section id="r16-river" inert={open?undefined:true} className={open?"open":""}>
      <div id="r16-inside"><div id="r16-stations">
<svg id="r16-water" viewBox="0 0 110 340" preserveAspectRatio="none"><defs><path id="r16-flow" pathLength="1" d="M63 0C63 40 61 63 61 67C61 119 34 135 49 175S72 228 61 278Q55 306 4 339"/><filter id="r16-blur" x="-100%" width="300%" height="160%" y="-30%"><feGaussianBlur stdDeviation="4"/></filter></defs><g fill="none"><use href="#r16-flow" stroke="#3387e9" strokeWidth="9" filter="url(#r16-blur)" opacity=".55"/><use href="#r16-flow" stroke="#76bbf8" strokeWidth=".7" x="5" opacity=".6"/><use href="#r16-flow" stroke="#76bbf8" strokeWidth=".7" x="-5" opacity=".6"/><use id="r16-current" href="#r16-flow" stroke="#dfaf59" strokeWidth="2"/><use id="r16-spark" href="#r16-flow" stroke="#fff6cb" strokeWidth="3" strokeLinecap="round"/></g></svg>        {sources.map((url,i)=><div className="station" key={url} style={{"--wait":(0.18+i*.42)+"s"}}>
          <span className="coin"><svg aria-hidden="true" viewBox="0 0 28 28">{icons[i]}</svg></span>
          <em>{rows[i][3]}</em><h3 dir="ltr"><GemValue2029 value={values[i]}>{["16:00","160%","1,600"][i]}</GemValue2029></h3>
          <p>{rows[i][4]}</p>
          <Link className="r16-quick" preventScrollReset state={{river16Return:true}} to={location.search+"#river16-"+[1,5,6][i]}>{label("למקור ולתיעוד ←","Evidence and source →")}</Link>
        </div>)}
      </div>
      <div id="r16-meaning"><strong>{label("מה מחבר בין התחנות?","What connects the clues?")}</strong>
        <div id="r16-math" dir="ltr">16 <span>× 10 →</span> 160 <span>× 10 →</span> 1,600</div>
        <p>{label("בכל צעד המספר גדל פי עשרה. את החזרה הזאת אנחנו קוראים כרמז.","Each step multiplies by ten. We read the pattern as a hint.")}</p>
        <Link id="r16-full" preventScrollReset state={{river16Return:true}} to={location.search+"#river16"}>{label("לזרם המלא של 16 ←","Full stream of 16 →")}</Link>
        <button id="r16-close" onClick={close}>{label("סגירת הנהר ⌃","Close stream ⌃")}</button>
      </div></div>
    </section>
  </section>;
}
