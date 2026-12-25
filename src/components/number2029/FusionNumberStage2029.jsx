import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
// Fusion A / renew, polish88, cross484 and calc666. Render the existing
// NumberCore projections. No preview corpus, method list or parallel evaluator.
import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {deriveCrossings} from '../../lib/research/numberCoreProjection.js'
import {numberTimelineToRows} from '../../lib/research/timeline2029.js'
import {humanContentTitle} from '../../lib/presentation/contentTitle.js'
import {canonicalGraphRelationTitle,canonicalMediaPublicLabel} from '../../lib/presentation/canonicalPresentation.js'
import FusionDial from './RoyalHeroArt2029.jsx'
import {MethodSymbol} from '../gematria2029/RoyalMethods2029.jsx'
import {RazielSeal} from '../experience2029/RoyalMotion2029.jsx'
import {numberExpressionFocusHref,isRegularMethodIdentity} from '../../lib/research/numberExpressionFocus.js'
import {numberCutCode,numberCutIds} from '../../lib/research/numberCutAddress2029.js'
import {getValuePhrasesPage} from '../../lib/supabaseApi2029.js'
import {useLiveLocks} from '../../lib/featureState.js'
import {buildNumberAiFactPack} from '../../lib/research/numberAiFactPack2029.js'
import {isVerifiedMethodTrace,projectGematriaTrace} from '../../lib/research/gematriaTracePresentation.js'
import {useGemOpen2029} from '../experience2029/GemOperand2029.jsx'
import {METHODS,DEPTH_METHODS,methodLetters, miluiLettersV, MILUI_VAR_DEFAULT} from '../../lib/gematria.js'
import {buildMethodProduct} from '../../lib/research/methodProductExpansion2029.js'
import {fetchVersesByGematria} from '../../lib/research/verseGematriaSources.js'
import CanonicalVerseCards2029 from '../experience2029/CanonicalVerseCards2029.jsx'
import {verseIdentity} from '../../lib/research/tanakhVerseIdentity.js'
import {worldVerseLocation} from '../../lib/research/worldLandingNavigation.js'
import {Link} from 'react-router-dom'
import '../experience2029/royal2029.css'
import './royalFusionNumber2029.css'
import NumberCrossGraph2029 from './NumberCrossGraph2029.jsx'
import NumberPeek2029 from './modes/NumberPeek2029.jsx'
import {useNumberAnalysis} from './modes/numberAnalysisBridge2029.js'
import {afterReadableContent2029} from '../../lib/publicReadingRelease2029.js'

const fmt=n=>n==null?'—':Number(n).toLocaleString('en-US')
const totalOf=cells=>cells.reduce((v,c)=>v+c.v,0)
const ink=['#448ddf','#16c2aa','#ab40c5','#4a74ff','#ea3162','#d98232']
const tones={'רגיל':0,'מילוי':1,'מסתתר':2,'קדמי':3,'ריבוע':4,'גדול':5}
function tone(key){return ink[tones[key]??(key.includes('מילוי')?1:key.includes('משולש')?3:key.includes('ריבוע')?4:0)]}
const jump=(node)=>node?.scrollIntoView({block:'center',behavior:'instant'})
// Port of v14 Eo, operating only on verified cells.
function masks(e, t) {
    let r = [], o = (i, l) => {
      let c = e.every.filter((u) => l(u, e.line[u.r])).map((u) => u.id);
      c.length && r.push({ name: i, ids: c });
    }, a = (i, l) => !i.c || i.c === l.cells.length - 1, n = (i) => e.line[i.r + 1]?.block !== e.line[i.r].block, s = (i) => e.line[i.r - 1]?.block !== e.line[i.r].block;
    if (e.triangle) {
      let i = t.k8 === 22 ? s : n;
      o("שוקיים", a), o("פנים ללא שוקיים", (l, c) => !a(l, c)), o("בסיס", i), o("היקף כולל בסיס", (l, c) => i(l) || a(l, c)), o("פנים ללא בסיס", (l, c) => !i(l) && !a(l, c));
    } else {
      let i = (l, c) => a(l, c) || s(l) || n(l) || !e.line[l.r + 1]?.cells[l.c] || !e.line[l.r - 1]?.cells[l.c];
      e.line.length > 1 && e.width > 1 && ["spatial", "fill", "alphabet"].includes(e.kind) && o("מעטפת", i), e.kind === "spatial" && e.width >= 3 && e.line.length >= 2 && e.line[1].cells.length === e.width && o("שלוש צלעות · ח׳", (l) => s(l) || l.c === 0 || l.c === e.width - 1), ["spatial", "fill", "alphabet"].includes(e.kind) && o("פנים", (l, c) => !i(l, c)), e.kind !== "pairs" && e.width > 1 && t.style8 < 3 && (o("אותיות ראשונות", (l) => !l.c), o("אותיות אחרונות", (l, c) => l.c === c.cells.length - 1)), o("פנים השורות", (l, c) => !a(l, c));
    }
    return r;
}
function scene(text,key,value,trace,shape=''){

 if(!key||!text||text.length>80||value==null)return null
 const product=buildMethodProduct({expression:text,methodKey:key,value,trace})
 const basis=key.includes('גדול')?'גדול':'רגיל'
 const letters=str=>(methodLetters(basis,str)?.segs||[]).map(c=>({text:c.ch,v:c.val}))
 const detail=methodLetters(key,text)
 const fill=product.transferable&&['fill','demiluy','fill_only'].includes(product.family)
 const tri=product.transferable&&product.rows?.length
 let line,kind
 if(fill){
   const ledger=product.ledger||miluiLettersV(text,MILUI_VAR_DEFAULT)?.segs||[]
   line=ledger.map(seg=>{
     const name=product.family==='fill_only'?seg.name.slice(1):seg.name
     const cells=letters(name)
     let limbs
     if(product.family==='demiluy'){
       const mid=miluiLettersV(seg.from,MILUI_VAR_DEFAULT).segs[0].name
       let offset=0
       limbs=miluiLettersV(mid,MILUI_VAR_DEFAULT).segs.map(row=>{
         const part=cells.slice(offset,offset+row.name.length)
         offset+=part.length
         return {letter:row.from,cells:part,v:totalOf(part)}
       })
     }
     return {letter:seg.from,v:totalOf(cells),cells,limbs}
   })
   kind='fill'
 }else if(['קדמי','משולש גדול'].includes(key)&&detail?.segs){
   // The alphabet is a visual expansion only. Reconcile every row with the canonical contribution.
   const alphabet=letters('אבגדהוזחטיכלמנסעפצקרשת'+(basis==='גדול'?'ךםןףץ':''))
   const base=letters(text)
   line=detail.segs.map((seg,i)=>({letter:seg.ch,block:0,v:seg.val,
     cells:alphabet.slice(0,alphabet.findIndex(c=>c.v===base[i]?.v)+1).map(c=>({...c}))}))
   kind='alphabet'
 }else if(tri){
   let block=0
   line=product.rows.map((row,r)=>{
     if(r&&key==='ריבוע'&&row.letters===1)block++
     return {block,v:row.value,cells:letters(row.phrase)}
   })
   kind='triangle'
 }else if(['ריבוע','ריבוע גדול','משולש מדרגות'].includes(key)){
   line=text.split(/\s+/).filter(Boolean).flatMap((word,block)=>{
     const row=letters(word)
     return (methodLetters(key,word)?.segs||[]).map((seg,i)=>({block,v:seg.val,
       cells:(key==='משולש מדרגות'?Array(i+1).fill(row[i]):row.slice(0,i+1)).map(c=>({...c}))}))
   })
   kind='triangle'
 }else if(detail?.type==='diff'){
   line=text.split(/\s+/).filter(Boolean).flatMap((word,block)=>{
     const cells=(methodLetters(key,word)?.segs||[]).map(c=>({text:c.label,v:c.val}))
     return cells.length?[{block,v:totalOf(cells),cells}]:[]
   })
   kind='pairs'
 }else{
   kind=detail?.type==='cipher'?'cipher':detail?.type==='diff'?'pairs':'plain'
   let cells=(detail?.segs||[]).map(c=>({text:c.to||c.ch||c.label||c.from,from:c.to?c.from:null,v:c.val}))
   if(product.family==='cipher'&&product.transferable&&product.ledger){
     cells=product.ledger.map(c=>({from:c.from,text:c.name,v:c.val}))
   }else if(key==='אטבח'){
     // Do not expose a historic substitution before the verified trace is available.
     return null
   }
   if(!cells.length&&isVerifiedMethodTrace(trace,{expression:text,methodKey:key,expectedValue:value})){
     const verified=projectGematriaTrace(trace,{expression:text,methodKey:key,expectedValue:value})
     if(verified.state==='ready'&&verified.kind==='COMPOSITE'&&verified.operator==='sum'){
       kind='composite'
       cells=verified.components.map(c=>({text:c.label,v:c.value}))
     }else if(verified.state==='ready'&&Array.isArray(trace.steps)){
       const steps=trace.steps.flatMap(step=>Array.isArray(step.steps)?step.steps:[step])
       cells=steps.filter(s=>s.token&&Number.isSafeInteger(s.contribution)).map(s=>({text:s.transformed_token||s.token,v:s.contribution}))
     }
   }
   if(shape&&cells.length&&kind==='plain'){
     kind=shape==='triangle'?'triangle':'spatial'
     line=[]
     const width=Math.ceil(Math.sqrt(cells.length))
     for(let i=0;i<cells.length;){
       const part=cells.slice(i,i+(shape==='triangle'?line.length+1:width))
       line.push({block:0,cells:part,v:totalOf(part)})
       i+=part.length
     }
   }else line=[{v:value,cells}]
 }
 if(!line.length||line.some(l=>!l.cells.length||totalOf(l.cells)!==Number(l.v))||totalOf(line)!==Number(value))return null
 const every=line.flatMap((l,r)=>l.cells.map((cell,c)=>Object.assign(cell,{r,c,id:r+'-'+c})))
 const width=Math.max(...line.map(l=>l.cells.length))
 const cuts=masks({triangle:kind==='triangle',kind,line,every,width},{style8:0,k8:key==='משולש הפוך'?22:0})
 return {line,every,cuts,kind,width,basis}
}

