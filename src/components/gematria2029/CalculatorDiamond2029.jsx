import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx"
// Original Source A facets, layout and interaction controls. No HTML injection or global lab.
import React,{useLayoutEffect,useState,useRef,useEffect,useMemo} from 'react'
import {diamondKey,diamondView,diamondCommand} from '../../lib/research/calculatorDiamond2029.js'
import {normalizeCalculatorMethods} from '../../lib/research/calculator2029Model.js'
import {computeComposite} from '../../lib/research/compositeMethods.js'
import {CLIENT_GEMATRIA_METHODS,GADOL_BASE,hasSofiot} from '../../lib/research/gematriaCalculationContract.js'
import {MethodSymbol,MethodTabs,RoyalHeading} from './RoyalMethods2029.jsx'
import Orbit from './CalculatorOrbit2029.jsx'
import './calculatorDiamond2029.css'
import {SectionCrossings} from './RoyalProduct2029.jsx'
import CalculatorEqualsPreview2029 from './CalculatorEqualsPreview2029.jsx'
import CalculatorStructuresArea337 from './CalculatorStructuresArea337.jsx'
import CalculatorPrivate337 from './CalculatorPrivate337.jsx'
import CalculatorHall337 from './CalculatorHall337.jsx'
import CalculatorRoyalFront2029 from './CalculatorRoyalFront2029.jsx'
import CalculatorTools337,{CalculatorQuickRow337} from './CalculatorTools337.jsx'
import CalculatorCrown337 from './CalculatorCrown337.jsx'
import {numberWorldHref} from '../../lib/research/numberWorldMaterial2029.js'
import {Link} from 'react-router-dom'
// ZURIEL 24.12.2026: the illuminated page (the approved picture). The method artwork and the engines are the product's own.
import "../experience2029/royal2029.css";
import './calculatorIlluminated337.css'
import './calculatorScroll337.css'
import {useLeave337} from './calculatorLeave337.js'


