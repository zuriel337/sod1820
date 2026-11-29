import React,{lazy,Suspense,useEffect,useLayoutEffect,useRef} from 'react';
import {Link,Navigate,useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import Sod2029Shell from '../../src/components/experience2029/Sod2029Shell.jsx';
import {useAuth} from '../../src/lib/AuthContext.jsx';
import {useResearch} from '../../src/lib/research/ResearchProvider.jsx';
import {atlasItemContext,atlasHeichalContext} from './context.js';
import content from './content.json';

const Inventory=lazy(()=>import('./Inventory.jsx'));
const Browse=lazy(()=>import('./Browse.jsx'));
const AdminCatalog=lazy(()=>import('./AdminCatalog.jsx'));
const families=[['sources','מקורות'],['findings','ממצאים'],['candidates','מועמדים לחקירה'],['topics','נושאים'],['numbers','מספרים'],['convergences','התכנסויות'],['researchers','חוקרים'],['posts','פוסטים'],['media','מדיה'],['ciphers','צפנים'],['books','ספרים'],['events','אירועים']];
const dates=new Intl.DateTimeFormat('he-IL',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jerusalem'});

export default function World(){
  const {isAdmin}=useAuth(),research=useResearch(),location=useLocation(),navigate=useNavigate();
  const [params,setParams]=useSearchParams();
  const selected=content.items.find(x=>x.id===params.get('item'))||content.items[1];
  const family=params.get('family')==='historical'?'historical':families.some(x=>x[0]===params.get('family'))?params.get('family'):'all';
  const inventory=isAdmin===true&&params.get('inventory')==='1',browse=params.get('browse')==='1';
  const setInventory=()=>{const q=new URLSearchParams(params);inventory?q.delete('inventory'):q.set('inventory','1');setParams(q,{replace:true});};
  const setBrowse=(value)=>{const next=typeof value==='function'?value(browse):value;const q=new URLSearchParams(params);next?q.set('browse','1'):q.delete('browse');setParams(q,{replace:true});};
  const previous=useRef(null);
  useLayoutEffect(()=>{
    if(location.state?.sodEntryArrival==='exact_return' || location.state?.atlasExactReturn){
      const y=location.state?.atlasReturnScrollY??research.context?.dimensions?.atlasScrollY;
      if(Number.isFinite(y)){
        let frame;const align=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'}));};
        const observer=new ResizeObserver(align);observer.observe(document.body);observer.observe(document.documentElement);
        const stop=()=>{observer.disconnect();cancelAnimationFrame(frame);clearTimeout(timer);for(const event of ['wheel','touchstart','pointerdown','keydown'])window.removeEventListener(event,stop,true);};
        const timer=setTimeout(stop,30000);for(const event of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(event,stop,{capture:true,passive:true,once:true});align();return stop;
      }
    }
  },[location.key]);
  useEffect(()=>{
    if(isAdmin===true)return;
    // Selection lives in the existing ResearchContext. This page owns no second store.
    const key=`${selected.id}:${family}:${location.key}`;
    if(previous.current===key)return;previous.current=key;
    if(location.state?.sodEntryArrival==='exact_return'||location.state?.atlasExactReturn)return;
    research.updateResearchContext?.(atlasItemContext(selected,location.pathname+location.search,window.scrollY,family));
  },[selected.id,family,location.key,isAdmin]);
  const choose=(item)=>{const q=new URLSearchParams(params);q.set('item',item.id);setParams(q,{replace:true});};
  const openHeichal=()=>{
    if(isAdmin!==true||!research.context?.dimensions?.atlasCatalog||!params.get('c_id'))return;
    const href=location.pathname+location.search;
    const current={...research.context,dimensions:{...research.context.dimensions,atlasScrollY:window.scrollY}};
    research.updateResearchContext?.(atlasHeichalContext(current,href));navigate('/heichal');return;


  };
  if(isAdmin===true&&location.pathname==='/world')return <Navigate replace to={'/2029/control/material'+location.search} state={location.state}/>;
  return <Sod2029Shell wide surface="world" title="אטלס החיבורים" introVariant="none" status="ביקורת 337" symbol="◎">
    <main className="atlas-content" dir="rtl">
      <header className="atlas-intro"><div><span className="atlas-eyebrow">עולם · מרחב העיון והגילוי</span><h1>לראות את החומר.<br/><em>לגלות מה מחבר.</em></h1><p>עץ אחד של מקורות, ממצאים, מספרים ואנשים. בוחרים פריט, פותחים את העדות, וממשיכים לעומק כשהשאלה מתבהרת.</p></div><div className="atlas-entry"><span>היכל · מחקר מעמיק</span>{isAdmin?<><strong>סביבת המחקר למנהל</strong><button onClick={openHeichal} disabled={!params.get('c_id')||!research.context?.dimensions?.atlasCatalog} data-testid="open-heichal">לחקור את הפריט שנבחר ←</button><small>החומר והמיקום בעולם נשמרים לחזרה.</small></>:<><strong>נעול לציבור · בפיתוח למנהל</strong><Link to="/login?returnTo=%2Fworld">כניסת מנהל להיכל ←</Link><small>הכניסה אינה משנה הרשאות או נראות של חומר.</small></>}</div></header>
      <section className="atlas-index" aria-labelledby="index-title"><div className="atlas-section-head"><div><span className="atlas-eyebrow">כל אינדקס החומר</span><h2 id="index-title">12 משפחות, מערכת אחת</h2></div>{isAdmin?<button onClick={()=>setInventory(v=>!v)} aria-expanded={inventory}>מפת כיסוי ופערים מתוארכת</button>:<span className="atlas-muted">המלאי המלא זמין למנהל בלבד</span>}</div>
        {!isAdmin&&<div className="atlas-families" aria-label="משפחות החומר">{families.map(([id,label],i)=><button key={id} aria-pressed={family===id} onClick={()=>{const q=new URLSearchParams(params);q.set('family',id);q.delete('browse');setParams(q,{replace:true});}}><span>{String(i+1).padStart(2,'0')}</span>{label}</button>)}</div>}
        {!isAdmin&&family!=='all'&&<div className="atlas-family-action"><p>נבחר: <strong>{families.find(x=>x[0]===family)?.[1]}</strong>. המלאי אינו משנה את מעמדו של החומר או את פרטיותו.</p><button onClick={()=>setBrowse(v=>!v)} aria-expanded={browse}>פתיחת הקורא הקיים</button></div>}
        <Suspense fallback={<p role="status">טוענים לפי דרישה…</p>}>{isAdmin&&<AdminCatalog family={family==='all'?'sources':family}/>}{inventory&&isAdmin&&<Inventory/>}{browse&&<Browse key={family} family={family}/>}</Suspense>
      </section>
      {!isAdmin&&<>
      <section className="atlas-living" aria-label="העולם החי"><div><span className="atlas-live-dot"/><strong>העולם החי</strong><span>חומר שנקלט · מועמדים · גילויים · חיבורים שהתפתחו</span></div><small>דוגמאות מצילום {dates.format(new Date(content.observedAt))} · עדכון חי רק בפתיחת הקוראים</small></section>
      <section className="atlas-exploration" aria-labelledby="exploration-title"><div className="atlas-map"><div className="atlas-map-label"><h2 id="exploration-title">סביב הפריט שבחרת</h2><span>שכנות לעיון · סוג העדות מפורש בכל חיבור</span></div><div className="atlas-orbit"><div className="atlas-center"><span>מוקד העיון</span><strong>{selected.numbers?.[0]||'מקור'}</strong><small>{selected.categoryLabel}</small></div>{content.items.map((item,i)=><button key={item.id} className={`atlas-node atlas-node-${i} ${selected.id===item.id?'is-selected':''}`} aria-pressed={selected.id===item.id} onClick={()=>choose(item)} data-item={item.id}><small>{item.categoryLabel}</small><strong>{item.title}</strong></button>)}</div><p className="atlas-map-note">הקרבה בתצוגה מסייעת לעיון. קשר מספרי או אזכור במקור אינם קשת חדשה בגרף ואינם הוכחה.</p></div>
        <article className="atlas-evidence" aria-live="polite" data-testid="selected-evidence"><span className="atlas-eyebrow">פרק העדות · {selected.categoryLabel}</span><h2>{selected.title}</h2><span className="atlas-status">{selected.status}</span><p className="atlas-quote">{selected.text}</p><dl><dt>מקור</dt><dd>{selected.sourceLabel}</dd><dt>{selected.timeRole}</dt><dd>{dates.format(new Date(selected.at))}</dd><dt>אימות</dt><dd>{selected.engine}</dd><dt>מעמד</dt><dd>{selected.governance}</dd></dl><details><summary>החיבורים והבסיס שלהם</summary>{selected.relations.map((r,i)=><div className="atlas-relation" key={i}><strong>{r.label}</strong><small>{r.kind}</small><p>{r.detail}</p></div>)}</details><div className="atlas-evidence-actions"><a href={selected.sourceHref} target="_blank" rel="noreferrer">פתיחת המקור המדויק ↗</a>{selected.numbers?.[0]&&<Link to={`/number/${selected.numbers[0]}`}>דף המספר {selected.numbers[0]}</Link>}{isAdmin&&<button onClick={openHeichal}>המשך בהיכל עם החומר הזה ←</button>}</div><small className="atlas-muted">{selected.why}</small></article>
      </section>
      <section className="atlas-next"><h2>אותו חומר. מרחבים שונים.</h2><div>{[['דף המספר','חישוב, שיטות ובסיס להשוואה',`/number/${selected.numbers?.[0]||1820}`],['הצופן התנ״כי','קריאה ומחקר; יכולות לפי החוזה','/els'],['ספרים','מקור, ספר ומיקום מדויק','/books'],['מסע החיים','מרחב אישי — נשאר נעול לציבור','/2029/journey']].map(([label,text,href])=><Link to={href} key={href}><strong>{label} ←</strong><span>{text}</span></Link>)}</div><p>האזור האישי ורזיאל נפתחים מתוך המסגרת הקיימת. חומר אישי נשאר אישי; רזיאל אינו מופעל מעצמו. פעולות שמירה והרצת מחקר חסומות בתצוגת הביקורת.</p></section>
      </>}
    </main>
  </Sod2029Shell>;
}