// The name of letters that came from an address: the same name the page gives to the same choice.
function cutName(model,ids){
 return model.cuts.find(m=>m.ids.length===ids.length&&m.ids.every(id=>ids.includes(id)))?.name
  ||(ids.length===1?model.every.find(c=>c.id===ids[0]).text:'בחירה אישית')
}

function MaskIcon({model,ids}){
 const h=model.line.length,w=model.width
 return <svg aria-hidden="true" className="rf-mask" viewBox={`0 0 ${w*6} ${h*6}`}>{model.every.map(c=>
 <rect key={c.id} x={((model.kind==='triangle'?(w+model.line[c.r].cells.length)/2:w)-1-c.c)*6+.5} y={c.r*6+.5} width="5" height="5" rx="1" fill="currentColor" opacity={!ids||ids.includes(c.id)?1:.2}/>)}</svg>
}

function EqualPhrases({amount,open}){
 const [response,update]=useState(null)
 useEffect(()=>{
  let live=true
  getValuePhrasesPage(amount,{limit:24}).then(r=>{if(live)update(r)},()=>{if(live)update({error:true})})
  return ()=>{live=false}
 },[amount])
 return <div className="rf-equal"><strong>רגיל · {fmt(amount)}</strong>
 {!response?'טוען ביטויים…':response.error?'החיפוש אינו זמין כרגע':!response.count?'אין התאמות שפורסמו':<>
 <small>{response.rows.length} מתוך {response.count}</small>
 {response.rows.map(row=><button key={row.id} onClick={()=>open(row.phrase,'רגיל')}>{row.phrase}</button>)}</>}</div>
}

function comparisonRows(model,choice,selected,amount,expression,keyName,expressions,methods,label,panel){
 if(!['compare','cut'].includes(panel)||!selected.length)return []
 const rows=[]
 function project(phrase,key,expected,caption){
   if(!Number.isSafeInteger(expected))return
   const next=scene(phrase,key,expected,null,choice.shape)
   if(!next)return
   const mask=next.cuts.find(m=>m.name===choice.name)
   const parts=mask?next.every.filter(c=>mask.ids.includes(c.id)):model.kind===next.kind?selected.map(c=>next.line[c.r]?.cells[c.c]):[]
   if(!parts.length||parts.some(c=>!c))return
   const sum=totalOf(parts)
   if(panel==='compare'||sum===amount)rows.push({phrase,caption,key,parts,sum,via:mask?.name||'אותם מיקומים'})
 }
 const method=[...METHODS,...DEPTH_METHODS].find(m=>m.key===keyName)
 // Project only loaded phrases using the canonical method. No corpus scan.
 for(const row of expressions){
   if(row.phrase===expression||row.phrase.length>80)continue
   const local=method?.fn(row.phrase)
   const values=methodLetters(keyName,row.phrase)?.segs
   const computed=local??(values?.length?values.reduce((n,c)=>n+c.val,0):null)
   project(row.phrase,keyName,computed,label({methodKey:keyName}))
 }
 if(panel==='compare')for(const m of methods)if(m.methodKey!==keyName)project(expression,m.methodKey,m.computedValue,label(m))
 return rows
}

// Only the owner pack supplies the preserved aggregates. Public bundles have no embedded counts.
function NumberPulse({root,total,projection,pulse,onLife,status,statistics,gauge,anchorRows,history}){
 const [open,toggle]=useState(false)
 const record=history?.ledger?.[root]
 const stamp=history?.ts?new Date(history.ts):null
 const dated=stamp&&Number.isFinite(stamp.valueOf())?formatFullContentCardDate(stamp.toISOString().slice(0,10))?.gregorian:null
 const known=!!dated&&Number.isSafeInteger(record?.searched)&&Number.isSafeInteger(record?.opened)
 const connections=new Set(anchorRows.filter(c=>c.methodKey&&c.methodKey!=='רגיל'&&c.label).map(c=>c.label)).size
 const amount=known?record.searched:total||projection.coverage?.present
 // The living count of the first approved design, from the site's own public reader, after the page is readable.
 // Counts under 3 are not shown (the privacy floor proposed for this reader).
 const [people,setPeople]=useState({root:null,count:0})
 useEffect(()=>{let live=true
  const stop=afterReadableContent2029(window.location.pathname,()=>import('../../lib/supabaseApi2029.js').then(api=>api.getCollectiveCount('number',String(root))).then(count=>{if(live)setPeople({root,count})},()=>{}))
  return()=>{live=false;stop?.()}},[root])
 const researchers=people.root===root&&people.count>=3?people.count:0
 const caption=known?'חיפושים':total?(total===1?'ביטוי':'ביטויים'):(amount===1?'שכבה':'שכבות')
 return <>
   <button className="rf-pulse" aria-expanded={open} aria-controls="rf-pulse-info" aria-label={'דופק '+root+' · '+fmt(amount)+' '+caption+(known?' עד '+dated:'')} onClick={()=>toggle(!open)}>
    <svg aria-hidden="true" viewBox="0 0 112 112" fill="none" stroke="currentColor">
     <circle cx="56" cy="56" r="48" strokeWidth=".5"/><circle cx="56" cy="56" r="44" strokeDasharray="1 3.6" strokeWidth="2"/>
     <g className="rf-orbit"><circle cx="56" cy="56" r="51" strokeDasharray="52 110" strokeWidth="1.6"/><circle cx="56" cy="5" r="3.5" fill="currentColor"/><circle cx="56" cy="107" r="3.5" fill="currentColor"/></g>
     <path d="M34 31h13l5-5 6 10 4-5h16M49 86l7 4 7-4" strokeWidth="1.5"/>
    </svg><b dir="ltr">{fmt(amount)}</b><small>{caption}</small>{known&&<small className="rf-historic">עד <bdi>{dated.slice(0,-4)+dated.slice(-2)}</bdi></small>}</button>
   <div className="rf-signals">
    {known&&<span><b>{fmt(record.opened)}</b> פתיחות</span>}
    {connections>0&&<span><b>{fmt(connections)}</b> חיבורים</span>}
    {status==='ready'&&pulse.sourceCount>0&&<span><b>{fmt(pulse.sourceCount)}</b> {pulse.sourceCount===1?'מקור':'מקורות'}</span>}
    <Link data-number-researchers={researchers||undefined} title={researchers?'שמרו, תרמו או פרסמו צופן סביב המספר, גם על ביטוי שווה':undefined} to={'/world?view=number-material&kind=people&number='+root}>{researchers?<><b>{fmt(researchers)}</b> </>:null}חוקרים ←</Link>
   </div>
   {gauge}
   <div id="rf-pulse-info" hidden={!open}>
    <strong>דופק המספר {fmt(root)}</strong>
    {known&&<small>תמונת מצב היסטורית · עד {dated}</small>}
    {known&&<p>נרשמו {fmt(record.searched)} חיפושים ו־{fmt(record.opened)} פתיחות{record.current?' ('+fmt(record.old)+' במערכת הקודמת ועוד '+fmt(record.current)+' ב־2029)':' במערכת הקודמת'}.</p>}
    {!known&&<small>אין ספירת חיפושים ופתיחות זמינה למספר הזה.</small>}
    <strong>בקריאה הנוכחית</strong>
    {status==='ready'&&<p>{fmt(total)} ביטויים · {fmt(connections)} חיבורים · {fmt(pulse.sourceCount)} מקורות</p>}
    <small>החיבורים נספרים לפי ביטויים שונים בשיטות נוספות מתוך החומר שנטען.</small>
    {status==='ready'&&<button onClick={onLife}>{fmt(projection.coverage?.present)} שכבות · חיי המספר ←</button>}
    {dated&&<div className="rf-general"><strong>דופק הגימטריה · תמונת מצב עד {dated}</strong>
      <small>{fmt(history.gematria_total)} חישובי גימטריה · {fmt(history.number_views_total)} פתיחות מספרים</small>
      מספרים חמים {history.hot.map(n=><Link key={n} to={'/number/'+n}>{fmt(n)}</Link>)}</div>}
    {open&&statistics}
   </div>
 </>
}