// The product's own colour families (calculatorDiamond2029.css). קדמי is labelled משולש, so it takes the triangle hue here.
const famOf=k=>k.startsWith('גדול')?'great':k.includes('משולש')||k==='קדמי'?'tri':k.includes('מסתתר')?'hidden':k.includes('ריבוע')?'square':k.includes('מילוי')?'fill':'base'
// Two board sizes, chosen by the viewer and kept on the device. A phone starts dense, a wide screen starts roomy.
const SIZE_KEY='sod2029:calculator-size'
const SIZE_NAME={dense:'צפוף',wide:'מרווח'}
const readSize=()=>{
 try{const saved=localStorage.getItem(SIZE_KEY);if(SIZE_NAME[saved])return saved}catch{}
 return window.matchMedia('(min-width:720px)').matches?'wide':'dense'
}
const fmt=n=>Number(n).toLocaleString('en-US')
const title=(m,en)=>en?(m==='משולש מילה'?'Word triangle':'Reverse triangle'):m
function Mask({half,mask}){
 const size=half.x.width
 const active=new Set(mask.ids)
 return <svg viewBox={'0 0 '+size+' '+size} width="24" height="24">
 {half.x.every.map(c=><rect key={c.id} x={c.c+(size-half.x.line[c.r].cells.length)/2} y={c.r} width=".85" height=".85" fill="currentColor" opacity={active.has(c.id)?1:.18}/>)}
 </svg>
}
function matrix(pair,h,split){
 const selected=new Set(pair.focus.sourceCells.map(c=>c.position))
 const here=new Set(h.d.ids8),other=new Set(pair.halves[1].d.ids8)
 return h.x.line.map(({cells,rowValue},r)=>{
  const centre=r===(h.i?0:pair.size-1)
  const middle=centre&&!split
  if(middle&&h.i)return null
  const cmd=middle?'middle:0':'row:'+r
  const label=middle?'בסיס משותף':h.m+' · שורה '+(r+1)
  return <div key={r} className={'jRow'+(centre?' jBase':'')+(cells.every(c=>here.has(c.id))?' jFull':'')}>
   <button className="jAxis" data-jewel={cmd} aria-label={label}><span>{middle?'×2':r+1}</span></button>
   <div className="jCells">{cells.map(c=><button key={c.id}
    data-jewel={middle?'middleCell:'+c.c:'cell:'+c.id}
    aria-pressed={here.has(c.id)||(middle&&other.has(c.c))}
    aria-label={label+' · '+c.text+' '+c.v+' · '+(c.c+1)}
    className={'jCell'+(selected.has(c.c+(h.i?c.r:0))?' jRelated':'')}>
     <b>{c.text}</b><bdi>{c.v}</bdi></button>)}</div>
   <button className="jTotal" aria-label={label+' · '+rowValue} data-jewel={cmd}>{fmt(rowValue)}</button>
  </div>
 })
}
function Halo({value,onClick,method,en}){
 const digits=String(value).length
 return <button className="halo666" aria-live="polite" disabled={!value} onClick={onClick} aria-label={(en?'Explore value ':'חקירת הערך ')+(value||'')}>
 <svg viewBox="0 0 500 180" preserveAspectRatio="xMidYMid meet" fill="none" aria-hidden="true">
 <defs><linearGradient id="fil666"><stop stopColor="currentColor" stopOpacity="0"/><stop offset=".5" stopColor="currentColor"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
 <g stroke="url(#fil666)">{[-19,-10,0,10,19].map(i=><ellipse key={i} cx="250" cy="90" rx="216" ry={51-Math.abs(i)} transform={'rotate('+i+' 250 90)'} opacity={i===0?.8:.52}/>)}</g>
 <g stroke="currentColor" opacity=".6"><circle cx="250" cy="90" r="84" strokeDasharray="1 5"/><circle cx="250" cy="90" r="77" opacity=".55"/></g>
 <g className="stardust" fill="currentColor">{[0,1,2,3,4,5,6,7,8,9,10,11].map(i=><path key={i} d="M250 0l2 6 5 1-5 2-2 6-2-6-5-2 5-1Z" transform={'rotate('+i*30+' 250 90) scale(1)'}/>)}</g>
 {[67,433].map(x=><g transform={'translate('+x+' 90)'} key={x}><path d="M-50 0H50 M0-13L4 0 0 13-4 0Z" stroke="currentColor"/><circle r="3" fill="currentColor"/></g>)}
 </svg><strong dir="ltr" style={{'--size':digits>8?'10cqw':digits>5?'13cqw':'19cqw'}}>{value?fmt(value):'0'}</strong>
 <span>{method}</span></button>
}
function RoyalDiamond({pair,onChange,drill,en}){
 const {halves,scope,size,focus,selection}=pair
 const L=(he,english)=>en?english:he
 const [el,setEl]=useState(null)
 const [width,setWidth]=useState(0)
 useLayoutEffect(()=>{if(!el)return
  const resize=()=>setWidth(el.clientWidth)
  resize();const observer=new ResizeObserver(resize);observer.observe(el)
  return ()=>observer.disconnect()
 },[el])
 const canSplit=width>=704,split=canSplit&&selection.split
 const go=(cmd,side)=>onChange(diamondCommand(pair,cmd,side))
 const lastCell=useRef(null)
 const pick=e=>{
  const b=e.target.closest('[data-jewel]')
  if(!b)return
  const cmd=b.dataset.jewel
  const side=Number(b.closest('[data-half]').dataset.half)
  lastCell.current={side,cmd}
  go(cmd,cmd.startsWith('middle')?null:side)
 }
 const base=halves[1].x.line[0].rowValue
 const chosen=focus.ids.length>0
 const masks=halves[scope===1?1:0].masks
 const g=halves[scope===1?1:0]
 const cols=scope===2?halves:[halves[scope]]
 const setOff=selection.sides.some(d=>d.lock14)
 const activeMask=masks.findIndex(c=>cols.every(h=>h.d.title8===c.name))
 const [info,explain]=useState(false)
 const maskLabel=['Sides','Inside sides','Base','Perimeter with base','Interior without base']
 const widthUnit=Math.min(64,Math.max(39,Math.floor(((split?width/2-8:width)-104)/size)-4))
 const body=useMemo(()=>halves.map(h=>matrix(pair,h,split)),[pair,split])
 const deck=useRef(null)
 useLayoutEffect(()=>{
  const d=deck.current
  if(!d)return
  const last=lastCell.current
  if(last&&document.activeElement===document.body){
   d.querySelector('[data-half="'+last.side+'"] [data-jewel="'+last.cmd+'"]')?.focus({preventScroll:true})
  }
  lastCell.current=null
 },[body])
 return <section className="jewelPair" ref={setEl} data-split={split} style={{'--ju':widthUnit+'px','--jn':size}} aria-label={L('היהלום המלכותי','Royal diamond')}>
  <div className="jPairLead">
   {halves.map(h=><button key={h.i} className="jName" onClick={()=>drill(h.m)} title={L('פתיחת שיטה בנפרד','Open this method')}><span>{title(h.m,en)}</span><bdi>{fmt(h.x.whole)}</bdi></button>)}
   <span className="jPlus" aria-hidden="true">+</span>
  </div>
  {canSplit&&<div className="jMode"><button aria-pressed={!split} onClick={()=>split&&go('split')}>◇ {L('יהלום','Diamond')}</button><button aria-pressed={split} onClick={()=>!split&&go('split')}>{L('זה לצד זה','Side by side')}</button></div>}
  <div className="jViewport" ref={deck} tabIndex={0} dir="rtl">
   <div className="jFacetBoard">
    <svg className="jFacets" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 320 320" fill="none">
     <path d="M160 5 309 160H11Z" fill="var(--skyJ)" fillOpacity=".082" stroke="none"/>
     <path d="M160 315 309 160H11Z" fill="var(--seaJ)" fillOpacity=".08" stroke="none"/>
     <g stroke="var(--skyJ)" strokeOpacity=".54"><path d="M11 160 160 95 309 160 160 5 81 160 160 95 239 160 160 5M87 81H233"/></g>
     <g stroke="var(--seaJ)" strokeOpacity=".54"><path d="M11 160 160 225 309 160 160 315 81 160 160 225 239 160 160 315M87 239H233"/></g>
     <path d="M58 160H262" stroke="var(--gold)"/>
    </svg>
    {halves.map(h=><div key={h.i} className="jHalf" data-half={h.i} role="group" aria-label={title(h.m,en)}>
     <div className="jTable" onClick={pick}>{body[h.i]}</div>
    </div>)}
   </div>
  </div>
  <div className="jBasis"><bdi>{fmt(base)} × 2</bdi> · {L('היהלום המלכותי · הבסיס נספר פעמיים','Royal diamond · Base counted twice')}</div>
  <div className="jRead" aria-live="polite">
   {chosen?<><span>{focus.cutTitle}</span><bdi>{focus.halves.filter(x=>x.ids.length).map(x=>fmt(x.selected)).join(' + ')}{pair.active.length===2?' = '+fmt(focus.cutAmount):''}</bdi></>:<span>{L('בחרו אות, שורה או חתך','Select a letter, row or slice')}</span>}
  </div>
  <div className="jScope">{[2,0,1].map(i=><button key={i} data-j-scope={i} aria-pressed={scope===i} onClick={()=>scope!==i&&go('scope:'+i)}>{i===2?L('שניהם','Both'):title(halves[i].m,en)}</button>)}</div>
  <div className="jMasks">
   <button data-j-clear onClick={()=>go('reset')} aria-pressed={!chosen}>◇ {L('כל הביטוי','All')}</button>
   {masks.map((mask,i)=><button key={i} data-j-mask={i} aria-pressed={activeMask===i} onClick={()=>go('set:'+i)}>
    <i aria-hidden="true"><Mask half={g} mask={mask}/></i>{en?maskLabel[['שוקיים','פנים ללא שוקיים','בסיס','היקף כולל בסיס','פנים ללא בסיס'].indexOf(mask.name)]||mask.name:mask.name}</button>)}
  </div>
  <div className="jExtra">
   <select aria-label={L('בחירת עמודה','Pick column')} value={cols.every(h=>h.d.title8?.startsWith('עמודה '))?cols[0].d.title8.slice(6):''} onChange={e=>go(e.target.value?'col:'+(Number(e.target.value)-1):'reset')}>
    <option value="">{L('עמודות','Columns')}</option>
    {Array.from({length:size},(_,i)=><option key={i} value={i+1}>{L('עמודה','Column')} {i+1}</option>)}
   </select>
   {chosen&&<button onClick={()=>explain(!info)} aria-expanded={info}>{L('פירוט החתך','Slice details')}</button>}
   {activeMask!==-1&&<button aria-pressed={setOff} onClick={()=>onChange({...selection,sides:halves.map(h=>({...h.d,lock14:!setOff&&cols.includes(h)?h.d.title8:''}))})}>{setOff?L('שחרור חתך','Unlock slice'):L('קיבוע חתך','Lock slice')}</button>}
  </div>
  {chosen&&info&&<div className="jParts">{pair.active.map(h=><p key={h.i}>{title(h.m,en)} · <bdi>{h.part.word}</bdi> · {fmt(h.part.n)}</p>)}</div>}
 </section>
}

