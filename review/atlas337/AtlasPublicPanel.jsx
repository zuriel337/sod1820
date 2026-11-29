import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import ContentCardDate from '../../src/components/research/ContentCardDate2029.jsx';
import { resolveWorldFindingId } from '../../src/lib/research/worldLandingNavigation.js';
import { numberPageHref } from '../../src/lib/research/numberPageAddress.js';
import { numberExpressionFocusHref } from '../../src/lib/research/numberExpressionFocus.js';
import { useResearch } from '../../src/lib/research/ResearchProvider.jsx';
import { GOLDEN_WORLD_JOURNEY_878 } from '../../src/lib/research/worldJourneyProjection.js';
import { AtlasCatalogHandoff } from './LivingWorld.jsx';
import NumberOrigin from './NumberOrigin.jsx';
import ResearchOrbit2029 from './ResearchOrbit2029.jsx';
import { readAtlasShelf, readExactGroupSource, shelfHref, UUID } from './atlasPublicReaders.js';

const Index = lazy(() => import('./PublicAtlasInventory.jsx'));
const Scene = lazy(() => import('../../src/components/books2029/SeferYetzirahScene2029.jsx'));
const labels = {
  index:'אטלס הידע',live:'דופק העולם',sources:'מקורות',people:'חוקרים וכותבים',contributor:'חומר הכותב',
  findings:'ממצאים',candidates:'ממצאים שטרם אומתו',reviewed:'חומר שעבר סקירה',finding:'פרק העדות',
  topics:'כרטיסי נושא',convergences:'התכנסויות',themes:'נושאים בעץ',concepts:'מושגים בעץ',numbers:'מספרים',curated:'מספרים נבחרים',
  words:'מילים',phrases:'ביטויים',posts:'פוסטים',media:'מדיה',ciphers:'צפנים',books:'ספרים',events:'אירועים',years:'שנים',
  languages:'גשרי שפה', 'language-links':'קשרים בין שפות',spatial:'מבנים מרחביים',journeys:'מסעות',scene:'ספר יצירה בתלת־ממד',flight:'סיפור המטוס',entity:'חיבורים בעץ',map:'מפת המציאות',
  categories:'קטגוריות פרסומים',corpus:'ספריית המקור','corpus-review':'ספריית החוקר','group-source':'הודעת מקור',manager:'מלאי החומר למנהל',context:'חיבורים בעץ',
};
const related = {
  index:[['categories','קטגוריות פרסומים'],['map','מפת המציאות']],
  sources:[['people','לפי כותב'],['/world?atlas=corpus-review&source=tzvi-opoc','ספריית צבי'],['corpus','ספריית סוד החשמל'],['categories','קטגוריות פרסומים']],
  findings:[['candidates','טרם אומתו'],['reviewed','חומר שעבר סקירה']], candidates:[['findings','כל הממצאים']], reviewed:[['findings','כל הממצאים']],
  topics:[['themes','נושאים בעץ'],['concepts','מושגים'],['convergences','התכנסויות']],
  numbers:[['curated','מספרים נבחרים'],['words','מילים'],['phrases','ביטויים']], events:[['years','שנים'],['/timeline','ציר הזמן']],
  posts:[['categories','קטגוריות'],['/2029/posts','סדרות ווידאו']],
  media:[['/gallery','חיפוש וסינון בגלריות'],['/2029/posts?media=video','וידאו']],
  languages:[['language-links','קשרים מאושרים בין שפות']], books:[['/books','מרחב הספרים']], ciphers:[['/code','קורא הצופן']],
};
const searchable=new Set(['sources','people','contributor','findings','candidates','topics','convergences','themes','concepts','numbers','words','phrases','posts','ciphers','events','years','languages','books','corpus','corpus-review']);
const sections = [['languages','גשרי שפה'],['spatial','מבנים מרחביים'],['scene','תלת־ממד'],['numbers','מספרים'],['events','זמן'],['ciphers','צפנים'],['map','מפת המציאות'],['/2029/journey','מסע החיים · אישי']];
function RoutesLine({items}) {
  return items?.length ? <div className="clean-atlas-selection">{items.map(([key,label])=><Link key={key} to={key.startsWith('/')?key:shelfHref(key)}>{label} ←</Link>)}</div> : null;
}
function LinkAny({href,children}) {
  if (/^\/(?!\/)/.test(href || '')) return <Link to={href}>{children}</Link>;
  if (/^https:\/\//i.test(href || '')) return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
  return null;
}
function Evidence({row, full=false}) {
  const location=useLocation();
  const cleanTitle=String(row.title||'').trim();
  const isExactOpen=row.href?.startsWith('/world?finding=');
  const href=isExactOpen ? row.href+'&returnTo='+encodeURIComponent(location.pathname+location.search+location.hash) : row.href;
  const sourceId=String(row.sourceRefs?.[0] || '').replace(/^channel_updates:/,'');
  const body=typeof (row.body || row.summary)==='string' ? (row.body || row.summary) : '';
  return <article className="clean-atlas-evidence" data-testid="atlas-chosen-evidence">
    {full&&<h2>{cleanTitle}</h2>}
    {(row.status||row.credit)&&<p className="atlas-muted">{[row.status,row.credit].filter(Boolean).join(' · ')}</p>}
    {full&&row.at&&<ContentCardDate label={row.dateRole||'תועד'} value={row.at}/>}
    {row.image&&/^(?:https:\/\/|\/(?!\/))/i.test(row.image)&&!row.media&&<img src={row.image} alt={cleanTitle} loading="lazy"/>}
    {body&&body.trim()!==cleanTitle&&<pre>{body}</pre>}
    {row.details?.length>0&&<ul>{row.details.map((item,i)=><li key={i}>{item}</li>)}</ul>}
    {row.media?.kind==='image'&&<LinkAny href={row.media.url}><img src={row.media.thumbUrl||row.media.url} alt="תמונת המקור" loading="lazy"/></LinkAny>}
    {row.media?.kind==='audio'&&<audio controls preload="none" src={row.media.url}/>}
    {row.media?.kind==='video'&&<><video controls playsInline preload="none" src={row.media.url}/><LinkAny href={row.media.url}>פתיחת הסרטון ↗</LinkAny></>}
    {row.links?.length>0&&<ul>{row.links.map((item,i)=><li key={`${item.href}:${i}`}><LinkAny href={item.href}>{item.title} ←</LinkAny>{!item.href&&item.title}</li>)}</ul>}
    <div className="clean-atlas-actions">
      {href&&href!==location.pathname+location.search+location.hash&&<LinkAny href={href}>{isExactOpen?'פרק העדות המלא ←':row.number!=null?'דף המספר ←':'פתיחת המקור ←'}</LinkAny>}
      {row.number!=null&&!href?.startsWith('/number/')&&!href?.startsWith('/2029/number/')&&<Link to={numberPageHref(row.number)}>דף המספר {row.number} ←</Link>}
      {row.family&&<AtlasCatalogHandoff family={row.family} subtype={row.subtype} id={row.family==='sources'?sourceId:row.id} fallbackFamily={row.family==='findings'?'candidates':null}/>}
    </div>
  </article>;
}
function useRead(read, key) {
  const [state,setState]=useState(null),[attempt,retry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    Promise.resolve().then(()=>read(controller.signal)).then(data=>{
      if(!controller.signal.aborted)setState({key,attempt,data});
    }).catch(()=>{if(!controller.signal.aborted)setState({key,attempt,error:true});});
    return()=>controller.abort();
  },[key,attempt]);
  return [state?.key===key&&state?.attempt===attempt?state:null,()=>retry(value=>value+1)];
}
function Pending({state,retry}) {
  return state?.error?<p role="status">הקריאה לא הושלמה. <button type="button" onClick={retry}>ניסיון נוסף</button></p>:<p role="status">טוענים את החומר…</p>;
}
function TopicCreators({value,onChange}) {
  const [state] = useRead(async()=>{
    const {fetchTopicCreatorOptions}=await import('../../src/lib/research/topicConvergence.js');
    return fetchTopicCreatorOptions();
  },'creators');
  const options=[...new Set([value,...(Array.isArray(state?.data)?state.data:[])])].filter(Boolean);
  return <label>יוצר כרטיס <select value={value} onChange={event=>onChange(event.target.value)}><option value="">כל היוצרים</option>{options.map(name=><option key={name}>{name}</option>)}</select></label>;
}

