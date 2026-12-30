// The families of the Hall in their order (ZURIEL 25.12.2026). First the royal calculators: one façade, with the calculator and the spatial one under a crown in
// its middle. Then the research laboratories, on a lower floor and without a crown. Last, in a quiet place of their own, the experimental methods that were taken
// out of Ahavat Torah: no arch. An arch opens the tool itself, and the line under the arches opens the page that explains each one.
// The rooms and their state are the ones of the map; nothing here keeps a list of its own.
import React,{useEffect,useState} from "react"
import {Link,useLocation} from "react-router-dom"
import {afterReadableContent2029} from "../../../lib/publicReadingRelease2029.js"
import {HallLight,HallWords} from "../../gauges2029/HallPulse2029.jsx"
import {enterHref,wingHref} from "./destinations.js"
import {Arrow} from "../Steps2029.jsx"
import "./palace.css"

// The pictures of the rooms stand on one sheet (methods/art, built by scripts/royal-books/rooms/rooms.js), in this order.
const ALCOVES=['gematria','gatam','math','cross','tanakh','trials','cipher','calculator','methods']
export const alcove=r=>ALCOVES.includes(r.id)?<span className="alcove21" aria-hidden="true" style={{'--at':ALCOVES.indexOf(r.id)}}/>:null
export const badge=r=>r.badge?<> <em className="badge21">{r.badge}</em></>:null
const Crown=()=><svg className="crown21" viewBox="0 0 64 42" aria-hidden="true"><path d="M9 32 4 13l8 8 6-14 8 12 6-15 6 15 8-12 6 14 8-8-5 19zM9 35h46v4H9z"/>{[[4,11],[18,5],[32,3],[46,5],[60,11]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2.6"/>)}</svg>
/** On a wide screen the crowned arches stand in the middle of the façade, and the others beside them, one to each side. */
const place=(r,crowned,rest)=>!crowned.length?rest.indexOf(r)+1:r.crown?2+crowned.indexOf(r):[1,4][rest.indexOf(r)]
/** The pictures wait until the head of the Hall can be read. Their arches hold the place from the first frame. */
function usePictures(){
 const [on,set]=useState(false),{pathname}=useLocation()
 useEffect(()=>afterReadableContent2029(pathname,()=>set(true)),[pathname])
 return on
}
export function RoyalTools({wing,base,state,lit}){
 const on=usePictures(),rooms=wing.items,crowned=rooms.filter(r=>r.crown),rest=rooms.filter(r=>!r.crown)
 if(!rooms.length)return null
 return <section className={"royal21 wing21-"+wing.id} aria-labelledby={"royal-"+wing.id} data-on={on||undefined}>
  <h2 id={"royal-"+wing.id}>{wing.title}</h2>
  <div className="front21" data-crowned={crowned.length>0||undefined}>{[...crowned,...rest].map(r=>{
   const [name,more]=r.title.split(' · ')
   return <Link key={r.id} data-action-id="hall.tool" data-tool={r.id} data-crown={r.crown||undefined} style={{'--c':place(r,crowned,rest)}} to={enterHref(r,base)} state={state}>
    <span className="arch21">{alcove(r)}<HallLight lit={lit} rooms={[r]} at="gate"/>{r.crown&&<Crown/>}</span>
    <span className="name21"><b>{name}{badge(r)}</b><small>{r.id==="gatam"?more:r.hint}</small></span></Link>})}</div>
  <HallWords lit={lit} rooms={rooms}/>
  <Link className="also21" data-action-id="hall.tools" to={wingHref(wing,base)} state={state}>{wing.royal?"מה עושים בכל מחשבון":"מה עושים בכל מעבדה"}<Arrow/></Link>
 </section>
}
export function TrialTools({wing,base,state}){
 const on=usePictures()
 return wing.items.map(r=><section key={r.id} className="trial21" aria-labelledby={"trial-"+r.id} data-on={on||undefined}>
  {alcove(r)}
  <div><h2 id={"trial-"+r.id}>{wing.title}</h2><p>{r.summary}{r.badge&&<> {r.note}</>}</p>
  <Link className="also21" data-action-id="hall.tool" data-tool={r.id} to={enterHref(r,base)} state={state}>{r.title}{badge(r)}<Arrow/></Link></div></section>)
}