const styles=['classic','space','balance','revelation']
// Preserve the height and ordering of source A during the profile debounce.
// These slots are inert until the canonical result arrives. Never infer roles from icons.
const slots=[...CLIENT_GEMATRIA_METHODS.map(item=>item.key),'מילוי גדול','רגיל+מילוי','רגיל+מסתתר',
 'רגיל+משולש',diamondKey,'איק בכר','אות רבתי','מיקום האות','מילוי בלבד גדול']
function pendingRows(rows,text){
 const preview=new Map(rows.map(item=>[item.methodKey,item.computedValue]))
 return normalizeCalculatorMethods(slots.map((methodKey,index)=>{
  const value=preview.get(methodKey)??(text&&(CLIENT_GEMATRIA_METHODS[index]?.fn(text)??computeComposite(methodKey,text)?.sum))
  return {methodKey,displayLabel:methodKey,previewOnly:true,computedValue:value||null,sortOrder:index}
 }))
}
const regular=CLIENT_GEMATRIA_METHODS.find(item=>item.key==='רגיל')
// The number page's arrays and cuts, read when a method is opened.
const NumberStructures2029=React.lazy(()=>import('../number2029/NumberStructures2029.jsx'))
const labelOf=item=>item?.publicLabel||item?.label||item?.displayLabel||item?.methodKey
const modelOf=item=>({m:item.methodKey,v:item.computedValue})
const locationOf=node=>{
 for(let parent=node.parentElement;parent;parent=parent.parentElement){
  if(/auto|scroll/.test(getComputedStyle(parent).overflowY)&&parent.clientHeight<parent.scrollHeight)return parent
 }
 return document.scrollingElement
}
export default function CalculatorDiamond2029({row,methods,families,quick,selection,initial,inputRef,choose,changeDraft,
  navigateNumber,changeMode,stage,meaning,connections,equals,onShare,sharing,words,register,ledger,compare,englishBlock,locked,onRaziel,look}){
 const [state,setState]=useState(()=>initial||{})
 const patch=next=>setState(old=>({...old,...next}))
 const style=state.style||'classic',classic=style==='classic',room=style==='space'
 const {draft,info,canonicalSettled}=row,t=info.expression
 const input=inputRef,root=useRef(null),grid=useRef(null),panel=useRef(null)
 const m=selection?.methodKey||state.m||'רגיל',v=selection?.resultValue
 const current=methods.find(item=>item.methodKey===m)
 const caption=labelOf(current)||m, ready=canonicalSettled&&!!v&&!!current
 const expanded=ready&&(state.strip||!classic)
 const family=families.find(group=>group.key===state.family)
 const cards=useMemo(()=>canonicalSettled?methods:pendingRows(methods,info.hebrewApplicable?t:''),[methods,canonicalSettled,t,info.hebrewApplicable])
 const visible=family?cards.filter(method=>family.methods.some(item=>item.methodKey===method.methodKey)):cards
 const pair=useMemo(()=>expanded&&m===diamondKey?diamondView(t,v,methods.map(modelOf),state.selection,{},false):null,
   [expanded,t,m,v,methods,state.selection])
 const focus=pair?.focus,cut=focus?.cutAmount
 const cutWord=focus?.sourceCells.map(cell=>cell.text).join('')
 const transferable=cutWord&&regular.fn(cutWord)===cut
 const pane=state.tab||'calc'
 const id=React.useId()
 const snapshot=()=>({...state,t:draft,m,style,quick,selection:pair?.selection||state.selection,
   scroll:(state.wide?root.current.firstElementChild:locationOf(root.current)).scrollTop,offset:panel.current?.getBoundingClientRect().top})
 useLayoutEffect(()=>{register.current=snapshot;return ()=>{register.current=null}})
 const leave=useLeave337(snapshot,quick)
 const restore=useRef(initial)
 const [cols,setCols]=useState(3)
 const [size,setSize]=useState(readSize)
 const resize=()=>{const next=size==='dense'?'wide':'dense';setSize(next);try{localStorage.setItem(SIZE_KEY,next)}catch{}}
 useLayoutEffect(()=>{
  if(!grid.current)return
  const node=grid.current
  const measure=()=>setCols(getComputedStyle(node).gridTemplateColumns.split(' ').length)
  measure()
  const watcher=new ResizeObserver(measure)
  watcher.observe(node)
  return ()=>watcher.disconnect()
 },[room,info.kind,size])
 useLayoutEffect(()=>{
  if(!restore.current||(!ready&&t)||!root.current)return
  const prior=restore.current
  const frame=requestAnimationFrame(()=>{
    if(!root.current)return
    const rail=prior.wide?root.current.firstElementChild:locationOf(root.current)
    if(prior.offset!=null&&panel.current)rail.scrollTop+=panel.current.getBoundingClientRect().top-prior.offset
    else {
      // The browser's own scroll anchoring moved an exact return by some 50px while the page settled; it is off for that moment only.
      rail.style.overflowAnchor='none'
      rail.scrollTop=prior.scroll||0
      setTimeout(()=>{rail.style.overflowAnchor=''},1500)
    }
    restore.current=null
  })
  return ()=>cancelAnimationFrame(frame)
 },[ready,cols,style,t,expanded])
 const enter=useRef(!!initial?.strip && initial.scroll==null)
 useLayoutEffect(()=>{
  if(!enter.current||!panel.current)return
  enter.current=false
  panel.current.focus({preventScroll:true})
  panel.current.scrollIntoView({block:'start',behavior:'instant'})
 },[m,expanded,style,cols])
 useEffect(()=>{
  if(!state.wide)return
  const escape=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();patch({wide:false})}}
  document.addEventListener('keydown',escape,true)
  return ()=>document.removeEventListener('keydown',escape,true)
 },[state.wide])
 function moveStyle(next){
  if(next==='classic'&&state.fromMethod){undo(state.fromMethod);return}
  patch({style:next,strip:false,tab:'calc',wide:false,fromMethod:null,pick:false,tools:false})
 }
 function undo(point){
  restore.current=point
  changeDraft(point.t)
  choose(point.m)
  setState(point)
 }
 function transfer(text,basis='רגיל'){
  const prior=snapshot()
  changeDraft(text)
  choose(basis)
  setState({m:basis,prior,style:'classic',book:state.book})
  requestAnimationFrame(()=>input.current?.scrollIntoView({block:'center'}))
 }
 function edit(text){
  changeDraft(text)
  patch({strip:state.strip&&!!text,fetchCut:false,projection:null,fromMethod:null,prior:null,
    selection:state.selection?.sides?.some(h=>h.lock14)?state.selection:null})
 }
 function close(){
  patch({strip:false,wide:false,style:'classic',fromMethod:null})
  const trigger=Array.from(grid.current?.querySelectorAll('[data-open666]')||[]).find(button=>button.dataset.open666===m)
  trigger?.focus()
 }
 function method(key,show=true){
  if(state.pick){
   choose(key)
   enter.current=true
   patch({m:key,pick:false,style:'space',strip:true,selection:null,projection:null,tab:'calc',fetchCut:false})
   return
  }
  if(classic&&expanded&&key===m&&show)return close()
  choose(key)
  enter.current=show
  patch({strip:show,m:key,tab:'calc',selection:null,projection:null,fromMethod:null,fetchCut:false})
 }
 const open=(key=m,value=v,expression=t)=>navigateNumber(expression,key,value,snapshot())
 const [all,setAll]=useState(false)
 const [leadSlot,setLeadSlot]=useState(null) // the daily word sits above the search box
 const shown=current&&visible.indexOf(current)>=12
 const list=all||shown||family||state.pick?visible:visible.slice(0,12)
 const switcher=<nav className="styles666" aria-label="תצוגת המחשבון">
 {styles.filter(key=>key!=='classic').map(key=>{const i=styles.indexOf(key);return <button key={key} type="button" aria-pressed={style===key} data-style666={key} onClick={()=>moveStyle(key)}>
 <span aria-hidden="true">{['▦','✧','◇','✧'][i]}</span> {['קלאסי','מרחב','איזון','גילוי'][i]}</button>})}</nav>
 const toolkit=<section className="kit666">
 <div className="classicLegend">
 {!classic&&<button type="button" className="toClassic337" data-style666="classic" onClick={()=>moveStyle('classic')}>▦ קלאסי</button>}
 <button type="button" className="size337" onClick={resize} aria-label={'גודל התצוגה: '+SIZE_NAME[size]+'. לעבור ל'+SIZE_NAME[size==='dense'?'wide':'dense']}>{SIZE_NAME[size]} ⇄</button>
 {classic&&<button type="button" className="share337" data-pending={(!!t&&!canonicalSettled&&!row.profile.error)||undefined} data-share-current="true" aria-haspopup="dialog" disabled={!(onShare&&ready)} onClick={onShare||undefined}><NavigationIcon2029 name="share" size={18}/> שיתוף</button>}
 {classic&&!room&&!family&&!state.pick&&visible.length>12&&<button type="button" className="allMethods337" aria-expanded={all||!!shown} onClick={()=>{if(all||shown){setAll(false);if(shown){patch({strip:false,m:'רגיל'});choose('רגיל')}}else setAll(true)}}>{all||shown?'לצמצם ל־12 שיטות':'עוד '+(visible.length-12)+' שיטות'}</button>}
 <button type="button" className="kitHead" aria-label="פנקס, השוואה ולימוד" onClick={()=>patch({tools:!state.tools})} aria-expanded={!!state.tools}>פנקס {state.tools?'⌃':'⌄'}</button></div>
 {state.pick&&<button className="spacePick337" onClick={()=>patch({pick:false})}>בחרו שיטה לפתיחה במרחב · ביטול</button>}
 {state.tools&&<div className="kitBody" ref={node=>node&&!node.dataset.shown&&(node.dataset.shown='1',node.scrollIntoView({block:'nearest',behavior:'auto'}))}>
 {switcher}
 {!quick&&<div className="kitButtons">
 <button type="button" disabled={!ready} onClick={()=>open()}>דף המספר{ready?' '+fmt(v):''}</button>
 <button type="button" onClick={()=>changeMode(snapshot())}>מחשבון בחלונית</button>
 </div>}
 <label className="filter337"><span>משפחת שיטות</span>
 <select value={family?.key||''} onChange={e=>{
   const group=families.find(g=>g.key===e.target.value)
   if(group&&!group.methods.some(item=>item.methodKey===m)){
    const first=group.methods.find(item=>item.computedValue>0)
    if(first)method(first.methodKey,false)
   }
   patch({family:e.target.value})
 }}>
 <option value="">כל השיטות · {methods.length}</option>
 {families.map(group=><option key={group.key} value={group.key}>{group.label} · {group.methods.length}</option>)}
 </select></label>
 {ready&&<><div className="stripActions">
 <button onClick={()=>patch({ledger:!state.ledger})} aria-expanded={!!state.ledger}>פנקס שיטות הגימטריה</button>
 <button onClick={()=>patch({duo:!state.duo})} aria-expanded={!!state.duo}>השוואה</button>
 <button onClick={()=>patch({book:[snapshot(),...(state.book||[]).filter(item=>item.m!==m||item.t!==draft)].slice(0,12).map(({prior,book,...point})=>point)})}>הוסף לפנקס</button>
 </div>
 <div className="kitButtons">
 {classic&&<button data-pick-space onClick={()=>patch({pick:true,tools:false,strip:false})}>✧ פתיחה במרחב</button>}
 <button onClick={()=>{enter.current=true;patch({strip:true,tab:'worlds',tools:false})}}>גימטריות שוות · {fmt(v)}</button>

 <button onClick={()=>{enter.current=true;patch({strip:true,tab:'learn',tools:false})}}>בית המדרש · {caption}</button>
 </div>
 {state.ledger&&ledger}{state.duo&&compare}
 </>}
 {state.book?.map(point=><button className="r29-btn" key={point.t+point.m} onClick={()=>undo({...point,book:state.book})}>{point.t} · {point.m}</button>)}
 {classic&&<p className="hint337">לחיצה על הסמל פותחת את השיטה. לחיצה על המספר פותחת את דף המספר</p>}
 <small>הפנקס זמני עד לרענון. אין שמירה בחשבון.</small>
 </div>}</section>
 const itemOf=item=>({id:item.methodKey,name:labelOf(item),value:item.computedValue,glyph:<MethodSymbol methodKey={item.methodKey}/>})
 const art=pair?<RoyalDiamond pair={pair} onChange={selection=>patch({selection,fetchCut:false})} drill={key=>method(key)} en={false}/>:stage(state.projection,projection=>patch({projection}),transfer)
 const toSpace=()=>{
  enter.current=true
  patch({fromMethod:snapshot(),style:'space',wide:false,tools:false})
 }
 // back and forward between the methods on the board (fa3f7676): back on the right, forward on the left, and the arrow keys
 const ring=list.filter(x=>x.computedValue>0), at=ring.findIndex(x=>x.methodKey===m), before=at>0?ring[at-1]:null, after=at<0?null:ring[at+1]||null
 const step=item=>item?{title:labelOf(item),go:()=>method(item.methodKey)}:undefined
 const details=expanded&&<div key={m} className="slot666">
  <section className="focus666 inside666 crown337" data-fam={famOf(m)} aria-label={caption} ref={panel} tabIndex={-1}
   onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();close()}}}>
    <CalculatorCrown337 methodKey={m} caption={caption} value={v} text={t} before={step(before)} after={step(after)} onClose={close}/>
   <MethodTabs id={id} tab={pane} setTab={tab=>patch({tab})}/>
   <div className="pane666" role="tabpanel" id={id+'-panel'} aria-labelledby={id+'-'+pane}>
    {pane==='calc'?<>{equals}{art}{!pair&&<React.Suspense fallback={null}><NumberStructures2029 key={t+'|'+m} expression={t} methodKey={m} value={v} isWord={(word,sum)=>regular.fn(word)===sum} onWordPage={(word,sum)=>open('רגיל',sum,word)} onTransfer={word=>transfer(word)}/></React.Suspense>}</>:pane==='learn'?meaning:<>{connections}
      {t&&v&&<SectionCrossings key={t+m} choice={{text:t,sourceValue:v}} basis={m} onFollow={transfer}/>}
    </>}
    {cut>0&&<><div className="cutRoutes666">
     <button data-standalone666 onClick={()=>open('רגיל',cut,cutWord)}>דף המספר <b>{fmt(cut)}</b></button>
     <button data-within666 onClick={()=>open()}><b>{fmt(cut)}</b> בתוך <b>{fmt(v)}</b></button>
     {transferable&&!state.fetchCut&&<button data-find-cut666 onClick={()=>patch({fetchCut:true})}>✧ חיפוש הצלבות לחתך · {fmt(cut)}</button>}
     {transferable&&<button data-transfer="row" onClick={()=>transfer(cutWord)}>העברה לשורת הקלט · {cutWord}</button>}
    </div>
    {transferable&&state.fetchCut&&<div className="sliceHits666" aria-live="polite" key={cutWord}>
     <strong>הצלבות לחתך · {cutWord} · {fmt(cut)}</strong>
     <SectionCrossings auto choice={{text:cutWord,sourceValue:cut}} basis="רגיל" onFollow={transfer}/>
     <CalculatorEqualsPreview2029 selection={{...selection,expression:cutWord,methodKey:'רגיל',methodLabel:'רגיל',resultValue:cut}} onOpenExpression={item=>transfer(item.phrase)} onOpenAll={()=>open('רגיל',cut,cutWord)}/>
    </div>}</>}
    <div className="bar337" role="group" aria-label={'פעולות · '+caption}>
     <div className="ways337">
      <button type="button" onClick={()=>open()}>דף המספר</button>
      <CalculatorHall337 expression={t} methodKey={m} label={caption} value={v} point={snapshot} quick={quick}/>
      <Link to={numberWorldHref({value:v,kind:'findings'})} onClick={event=>leave(event,numberWorldHref({value:v,kind:'findings'}))}>עץ האחד</Link>
     </div>
     <div className="tools337">
      <button type="button" onClick={()=>patch({tab:'worlds'})}>שוות</button>
      <button type="button" onClick={()=>navigator.clipboard?.writeText([t,caption,v,cutWord,cut].filter(Boolean).join(' · ')).then(()=>patch({copied:true})).catch(()=>patch({copied:false}))}>{state.copied?'הועתק':'העתק'}</button>
      <button type="button" className="spaceLaunch337" onClick={room?()=>patch({wide:!state.wide}):toSpace}>
       <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true"><path d="M2 7V2H7M13 2H18V7M18 13V18H13M7 18H2V13"/></svg>
       {room?(state.wide?'יציאה ממסך מלא':'מסך מלא'):'פתח במרחב'}
      </button>
      <button type="button" className="ai337" disabled={locked} onClick={onRaziel}><RoyalHeading label="בינה מלכותית"/></button>
     </div>
    </div>
   </div>
  </section></div>
 const slot=Math.min(list.length,Math.ceil((list.findIndex(x=>x.methodKey===m)+1)/cols)*cols)
 const gridView=!room&&(!t||info.hebrewApplicable)&&<div className="cp calcMethods">
 
 <div className="sc"><div className="cpm"><div className="chips" ref={grid}>
 {list.map((item,index)=>{
  const {m:key,v:value}=modelOf(item),label=labelOf(item)
  const available=canonicalSettled&&!item.previewOnly&&value>0
  const on=!!expanded&&key===m
  const base=GADOL_BASE[key]
  const same=base&&!hasSofiot(t)&&value===methods.find(x=>x.methodKey===base)?.computedValue
  return <React.Fragment key={key}>
   <div className="tile666" data-pending={(!!t&&!canonicalSettled&&!row.profile.error)||undefined} data-fam={famOf(key)} data-mark={key===m?'active':'idle'} data-length={label.length>9?'long':'short'}>
    {/* two doors (ZURIEL 25.12.2026): the number opens its page, the seal opens the method itself */}
    <button className="chip" type="button" data-calc-cp="meth" data-m={key} aria-current={key===m} disabled={!available}
     aria-label={label+(value?' '+fmt(value):'')+' · '+(state.pick?'בחירת שיטה':'פתיחת דף המספר')+(same?' · זהה ל'+base:'')}
     onClick={()=>state.pick?method(key):open(key,value)}>
     <span className="mname">{label}</span><b className="mono" dir="ltr">{value?fmt(value):t&&canonicalSettled?'הקשר':'—'}</b>
    </button>
    {same&&available&&<span className="same337" title={'זהה ל'+base}>≡</span>}
    <button className="strip666" type="button" data-open666={key} disabled={!available} aria-label={(on?'סגירת פירוט':'פתיחת השיטה')+' · '+label}
      aria-expanded={on} onClick={()=>method(key)}>
     <MethodSymbol methodKey={key}/><svg className="chevron337" width="16" height="8" viewBox="0 0 16 8" aria-hidden="true"><path d="M2 1.5 8 6l6-4.5" stroke="currentColor" strokeWidth="1.7" fill="none"/></svg>
    </button>
   </div>
   {classic&&index+1===slot&&details}
  </React.Fragment>
 })}
 </div></div></div>
 </div>
 const names=<div className="samples666">{['אהבה','משיח','David'].map(name=><button type="button" key={name} onClick={()=>edit(name)}>{name}</button>)}</div>
 const en=info.englishApplicable
 const regularValue=canonicalSettled?methods.find(item=>item.methodKey==='רגיל')?.computedValue??null:null
 return <div data-size337={size} data-word337={t||undefined} data-method337={m} data-value337={v??undefined} className="diamond337" hidden={sharing} style={sharing?{display:"none"}:undefined} id={quick?"calculator-sheet337":"calculator-page337"} ref={root} data-look={look}>
 {<svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}><defs><linearGradient id="leaf337" gradientUnits="userSpaceOnUse" x1="4" y1="2" x2="18" y2="22"><stop offset="0" stopColor="#fff6d2"/><stop offset=".45" stopColor="#ffd77d"/><stop offset=".7" stopColor="#d99a35"/><stop offset="1" stopColor="#ffe7a8"/></linearGradient></defs></svg>}
 {!quick&&<CalculatorTools337 expression={t} methodKey={m} label={caption} value={v} point={snapshot}/>}
 <section className="calc666" data-mode={quick?'drawer':'full'} data-sky="royal" data-style={style} data-wide={state.wide?'yes':'no'} dir="rtl">
 <div className="calcInner">
 {quick&&<CalculatorQuickRow337 expression={t} methodKey={m} label={caption} value={v} point={snapshot}
   onFull={()=>changeMode(snapshot())} onShare={onShare&&ready?onShare:null}/>}
 {!quick&&<CalculatorRoyalFront2029 onDrawer={()=>changeMode(snapshot())} numberLabel="דף המספר" onNumber={ready?()=>open():undefined}/>}
 {state.prior&&<button className="r29-btn" onClick={()=>undo(state.prior)}><NavigationIcon2029 name="back" size={15}/> חזרה לחתך · {state.prior.t}</button>}
 {state.fromMethod&&!state.wide&&<button className="backMethod337" onClick={()=>undo(state.fromMethod)}><NavigationIcon2029 name="back" size={15}/> חזרה לפירוט · {m}</button>}
 <div className="board666"><div className="input666">
 {quick&&classic&&!room&&words&&<div className="lead337" ref={setLeadSlot}/>}
 <section className="jewel666">
 {!classic&&!room&&(style==='revelation'&&ready?<Orbit items={methods.filter(item=>item.computedValue>0).slice(0,6).map(itemOf)} current={m} active={itemOf(current)} open={()=>open()} select={method} animate={look!=='observatory'}/>:<Halo value={v} method={caption} onClick={()=>open()} en={false}/>)}
 <form key="live-input" role="search" onSubmit={e=>{e.preventDefault();if(ready){patch({strip:true,tab:'worlds'});enter.current=true}}}>
 <input ref={input} id={quick?'quick-calculator-pro-input':'calculator-pro-input'} dir="auto" placeholder="כתוב מילה, שם או פסוק" autoComplete="off" spellCheck="false" type="text" maxLength="180" value={draft} onChange={e=>edit(e.target.value)} placeholder="מילה, ביטוי או מספר · English" aria-label="שם, מילה או ביטוי, או מספר"/>
 {draft&&<button className="erase666" type="button" aria-label="ניקוי" onClick={()=>{edit('');input.current.focus()}}>×</button>}
 {!classic&&<button className="go666" type="submit" disabled={!ready}>שוות</button>}</form>
 </section>
 <CalculatorPrivate337/>
 {!classic&&toolkit}
 {family&&<button className="reset337" onClick={()=>patch({family:''})}>{family.label} · הצג הכול ×</button>}
 {room&&<div className="spaceRail666"><select aria-label="בחירת שיטה במרחב" value={m} onChange={e=>method(e.target.value)}>
 {visible.map(item=><option key={item.methodKey} value={item.methodKey} disabled={!item.computedValue}>{labelOf(item)} · {fmt(item.computedValue)}</option>)}</select></div>}
 {gridView}
 {classic&&toolkit}
 {!draft&&<div className="classicNames">{names}</div>}
 {en&&englishBlock}
 <small role="status" className="note666">{row.profile.error?'לא ניתן לאמת את השיטות כעת':canonicalSettled?'לפי מרשם השיטות':t?'חישוב מיידי':''}</small>
 </div>
 {!classic&&details}
 </div></div></section>
 {/* the word of the day and the research meter stay in view, under the board, in today's colours */}
 {words&&React.cloneElement(words,{leadSlot:quick&&classic&&!room?leadSlot:undefined})}
 {/* ZURIEL 26.12.2026: under the calculator, the gate to the research hall (the board above stays as approved). */}
 {!quick&&!room&&<CalculatorStructuresArea337 expression={t} methodKey={m} label={caption} value={v} point={snapshot} hebrew={info.hebrewApplicable}
  open={state.structure} onOpen={structure=>patch({structure})} onVerse={verse=>{edit(verse);patch({structure:true})}} canonical={regularValue} locked={locked}/>}
 </div>
}