function numberFocusHref(params, number, lens) {
  const next = new URLSearchParams({ atlas:'numbers', number });
  if (params.get('q')) next.set('q', params.get('q'));
  if (lens) next.set('lens', lens);
  return `/world?${next}`;
}

function NumberPhrases({ number, onOpenPhrase }) {
  const [state, retry] = useRead(async () => {
    const { getValuePhrasesPage } = await import('../../src/lib/supabaseApi2029.js');
    return getValuePhrasesPage(number, { limit:12 });
  }, number);
  return <section className="clean-atlas-number-reading" aria-label="ביטויים בגימטרייה רגילה">
    <h2>ביטויים בגימטרייה רגילה</h2>
    {!state?.data ? <Pending state={state} retry={retry}/> : state.data.count ? <>
      <ul className="clean-atlas-row-list">{state.data.rows.map(row => <li key={row.id}>
        <Link to={numberExpressionFocusHref(number, { expression:row.phrase, method:'ragil' })} onClick={event => onOpenPhrase(event, row.phrase)}>{row.phrase}</Link>
      </li>)}</ul>
      {state.data.count > state.data.rows.length && <Link to={numberPageHref(number)}>לכל {state.data.count.toLocaleString('he-IL')} הביטויים בדף המספר ←</Link>}
    </> : <p>אין כרגע ביטויים מאומתים שפורסמו בשיטה זו עבור {number}.</p>}
  </section>;
}

