// The families of the Hall in their order (ZURIEL 25.12.2026). First the royal tools: one façade, with the two calculators under a crown in its middle and the
// laboratories beside them. Last, in a quiet place of their own, the experimental tools that were taken out of Ahavat Torah: no arch and no crown.
// An arch opens the tool itself, and the name of the family opens the page that explains each one. The laboratory of discovery is the question at the head of
// the Hall, so it has no arch here. The rooms and their state are the ones of the map; nothing here keeps a list of its own.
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
/** Six places in a row on a wide screen: the crowned arches stand in the middle (3 and 4), and the others go outwards from them, one to each side. */
const place=(r,crowned,rest)=>r.crown?3+crowned.indexOf(r):[2,5,1,6][rest.indexOf(r)]
/** The pictures wait until the head of the Hall can be read. Their arches hold the place from the first frame. */
function usePictures(){
 const [on,set]=useState(false),{pathname}=useLocation()
 useEffect(()=>afterReadableContent2029(pathname,()=>set(true)),[pathname])
 return on
}
export function RoyalTools({wing,base,state,lit}){
 const on=usePictures(),rooms=wing.items.filter(r=>r.id!=="methods"),crowned=rooms.filter(r=>r.crown),rest=rooms.filter(r=>!r.crown)
 if(!rooms.length)return null
 return <section className="royal21 wing21-labs" aria-labelledby="royal21" data-on={on||undefined}>
  <h2 id="royal21">{wing.title}</h2>
  <div className="front21">{[...crowned,...rest].map(r=>{
   const [name,more]=r.title.split(' · ')
   return <Link key={r.id} data-action-id="hall.tool" data-tool={r.id} data-crown={r.crown||undefined} style={{'--c':place(r,crowned,rest)}} to={enterHref(r,base)} state={state}>
    <span className="arch21">{alcove(r)}<HallLight lit={lit} rooms={[r]} at="gate"/>{r.crown&&<Crown/>}</span>
    <span className="name21"><b>{name}{badge(r)}</b><small>{r.id==="gatam"?more:r.hint}</small></span></Link>})}</div>
  <HallWords lit={lit} rooms={rooms}/>
  <Link className="also21" data-action-id="hall.tools" to={wingHref(wing,base)} state={state}>מה עושים בכל כלי<Arrow/></Link>
 </section>
}
export function TrialTools({wing,base,state}){
 const on=usePictures()
 return wing.items.map(r=><section key={r.id} className="trial21" aria-labelledby={"trial-"+r.id} data-on={on||undefined}>
  {alcove(r)}
  <div><h2 id={"trial-"+r.id}>{wing.title}</h2><p>{r.summary}{r.badge&&<> {r.note}</>}</p>
  <Link className="also21" data-action-id="hall.tool" data-tool={r.id} to={enterHref(r,base)} state={state}>{r.title}{badge(r)}<Arrow/></Link></div></section>)
}
