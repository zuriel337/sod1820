import React,{useEffect,useMemo,useState} from "react"
import StepArrow2029 from "../experience2029/StepArrow2029.jsx"
import {readingOrder,sourceStamp} from "./readingOrder2029.js"
const labels={verse:"פסוק",gem:"גימטריה",insight:"תובנה",guide:"שיטת מחקר"}
// Pass the tier already selected by CanonicalProgress; the preview may explicitly select its waiting example.
export function DiscoveryMoment({items,topic,tier,active=true,stopMotion=false}){
 const deck=useMemo(()=>readingOrder(items,topic),[items,topic])
 const [pos,setPos]=useState(0),[held,hold]=useState(false)
 const [hidden,hide]=useState(()=>typeof document==="undefined"||document.hidden)
 const [reduced,reduce]=useState(()=>typeof window==="undefined"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)
 const [manual,mark]=useState(false)
 const show=active&&tier==="engage"&&deck.length>0
 const stopped=held||reduced||stopMotion
 const step=by=>setPos(p=>(p+by+deck.length)%deck.length)
 useEffect(()=>{
  const m=window.matchMedia("(prefers-reduced-motion: reduce)")
  const sync=()=>{hide(document.hidden);reduce(m.matches)}
  document.addEventListener("visibilitychange",sync);m.addEventListener("change",sync)
  return ()=>{document.removeEventListener("visibilitychange",sync);m.removeEventListener("change",sync)}
 },[])
 useEffect(()=>{setPos(0);mark(false)},[topic,show])
 useEffect(()=>{
  if(!show||stopped||hidden||deck.length<2)return
  const clock=setInterval(()=>{setPos(p=>(p+1)%deck.length)},10000)
  return ()=>clearInterval(clock)
 },[show,stopped,hidden,deck.length,topic])
 if(!show)return null
 const entry=deck[pos%deck.length],date=sourceStamp(entry)
 function move(by){hold(true);mark(true);step(by)}
 return <aside className="re-reading" aria-label="לעיון בזמן ההמתנה" aria-roledescription="רגעי גילוי" data-stopped={stopped}>
  <div className="re-caption"><span>לעיון בזמן ההמתנה</span></div>
  <div className="re-leaf" aria-live={manual?"polite":"off"} aria-atomic="true">
   <div className="re-reading-type">{labels[entry.type]}</div>
   <div className="re-reading-line" dir="rtl">{entry.type==="gem"?<span className="re-math">{entry.text.split(" = ").map((term,index,all)=><bdi key={index}>{index===all.length-1?"= ":""}{term}{index<all.length-2?" = ":""}</bdi>)}</span>:<bdi>{entry.text}</bdi>}</div>
   <div className="re-credit">{entry.source} · {entry.credit}{date&&<><span aria-hidden="true"> · </span><time dateTime={entry.at}>{date}</time></>}</div>
  </div>
  {deck.length>1&&<div className="re-nav" role="group" aria-label="דפדוף בפריטי העיון">
   <button type="button" onClick={()=>move(-1)} aria-label="הפריט הקודם"><StepArrow2029 to="previous"/></button>
   <button type="button" className="re-toggle" onClick={()=>{hold(!held);mark(false)}} disabled={reduced||stopMotion}>{reduced||stopMotion?"דפדוף ידני":held?"החלפה אוטומטית":"עצירת ההחלפה"}</button>
   <button type="button" onClick={()=>move(1)} aria-label="הפריט הבא"><StepArrow2029 to="next"/></button>
  </div>}
 </aside>
}