function verseLink(ref){
 const parts=String(ref).match(/^(.+?)\s+(\d+):(\d+)$/)
 return parts?worldVerseLocation(verseIdentity({book:parts[1],chapter:parts[2],verse:parts[3]})):null
}
function Verses({anchor,value,anchorVerses,anchorLoading,anchorError,verseCount,loadVerses}){
 const [result,set]=useState(null)
 const different=value!=null&&value!==anchor
 useEffect(()=>{
   if(!different)return
   let live=true
   fetchVersesByGematria(value).then(r=>{if(live)set(r)},()=>{if(live)set({value,error:true})})
   return ()=>{live=false}
 },[value,different])
 const group=(name,v,rows,busy,failed)=><div className="rf-verses">
   <h4>{name}　<b>{fmt(v)}</b></h4>
   {busy?<p role="status">טוען פסוקים…</p>:failed?<p>הפסוקים לא נטענו כרגע.</p>:!rows?.length?<p>אין פסוק שלם בערך זה בגימטריה רגילה.</p>:<>
   {rows.map(row=>{
     const href=verseLink(row.ref)
     return <div key={row.ref}><CanonicalVerseCards2029 rows={[row]} compact/>{href&&<Link className="rf-ref" to={href}>למקור הפסוק בעולם ←</Link>}</div>
   })}
   </>}
 </div>
 return <section id="number-verses" data-experience-capability="number-verses" className="rf-section">
 <h3>פסוקים בגימטריה</h3>
 {group(different?'מספר העוגן':'עוגן ותוצאה',anchor,anchorVerses,anchorLoading,anchorError)}
 {verseCount>anchorVerses.length&&<button onClick={loadVerses} disabled={anchorLoading}>פסוקים נוספים</button>}
 {different&&group('התוצאה הפעילה',value,result?.verses,result?.value!==value,result?.error)}
 </section>
}

function CutValues({phrase,method,parts}){
 return <div>
  <strong>{phrase} · {method}</strong>
  <div className="rf-cut-values">{parts.map((c,i)=><span key={i}>{c.text}<small>{fmt(c.v)}</small></span>)}</div>
  <b>{fmt(totalOf(parts))}</b>
 </div>
}

function Parts({model,choice,choose,openLab,note,caption,keyName,expressions,expression,analyze,inspect,save,onResult,methods,label,changeMethod,open}){
 const panel=choice.panel||""
 const set=panel=>choose({...choice,panel,other:""})
 const other=choice.other||''
 const setOther=other=>choose({...choice,other})
 const selected=model?.every.filter(c=>choice.ids?.includes(c.id))||[]
 const amount=totalOf(selected)
 const branch=model?.line[choice.branch]
 const cells=list=>list.map(c=><button type="button" className="rf-cell" key={c.id}
   aria-pressed={!!choice.ids?.includes(c.id)} onClick={()=>{
    const ids=choice.ids?.includes(c.id)?choice.ids.filter(x=>x!==c.id):[...choice.ids||[],c.id]
    choose({...choice,ids,panel:'',other:'',lock:false,column:null,row:null,name:ids.length===1?model.every.find(i=>i.id===ids[0]).text:'בחירה אישית'})
   }}>{c.from&&<small>{c.from} ↓</small>}{c.text}<small>{fmt(c.v)}</small></button>)
 const peers=useMemo(()=>comparisonRows(model,choice,selected,amount,expression,keyName,expressions,methods,label,panel),[panel,choice,model,expression,keyName,expressions,methods,label])
 const picked=peers.find(p=>p.phrase+'|'+p.key===other)||peers[0]
 function select(next){choose({shape:choice.shape,...next})}
 return <section className="rf-section rf-parts" id="rf-parts">
  <div className="rf-line rf-structure-title">
   <h3><MethodSymbol methodKey={keyName}/>{model?.kind==='fill'?'פתיחת מילוי':model?.kind==='triangle'?'מבנה השיטה':model?.kind==='composite'?'רכיבי השיטה':model?.kind==='pairs'?'הפרשים בין אותיות':model?.kind==='cipher'?'החלפת אותיות':'פתיחת אותיות'} · {caption}</h3>
   {keyName==='רגיל'&&methods.some(m=>m.methodKey==='מילוי')&&<button onClick={()=>changeMethod('מילוי')}>פתיחת מילוי ←</button>}
   {keyName!=='ריבוע'&&methods.some(m=>m.methodKey==='ריבוע')&&<button onClick={()=>changeMethod('ריבוע')}>משולש הריבוע ←</button>}
  </div>
  {note&&!choice.ids?.length&&<small role="status">{note}</small>}
  {model&&<>
  {(model.kind==='plain'||choice.shape)&&<div className="rf-ops rf-shapes">{[['','אותיות'],['square','מערך ריבועי'],['triangle','מערך משולש']].map(([shape,title])=><button key={title} aria-pressed={(choice.shape||'')===shape} onClick={()=>choose({shape})}><MethodSymbol methodKey={shape==='square'?'ריבוע':shape?'קדמי':'רגיל'}/>{title}</button>)}</div>}
  <div className={'rf-tree rf-'+model.kind}>
  {model.kind==='fill'&&!choice.showAll?<div>
   <div className="rf-cells">{model.line.map((l,i)=><button key={i} aria-pressed={choice.branch===i} className="rf-cell" onClick={()=>select(choice.branch===i?{}:{branch:i,ids:l.cells.map(c=>c.id),name:caption+' '+l.letter+' · אות '+(i+1)})}>{l.letter}<small>{fmt(l.v)}</small></button>)}</div>
   {branch?.limbs&&<div className="rf-leaves"><div className="rf-cells">{branch.limbs.map((row,i)=><button className="rf-cell" key={i} aria-pressed={choice.limb===i} onClick={()=>select({branch:choice.branch,limb:i,name:branch.letter+' ← '+row.letter,ids:row.cells.map(c=>c.id)})}>{row.letter}<small>{fmt(row.v)}</small></button>)}</div></div>}
   {branch&&(!branch.limbs||choice.limb!=null)&&<div className="rf-leaves"><div className="rf-cells">{cells(branch.limbs?.[choice.limb]?.cells||branch.cells)}</div></div>}
  </div>:<>
   {model.line.length>1&&<div className="rf-axis">{Array.from({length:model.width},(_,i)=><button key={i} aria-label={'עמודה '+(i+1)} aria-pressed={choice.column===i} onClick={()=>select({name:'עמודה '+(i+1),column:i,ids:model.every.filter(c=>c.c===i).map(c=>c.id),showAll:true})}>{i+1}</button>)}</div>}
   {model.line.map((l,i)=><div className="rf-cells" key={i}>
    {cells(l.cells)}
    {model.line.length>1&&<button className="rf-row" aria-label={'שורה '+(i+1)+' · '+fmt(l.v)} aria-pressed={choice.row===i} onClick={()=>select({showAll:true,row:i,name:'שורה '+(i+1),ids:l.cells.map(c=>c.id)})}>{l.letter} {fmt(l.v)}</button>}
   </div>)}
  </>}
  </div>
  {selected.length>0&&<div className="rf-line" aria-live="polite"><div>{choice.name}<small>{selected.map(c=>c.text).join(' · ')}</small></div><div>סכום החתך <b>{fmt(amount)}</b></div></div>}
  <div className="rf-ops">
   <button aria-pressed={!selected.length} onClick={()=>select({})}>◇ כל הביטוי</button>
   {model.cuts.filter(c=>model.kind!=='triangle'||choice.moreCuts||['בסיס','היקף כולל בסיס','פנים ללא בסיס'].includes(c.name)).map(c=><button key={c.name} aria-pressed={choice.name===c.name} onClick={()=>select({name:c.name,ids:c.ids,showAll:true,moreCuts:choice.moreCuts})}><MaskIcon model={model} ids={c.ids}/> {c.name}</button>)}
   {model.kind==='triangle'&&model.cuts.length>3&&<button onClick={()=>choose({...choice,moreCuts:!choice.moreCuts})}>{choice.moreCuts?'פחות':'עוד חתכים'}</button>}
   {model.kind==='fill'&&<button onClick={()=>choose({...choice,showAll:!choice.showAll})}>{choice.showAll?'תצוגת עץ':'כל המילויים'}</button>}
  </div>
  {selected.length>0&&<>
  <div className="rf-ops">
   <button aria-pressed={panel==='cut'} onClick={()=>set('cut')}>✧ חפש הצלבות לחתך</button>
   <button aria-pressed={panel==='compare'} onClick={()=>set('compare')}>◇ השווה למבנה אחר</button>
   <button aria-pressed={panel==='equal'} onClick={()=>set('equal')}>ביטויים שווים</button>
   <button aria-pressed={!!choice.explain} onClick={()=>choose({...choice,explain:!choice.explain})}>פירוט הבחירה</button>
   {model.cuts.some(c=>c.name===choice.name)&&<button aria-pressed={!!choice.lock} onClick={()=>choose({...choice,lock:!choice.lock})}>{choice.lock?'שחרור נעילה':'נעילת חתך'}</button>}
   <button onClick={()=>onResult(amount)}>דף המספר {fmt(amount)} ←</button>
   {openLab && <button type="button" data-lab-cut onClick={openLab}>המשך עם החתך בהיכל</button>}
   <button onClick={save}>▱ שמירת נקודת חזרה</button>
   <button className="rf-violet" onClick={()=>analyze('חתך')}>✧ ניתוח בינה מלאכותית</button>
  </div>
  {choice.lock&&<small role="status">חתך נעול · {choice.name} · נשמר במעבר לביטוי עם חתך תואם</small>}
  {choice.explain&&<p>{caption} · {selected.length} תאים · <bdi dir="ltr">{selected.map(c=>fmt(c.v)).join(" + ")} = {fmt(amount)}</bdi></p>}
  {panel==='equal'&&<div className="rf-comparison"><button onClick={()=>set('')}>סגירה ×</button><EqualPhrases key={amount} amount={amount} open={open}/></div>}
  {['compare','cut'].includes(panel)&&<div className="rf-comparison">
   <div className="rf-line"><strong>{panel==='compare'?'השוואת חתכים':'חתכים שווים'} · {fmt(amount)}</strong><button onClick={()=>set('')}>סגירה ×</button></div>
   {picked?<><label>{panel==='cut'?'מתוך ביטויי העוגן שנטענו':'מבנים זמינים בשיטות ובביטויים שנטענו'} · {peers.length}
   <select value={picked.phrase+'|'+picked.key} onChange={e=>setOther(e.target.value)}>{peers.map(p=><option key={p.phrase+'|'+p.key} value={p.phrase+'|'+p.key}>{p.phrase} · {p.caption}</option>)}</select></label>
   <div className="rf-match">
    <CutValues phrase={expression} method={caption} parts={selected}/>
    <span>{amount===picked.sum?'=':'≠'}</span>
    <CutValues phrase={picked.phrase} method={picked.caption} parts={picked.parts}/>
   </div>
   <small>{picked.via} · הפרש {fmt(Math.abs(amount-picked.sum))} · השוואת חתך בלבד</small></>:<p>לא נמצאה התאמה בביטויים שנטענו.</p>}
   </div>}
  </>}
  </>}
  {inspect}
 </section>
}