function NumberFocus({ number, params }) {
  const research = useResearch();
  const location = useLocation();
  const lens = params.get('lens');
  const subject = { type:'number', id:number, label:number, href:numberPageHref(number) };
  const items = [
    { id:'phrases', label:'ביטויים בגימטרייה', to:numberFocusHref(params, number, 'phrases') },
    { id:'origin', label:'קשרים ומקור', to:numberFocusHref(params, number, 'origin') },
    { id:'page', label:'דף המספר', to:subject.href },
    { id:'findings', label:'ממצאים', to:shelfHref('findings', { q:number }) },
  ].map(item => ({ ...item, current:item.id === lens }));

  function preserveNumberReturn(event, expression = null) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = location.pathname + location.search + location.hash;
    const selection = { entityId:number, entityType:'number', resultValue:Number(number) };
    research.updateResearchContext(current => ({
      subject, selection:expression ? { ...selection, expression, method:'ragil' } : selection, lens:'world',
      returnTo:{ href, subject, selection, lens:'world', label:'חזרה לאטלס החיבורים', journey:current?.journey },
    }));
  }

  const list = new URLSearchParams({ atlas:'numbers' });
  if (params.get('q')) list.set('q', params.get('q'));
  return <section className="clean-atlas-number" data-atlas-shelf="number-focus">
    <header><Link to={`/world?${list}`}>חזרה לרשימת המספרים</Link><h1>עיון במספר</h1></header>
    <ResearchOrbit2029 label={`דרכי עיון במספר ${number}`} identity={{ label:number, kind:number.length > 5 ? 'long-number' : 'number' }} items={items} onNavigate={(event, id) => { if (id === 'page') preserveNumberReturn(event); }} reveal/>
    {lens === 'phrases' && <NumberPhrases number={number} onOpenPhrase={preserveNumberReturn}/>}
    {lens === 'origin' && <div className="clean-atlas-number-reading"><NumberOrigin value={number} initiallyOpen/></div>}
  </section>;
}

