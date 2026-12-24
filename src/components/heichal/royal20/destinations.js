import {allRooms, wings,matchRooms,available,partial} from "./map.js"
import {live,openLabs} from "./live.js"
import {OWNER_HALL} from "../../../lib/publicLaunch2029.js"
import {METHODS_LAB} from "../../../lib/research/textMethods2029/gate.js"
import {isHeichalWorkspacePath} from "../../../lib/publicReadingRelease2029.js"

// A private tour may stay on its own entry. An admitted visit never leaves
// the canonical route for that tour, even inside an owner build.
export const gate=OWNER_HALL ? "/?royal-room=heichal" : "/heichal"
export const hallBase=path=>isHeichalWorkspacePath(path) ? "/heichal" : gate
const destination=(base,field,id)=>base+(base.includes("?")?"&":"?")+field+"="+encodeURIComponent(id)
export const wingHref=(w,base=gate)=>destination(base,"wing",w.id)
export const roomHref=(r,base=gate)=>destination(base,"room",r.id)
export const labHref=(id,base=gate)=>destination(base,"lab",id)

// The public artifact carries the derived document of the open labs only. A room
// outside that list keeps its own status. Never advertise an absent executable.
// The room of the methods has no document of its own: it is a page of the product, and it exists only in the private review.
export const labOpen=id=>OWNER_HALL || openLabs.has(id) || METHODS_LAB && id==="methods"
export const roomLive=r=>OWNER_HALL ? null : live[r.id] || null
export const roomStatus=r=>roomLive(r)||r.action==="site"||!OWNER_HALL&&openLabs.has(r.id) ? available : !OWNER_HALL && activityFor(r.id) ? partial : r.status
export const wingOf=r=>wings.find(w=>w.items.includes(r))
export const clean=s=>s.toLowerCase().replace(/[״׳"'\s־-]/g,'')
export function activityFor(id){
 if(id==="sources19")return "gates"
 const r=allRooms.find(r=>r.id===id)
 return r && [available,partial].includes(r.status) &&
  ["letters","space","tanakh","yetzirah","zvi","intel","cross","math","cipher"].includes(r.action) ? r.action : null
}
export function findRooms(term){
 if(!clean(term))return []
 const q=clean(term)
 const options=matchRooms(term,clean)
 if(q==="הצלבה"||q==="הצלבות"){
   const cross=allRooms.find(r=>r.id==="cross")
   if(!options.includes(cross))options.unshift(cross)
 }
 return options.sort((a,b)=>Number(clean(b.title).includes(q))-Number(clean(a.title).includes(q)))
}
// The rooms that a visitor can enter, for the one search of the site (package 17). A room that is not open yet, or whose match is only a plan for
// later, is not offered there; the Hall's own list still shows it with its status.
export function suggestions(term){
 const q=clean(term)
 return findRooms(term).filter(r=>(labOpen(r.id)||roomLive(r))&&[r.title,...r.parts].some(text=>clean(text).includes(q)))
 .map(r=>({id:"heichal-"+r.id,title:r.title,kind:"hall",detail:wingOf(r).title+" · "+roomStatus(r),href:roomHref(r)}))
}
