import React, { useRef, useState } from "react";
import StepArrow2029 from "./StepArrow2029.jsx";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useFeatureState } from "../../lib/featureState.js";
import { GemValue2029 } from "./GemOperand2029.jsx";
import { ROYAL_SHELL_PREVIEW } from "./royalShellPreview2029.js";
import { TICKER_PROMO, versesForHour, versesSeconds } from "./tickerVerses2029.js";
import "./river16Story2029.css";

// Editorial captions from River16. This view is mounted only for the admitted gallery family.
const loadFamily = () => import("./media/river16/Family.jsx");
const Family = React.lazy(loadFamily);
const RiverContents = React.lazy(() => loadFamily().then(m => ({ default: m.RiverContents })));
const sources = [
  "https://www.calcalist.co.il/local_news/article/rjetl9xage",
  "https://www.walla.co.il/news/israel/383964988",
  "https://israelielections.com/social/2026-12-09/",
];
const values = [16, 160, 1600, 16];
const copy = [
  [
    ["שוב ושוב, 16 מופיע במציאות", "הטקס בכנסת נקבע ל־16:00", "כלכליסט"],
    ["מהשעה אל הגשם", "160% מהממוצע לתקופה", "וואלה"],
    ["ומה הופיע בחישוב הגיוס?", "הפרש של 1,600 לפי עמית סגל", "ארכיון הפוסט"],
    ["16 · 160 · 1,600", "את הדמיון אנחנו קוראים כרמז", "לכל המקורות"]
  ],
  [
    ["16 keeps appearing in reality", "The Knesset ceremony was set for 16:00", "Calcalist"],
    ["From time to rainfall", "160% of the average for the period", "Walla"],
    ["What did the calculation show?", "A difference of 1,600, per Amit Segal", "Post archive"],
    ["16 · 160 · 1,600", "We read the pattern as a hint", "All sources"]
  ]
];
// Protected review of the approved flow15 stories. No publication or feed writes.
const matrixSource="/codes/אזנקוט-12369";
const electionSource="/post/sharshar-elections-redemption-hints-draft?unit=yamin-smol-2026-5787-1237-1158#yamin-smol-2026-5787-1237-1158";
const verses=["https://www.sefaria.org/Numbers.9.11?lang=he","/post/government-38-sworn-in-hints-20261210","https://www.sefaria.org/Isaiah.54.3?lang=he"];
const editorial=[[[
['בפיתוח','כאן נבנית מערכת חדשה<br>לחקר <em>הצופן התנ״כי</em>'],
['האתר בבנייה','אתם עוד לא רואים הכול, אבל<br>מתחת לפני השטח מתרחשת<br>כאן <em>בנייה מסיבית</em>'],
['החזון שלנו','לבנות את מערכת הצופן<br>התנ״כי <em>המתקדמת בעולם</em>'],
['בינה מלאכותית · AI','בינה מלאכותית תסייע<br>לזהות קשרים בין פסוקים'],
['כך זה ייראה','נבחר מילה ונראה איך<br>האותיות <em>מתחברות במטריצה</em>']
],[['הצופן התנ״כי · יניב לוי','אזנקוט','שש אותיות בדילוג לאחור','למטריצה',matrixSource],
['בין כל שתי אותיות','12,369','אותיות בדילוג של יניב לוי','למטריצה',matrixSource],
['הרצף בשורה הסמוכה','הערבים יעשו אתו','מתוך ״בין הערבים יעשו אתו״','לפסוק',verses[0]],
['במדבר ט׳, י״א','בין הערבים','הפסוק עוסק בזמן הקרבת הפסח','לסרטון',verses[1]]],
[['ישעיהו נ״ד, ג׳','״כי ימין ושמאול תפרצי״','מכאן מתחיל החישוב של יניב לוי','לפסוק',verses[2]],
['מילוי · יניב לוי','ימין ושמאול תפרצי','226 + 669 + 1,131 = 2,026','לפוסט 5107',electionSource],
['ריבוע · יניב לוי','תפרצי בתשפ״ז','3,110 + 2,677 = 5,787','לחישוב',electionSource],
['','אנחנו רואים שהשנה הזאת בסימן של פריצה של השמאל','','למקור בפוסט',electionSource],
['','עם ישראל לא מפחד משום דבר','כי הבורא מנהיג אותו','לרקע בפוסט',electionSource]]],[[
['In development','We’re building a new way<br>to explore the <em>Bible Code</em>'],
['Under construction','You can’t see it all yet.<br><em>Major work</em> is underway<br>behind the scenes.'],
['Our vision','To build <em>the world’s most<br>advanced</em> Bible Code system'],
['AI','AI will help uncover<br>connections between verses'],
['How it works','Pick a word and watch its<br>letters <em>connect in the grid</em>']
],[['Bible code · Yaniv Levi','Eizenkot','Six letters read backwards at equal intervals','Matrix',matrixSource],
['Letter interval','12,369','Yaniv Levi’s skip distance','Matrix',matrixSource],
['The adjacent line','Ha’aravim ya’asu oto','An excerpt from Numbers 9:11','Verse',verses[0]],
['Numbers 9:11','At twilight','The time of the Passover offering','Video',verses[1]]],
[['Isaiah 54:3','“You shall spread out to the right and to the left”','Yaniv Levi’s starting point','Verse',verses[2]],
['Letter names · Yaniv Levi','Right and left you shall spread out','226 + 669 + 1,131 = 2,026','Post 5107',electionSource],
['Square · Yaniv Levi','Breakthrough in 5787','3,110 + 2,677 = 5,787','Calculation',electionSource],
['','We see this year as a time of breakthrough for the left.','','Source post',electionSource],
['','The people of Israel fear nothing','The Creator leads them','Background',electionSource]]]];
// Keep the other three animated panels off the critical path of the first story.
const EditorialSlides = React.lazy(() => import("./media/river16/Slides.jsx"));

