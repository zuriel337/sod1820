import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import content from './content.json';

async function readFamily(family,offset=0,before=null){
  if(family==='sources'){
    const {fetchGroupSourceArrivals}=await import('../../src/lib/research/worldGroupSource.js');
    const rows=await fetchGroupSourceArrivals({limit:12,before});
    return {rows:rows.map(r=>({id:r.id,title:r.title||r.text||r.fullText,detail:r.publicState==='group_source_message_unverified'?'הודעת מקור · טרם נבדקה':'חומר מקור',href:r.href?.startsWith('/world')?'https://sod1820.co.il'+r.href:r.href})),more:rows.length===12,before:rows.at(-1)?.at,note:'קורא הקבוצות המצומצם והמסונן. זו אינה רשימת כל הודעות הקליטה; סמן הזמן של הקורא נשמר.'};
  }
  if(['numbers','events'].includes(family)){
    const {fetchEntityListByType}=await import('../../src/lib/research/entityHubProjection.js');
    const type=family==='numbers'?'number':'event';const p=await fetchEntityListByType({type,limit:12,offset});
    return {rows:p.rows.map(r=>({id:r.id,title:r.label,detail:r.description,href:type==='number'?'/number/'+encodeURIComponent(r.label):null})),more:p.hasMore,note:'קורא הישויות הקנוני · חלון של 12 פריטים. אירועי תוכן בלבד, ללא טלמטריה.'};
  }
  if(['topics','convergences'].includes(family)){
    const {fetchTopicCardList}=await import('../../src/lib/research/topicConvergence.js');
    const {getPublicResearchClient}=await import('../../src/lib/research/researchViewMode.js');
    const p=await fetchTopicCardList({client:getPublicResearchClient(),limit:12,offset,includeTotal:true});
    return {rows:p.rows.map(r=>({id:r.id,title:r.title,detail:r.subtitle,href:'https://sod1820.co.il/topic/'+encodeURIComponent(r.slug)})),more:p.hasMore,note:`היטל כרטיסי הנושא הציבורי: ${p.total??'הכמות לא הוחזרה'}. אלה כרטיסי נושא/התכנסות, לא רשומות ההתכנסות החישובית.`};
  }
  if(family==='books'){
    const {fetchBookEntities}=await import('../../src/lib/research/bookResearchProjection.js');const rows=await fetchBookEntities({limit:12,offset});
    return {rows:rows.map(r=>({id:r.id,title:r.label,detail:r.description,href:r.metadata?.slug?'/book/'+encodeURIComponent(r.metadata.slug):'/book'})),more:rows.length===12,note:'זהויות ספר פעילות מהקורא הקנוני. המקור והמיקום נשארים באחריות קורא הספר.'};
  }
  if(family==='media'){
    const {fetchPublicWorldMediaPage}=await import('../../src/lib/research/entityHubProjection.js');const p=await fetchPublicWorldMediaPage({limit:12,offset});
    return {rows:p.items.map((r,i)=>({id:r.id||i,title:r.label||r.title||'חומר חזותי',detail:'קטלוג המדיה הציבורי; אין הסקת קשר או אימות מתוך OCR',href:r.sourceHref||null})),more:p.hasMore,note:p.access?.available===false?'הקורא אינו זמין לחשבון הזה. אין להסיק שהקטלוג ריק.':'מעטפת המדיה הקנונית · קטלוג ציבורי. נכסי וידאו והצבות נמדדים בנפרד במלאי.'};
  }
  if(family==='ciphers'){
    const {getMatrixLibraryPage}=await import('../../src/lib/elsMatrices.js');
    const {savedMatrixWorkspaceHref}=await import('../../src/lib/elsSavedMatrix.js');
    const p=await getMatrixLibraryPage({view:'public',pageSize:12,offset});
    return {rows:p.rows.map(r=>({id:r.id,title:r.title||r.search_term,detail:r.description,href:savedMatrixWorkspaceHref(r,'classic')})),more:p.more,note:'ספריית הצפנים הציבורית הקיימת. פתיחה אינה אימות מנוע או הרשאה לשמירה.'};
  }
  if(family==='posts'){
    const {getLatestPostCards}=await import('../../src/lib/supabase.js');const {publicPostHref}=await import('../../src/lib/publicPostUrls.js');const rows=await getLatestPostCards({limit:12});
    return {rows:rows.map(r=>({id:r.id,title:r.title,detail:'פרסום מהקורא הקנוני; אין סיווג אוטומטי כממצא',href:'https://sod1820.co.il'+publicPostHref(r)})),more:false,note:'12 הפרסומים האחרונים לפי הקורא הקיים. עימוד מלא ממשיך להיות בבעלות דף הפוסטים.'};
  }
  if(['findings','candidates'].includes(family))return{rows:content.items.filter(r=>r.category===(family==='candidates'?'candidate':'discovery')).map(r=>({id:r.id,title:r.title,detail:r.status,href:'/world?item='+r.id})),more:false,note:'פריטים ציבוריים מתוך ערכת הביקורת המאומתת. קוראי הממצאים והמקורות המלאים נשארים בבעלות מסירת העולם הקיימת; אינם מועתקים לכאן.'};
  if(family==='researchers')return{rows:[],more:false,note:'ספריית החוקרים נשארת עם קורא היוצרים והייחוס של העולם. מספר הזהויות המלא מופיע במלאי המנהל; אין לפרסם רשומות זהות או להסיק פרופיל ציבורי מעצם קיומן.',href:'https://sod1820.co.il/world?view=sources'};
  return{rows:[],more:false,note:'יש לבחור משפחת חומר.'};
}
export default function Browse({family}){
  const [page,setPage]=useState(0),[state,setState]=useState({status:'loading'});
  const [cursors,setCursors]=useState([null]);
  useEffect(()=>{let alive=true;setState({status:'loading'});readFamily(family,page*12,cursors[page]).then(p=>{if(alive){setState({status:'ready',...p});if(p.before)setCursors(c=>{const n=[...c];n[page+1]=p.before;return n;});}}).catch(()=>{if(alive)setState({status:'error'});});return()=>{alive=false;};},[family,page]);
  return <section className="atlas-browse" aria-live="polite">{state.status!=='ready'?<p role="status">{state.status==='error'?'הקורא לא השלים את הקריאה. אין להסיק שהחומר ריק.':'קוראים את חלון החומר שבחרת…'}</p>:<><p>{state.note}</p><div className="atlas-browse-grid">{state.rows.map(r=><article key={r.id}><strong>{r.title}</strong>{r.detail&&<p>{r.detail}</p>}{r.href&&(r.href.startsWith('/')?<Link to={r.href}>פתיחה ←</Link>:<a href={r.href} target="_blank" rel="noreferrer">פתיחה במקור ↗</a>)}</article>)}</div>{state.href&&<a href={state.href} target="_blank" rel="noreferrer">פתיחת ספריית היוצרים הקיימת ↗</a>}<div className="atlas-evidence-actions">{page>0&&<button onClick={()=>setPage(p=>p-1)}>החלון הקודם</button>}{state.more&&<button onClick={()=>setPage(p=>p+1)}>חלון נוסף · 12 פריטים</button>}</div></>}</section>;
}
