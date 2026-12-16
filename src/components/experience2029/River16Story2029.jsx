import React, { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GemValue2029 } from "./GemOperand2029.jsx";
import "./river16Story2029.css";

// Editorial captions from River16. This view is mounted only for the admitted gallery family.
const loadFamily = () => import("./media/river16/Family.jsx");
const Family = React.lazy(loadFamily);
const FamilyRecords = React.lazy(() => loadFamily().then(m => ({ default: m.FamilyRecords })));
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
function Construction({step,hold,entry,en}){
 const canvas=useRef(null);
 React.useEffect(()=>{
 const c=canvas.current.getContext("2d"); if(!c)return;
 const cl=x=>Math.max(0,Math.min(1,x)),tau=Math.PI*2,T=5.5;
 function line(x,y,a,b,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function draw(t){
const k=Math.floor(t/T)%5,p=t%T,alpha=cl(p*3+.16)*cl((T-p)*3),entry=(1-cl(p/.7))**3;
c.setTransform(3,0,0,3,0,0);c.clearRect(0,0,390,94);
for(let i=0;i<55;i++){let q=(t*.13+i*.618)%1;dot(396-q*130,46+Math.sin(i*2.1+q*4)*42,.55+(i%4)*.13,'rgba(255,211,131,'+(.5*Math.sin(q*Math.PI))+')')}
if(k===1)return;
c.save();c.translate(339+entry*35,46);c.globalAlpha=alpha;
let gold='#ffd57b',g=c.createRadialGradient(-8,-8,0,0,0,41);g.addColorStop(0,'#173b6f');g.addColorStop(.85,'#081730');g.addColorStop(1,'#020713');dot(0,0,40,g);
for(let i=0;i<56;i++){let a=tau*i/56+t*.12;line(37*Math.cos(a),37*Math.sin(a),40*Math.cos(a),40*Math.sin(a),i%7?'#927443':gold,.85)}
for(let r of [36,41]){c.strokeStyle=r===41?gold:'#986e30';c.lineWidth=.7;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
if(k===3){
const pts=Array.from({length:14},(_,i)=>[Math.cos(i*tau/14+t*.24)*29,Math.sin(i*tau/14+t*.24)*29]);
for(const [i,v] of pts.entries()){line(...v,...pts[(i+4)%14],'#559cce99',.65);dot(...v,1.5+.6*Math.sin(t*4+i),gold)}
dot(0,0,18,'#0c2042');c.font='bold 22px Georgia';c.fillStyle=gold;c.textAlign='center';c.textBaseline='middle';c.fillText('AI',0,1)
}else{
const abc='אבגדהוזחטיכלמנסעפצקרשת',word=['צופן','בונה','תורה','אורה','שלום'][k];
for(let j=0;j<16;j++){
let row=j>>2,col=j%4,x=19.5-col*13,y=row*13-19.5,f=cl((p-.026*j)/.65),on=col===row&&p>1+row*.48;
c.globalAlpha=alpha*cl(2*f+.12);x+=42*(1-f)**2;y+=Math.sin(j)*24*(1-f)**2;
if(on){c.shadowBlur=18;c.shadowColor='#ffb431';dot(x,y,6.8,'#ffdc84');c.shadowBlur=0}
c.font='bold 11px rubik';c.textBaseline='middle';c.textAlign='center';c.fillStyle=on?'#0c1c35':col===row?'#fff1bf':'#8fb2d7';c.fillText(col===row?word[row]:abc[(j*7+k)%abc.length],x,y+.4)
}
const v=cl((p-1)/1.44);if(v>0&&v<1){c.shadowColor=gold;c.shadowBlur=12;dot(19.5-v*39,v*39-19.5,2.5,'white')}
}
c.restore()}

 const timer=canvas.current.closest("#r16-ticker").querySelector("#r16-timer");
 let frame;
 function paint(){
 const progress=timer.getAnimations()[0]?.effect?.getComputedTiming()?.progress;
 draw(step*T+(progress==null?3.6:Math.max(.22,Math.min(5.2,progress*T))));
 if(!hold)frame=requestAnimationFrame(paint);
 }
 paint();return ()=>cancelAnimationFrame(frame);
 },[step,hold]);
 return <div id="r16-build" className="slide"><canvas ref={canvas} width="1170" height="282" aria-hidden="true"/>
 {step===1&&(<svg id="r16-works" aria-hidden="true" className="crane" viewBox="0 0 100 105" fill="none" stroke="#ffdc86" strokeWidth="1.6" strokeLinejoin="round"><path id="r16-tower" d="M68 89V21L78 6V89H68L78 79L68 68L78 58L68 47L78 36L68 26M7 21H94V27H7ZM7 21L78 6L94 21M12 27L20 21L28 27L36 21L44 27L52 21L60 27L68 21M84 27V38H94V27M63 88H86"/><path d="M5 90H94M15 97H90" opacity=".45"/><g id="r16-hoist"><path d="M30 -21V39L24 45H36L30 39"/><rect x="21" y="45" width="18" height="17" rx="2" fill="#cb8f34"/><text x="30" y="58" fill="#151e32" stroke="none" textAnchor="middle" fontWeight="bold">צ</text></g><path fill="#0d2748" stroke="none" d="M20 0H35V14L20 17Z"/><g fill="#ffe3a0" stroke="none" font-size="13" textAnchor="middle"><text x="30" y="85">א ב ג</text><text x="30" y="72">ת ו ר</text></g></svg>)}
 <div id="r16-copy"><small>{en?'Team update':'הודעת מערכת'} · {entry[0]}</small><b id="r16-txt">{entry[1].split(/(<br>|<em>.*?<\/em>)/g).map((t,i)=>t==='<br>'?<br key={i}/>:t.startsWith('<em>')?<em key={i}>{t.slice(4,-5)}</em>:t)}</b></div></div>
}
function ResearchSlide({mode,step,entry}){
 return <a className="slide reveal" id={mode===2?'r16-yaniv':'r16-timecard'} data-step={step} href={entry[4]} target="_blank" rel="noopener noreferrer">
 {mode===2?(<div className="els" aria-hidden="true"><i className="" style={{"--k":0}}>כ</i><i className="axis" style={{"--k":0}}>א</i><i className="" style={{"--k":0}}>ו</i><i className="" style={{"--k":0}}>א</i><i className="" style={{"--k":0}}>ל</i><i className="" style={{"--k":0}}>ה</i><i className="" style={{"--k":0}}>ש</i><i className="" style={{"--k":0}}>פ</i><i className="" style={{"--k":0}}>ט</i><i className="" style={{"--k":0}}>ו</i><i className="" style={{"--k":0}}>מ</i><i className="" style={{"--k":0}}>ת</i><i className="" style={{"--k":0}}>ה</i><i className="" style={{"--k":0}}>א</i><i className="" style={{"--k":0}}>י</i><i className="" style={{"--k":1}}>מ</i><i className="axis" style={{"--k":1}}>ז</i><i className="" style={{"--k":1}}>ה</i><i className="" style={{"--k":1}}>כ</i><i className="" style={{"--k":1}}>י</i><i className="" style={{"--k":1}}>ש</i><i className="" style={{"--k":1}}>ח</i><i className="" style={{"--k":1}}>ת</i><i className="" style={{"--k":1}}>ע</i><i className="" style={{"--k":1}}>מ</i><i className="" style={{"--k":1}}>כ</i><i className="" style={{"--k":1}}>א</i><i className="" style={{"--k":1}}>ש</i><i className="" style={{"--k":1}}>ר</i><i className="" style={{"--k":1}}>ה</i><i className="" style={{"--k":2}}>פ</i><i className="axis" style={{"--k":2}}>נ</i><i className="" style={{"--k":2}}>י</i><i className="" style={{"--k":2}}>ה</i><i className="" style={{"--k":2}}>ע</i><i className="" style={{"--k":2}}>מ</i><i className="" style={{"--k":2}}>י</i><i className="" style={{"--k":2}}>מ</i><i className="" style={{"--k":2}}>ת</i><i className="" style={{"--k":2}}>ח</i><i className="" style={{"--k":2}}>ת</i><i className="" style={{"--k":2}}>כ</i><i className="" style={{"--k":2}}>ל</i><i className="" style={{"--k":2}}>ה</i><i className="" style={{"--k":2}}>ש</i><i className="" style={{"--k":3}}>ב</i><i className="axis" style={{"--k":3}}>ק</i><i className="" style={{"--k":3}}>ר</i><i className="" style={{"--k":3}}>ש</i><i className="" style={{"--k":3}}>ש</i><i className="" style={{"--k":3}}>ה</i><i className="" style={{"--k":3}}>ו</i><i className="" style={{"--k":3}}>ש</i><i className="" style={{"--k":3}}>ל</i><i className="" style={{"--k":3}}>ש</i><i className="" style={{"--k":3}}>י</i><i className="" style={{"--k":3}}>מ</i><i className="" style={{"--k":3}}>א</i><i className="" style={{"--k":3}}>ל</i><i className="" style={{"--k":3}}>פ</i><i className="" style={{"--k":4}}>ו</i><i className="axis" style={{"--k":4}}>ו</i><i className="" style={{"--k":4}}>י</i><i className="" style={{"--k":4}}>ש</i><i className="" style={{"--k":4}}>א</i><i className="" style={{"--k":4}}>ב</i><i className="" style={{"--k":4}}>ל</i><i className="" style={{"--k":4}}>ע</i><i className="" style={{"--k":4}}>מ</i><i className="" style={{"--k":4}}>א</i><i className="" style={{"--k":4}}>ת</i><i className="" style={{"--k":4}}>ע</i><i className="" style={{"--k":4}}>י</i><i className="" style={{"--k":4}}>נ</i><i className="" style={{"--k":4}}>י</i><i className="" style={{"--k":5}}>ו</i><i className="axis" style={{"--k":5}}>ט</i><i className="" style={{"--k":5}}>פ</i><i className="" style={{"--k":5}}>מ</i><i className="" style={{"--k":5}}>ו</i><i className="" style={{"--k":5}}>י</i><i className="" style={{"--k":5}}>א</i><i className="" style={{"--k":5}}>מ</i><i className="" style={{"--k":5}}>ר</i><i className="" style={{"--k":5}}>מ</i><i className="" style={{"--k":5}}>ש</i><i className="" style={{"--k":5}}>ה</i><i className="" style={{"--k":5}}>ב</i><i className="" style={{"--k":5}}>ז</i><i className="" style={{"--k":5}}>א</i><i className="" style={{"--k":6.0}}>נ</i><i className="run" style={{"--k":6.35}}>ה</i><i className="run" style={{"--k":6.7}}>ע</i><i className="run" style={{"--k":7.05}}>ר</i><i className="run" style={{"--k":7.4}}>ב</i><i className="run" style={{"--k":7.75}}>י</i><i className="run" style={{"--k":8.1}}>מ</i><i className="run" style={{"--k":8.45}}>י</i><i className="run" style={{"--k":8.8}}>ע</i><i className="run" style={{"--k":9.15}}>ש</i><i className="run" style={{"--k":9.5}}>ו</i><i className="run" style={{"--k":9.85}}>א</i><i className="run" style={{"--k":10.2}}>ת</i><i className="run" style={{"--k":10.55}}>ו</i><i className="" style={{"--k":10.899999999999999}}>ע</i></div>):<><div className="sky"><svg viewBox="0 0 140 145" preserveAspectRatio="none" fill="none" aria-hidden="true"><g stroke="#e9faff"><path d="M88 0L71 24L75 31L48 62L66 57L30 109L46 101L17 143" strokeWidth="2.2"/><path d="M72 24L93 35L96 48L119 66L130 84M53 63L32 71L22 85L4 91M46 101L67 110L78 133M96 48L110 45L120 53"/></g></svg></div>{step===2?(<div className="tri" aria-hidden="true"><div><i style={{"--k":1}}>ת</i><i style={{"--k":2}}>תפ</i><i style={{"--k":3}}>תפר</i><i style={{"--k":4}}>תפרצ</i><i style={{"--k":5}}>תפרצי</i></div><div><i style={{"--k":1}}>ב</i><i style={{"--k":2}}>בת</i><i style={{"--k":3}}>בתש</i><i style={{"--k":4}}>בתשפ</i><i style={{"--k":5}}>בתשפז</i></div></div>):<b className="stamp" aria-hidden="true">{["נ״ד","2026","","תשפ״ז","✦"][step]}</b>}</>}
 <div className="copy"><small>{entry[0]}</small><strong>{entry[1]}</strong><span dir="auto">{entry[2]}</span></div>
 </a>
}

export default function River16Story2029({ family, hidden, browse }) {
  const [en, language] = useState(false);
  const [step, setStep] = useState(0);
  const [open, expand] = useState(false);
  const [paused, stop] = useState(false);
  const [focus, reading] = useState(false);
  const trigger = useRef(null);
  const opener = useRef(null);
  const start = useRef(null);
  const [mode, setMode] = useState(0);
  const tabs=en?["Reality","Building","Eizenkot","5787"]:["זרם המציאות","הצופן בבנייה","אזנקוט בצופן","תפרצי בתשפ״ז"];
  const rows = mode===0?copy[Number(en)]:editorial[Number(en)][mode-1];
  function choose(i){expand(false);setStep(0);setMode(i)}
  function advance(){if(step===rows.length-1)choose((mode+1)%4);else move(1)}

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
    const control = opener.current ?? trigger.current;
    control?.focus({ preventScroll: true });
    control?.scrollIntoView({block:"nearest"});
  }
  function toggleRiver(event) {
    if (open) return close();
    opener.current = event.currentTarget;
    if (mode !== 0) choose(0);
    expand(true);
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
        {tabs.map((name,i)=><button key={i} aria-pressed={mode===i} onClick={()=>choose(i)}>{name}</button>)}
        <button className="r16-lang r29-btn is-icon is-quiet" aria-label={label("English","עברית")} onClick={() => language(!en)}>{label("EN","עב")}</button>
      </div>
      <div className="r16-folio" key={mode} onTouchStart={e=>{if(mode)start.current=e.touches[0].clientX}} onTouchEnd={e=>{if(mode&&start.current!=null){const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>42)move(dx>0?1:-1);start.current=null}}}>
      {mode===1?<Construction step={step} hold={hold} entry={rows[step]} en={en}/>:mode>1?<ResearchSlide key={step} mode={mode} step={step} entry={rows[step]}/>:<div id="r16-tease" onTouchStart={e => start.current=e.touches[0].clientX}
        onTouchEnd={e => { const dx=e.changedTouches[0].clientX-start.current; if(Math.abs(dx)>42) move(dx>0?1:-1); }}>
        <GemValue2029 id="r16-gem" value={value}><b dir="ltr" style={{fontSize:step===2?"5.6cqw":step===1?"7cqw":"9cqw"}}>{value.toLocaleString("en-US")}</b></GemValue2029>
        <button ref={trigger} aria-expanded={open} aria-controls="r16-river" onClick={toggleRiver}>
          <span key={step} className="r16-line"><strong>{rows[step][0]}</strong><span id="r16-example">{rows[step][1]}</span></span>
          <span id="r16-ask">{open ? label("סגירת הנהר","Close stream") : label("איפה עוד הופיע 16?","Where else did 16 appear?")} {open?"⌃":"⌄"}</span>
        </button>
      </div>}
      </div>
      <div className="r16-tools">
        <button aria-label={label("הקודם","Previous")} onClick={()=>move(-1)}>{label("→","←")}</button>
        <span className="r16-dots">{rows.map((_,i)=><i key={i} className={step===i?"lit":""}/>)}</span>
        <button aria-label={label("הבא","Next")} onClick={()=>move(1)}>{label("←","→")}</button>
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
        {open && !match && <div className="river16-family river-inline">
          <h2>{label("כל 11 התיעודים","All 11 records")}</h2>
          <React.Suspense fallback={<p role="status">{label("פותח תיעודים…","Loading…")}</p>}>
            <FamilyRecords en={en} />
          </React.Suspense>
        </div>}
        <Link id="r16-full" preventScrollReset state={{river16Return:true}} to={location.search+"#river16"}>{label("לזרם המלא של 16 ←","Full stream of 16 →")}</Link>
        <button id="r16-close" onClick={close}>{label("סגירת הנהר ⌃","Close stream ⌃")}</button>
      </div></div>
    </section>
  </section>;
}