// The closed bar: a running ticker of verses. The line is far longer than the bar, so two copies make a seamless loop. It holds under the mouse or keyboard focus, in a hidden
// tab and off screen. With reduced motion one whole verse stands still instead.
function FoldVerses({ hold, still }) {
  const [verses] = useState(() => versesForHour(new Date().getHours()));
  const [away, setAway] = useState(false);
  const books = useFeatureState("lock_books", { requireFlag: true });
  const box = useRef(null);
  React.useEffect(() => {
    if (still || !box.current || typeof IntersectionObserver === "undefined") return undefined;
    const watch = new IntersectionObserver(entries => setAway(!entries[entries.length - 1].isIntersecting));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [still]);
  const line = verse => <span key={verse.ref} className="r16-verse">{verse.text} <cite>{verse.ref}</cite></span>;
  const promo = !books.loading && books.allowed ? <span key="promo" className="r16-verse r16-promo">{TICKER_PROMO.text} <b>{TICKER_PROMO.ref}</b></span> : null;
  return <span ref={box} className={still ? "r16-verses still" : "r16-verses"} lang="he" dir="rtl" aria-hidden="true">
    {still ? line(verses[0]) : <span className="r16-run" dir="ltr" style={{ animationDuration: `${versesSeconds(promo ? [...verses, TICKER_PROMO] : verses)}s`, animationPlayState: hold || away ? "paused" : "running" }}>
      {[0, 1].map(copy => <span key={copy} dir="rtl">{verses.slice(0, TICKER_PROMO.after).map(line)}{promo}{verses.slice(TICKER_PROMO.after).map(line)}</span>)}
    </span>}
  </span>;
}

export default function River16Story2029({ family, hidden, still = false, browse }) {
  const [en, language] = useState(false);
  // Royal shell: the stream is shown as one compact bar; one press opens the whole block, with every control it already had.
  const [fold, setFold] = useState(ROYAL_SHELL_PREVIEW);
  const [over, setOver] = useState(false);
  const [step, setStep] = useState(0);
  // null defers the river until first use. Keep the stations mounted during collapse.
  const [river, setRiver] = useState(null);
  const open = Boolean(river);
  const [paused, stop] = useState(false);
  const [focus, reading] = useState(false);
  const opener = useRef(null);
  const start = useRef(null);
  const [mode, setMode] = useState(1); // the ticker opens on the Bible code (ZURIEL 18.12.2026)
  const tabs=en?["Reality","Building","Eizenkot","5787"]:["זרם המציאות","הצופן בבנייה","אזנקוט בצופן","תפרצי בתשפ״ז"];
  const rows = mode===0?copy[Number(en)]:editorial[Number(en)][mode-1];
  function choose(i){if (open) setRiver(false); setStep(0);setMode(i)}
  function advance(){if(step===rows.length-1)choose((mode+1)%4);else move(1)}

  const value = values[step];
  const location = useLocation();
  const navigate = useNavigate();
  const match = /^#river16(?:-(10|[0-9]))?$/.exec(location.hash);
  // A press on the book's line goes to the book; anywhere else on the bar opens the stream, as before.
  function pressFold(event) {
    if (!fold || !event?.target?.closest?.(".r16-promo")) return setFold(!fold);
    const row = document.getElementById(TICKER_PROMO.anchor);
    if (row) row.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    else navigate(TICKER_PROMO.to);
  }
  function back() {
    if (location.state?.river16Return) navigate(-1);
    else navigate({pathname:location.pathname, search:location.search, hash:""}, {replace:true,preventScrollReset:true});
  }
  const hold = match || paused || hidden || open || focus;
  const label = (he, english) => en ? english : he;
  const move = delta => setStep(s => (s + delta + rows.length) % rows.length);
  function close() {
    setRiver(false);
    const control = opener.current;

    control?.focus({ preventScroll: true });
    control?.scrollIntoView({block:"nearest"});
  }
  function toggleRiver(event) {
    if (open) return close();
    opener.current = event.currentTarget;
    if (mode !== 0) choose(0);
    setRiver(true);
  }
  return <section className="river16-story" data-discovery-ticker={family.id} lang={en?"en":"he"} dir={en?"ltr":"rtl"} data-fold={ROYAL_SHELL_PREVIEW ? String(fold && !match) : undefined}
    aria-label={label("זרם המציאות","Reality Stream")}
    onKeyDown={e => { if (!match && open && e.key === "Escape") close(); }}
    onFocus={e => reading(e.target.matches(":focus-visible"))}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) reading(false); }}>
    {ROYAL_SHELL_PREVIEW && !match ? <button type="button" className="r16-fold" aria-expanded={!fold} aria-label={fold ? label("פסוקים. פתיחת זרם המציאות","Verses. Open the Reality stream") : undefined} aria-controls="r16-ticker" onClick={pressFold}
      onPointerEnter={e => setOver(e.pointerType === "mouse")} onPointerLeave={() => setOver(false)}>
      {fold ? <FoldVerses hold={over || focus || hidden || paused} still={still} /> : <>
        <b dir="ltr">{value.toLocaleString("en-US")}</b>
        <span><strong>{label("זרם המציאות","Reality stream")}</strong> · {rows[step][0]}</span>
        <small>{label("11 תיעודים","11 records")}</small>
      </>}
      <em aria-hidden="true">{fold ? "⌄" : "⌃"}</em>
    </button> : null}
    {match && <React.Suspense fallback={<span role="status">{label("פותח תחנות…","Loading…")}</span>}>
      <Family index={Number(match[1] ?? -1)} en={en} back={back} href={family.href}/>
    </React.Suspense>}
    <div id="r16-ticker" className={hold?"hold":""}>
      <div className="r16-tabs">
        {tabs.map((name,i)=><button key={i} aria-pressed={mode===i} onClick={()=>choose(i)}>{name}</button>)}
        <button className="r16-lang r29-btn is-icon is-quiet" aria-label={label("English","עברית")} onClick={() => language(!en)}>{label("EN","עב")}</button>
      </div>
      <div className="r16-folio" key={mode} onTouchStart={e=>{if(mode)start.current=e.touches[0].clientX}} onTouchEnd={e=>{if(mode&&start.current!=null){const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>42)move(dx>0?1:-1);start.current=null}}}>
      {mode ? <React.Suspense fallback={<div className="r16-loading" role="status" aria-live="polite">{label("טוען…","Loading…")}</div>}>
        <EditorialSlides mode={mode} step={step} hold={hold} entry={rows[step]} en={en} />
      </React.Suspense>:<div id="r16-tease" onTouchStart={e => start.current=e.touches[0].clientX}
        onTouchEnd={e => { const dx=e.changedTouches[0].clientX-start.current; if(Math.abs(dx)>42) move(dx>0?1:-1); }}>
        <GemValue2029 id="r16-gem" value={value}><b dir="ltr" style={{fontSize:step===2?"5.6cqw":step===1?"7cqw":"9cqw"}}>{value.toLocaleString("en-US")}</b></GemValue2029>
        <button aria-expanded={open} aria-controls="r16-river" onClick={toggleRiver}>
          <span key={step} className="r16-line"><strong>{rows[step][0]}</strong><span id="r16-example">{rows[step][1]}</span></span>
          <span id="r16-ask">{open ? label("סגירת הנהר","Close stream") : label("איפה עוד הופיע 16?","Where else did 16 appear?")} {open?"⌃":"⌄"}</span>
        </button>
      </div>}
      </div>
      <div className="r16-tools">
        <button aria-label={label("הקודם","Previous")} onClick={()=>move(-1)}><StepArrow2029 to="previous" ltr={Boolean(en)} /></button>
        <span className="r16-dots">{rows.map((_,i)=><i key={i} className={step===i?"lit":""}/>)}</span>
        <button aria-label={label("הבא","Next")} onClick={()=>move(1)}><StepArrow2029 to="next" ltr={Boolean(en)} /></button>
        {mode===1?<a href="/#home-newsletter">{label("הרשמה לעדכונים","Subscribe")}</a>:mode>1?<a href={rows[step][4]} target="_blank" rel="noopener noreferrer">{rows[step][3]} ←</a>:step===3 ? <Link preventScrollReset state={{river16Return:true}} to={location.search+"#river16"}>{rows[step][2]}</Link> : <a href={sources[step]} target="_blank" rel="noopener noreferrer">{rows[step][2]} ←</a>}
        <button className="r29-btn is-icon is-quiet" aria-label={paused?label("המשך","Play"):label("השהיה","Pause")} onClick={()=>stop(!paused)}><span><svg viewBox="0 0 16 16" aria-hidden="true"><path d={paused?"M4 2L14 8L4 14Z":"M3 2H6V14H3ZM10 2H13V14H10Z"}/></svg></span></button>
      </div>
      <div className="r16-entry-row">
        <button type="button" className="river-entry" aria-expanded={open} aria-controls="r16-river" onClick={toggleRiver}>
          {family.cover && <img src={family.cover} width="43" height="43" decoding="async" alt="" />}
          <span><b>{open ? label("סגירת נהר הרמזים","Close stream") : label("לכל נהר הרמזים","Open the full stream")}</b>
            <small>{label("משפחת 16 · 11 תיעודים","Family 16 · 11 records")}</small></span>
          <em aria-hidden="true">{open ? "⌃" : "⌄"}</em>
        </button>
        <button className="r16-browse" onClick={browse}>{label("עוד בעת הזאת","More discoveries")}</button>
      </div>
      <div key={mode+":"+step} id="r16-timer" onAnimationEnd={()=>{if(!hold)advance();}}/>
    </div>
    <section id="r16-river" inert={open?undefined:true} className={open?"open":""}>
      <div id="r16-inside">
        {river !== null && <React.Suspense fallback={<p role="status">{label("פותח תיעודים…","Loading…")}</p>}>
          <RiverContents en={en} label={label} values={values} close={close} search={location.search} showRecords={open && !match} />
        </React.Suspense>}
      </div>
    </section>
  </section>;
}
