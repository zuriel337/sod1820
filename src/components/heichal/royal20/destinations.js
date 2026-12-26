import {allRooms, wings,matchRooms} from "./map.js"
import {HALL_ROOMS,OWN_MENU_PLACE} from "../../../data/hallRegistrations2029.js"
import {flagged} from "../../../lib/productLifecycle2029.js"
import {releasedFlags} from "../../../lib/closedAreas2029.js"
import {live,openLabs} from "./live.js"
import {OWNER_HALL} from "../../../lib/publicLaunch2029.js"
import {isHeichalWorkspacePath} from "../../../lib/publicReadingRelease2029.js"

// A private tour may stay on its own entry. An admitted visit never leaves
// the canonical route for that tour, even inside an owner build.
export const gate=OWNER_HALL ? "/?royal-room=heichal" : "/heichal"
export const hallBase=path=>isHeichalWorkspacePath(path) ? "/heichal" : gate
const destination=(base,field,id)=>base+(base.includes("?")?"&":"?")+field+"="+encodeURIComponent(id)
export const wingHref=(w,base=gate)=>destination(base,"wing",w.id)
export const roomHref=(r,base=gate)=>destination(base,"room",r.id)
export const labHref=(id,base=gate)=>destination(base,"lab",id)
export const palaceHref=(base=gate)=>labHref("methods",base)+"&v=palace"

// One state for each room (hallRegistrations2029.js), read with the live flags of the site. The Hall, the menu, the home gates and the site search
// all take their rooms from openWings, so opening or closing a room is one change. A wing without an open room is not shown.
export const roomOpen=(id,flags=null)=>Boolean(HALL_ROOMS[id])&&flagged(HALL_ROOMS[id].availability,releasedFlags(flags)).state==="open"
export const openWings=(flags=null)=>wings.map(w=>({...w,items:w.items.filter(r=>roomOpen(r.id,flags))})).filter(w=>w.items.length)
// The rooms of a wing whose tool opens inside the Hall, in their order: what back and forward pass through.
export const labsBeside=(id,flags=null)=>(openWings(flags).find(w=>w.items.some(r=>r.id===id))?.items||[]).filter(r=>labOpen(r.id)&&(r.id==="methods"||activityFor(r.id)&&!live[r.id]))
// The menu holds the tools of the Hall. The experimental family is entered from the Hall itself.
export const menuWings=(flags=null)=>openWings(flags).filter(w=>!w.trial).map(w=>({...w,items:w.items.filter(r=>!OWN_MENU_PLACE.includes(r.id))})).filter(w=>w.items.length)
// A wing that holds one open room leads straight to it. The gate of the sources leads into the walk of the books, at its first step (Sources.jsx).
export const inBooks=(w,flags=null)=>w?.id==="sources"&&roomOpen("families",flags)
export const portalHref=(w,base=gate,flags=null)=>w.items.length===1 ? roomHref(w.items[0],base) : wingHref(w,base)+(inBooks(w,flags) ? "&walk=0" : "")
// The two rooms that are the books themselves have no page of explanation in between: the library is the wing, and the book is its own page.
export const straight=(r,base=gate,flags=null)=>!r||!roomOpen("families",flags)||!roomOpen(r.id,flags) ? null : r.id==="families" ? wingHref(wingOf(r),base) : r.id==="ahavat" ? live.ahavat.to : null
// What a wing lists, and what back and forward pass through: everything but the books, which stand on the shelf above.
export const listed=(w,flags=null)=>w&&inBooks(w,flags) ? w.items.filter(r=>!straight(r,gate,flags)) : w?.items||[]

// The public artifact carries the derived document of the open labs only. Never advertise an absent executable.
// The laboratory of discovery has no document of its own: it is a page of the product.
export const labOpen=id=>OWNER_HALL || (openLabs.has(id)||id==="methods")&&roomOpen(id)
// The sixteen experimental methods are a view of the laboratory of discovery, so their address follows the entry of the visit.
export const roomLive=(r,base=gate)=>r.id==="trials" ? {to:labHref("methods",base)+"&v=cards",cta:"לשיטות הניסיוניות"} : live[r.id] || null
// Straight into the tool, without its page of explanation: the arches of the Hall open it.
export const enterHref=(r,base=gate)=>roomLive(r,base)?.to||(labOpen(r.id)?labHref(r.id,base):roomHref(r,base))
export const wingOf=r=>wings.find(w=>w.items.includes(r))
export const clean=s=>s.toLowerCase().replace(/[״׳"'\s־-]/g,'')
export function activityFor(id){
 if(id==="sources19")return "gates"
 const r=allRooms.find(r=>r.id===id)
 return r && ["letters","space","tanakh","yetzirah","zvi","intel","cross","math","cipher"].includes(r.action) ? r.action : null
}
export function findRooms(term,flags=null){
 if(!clean(term))return []
 const q=clean(term)
 const options=matchRooms(term,clean).filter(r=>roomOpen(r.id,flags))
 if(q==="הצלבה"||q==="הצלבות"){
   const cross=allRooms.find(r=>r.id==="cross")
   if(!options.includes(cross)&&roomOpen("cross",flags))options.unshift(cross)
 }
 return options.sort((a,b)=>Number(clean(b.title).includes(q))-Number(clean(a.title).includes(q)))
}
// The same rooms for the one search of the site (package 17), which already lists the calculator by itself.
export function suggestions(term,flags=null){
 return findRooms(term,flags).filter(r=>r.id!=="calculator").map(r=>({id:"heichal-"+r.id,title:r.title,kind:"hall",detail:wingOf(r).title,href:roomHref(r)}))
}
