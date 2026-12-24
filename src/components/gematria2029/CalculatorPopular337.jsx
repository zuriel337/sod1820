import React,{useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {readAdaptivePulse,pulseCount} from '../../lib/researchPulse2029.js'
import {isReadable} from '../../lib/nameMask.js'

// The popular window (ZURIEL 24.12.2026). One read of the one public reader (research_pulse_2029): numbers and public words
// that several different people opened. No typed text and no person is shown; the private search wall is not read.
const fmt=n=>Number(n).toLocaleString('en-US')
const top=list=>[...(Array.isArray(list)?list:[])].sort((a,b)=>b.events-a.events).slice(0,8)

export default function CalculatorPopular337({onPick}){
 const ref=useRef(null)
 const [state,setState]=useState({loading:true,data:null}),[attempt,setAttempt]=useState(0)
 useEffect(()=>{
  let alive=true,observer
  // the shortest window that has lists (the longest one can exceed the database's time limit)
  const load=()=>{setState({loading:true,data:null});readAdaptivePulse().then(r=>{if(alive)setState({loading:false,data:r?.data||null,label:r?.label,failed:!r})},()=>{if(alive)setState({loading:false,data:null,failed:true})})}
  if(typeof IntersectionObserver==='undefined')load()
  else{observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load()}},{rootMargin:'400px'});observer.observe(ref.current)}
  return ()=>{alive=false;observer?.disconnect()}
 },[attempt])
 const numbers=top(state.data?.numbers)
 const words=top(state.data?.phrases).filter(x=>x.phrase&&isReadable(x.phrase))
 const computes=pulseCount(state.data?.totals?.human?.computes)
 const most=numbers[0]?.events||1
 return <section ref={ref} id="popular337" className="popular337" aria-labelledby="popular337-title">
  <header><h2 id="popular337-title">🔥 מה מחפשים עכשיו</h2><small>{state.label||''}{computes?' · '+computes+' חישובים':''}</small></header>
  {state.loading?<p role="status">טוען…</p>:<>
   {numbers.length?<ol className="popNumbers337" aria-label="המספרים הפופולריים">
    {numbers.map((x,i)=><li key={x.n}><Link to={'/number/'+x.n}><i aria-hidden="true">{i+1}</i><b dir="ltr">{fmt(x.n)}</b><small>{fmt(x.events)} פתיחות</small><u style={{inlineSize:Math.max(12,Math.round(x.events/most*100))+'%'}} aria-hidden="true"/></Link></li>)}
   </ol>:null}
   {words.length?<><h3>מילים פופולריות</h3><ul className="popWords337">
    {words.map(x=><li key={x.phrase}><button type="button" onClick={()=>onPick(x.phrase)}><span dir="auto">{x.phrase}</span>{x.value?<em>{fmt(x.value)}</em>:null}</button></li>)}
   </ul></>:null}
   {state.failed?<p role="alert">הנתונים לא נטענו כרגע. <button type="button" onClick={()=>setAttempt(n=>n+1)}>ניסיון נוסף</button></p>
    :!numbers.length&&!words.length?<p>עוד אין מספיק נתונים להצגה.</p>:null}
  </>}
  <Link className="popMore337" to="/stats">כל הסטטיסטיקה ←</Link>
 </section>
}