// A · LENS and seven358. A lens focuses the existing section, preserving the same selection.
const lenses=[
 ['סקירה','number-now'],['גימטריות','rf-expressions'],['הצלבות','rf-cross'],
 ['פסוקים','number-verses'],['עולמות','number-worlds-live'],['ראיות','number-content-live'],
 ['עץ','number-connections-live'],['מתמטיקה','number-math'],['כלים','rf-parts']
]
const investigations=[
 ['הצלבה נסתרת','שני ביטויים שנפגשים בשיטות עצמאיות.','rf-cross'],
 ['הצלבת מבנים','בחרו חתך והשוו את התאים במבנה אחר.','rf-parts'],
 ['מפגש בין שיטות','שתי שיטות שונות שמגיעות לאותו ערך.','rf-meetings'],
 ['הצלבה מתגלגלת','מעבר בין שותפים להצלבה ובחינת המפגש הבא.','rf-cross'],
 ['מעגלים סגורים','בדיקת החזרה לעוגן דרך רצף בחירות.'],
 ['הצלבת מקורות','השוואה לפי מראה מקום, מהדורה ותלות בין מקורות.','number-content-live'],
 ['בדיקת נדירות','נדרש מאגר השוואה מוגדר ומספר ניסיונות ידוע.']
]
function goSection(id){
 const node=document.getElementById(id)
 if(!node){document.querySelector('.rf-deep')?.scrollIntoView({block:'start'});return}
 for(let p=node;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true
 node.tabIndex=-1
 node.focus({preventScroll:true})
 node.scrollIntoView({block:'start',behavior:'instant'})
}
// A · renderSpec. The bars keep the reference logarithmic scale and the current profile.
function Prism({text,methods,value,label,change}){
 const rows=methods.filter(m=>Number.isSafeInteger(m.computedValue)&&m.computedValue>0)
 if(!rows.length)return null
 const mx=Math.log10(1+Math.max(...rows.map(m=>m.computedValue)))
 return <details className="rf-prism">
  <summary>מנסרה · {text}</summary>
  <div role="group" aria-label="ערכי הביטוי לפי שיטה">{rows.map(m=>
    <button key={m.methodKey} type="button" style={{'--family':tone(m.methodKey)}} aria-pressed={m.computedValue===value}
     onClick={()=>{change(m.methodKey);goSection('rf-parts')}}>
     <b>{fmt(m.computedValue)}</b>
     <i aria-hidden="true" style={{height:Math.max(6,Math.round(Math.log10(m.computedValue+1)/mx*100))+'px'}}/>
     <small>{label(m)}</small>
    </button>)}</div>
   <small>גובה העמודות בסולם לוגריתמי · לחצו על שיטה לחקירת המבנה</small>
 </details>
}

// A · threadFacts337. A session-only comparison of loaded, verified findings.
// This is distinct from admission to the account research workspace.
function Thread({entries,drop,restore}){
 const hits=useMemo(()=>{
   const map=new Map()
   entries.forEach(item=>item.facts.forEach(({name,value})=>{
     if(!Number.isSafeInteger(value))return
     if(!map.has(value))map.set(value,new Map())
     const peers=map.get(value)
     if(!peers.has(item.text)||name===item.caption)peers.set(item.text,{item,name})
   }))
   return [...map].filter(([,g])=>g.size>1).sort(([a,x],[b,y])=>y.size-x.size||a-b)
 },[entries])
 return <details id="rf-thread">
  <summary>החוט המחבר · {entries.length}</summary>
  <small>אוסף להשוואה בדף עד לרענון. שוויון בערך אינו בהכרח הצלבה.</small>
  {entries.map(e=><div className="rf-line" key={e.id}>
   <button onClick={()=>restore(e)}>{e.text} · {e.caption} · {fmt(e.amount)}</button>
   <button aria-label={'הסר את '+e.text} onClick={()=>drop(e.id)}>×</button>
  </div>)}
  {hits.length?hits.map(([v,row])=><div className="rf-line" key={v}><b>{fmt(v)}</b>
   {[...row.values()].map(({item,name})=><button key={item.id} onClick={()=>restore(item)}>{item.text} · {name}</button>)}
  </div>):<p>{entries.length<2?'אספו שני ביטויים לבדיקת המפגשים ביניהם.':'אין ערך משותף בבחירות שנאספו.'}</p>}
 </details>
}

// Approved A navigation labels only. No claims, calculations or activity in this index.
const foundationIndex=[[14, "דוד ומלכות"],
 [16, "יסודות"],
 [17, "יסודות"],
 [26, "שמות הקדושה"],
 [45, "משיח וגאולה"],
 [59, "משיח וגאולה"],
 [73, "יסודות"],
 [86, "שמות הקדושה"],
 [111, "משיח וגאולה"],
 [116, "משיח וגאולה"],
 [123, "משיח וגאולה"],
 [156, "משיח וגאולה"],
 [216, "יסודות"],
 [223, "משיח וגאולה"],
 [321, "משיח וגאולה"],
 [333, "יסודות"],
 [358, "משיח וגאולה"],
 [414, "משיח וגאולה"],
 [456, "משיח וגאולה"],
 [496, "יסודות"],
 [506, "תודעה"],
 [566, "משיח וגאולה"],
 [590, "משיח וגאולה"],
 [611, "משיח וגאולה"],
 [665, "משיח וגאולה"],
 [776, "משיח וגאולה"],
 [787, "יסודות"],
 [878, "משיח וגאולה"],
 [974, "משיח וגאולה"],
 [1202, "משיח וגאולה"],
 [1234, "משיח וגאולה"],
 [1237, "משיח וגאולה"],
 [1820, "יסודות"],
 [1948, "משיח וגאולה"],
 [2137, "משיח וגאולה"],
 [2212, "משיח וגאולה"],
 [2216, "משיח וגאולה"],
 [2701, "תורה ואמונה"]]
const followFacets=[['gematria','גימטריות'],['convergence','התכנסויות'],['zero','סולם האפס'],['els','צפנים'],['journey','מסעות'],['source','מקורות']]

function Biography({root,text,profile,months,milestones,following,toggleFollow,menuOpen,setMenuOpen,followOpen,setFollowOpen}){
 const anchor=profile.anchor
 const rank=profile.catalog?.byValue?.[root]?.kind
 const title=rank==='crown_anchor'?'עוגן הכתר':rank==='gold_anchor'?'עוגן זהב':foundationIndex.some(([n])=>n===root)?'מספר יסוד':'זהות המספר'
 const identity=profile.catalog?.byLabel?.[text]?.kind==='gold_core'
 const [filter,setFilter]=useState('')
 const targets=menuOpen&&foundationIndex.filter(([n,category])=>!filter||String(n).includes(filter)||category.includes(filter))
 const first=months[0]?.[0],last=months.at(-1)?.[0]
 const month=ym=>ym.slice(5)+'/'+ym.slice(0,4)
 const destinations=[['number-essential','זהות ומשפחה'],['number-content-live','מקורות וראיות'],['number-people','חוקרים'],['number-math','מתמטיקה'],['number-worlds-live','עולמות'],['number-journey-gate','מסעות']]
 return <div id="rf-biography" className="rf-bio">
  <div className="rf-line"><h3>ביוגרפיה מחקרית</h3><button type="button" className="rf-index-toggle" aria-expanded={menuOpen} aria-controls="rf-foundations" onClick={()=>setMenuOpen(!menuOpen)}>מספרי היסוד · {foundationIndex.length} {menuOpen?'⌃':'⌄'}</button></div>
  <div id="rf-foundations" hidden={!menuOpen}>
   {menuOpen&&<><input type="search" aria-label="סינון מספרי היסוד" placeholder="מספר או נושא" value={filter} onChange={e=>setFilter(e.target.value.trimStart())}/>
    <nav aria-label="מספרי היסוד" className="rf-ops">{targets.map(([n,category])=>
     <Link key={n} to={'/number/'+n} aria-current={n===root?'page':undefined} onClick={e=>{if(n===root&&!e.ctrlKey&&!e.metaKey){e.preventDefault();setMenuOpen(false);goSection('rf-biography')}}}>
      <b>{n}</b><small>{category}</small></Link>)}</nav>
    {!targets.length&&<small role="status">אין התאמה במפתח</small>}</>}
  </div>
  <div className="rf-portrait">
   <div className="rf-line"><strong>{title} · {fmt(root)}</strong>{anchor?.category&&<small>{anchor.category}</small>}</div>
   {identity&&<small>זהות ליבה · {text}</small>}
   {!anchor&&!profile.signatures.length&&!identity&&text&&text!==String(root)&&<small>הביטוי הנבחר · {text}</small>}
   {anchor?.fact&&<p className="rf-fact"><bdi>{anchor.fact}</bdi></p>}
   {profile.signatures.length>0&&<div className="rf-signatures">{profile.signatures.map(s=>
    <article key={s.id}><small>{s.metadata?.signature_title||'חתימה'}</small><strong>{s.label}</strong>
     {s.metadata?.claim_note&&<small>{s.metadata.claim_note}</small>}</article>)}</div>}
   {anchor?.hint&&<details><summary>רמז למחקר</summary><p>{anchor.hint}</p></details>}
  </div>
  <nav className="rf-ops" aria-label="פרקי הביוגרפיה">{destinations.map(([id,label])=>
   <button key={id} onClick={()=>{
     if(id==='number-people'&&!document.getElementById(id)){goSection('number-content-live');return}
     if(id==='number-worlds-live'&&!document.getElementById(id)){profile.onWorld();return}
     goSection(id)
   }}>{id==='number-people'?'קרדיטים וחוקרים':label}</button>)}</nav>
  {months.length>0&&<button className="rf-timeline" onClick={()=>goSection('number-timeline-live')}><strong>ציר ההתגלות · {months.reduce((n,m)=>n+m[1],0)} פריטים</strong>
   <span>{months.slice(-12).map(([ym,n])=><span key={ym}><b>{n}</b><i style={{height:(5+n/Math.max(...months.map(row=>row[1]))*50)+'px'}}/>{ym.slice(5)}/{ym.slice(2,4)}</span>)}</span>
   <span className="rf-milestones">{milestones.map((row,i)=><span key={i}>
    <small>{i?'המוקדם ברשימה':'נוסף לאחרונה'} · {row.dates?.gregorian}</small>
    <span>{row.label}</span></span>)}</span>
   <small>הוספה למחקר · <bdi dir="ltr">{month(first)}{first!==last?' – '+month(last):''}</bdi> · לציר הזמן המלא ←</small></button>}
  <button className="rf-follow" aria-expanded={followOpen} aria-controls="rf-follow-list" onClick={()=>setFollowOpen(!followOpen)}>
   <span>◎ תחומי מעקב במסע הזה</span><span>{following.length||''} {followOpen?'⌃':'⌄'}</span></button>
  <div id="rf-follow-list" hidden={!followOpen}>
   <small>הבחירה עבור {fmt(root)} נשמרת במסע בדף עד לרענון, ללא התראות או שמירה בחשבון.</small>
   <div className="rf-ops">{followFacets.map(([id,label])=><button key={id} aria-pressed={following.includes(id)} onClick={()=>toggleFollow(id)}>{following.includes(id)?'✓ ':''}{label}</button>)}</div>
  </div>
  {following.length>0&&<small role="status">במעקב זמני · {followFacets.filter(([id])=>following.includes(id)).map(([,label])=>label).join(' · ')}</small>}
 </div>
}

// The day on which the server answered that this visitor cannot analyse any more, kept while moving between numbers in one visit.
let closedDay=null
export default function FusionNumberStage(props){
 const {projection,expression:text,stage,method,methods,selectMethod,expressions,onSelect,label,
  onSearch,onWorld,onResult,trace,loading,crossings,meetings,methodsLoading,status}=props
 const root=projection.root, key=method?.methodKey, value=method?.computedValue, caption=method?label(method):""
 const shownDetail=useRef(false)
 useEffect(()=>{
   if(shownDetail.current||!key||loading||value==null||location.hash!=='#rf-parts')return
   const frame=requestAnimationFrame(()=>{
     const parts=document.getElementById('rf-parts')
     if(parts){jump(parts);shownDetail.current=true}
   })
   return ()=>cancelAnimationFrame(frame)
 },[key,value,loading])
 const historyData=useMemo(()=>{
   if(typeof document==='undefined')return null
   try{return JSON.parse(document.getElementById('fusion-owner-aggregates')?.textContent||'null')}
   catch{return null}
 },[])
 const quick=useGemOpen2029({phrase:text,value,method:key})
 // ZURIEL 24.12.2026: the page says that the analysis is on, only when it can be used: its own live lock is open (the read the page already makes; an
 // unknown lock says nothing), this number has verified data for a request, and the server has not said that today's allowance is used up.
 const analysisOpen=useLiveLocks(flags=>flags?.lock_number_reading?.enabled===false)
 const analysisRequest=useMemo(()=>Boolean(buildNumberAiFactPack(projection)?.request),[projection])
 const [analysisUsable,setAnalysisUsable]=useState(()=>closedDay!==new Date().toDateString())
 const reportUsable=useCallback(usable=>{closedDay=usable?null:new Date().toDateString();setAnalysisUsable(usable)},[])
 const analysisReady=analysisOpen&&analysisRequest&&analysisUsable&&import.meta.env?.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW!=='true'
 const [q,setQ]=useState(''),[filter,setFilter]=useState('')
 const [more,setMore]=useState(false),[all,setAll]=useState(false)
 const [partner,setPartner]=useState(props.startPartner||null),[ray,setRay]=useState(null)
 const [choice,choose]=useState(props.entry?.choice||{}),[focus,setFocus]=useState(props.startPartner?'הצלבה':'תוצאה')
 const [lens,setLens]=useState('')
 const [entries,setEntries]=useState(props.entry?.entries||[])
 const [menuOpen,setMenuOpen]=useState(false),[followOpen,setFollowOpen]=useState(false)
 const [meetingWindow,setMeetingWindow]=useState(null)
 const meetingId=JSON.stringify([text,key,value])
 const visibleLimit=meetingWindow?.id===meetingId?meetingWindow.limit:0
 // Only expand an already full projection, using the canonical equivalence and deduplication rules.
 const inspectMeetings=visibleLimit>0
 const fullMeetings=useMemo(()=>!inspectMeetings||meetings.length<12?meetings:deriveCrossings({
   root:value,expression:text,methodProfile:props.meetingProfile,families:props.stageFamilies,limit:40
 }),[inspectMeetings,meetings,value,text,props.meetingProfile,props.stageFamilies])
 const [history,setHistory]=useState([]),[station,setStation]=useState(null)
 const [expand,setExpand]=useState(false),[scope,setScope]=useState('')
 const [aiOpen,openAi]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(min-width:780px)').matches)
 useEffect(()=>{
   const wide=window.matchMedia('(min-width:780px)')
   const apply=e=>openAi(e.matches)
   wide.addEventListener('change',apply)
   return ()=>wide.removeEventListener('change',apply)
 },[])
 const rail=useRef(),ai=useRef(),from=useRef(),restore=useRef(null),active=useRef()
 // The received analysis (published by the analysis component) and the view pin that keeps it at the top of the stage.
 const answer=useNumberAnalysis(root)
 const [pinned,setPinned]=useState(false)
 const [peek,setPeek]=useState(null),hold=useRef(null)
 // Opening or closing the window never moves the tapped square: hold it for a moment while the page settles, and let go
 // the instant the reader scrolls or touches anything.
 useLayoutEffect(()=>{
   const held=hold.current
   if(!held)return
   hold.current=null
   const done=new AbortController()
   const align=()=>{
     if(done.signal.aborted||!held.node.isConnected)return
     const moved=held.node.getBoundingClientRect().top-held.top
     if(Math.abs(moved)>1)window.scrollBy({top:moved,behavior:'instant'})
   }
   const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(align):null
   const timer=setTimeout(()=>done.abort(),1500)
   done.signal.addEventListener('abort',()=>{observer?.disconnect();clearTimeout(timer);document.documentElement.style.overflowAnchor=''})
   for(const type of ['pointerdown','touchstart','wheel','keydown'])window.addEventListener(type,()=>done.abort(),{once:true,passive:true,signal:done.signal})
   align()
   observer?.observe(held.node.closest('.sod29-number-page')||document.body)
   return ()=>done.abort()
 },[peek])
 useEffect(()=>{
   if(!props.aiRequest)return
   openAi(true)
   const frame=requestAnimationFrame(()=>{jump(ai.current);props.onAiRequestDone?.()})
   return ()=>cancelAnimationFrame(frame)
 },[props.aiRequest])
 const model=useMemo(()=>scene(text,key,value,trace,choice.shape),[text,key,value,trace,choice.shape])
 useEffect(()=>{
   if(!choice.pending||!model||methodsLoading)return
   const mask=model.cuts.find(c=>c.name===choice.pending)
   choose(mask?{ids:mask.ids,name:mask.name,lock:true,showAll:true,shape:choice.shape}:{})
 },[choice.pending,model,methodsLoading])
 // A cut from the address: once, for the expression and method it was written for, and only when it fits exactly.
 const startCut=useRef(props.entry?null:props.startCut),[cutNote,setCutNote]=useState('')
 useEffect(()=>{
   const start=startCut.current
   if(!start?.code||!model||loading||methodsLoading)return
   if(text!==start.expression||(start.method?key!==start.method:!isRegularMethodIdentity(key)))return
   const ids=numberCutIds(start.code,model.every)
   // The layout can still grow when the trace arrives, so a cut that does not fit yet stays ready until the reader chooses.
   setCutNote(ids?'':'החתך שבקישור אינו מתאים למבנה הזה ולכן לא סומן.')
   if(!ids)return
   startCut.current=null
   choose({ids,name:cutName(model,ids),showAll:true});setFocus('חתך')
 },[model,text,key,loading,methodsLoading])
 const cut=model?.every.filter(c=>choice.ids?.includes(c.id))||[]
 const pair=partner ? crossings.find(c=>c.partner===partner) : crossings[0]
 const context=cut.length?choice.name+' · '+fmt(totalOf(cut)):caption+' · '+fmt(value)
 const {months,milestones}=useMemo(()=>{
   const counts=new Map()
   let earliest=null,latest=null
   for(const item of props.timeline){
     if(!item?.at||[item.label,item.title,item.summary,item.sourceLabel,item.relation?.label,item.source?.label].some(v=>/traffic_intelligence/i.test(String(v))))continue
     const date=new Date(item.at)
     if(Number.isNaN(date.valueOf()))continue
     if(!earliest||date<earliest.date)earliest={item,date}
     if(!latest||date>latest.date)latest={item,date}
     const ym=date.toISOString().slice(0,7)
     counts.set(ym,(counts.get(ym)||0)+1)
   }
   // Only format the endpoints. Full evidence, dates and credits stay in the shared readers.
   const endpoints=latest&&earliest.item!==latest.item?[latest.item,earliest.item]:latest?[latest.item]:[]
   const milestones=numberTimelineToRows(endpoints,item=>{
     if(item.relation)return canonicalGraphRelationTitle(item.relation,{anchorId:props.profile.nodeId})
     if(['image','media'].includes(item.type))return canonicalMediaPublicLabel(item.label,{fallback:'תמונה'})
     return humanContentTitle(item.label||'',{max:78})
   })
   return {months:[...counts].sort(([a],[b])=>a.localeCompare(b)),milestones}
 },[props.timeline,props.profile.nodeId])
 // The core summary is capped at 40 and collapses methods. Read the already loaded full families.
 const familyRows=groups=>groups.flatMap(group=>{
   const methodKey=props.methodKeyOf(group)
   return (Array.isArray(group.phrases)?group.phrases:[]).map(item=>({methodKey,label:props.phraseOf(item)}))
 })
 const anchorRows=useMemo(()=>familyRows(props.families),[props.families])
 const matches=useMemo(()=>{
   const index=new Map()
   for(const item of props.stageFamilies.length?familyRows(props.stageFamilies):stage.connections||[]){
     if(!item.label||!item.methodKey||item.label===text)continue
     if(!index.has(item.label))index.set(item.label,new Map())
     index.get(item.label).set(item.methodKey,item)
   }
   return Array.from(index,([phrase,items])=>({phrase,items:[...items.values()]}))
 },[stage,text,props.stageFamilies])
 const saveLocation=()=>({root,text,key,explicit:props.focusExplicit,lens,choice,partner,ray,more,all,expand,scope,focus,menuOpen,followOpen,meetingWindow,scroll:window.scrollY,filter,q,left:rail.current?.scrollLeft,top:document.querySelector('.rf-results')?.scrollTop})
 const snapshot=useRef(), departure=useRef(null)
 snapshot.current=()=>({...saveLocation(),entries,station,aiOpen,pinned,departure:departure.current})
 // A locator, not an independent result. The receiving lab must compute its own total.
 const cutValue=cut.length?totalOf(cut):null
 const cutLabel=cut.length?choice.name:null
 const cutKey=JSON.stringify(choice.ids||[])
 const dimensions={cutLabel,cutValue,cutCells:choice.ids||[],cutBranch:choice.branch??null,
   sourceResult:value??null,sourceMethod:key||null,sourceShape:choice.shape||null,cutLocked:!!choice.lock}
 const sendCut=useRef()
 sendCut.current=props.onCutChange
 useEffect(()=>{
   if(!loading&&!methodsLoading&&key)sendCut.current?.(dimensions,{expression:text,method:key,code:numberCutCode(choice.ids,model?.every)})
 },[root,text,key,cutKey,cutValue,cutLabel,choice.lock,choice.shape,value,loading,methodsLoading])
 const openLab=props.onLab && text && Number.isSafeInteger(value) ? event=>{
   const b=event.currentTarget
   departure.current={cut:b.hasAttribute("data-lab-cut"),y:b.getBoundingClientRect().top}
   props.onLab(snapshot.current(),dimensions)
 } : null
 useLayoutEffect(()=>{
   if(props.entry&&props.entry.root===root){recover(props.entry);setStation(props.entry.station||null);if(typeof props.entry.aiOpen==="boolean")openAi(props.entry.aiOpen);setPinned(!!props.entry.pinned)}
   return ()=>{props.remember(snapshot.current())}
 },[root])
 useEffect(()=>{props.syncPair(partner||"")},[partner])

 function changeMethod(next){
   const selected=methods.find(m=>m.methodKey===next)
   if(!selected||next===key)return
   reset()
   selectMethod(selected)
 }
 function collect(both=false){
   const point=saveLocation()
   const add=(s,caption,amount,facts)=>({...s,caption,amount,facts,id:JSON.stringify([s.text,s.key,s.choice.ids,s.partner])})
   const terms=methods.map(m=>({name:label(m),value:m.computedValue}))
   if(cut.length)terms.push({name:choice.name,value:totalOf(cut)})
   const incoming=[add(point,cut.length?choice.name:caption,cut.length?totalOf(cut):value,terms)]
   if(both&&pair?.methods?.length){
     const match=pair.methods.find(m=>m.methodKey===ray?.m.methodKey)||pair.methods[0]
     incoming.push(add({...point,text:pair.partner,partner:text,ray:null,key:match.methodKey,choice:{},focus:'הצלבה'},label(match),match.value,pair.methods.map(m=>({name:label(m),value:m.value}))))
   }
   setEntries(rows=>[...new Map([...rows,...incoming].map(row=>[row.id,row])).values()])
   requestAnimationFrame(()=>goSection('rf-thread'))
 }
 const reset=()=>{startCut.current=null;setCutNote('');setMeetingWindow(null);choose({});setPartner(null);setRay(null);setFocus('תוצאה');setScope('');setExpand(false);setPeek(null);from.current=null}
 function select(t,k=choice.lock?key:'רגיל'){
   if(!t||t===text&&k===key){setAll(false);return}
   setHistory(h=>[...h.slice(-15),saveLocation()])
   const held=choice.lock&&k===key?choice.name:null
   reset()
   if(held)choose({pending:held,shape:choice.shape})
   setMore(false);setAll(false);setFilter('');onSelect(t,k);requestAnimationFrame(()=>jump(document.querySelector('.rf-result')))
 }
 function recover(s){
   if(!s||s.root!==root)return
   setLens(s.lens||"");onSelect(s.text,s.key,s.explicit);choose(s.choice);setPartner(s.partner);setRay(s.ray);setFocus(s.focus)
   setFilter(s.filter||'');setQ(s.q||'');setMore(s.more);setAll(s.all);setExpand(s.expand);setScope(s.scope);from.current=null
   setMenuOpen(!!s.menuOpen);setFollowOpen(!!s.followOpen);setMeetingWindow(s.meetingWindow||null)
   restore.current=s
 }
 useLayoutEffect(()=>{
   const s=restore.current
   if(!s||text!==s.text||key!==s.key||loading||methodsLoading)return
   const dispose=new AbortController()
   const stop=()=>dispose.abort()
   for(const type of ["pointerdown","touchstart","wheel","keydown"])window.addEventListener(type,stop,{once:true,passive:true,signal:dispose.signal})
   let observer,timer
   const align=()=>{
     if(dispose.signal.aborted)return
     const target=s.departure&&document.querySelector(s.departure.cut?"[data-lab-cut]":"[data-lab-open]")
     if(target){
       const top=Math.max(0,window.scrollY+target.getBoundingClientRect().top-s.departure.y)
       if(Math.abs(window.scrollY-top)>1)window.scrollTo({top,behavior:"instant"})
     }
   }
   const id=setTimeout(()=>{
     if(dispose.signal.aborted){restore.current=null;return}
     if(rail.current)rail.current.scrollLeft=s.left
     const list=document.querySelector('.rf-results');if(list)list.scrollTop=s.top||0
     if(s.departure){
       align()
       const host=document.querySelector(".rf-number")
       if(host && typeof ResizeObserver!=="undefined"){
         observer=new ResizeObserver(align)
         observer.observe(host)
         timer=setTimeout(()=>{align();observer.disconnect();stop()},2500)
       }
     }else window.scrollTo({top:s.scroll,behavior:'instant'})
     restore.current=null
   },120)
   return ()=>{clearTimeout(id);clearTimeout(timer);observer?.disconnect();stop()}
 },[text,key,loading,methodsLoading,model])
 useEffect(()=>{
   if(active.current&&!restore.current){
     const r=rail.current,b=active.current
     r.scrollLeft+=b.getBoundingClientRect().left-r.getBoundingClientRect().left-(r.clientWidth-b.clientWidth)/2
   }
 },[text,expressions.length])
 const analyze=(kind)=>{
   from.current=document.activeElement;from.current.dataset.scroll=window.scrollY;from.current.dataset.wasOpen=String(aiOpen);setFocus(kind);openAi(true)
   requestAnimationFrame(()=>jump(ai.current))
 }
 const focused=focus==='שיטה'?caption:focus==='חתך'&&cut.length?context:focus==='הצלבה'&&partner?'עם '+partner:focus==='ביטוי'?text:caption+' · '+fmt(value)
 const labResult=props.labFocus && props.cutLabel && focus==='תוצאה'
 const unfocused=!props.focusExplicit && !cut.length && focus==='תוצאה'
 const analysisLabel=unfocused ? 'המספר '+fmt(root)+' · ללא מיקוד'
   : focus==='ביטוי' ? text : [labResult ? props.cutLabel.split(' · ')[0] : null,text,focused].filter(Boolean).join(' · ')
 const turn=(d)=>rail.current.scrollBy({left:d*rail.current.clientWidth*.74,behavior:'auto'})
 const tapMethod=(m,node)=>{
   hold.current={node,top:node.getBoundingClientRect().top}
   document.documentElement.style.overflowAnchor='none' // the browser's own anchoring would move the tapped square
   if(key!==m.methodKey){changeMethod(m.methodKey);setPeek(m.computedValue==null?null:m.methodKey)}
   else setPeek(open=>open===m.methodKey||m.computedValue==null?null:m.methodKey)
 }
 const methodButton=m=><button key={m.methodKey} type="button" className="r29-chip rf-tile" style={{'--family':tone(m.methodKey)}} aria-pressed={m.methodKey===key} aria-expanded={peek===m.methodKey}
  disabled={methodsLoading} title={m.computedValue==null?'נדרשת בחירה בהקשר':undefined} onClick={e=>tapMethod(m,e.currentTarget)}>
  <MethodSymbol methodKey={m.methodKey}/><span>{label(m)}</span><strong>{m.computedValue==null?'הקשר':fmt(m.computedValue)}</strong></button>
 const selectedScope=matches.flatMap(x=>x.items).find(x=>x.methodKey===scope)
 const connections=selectedScope?matches.filter(x=>x.items.some(i=>i.methodKey===scope)):matches
 const available=[...new Map(matches.flatMap(x=>x.items).map(i=>[i.methodKey,i])).values()]
 // The window sits right after the tapped square; dense grid flow lets the rest of its row fill in above it.
 const tiles=list=>list.flatMap(m=>m.methodKey===peek&&m.methodKey===key&&value!=null?[methodButton(m),
   <NumberPeek2029 key="peek" {...{value,label,fmt,loading}} rows={matches}
     onSelect={row=>select(row.phrase,row.items[0].methodKey)} onPage={value!==root?()=>onResult(value):null}
     onAll={()=>goSection('rf-around')} onClose={()=>setPeek(null)}/>]:[methodButton(m)])
 const openAnalysis=()=>{openAi(true);requestAnimationFrame(()=>jump(ai.current))}
 return <div className="rf-number" data-number-core-root={root} data-fusion-method={key} data-fusion-value={value}>
  {pinned&&answer&&<div className="rf-aipin" role="region" aria-label="הניתוח המוצמד"><RazielSeal/><span><b>{answer.label}</b> · {answer.text.split(/\n+/)[0]}</span>
   <button type="button" onClick={openAnalysis}>פתיחה</button><button type="button" aria-label="ביטול ההצמדה" onClick={()=>setPinned(false)}>✕</button></div>}
  <div className="rf-board">
  <div className="rf-top">
  <div className="rf-identity">
   <div className="rf-emblem"><FusionDial number={root}/><h1 style={{'--digits':String(root).length}}>{root}</h1></div>
   <div className="rf-line"><button className="rf-bio-link" aria-label={'מהות וחתימות · '+(text||fmt(root))} onClick={()=>goSection('rf-biography')}><strong>{text||fmt(root)}</strong> <small>✧ מהות</small></button><button className="rf-gate" onClick={onWorld}>◉ כניסה לעולם ←</button></div>
   {props.focusRibbon}
   <NumberPulse {...{root,projection,status,anchorRows}} statistics={props.statistics} gauge={props.gauge} history={historyData} total={props.total||expressions.length} pulse={props.pulse} onLife={props.onLife}/>
  </div>
  <aside ref={ai} id="rf-ai" className={'rf-intelligence'+(aiOpen?' opened':'')}>
   <button className="rf-ai-header" data-ai-ready={analysisReady||undefined} aria-expanded={aiOpen} onClick={()=>openAi(!aiOpen)}><RazielSeal/><span>ניתוח בינה מלאכותית · רזיאל<small>{analysisReady?<><em>פתוח לשימוש</em> · {unfocused?'המספר '+fmt(root):analysisLabel}</>:analysisLabel}</small></span><b aria-hidden="true">{aiOpen?'−':'＋'}</b></button>
   <div className="rf-ai-entry">
    <button type="button" className="rf-continue" onClick={()=>props.onContinueRaziel?.(answer)}>המשך עם רזיאל{props.razielLocked?' · בבנייה':''}</button>
    {answer&&<button type="button" className="rf-pinbtn" aria-pressed={pinned} onClick={()=>setPinned(!pinned)}>{pinned?'✓ הניתוח מוצמד':'הצמדת הניתוח'}</button>}
   </div>
   <div className="rf-ai-body">
    {props.focusSource && <small>{props.focusSource}</small>}
    <small>המיקוד משנה את התצוגה בלבד. הניתוח מבוסס על נתוני הדף המאומתים.</small>
    <label>מיקוד בתצוגה<select value={focus} onChange={e=>setFocus(e.target.value)}>{['ביטוי','שיטה','תוצאה',...(cut.length?['חתך']:[]),...(pair||partner?['הצלבה']:[])].map(s=><option key={s} value={s}>{s==='תוצאה' && props.labFocus && props.cutLabel ? 'תוצאת החתך בהיכל' : s}</option>)}</select></label>
    <h3>{focus==='חתך'?'מה מגלה החתך?':focus==='הצלבה'?'היכן הביטויים נפגשים?':'מה מתגלה כאן?'}</h3>
    <p>{unfocused ? 'דוגמה מתוך הביטויים השווים · ' : ''}{text} · {caption} · {fmt(value)}
    {focus==='חתך'&&cut.length>0&&<small>{choice.name} · {cut.map(c=>c.text+' '+fmt(c.v)).join(' + ')} = {fmt(totalOf(cut))}</small>}</p>
    {cut.length>0&&<button onClick={()=>jump(document.getElementById('rf-parts'))}>{cut.map(c=>c.text).join(' · ')} = {fmt(totalOf(cut))}</button>}
    {partner&&!pair&&focus==='הצלבה'&&<small>השותף שנבחר · {partner} · אין כרגע התאמה מאומתת בתוצאות שנטענו</small>}
    {pair&&<button onClick={()=>jump(document.getElementById('rf-cross'))}>{text} ↔ {pair.partner}<small>{pair.methods.map(m=>label(m)+' '+fmt(m.value)).join(' · ')}</small></button>}
    {props.renderAnalysis(aiOpen,reportUsable)}
    {from.current&&<button onClick={()=>{openAi(from.current.dataset.wasOpen==="true");requestAnimationFrame(()=>{window.scrollTo({top:Number(from.current?.dataset.scroll||0),behavior:'instant'});from.current?.focus({preventScroll:true})})}}>חזרה לבחירה ←</button>}
   </div>
  </aside>
  <div className="rf-work">
   <div className="rf-textzone" id="rf-expressions">
   <form onSubmit={e=>{e.preventDefault();if(q.trim())onSearch(q.trim())}}><input value={q} onChange={e=>setQ(e.target.value)} placeholder="מספר או ביטוי אחר" aria-label="חיפוש מספר או ביטוי"/><button>חפש</button></form>
   {history.length>0&&<button className="rf-back" onClick={()=>{recover(history.at(-1));setHistory(h=>h.slice(0,-1))}}><NavigationIcon2029 name="back" size={16}/> חזרה אל {history.at(-1).text} · {history.at(-1).key}</button>}
   <div className="rf-line"><h3>גימטריות שוות</h3><button onClick={()=>setAll(!all)} aria-expanded={all}>חיפוש ברשימה · {props.total||expressions.length} {all?'⌃':'⌄'}</button></div>
   {all&&<div className="rf-find"><input type="search" placeholder="חיפוש בביטויים שנטענו" aria-label="חיפוש בביטויים" value={filter} onChange={e=>setFilter(e.target.value)}/>
    <div>{expressions.filter(r=>r.phrase.includes(filter)).map(r=><Link key={r.phrase} to={numberExpressionFocusHref(root,{expression:r.phrase,method:'רגיל'})} onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();select(r.phrase)}}}>{r.phrase}</Link>)}</div>
    {props.total>expressions.length&&<button disabled={props.expressionsLoading} onClick={props.loadMore}>טען ביטויים נוספים</button>}</div>}
   <div className="rf-reel"><button aria-label="גלילה ימינה" onClick={()=>turn(1)}>→</button><div ref={rail}>{expressions.map(r=><button key={r.phrase} ref={text===r.phrase?active:null} aria-pressed={text===r.phrase} onClick={()=>select(r.phrase)}>{r.phrase}<small>רגיל · {fmt(root)}</small></button>)}{props.total>expressions.length&&<button onClick={props.loadMore}>עוד ביטויים</button>}</div><button aria-label="גלילה שמאלה" onClick={()=>turn(-1)}>←</button></div>
   </div>
   <div className="rf-calczone" id="rf-calc">
   <div className="rf-line"><h3>שיטות הגימטריה</h3>{methods.length>6&&<button className="rf-count" aria-expanded={more} onClick={()=>setMore(!more)}>{more?'שש שיטות ראשיות':'כל '+methods.length+' השיטות'}</button>}</div>
   {props.methodsError?<button onClick={props.retry}>טעינה חוזרת של השיטות</button>:!methods.length?<p role="status" className={methodsLoading||status==='loading'||(!method&&expressions.length===0)?'rf-glance-loading':undefined}>{methodsLoading||status==='loading'?'טוען שיטות…':'בחרו ביטוי לחישוב'}</p>:null}
   <div className={'rf-tiles'+(peek?' peeking':'')} data-experience-capability="number-method-glance">{tiles(methods.slice(0,6))}</div>
   {methods.length>6&&<button className="rf-more" aria-expanded={more} onClick={()=>setMore(!more)}>{more?'סגירת השיטות הנוספות':'עוד '+(methods.length-6)+' שיטות ⌄'}</button>}
   {more&&<div className={'rf-tiles rf-extended'+(peek?' peeking':'')}>{tiles(methods.slice(6))}</div>}
   <div className="rf-result" aria-live="polite"><div><small>התוצאה הפעילה · {caption}</small><strong>{text}</strong></div><button onClick={()=>onResult(value)} disabled={value==null||value===root} aria-label={'פתח דף מספר '+value}>{fmt(value)}</button><button type="button" className="rf-quick" onClick={quick} disabled={value==null} aria-label="חלונית המספר">חלונית<small>עוגן {root}</small></button></div>
   </div>
  </div>
  </div>
  {value==null&&key&&<section className="rf-section"><h3>{caption}</h3>{method?.executionKind==="context_activated"&&<p>השיטה דורשת סימון מפורש של אות רבתי במקור.</p>}{props.inspector}</section>}
  {value!=null&&<div className="rf-main">
   <section className="rf-around" id="rf-around">
   <div className="rf-line"><h3>מה חי סביב {fmt(value)} <small>{connections.length}</small></h3><select aria-label="שיטת החיבור" value={selectedScope?scope:''} onChange={e=>setScope(e.target.value)}><option value="">כל השיטות</option>{available.map(i=><option key={i.methodKey} value={i.methodKey}>{label(i)}</option>)}</select></div>
   {loading?<p role="status">טוען חיבורים…</p>:!connections.length?<p>אין חיבורים להצגה כעת.</p>:<div className={'rf-results'+(expand?' expanded':'')}>{connections.map(row=><button key={row.phrase} onClick={()=>select(row.phrase,selectedScope?.methodKey||row.items[0].methodKey)}><strong>{row.phrase}</strong><small>{row.items.map(label).join(' · ')}</small></button>)}</div>}
   <div className="rf-line">{connections.length>5&&<button onClick={()=>setExpand(!expand)}>{expand?'צמצום':'כל הביטויים'}</button>}{value!==root&&<button onClick={()=>onResult(value)}>לדף {fmt(value)} ←</button>}</div>
   <nav className="rf-lenses" aria-label="עדשות המחקר">
    <select aria-label="עדשות המחקר" value={lens} onChange={e=>{const id=e.target.value;if(id){setLens(id);goSection(id)}}}>
     <option value="">עדשות המחקר</option>{lenses.map(([t,id])=><option key={id} value={id}>{t}</option>)}
    </select>
    <button onClick={()=>goSection('rf-parts')}>מבנים וחתכים ↓</button>
    <button onClick={()=>goSection('rf-cross')}>הצלבות ↓</button>
   </nav>
   <div className="rf-ops"><button onClick={onWorld}>◎ לעולם ולמחקר</button>{openLab&&<button type="button" data-lab-open onClick={openLab}>מעבדת הגימטריה בהיכל</button>}<button className="rf-violet" onClick={()=>analyze('תוצאה')}>✧ ניתוח בינה מלאכותית</button></div>
   </section>
   <Parts openLab={openLab} note={cutNote} key={text+'|'+key} {...{model,choice,caption,expressions,analyze,methods,label,changeMethod}} onResult={props.onCutNumber} choose={next=>{startCut.current=null;setCutNote('');choose(next);setFocus(next.ids?.length?'חתך':'תוצאה')}} expression={text} keyName={key} open={select} inspect={props.inspector} save={()=>setStation(saveLocation())}/>
   {station&&<button className="rf-back" onClick={()=>recover(station)}><NavigationIcon2029 name="back" size={16}/> חזרה אל {station.text} · {station.choice.name}</button>}
   <section className="rf-section" id="rf-cross"><h3>✧ הצלבות נסתרות</h3>
    <div className="rf-line"><strong>{text}</strong><span>{props.crossingsLoading?'טוען…':props.crossingsError?'לא ניתן לטעון כרגע':crossings.length+' הצלבות'}</span></div>
    <NumberCrossGraph2029 {...{text,crossings,label,tone,fmt}} open={ray&&crossings.some(c=>c.partner===ray.peer)?ray:null}
     onName={c=>{setPartner(c.partner);setFocus("הצלבה");setRay(ray?.peer===c.partner?null:{peer:c.partner,m:c.methods[0]})}}
     onDot={(c,m)=>{setPartner(c.partner);setFocus("הצלבה");setRay(ray?.peer===c.partner&&ray.m.methodKey===m.methodKey?null:{peer:c.partner,m})}}
     onThread={(c,m)=>{setPartner(c.partner);setFocus("הצלבה");setRay({peer:c.partner,m})}}
     actions={(c,m)=>methods.some(x=>x.methodKey===m.methodKey)&&<div className="rf-ops">
      <button onClick={()=>{setHistory(h=>[...h.slice(-15),saveLocation()]);changeMethod(m.methodKey);setPartner(c.partner);requestAnimationFrame(()=>goSection('rf-parts'))}}>הצג את {label(m)} בהמחשה ←</button></div>}/>
    {pair&&<div className="rf-ops"><button onClick={()=>select(pair.partner,ray?.m.methodKey||pair.methods[0]?.methodKey)}>חקירת {pair.partner} ←</button><button className="rf-violet" onClick={()=>analyze('הצלבה')}>ניתוח בינה מלאכותית</button></div>}
    {meetings.length>0&&<div id="rf-meetings">
     <button className="rf-follow" aria-controls="rf-meeting-list" aria-expanded={!!visibleLimit} onClick={()=>setMeetingWindow(visibleLimit?null:{id:meetingId,limit:8})}>
      <span>מפגשי שיטות · {fmt(value)}</span>
      <span>{visibleLimit?fullMeetings.length:meetings.length<12?meetings.length:'הצגה'} {visibleLimit?'⌃':'⌄'}</span></button>
     <div id="rf-meeting-list" hidden={!visibleLimit}>
      {fullMeetings.slice(0,visibleLimit).map((m,i)=><button key={i} className="rf-meeting" onClick={()=>select(m.partner,m.methods.at(-1).methodKey)}><span>{m.methods.map(k=>k.owner+' · '+label(k)).join(' ↔ ')}</span> <b>{fmt(value)}</b></button>)}
      <small aria-live="polite">{Math.min(visibleLimit,fullMeetings.length)} מתוך {fullMeetings.length} מפגשים{fullMeetings.length===40?' · עד 40 בתצוגה':''}</small>
      <div className="rf-ops">{visibleLimit<fullMeetings.length&&<button onClick={()=>setMeetingWindow({id:meetingId,limit:visibleLimit+8})}>עוד {Math.min(8,fullMeetings.length-visibleLimit)} מפגשים</button>}
       {visibleLimit>8&&<button onClick={()=>{setMeetingWindow({id:meetingId,limit:8});goSection('rf-meetings')}}>צמצום הרשימה</button>}</div>
     </div>
    </div>}
    <div className="rf-ops">
     <button onClick={()=>collect(false)}>איסוף הבחירה להשוואה</button>
     {pair&&<button onClick={()=>collect(true)}>איסוף הצמד · {pair.partner}</button>}
    </div>
    <details className="rf-seven"><summary>שבע דרכי חקירה</summary>
     {investigations.map(([name,note,id],i)=><div key={name}><strong>{i+1} · {name}</strong><small>{note}</small>
      {id&&(id!=='rf-meetings'||meetings.length>0)&&<button onClick={()=>goSection(id)}>{id==='number-content-live'?'למקורות':id==='rf-parts'?'לבחירת חתך':id==='rf-cross'?'להצלבות':'למפגשים'} ←</button>}</div>)}
    </details>
   </section>
  </div>}
  </div>
  <Verses {...props} anchor={root} value={value??root}/>
  <section className="rf-section rf-deep"><h3>המשך המחקר · {fmt(root)}</h3>
   <Biography {...{root,text,months,milestones,menuOpen,setMenuOpen,followOpen,setFollowOpen}} profile={props.profile} following={props.following} toggleFollow={props.toggleFollow}/>
   <Thread entries={entries} drop={id=>setEntries(xs=>xs.filter(x=>x.id!==id))} restore={s=>{setHistory(h=>[...h.slice(-15),saveLocation()]);recover(s)}}/>
   <Prism {...{text,methods,label,value}} change={changeMethod}/>
   {props.supplements}
  </section>
 </div>
}