function Shelf({shelf, params}) {
  const [,setParams]=useSearchParams();
  const q=(params.get('q')||params.get('findingQuery')||params.get('topicQuery')||params.get('text')||'').trim().slice(0,160);
  const filter=params.get('filter')||params.get('browse')||'';
  const [pages,setPages]=useState([null]);
  const [position,setPosition]=useState(0);
  const [selected,setSelected]=useState(null);
  const [topicsFilters,setTopicsFilters]=useState(false);
  const [state,retry]=useRead(signal=>readAtlasShelf(shelf,{q,page:position+1,cursor:pages[position],signal,params,filter}),`${shelf}:${position}:${q}:${filter}`);
  function change(key,value) {
    const next=new URLSearchParams(params);
    if(value)next.set(key,value);else next.delete(key);
    if(key==='q'){next.delete('findingQuery');next.delete('topicQuery');next.delete('text');}
    if(key==='filter'){for(const field of ['browse','group','status','stage','engine','mediaKind'])next.delete(field);}
    setParams(next);
  }
  const filters=shelf==='live'?[['arrival','חומר חדש ועדכונים'],['discovery','גילויים'],['connection','חיבורים']]
    :shelf==='corpus-review'?[['topics','נושאים'],['findings','ממצאים'],['numbers','מספרים'],['media','מדיה'],['sources','רצף המקורות'],['publications','פרסומים']]
    :shelf==='contributor'?[['','כל החומר'],['sources','מקורות'],['findings','ממצאים'],['topics','נושאים'],['images','תמונות'],['writings','פרסומים'],['ciphers','צפנים']]:null;
  const data=state?.data;
  return <>
    {filters&&<label>סוג חומר <select value={filter||(shelf==='live'?'arrival':shelf==='corpus-review'?'topics':'')} onChange={event=>change('filter', event.target.value)}>{filters.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}
    {searchable.has(shelf)&&<form onSubmit={event=>{event.preventDefault();change('q',String(new FormData(event.currentTarget).get('query')||'').trim());}}>
      <label>חיפוש {shelf==='findings'||shelf==='candidates'?'לפי טקסט או מספר':''}<input type="search" name="query" defaultValue={q} maxLength={160} minLength={shelf==='sources'||shelf==='corpus'?2:1}/></label>
      <button type="submit">חיפוש</button></form>}
    {shelf==='corpus-review'&&(filter||'topics')!=='publications'&&<details><summary>סינון מתקדם</summary><div className="clean-atlas-selection">
      <label>מצב מקור <select value={params.get('stage')||''} onChange={event=>change('stage',event.target.value)}><option value="">כל המצבים</option>{['ממתינים לעיבוד','נבדק ונשמר','עובד חלקית','הפיק תוצר','אין די תיעוד'].map((text,i)=><option key={text} value={i}>{text}</option>)}</select></label>
      {filter==='media'?<label>פורמט <select value={params.get('mediaKind')||''} onChange={event=>change('mediaKind',event.target.value)}><option value="">כל הפורמטים</option><option value="image">תמונה</option><option value="video">וידאו</option><option value="audio">אודיו</option></select></label>
        :filter!=='sources'&&<><label>מצב ממצא <select value={params.get('status')||''} onChange={event=>change('status',event.target.value)}><option value="">כל המצבים</option><option value="candidate">טרם אומת</option><option value="approved">מאושר</option><option value="canonical">קנוני</option></select></label><label><input type="checkbox" checked={params.get('engine')==='1'} onChange={event=>change('engine',event.target.checked?'1':'')}/> דגל אימות מנוע</label></>}
      {filter==='findings'&&<label><input type="checkbox" checked={params.get('group')==='unassigned'} onChange={event=>change('group',event.target.checked?'unassigned':'')}/> ללא שיוך לנושא</label>}
    </div></details>}
    {shelf==='topics'&&<details onToggle={event=>setTopicsFilters(event.currentTarget.open)}><summary>אפשרויות מיון ויוצרים</summary><div className="clean-atlas-selection">
      <label>מיון <select value={params.get('topicSort')||''} onChange={event=>change('topicSort',event.target.value)}>
        <option value="">סדר הקורא</option><option value="date">מועד אישור</option><option value="strength">חוזק</option><option value="quality">איכות כרטיס</option></select></label>
      {topicsFilters&&<TopicCreators value={params.get('topicCreator')||''} onChange={value=>change('topicCreator',value)}/>}
    </div></details>}
    {!data?<Pending state={state} retry={retry}/>:<>
      {data.contributor&&<p>{data.contributor}</p>}
      {data.partial&&<p className="atlas-muted">חלק מהחומר טרם התקבל מהקורא.</p>}
      {Number.isSafeInteger(data.total)&&<p className="atlas-muted">{data.total.toLocaleString('he-IL')} פריטים</p>}
      {data.rows.length>0?<ul className="clean-atlas-row-list">{data.rows.map(row=><li key={row.id}>
        {shelf==='numbers'?<Link className="clean-atlas-row" to={numberFocusHref(params, row.number)}>
          <b>{row.title}</b>{row.at&&<ContentCardDate label={row.dateRole||'תועד'} value={row.at}/>}
        </Link>:<>
        <button className="clean-atlas-row" type="button" aria-expanded={selected===row.id} onClick={()=>setSelected(current=>current===row.id?null:row.id)}>
          <b>{row.title}</b>{row.at&&<ContentCardDate label={row.dateRole||'תועד'} value={row.at}/>}
        </button>
        {selected===row.id&&<Evidence row={row}/>}
        </>}
      </li>)}</ul>:<p>{data.cursor?'אין פריטים מתאימים בחלון הזה. אפשר להמשיך לחלון הבא.':'אין פריטים זמינים בבחירה הזאת.'}</p>}
      <div className="clean-atlas-actions">
        {position>0&&<button type="button" onClick={()=>{setSelected(null);setPosition(value=>value-1);}}>הקודם</button>}
        {data.cursor!=null&&<button type="button" onClick={()=>{setSelected(null);setPages(value=>[...value.slice(0,position+1),data.cursor]);setPosition(value=>value+1);}}>עוד פריטים</button>}
        {shelf==='live'&&<button type="button" onClick={retry}>עדכון הדופק</button>}
        {data.panelHref&&<LinkAny href={data.panelHref}>{data.panelLabel||'לעיון רחב יותר'} ←</LinkAny>}
      </div>
    </>}
  </>;
}
function ExactFinding({id,params}) {
  const [state,retry]=useRead(async()=>{
    if(!UUID.test(id||''))return null;
    const {fetchWorldPublicFindingById}=await import('../../src/lib/research/worldPublicFindingReader.js');
    return fetchWorldPublicFindingById(id);
  },id);
  if(!state||state.error)return <Pending state={state} retry={retry}/>;
  const finding=state.data;
  if(!finding)return <p>הממצא הזה אינו זמין בקורא הציבורי.</p>;
  const topics=finding.linkedTopicRatings || (finding.linkedTopicRating?[finding.linkedTopicRating]:[]);
  const refs=[...new Set([finding.sourceRef,...(finding.sourceRefs||[])].filter(Boolean))];
  const sourceLinks=refs.filter(ref=>/^channel_updates:[a-f0-9-]{36}$/i.test(ref)).map(ref=>({title:'הופעת המקור',href:shelfHref('sources',{sourceRef:ref})}));
  const returnTo=params.get('returnTo');
  const safeReturn=returnTo?.startsWith('/world?')&&!/[\\\u0000-\u001f]/.test(returnTo)?returnTo:shelfHref('findings');
  return <div data-world-public-finding={id}><Evidence full row={{id,title:finding.statement,body:finding.secondary||finding.contextLine,credit:finding.attributionLabel||finding.contributor,
    status:finding.statusLabel,at:finding.createdAt,dateRole:'נוסף למחקר',href:finding.sourceHref,number:finding.value,family:'findings',subtype:'research',
    links:[...sourceLinks,...topics.map(topic=>({title:(topic.connectionState==='documented_attachment'?'הצמדה רשומה · ':'נושא לבחינה · ')+topic.title,href:topic.href}))]}}/>
    <Link to={safeReturn}>↩ חזרה לעיון</Link></div>;
}
function ExactSource({sourceRef,slug,sourceAt}) {
  const [state,retry]=useRead(signal=>readExactGroupSource(sourceRef,signal,slug,sourceAt),JSON.stringify([sourceRef,slug,sourceAt]));
  if(!state||state.error)return <Pending state={state} retry={retry}/>;
  return state.data?<Evidence row={state.data} full/>:<p>הופעת המקור אינה זמינה בקורא הציבורי.</p>;
}
function Flight() {
  const [state,retry]=useRead(async()=>{
    const {fetchFlightStoryContract2029}=await import('../../src/lib/research/flightStoryContract2029.js');
    const {fetchPublicWorldPostSource}=await import('../../src/lib/research/entityHubProjection.js');
    const {getPublicResearchClient}=await import('../../src/lib/research/researchViewMode.js');
    let image=null;
    const data=await fetchFlightStoryContract2029({postReader:async options=>{
      const client=getPublicResearchClient();
      const post=await fetchPublicWorldPostSource({...options,client});
      if(post){
        const {data}=await client.from('posts').select('thumb_url,image_url').eq('id',post.id).eq('slug',post.slug).maybeSingle();
        image=data?.image_url||data?.thumb_url||null;
      }
      return post;
    }});
    return {...data,image};
  },'flight');
  if(!state||state.error)return <Pending state={state} retry={retry}/>;
  const data=state.data;
  const source=data.contentProjection?.sources?.[0];
  if(!source)return <p>המקור של סיפור המטוס אינו זמין כרגע.</p>;
  return <><Evidence full row={{title:source.title,href:source.sourceHref,image:data.image,credit:source.contributor?.label,at:data.contentProjection.occurrences?.[0]?.times?.publishedAt,dateRole:'פורסם',
    links:[{title:'מספר הטיסה 1073',href:numberPageHref(1073)},...data.witnesses.map(item=>({title:item.reason,href:item.href}))]}}/>
    {data.graph.relations.length>0&&<details><summary>קשרים רשומים בעץ</summary><ul>{data.graph.relations.map(row=><li key={row.edgeRef}>{row.targetType==='number'?<Link to={numberPageHref(row.targetLabel)}>{row.targetLabel}</Link>:row.targetLabel}</li>)}</ul></details>}</>;
}
class SceneBoundary extends React.Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<p>המבנה אינו זמין במכשיר הזה. אפשר לפתוח את הספר.</p>:this.props.children;}
}
export default function AtlasPublicPanel({shelf,params,hash,context}) {
  const findingId=resolveWorldFindingId({search:params.toString(),hash});
  const selectedNumber=shelf==='numbers' ? params.get('number') :
    shelf==='context' && context.subject?.type==='number' ? context.subject.id : null;
  if (/^(0|[1-9]\d*)$/.test(selectedNumber || '') && Number.isSafeInteger(Number(selectedNumber))) {
    return <NumberFocus number={String(selectedNumber)} params={params}/>;
  }
  let panel;
  if(shelf==='index')panel=<Index/>;
  else if(shelf==='finding')panel=<ExactFinding id={findingId} params={params}/>;
  else if(shelf==='group-source')panel=<ExactSource slug={params.get('source')} sourceAt={params.get('sourceAt')} sourceRef={params.get('sourceRef')||params.get('message')||hash.replace(/^#(?:group-source|source-occurrence)-/,'')}/>;
  else if(shelf==='flight')panel=<Flight/>;
  else if(shelf==='journeys')panel=<><RoutesLine items={sections}/>{GOLDEN_WORLD_JOURNEY_878.locked&&<p>מסע 878 שמור לעריכה. <Link to={numberPageHref(878)}>דף המספר 878 ←</Link></p>}</>;
  else if(shelf==='scene')panel=<><SceneBoundary><div className="atlas-world-canvas"><Suspense fallback={<p>פותחים את המבנה…</p>}><Scene mode="sefirot"/></Suspense></div></SceneBoundary><Link to="/book/sefer-yetzirah">ספר יצירה ←</Link></>;
  else if(shelf==='manager')panel=<Link to="/2029/control/material">פתיחת מלאי החומר למנהל ←</Link>;
  else if(shelf==='context')panel=context.subject?.type==='number'||context.subject?.type==='phrase'?<Link to={numberPageHref(context.subject.id)}>עיון ב{context.subject.label} בדף המספר ←</Link>:<Shelf shelf="entity" params={new URLSearchParams({node:context.subject?.id||''})}/>;
  else panel=<Shelf shelf={shelf} params={params}/>;
  return <section className="clean-atlas-shelf" data-atlas-shelf={shelf}><h1>{labels[shelf]||'עיון באטלס'}</h1><RoutesLine items={related[shelf]}/>{panel}</section>;
}
