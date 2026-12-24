import React,{useEffect,useState} from 'react'
import {Link,useLocation,useNavigate} from 'react-router-dom'
import NavigationIcon2029 from '../experience2029/NavigationIcon2029.jsx'
import {useAuth} from '../../lib/AuthContext.jsx'
import {isAnon} from '../../lib/privacy.js'

// One thin row at the head of the calculator (ZURIEL 24.12.2026): the popular window, a way to write a gematria
// discovery, and the Hall's working rooms. The rooms are read from the Hall's own map, never copied.
// The group view of Torat HaRemez is not in the public build yet; the address is its own and opens the chat until then.
const COMMUNITY='/community/chat?review=groups#groups'

export default function CalculatorTopRow337({expression,value,method}){
 const {pathname}=useLocation(),navigate=useNavigate(),auth=useAuth()
 const [rooms,setRooms]=useState([])
 useEffect(()=>{
  let alive=true
  Promise.all([import('../heichal/royal20/map.js'),import('../heichal/royal20/live.js'),import('../heichal/royal20/destinations.js')]).then(([map,open,to])=>{
   if(alive)setRooms(map.allRooms.filter(room=>open.openLabs.has(room.id)).map(room=>({id:room.id,title:room.title.split(' · ')[0],icon:room.icon,href:to.roomHref(room,to.hallBase(pathname))})))
  }).catch(()=>{/* the calculator works without the rooms */})
  return ()=>{alive=false}
 },[pathname])
 // The expression and its value go into the person's own draft on this device (the community's existing draft). Nothing is
 // sent: they add their words and press send there. In private research nothing is carried over.
 async function write(){
  if(!isAnon()&&expression&&value){
   try{
    const [{communityReadingPrincipal},{loadCommunityDraft,saveCommunityDraft}]=await Promise.all([import('../../lib/community/communityReadingPosition.js'),import('../../lib/community/communityDraft.js')])
    const principal=communityReadingPrincipal(auth||{})
    if(principal){
     const current=loadCommunityDraft(window.localStorage,principal),before=current.value?.body||'',line=`${expression} = ${value} (${method})`
     if(current.available&&!before.includes(line))saveCommunityDraft(window.localStorage,principal,{body:before.trim()?`${before.replace(/\s+$/,'')}\n${line}`:line,reply:null,hadAttachments:current.value?.hadAttachments===true})
    }
   }catch{/* the community still opens */}
  }
  navigate(COMMUNITY)
 }
 return <nav className="topRow337" aria-label="קיצורים">
  <button type="button" className="hot337" onClick={()=>document.getElementById('popular337')?.scrollIntoView({block:'start',behavior:'smooth'})}>🔥 מה מחפשים</button>
  <button type="button" className="write337" onClick={write}>＋ חידוש גימטריה</button>
  {rooms.map(room=><Link key={room.id} to={room.href} data-room={room.id}><NavigationIcon2029 name={room.icon} size={18}/><span>{room.title}</span></Link>)}
 </nav>
}
