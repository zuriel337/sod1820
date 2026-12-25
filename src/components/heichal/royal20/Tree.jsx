import React from "react"
import {Link} from "react-router-dom"
import Icon from "../../experience2029/NavigationIcon2029.jsx"
import {useLiveLocks} from "../../../lib/featureState.js"
import {menuWings,wingHref,roomHref,hallBase} from "./destinations.js"
import "./gates.css"

export default function WingTree({route,labFrom,depart}){
 const base=hallBase(route.pathname)
 const params=new URLSearchParams(route.search)
 const active=params.get("lab")||params.get("room")
 const state={labFrom,sodResearchIntent:"continue"}
 // The open rooms of the Hall, without those that have a row of their own in the same menu. A wing with one open room is that room.
 return menuWings(useLiveLocks()).map(w=>{
   if(w.items.length===1)return w.items.map(r=><div key={r.id} className="wing-tree20"><Link to={roomHref(r,base)} data-link-id={r.id} state={state} onClick={depart(roomHref(r,base))} aria-current={active===r.id?"page":undefined}><Icon name={w.icon} size={20}/>{r.title}</Link></div>)
   const here=w.items.some(r=>r.id===active)||params.get("wing")===w.id||(w.id==="sources"&&active==="sources19")
   return <details key={w.id} className="wing-tree20" open={here} name="heichal-branches">
     <summary><Icon name={w.icon} size={20}/>{w.title}<small>{w.items.length}</small></summary>
     <Link to={wingHref(w,base)} state={state} onClick={depart(wingHref(w,base))}>לכל האגף</Link>
     {w.items.map(r=><Link key={r.id} to={roomHref(r,base)} data-link-id={r.id} state={state} onClick={depart(roomHref(r,base))}
        aria-current={active===r.id?"page":undefined}><span>{r.title}</span></Link>)}
   </details>
 })
}
