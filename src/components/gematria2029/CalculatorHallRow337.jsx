import React,{useEffect,useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import NavigationIcon2029 from '../experience2029/NavigationIcon2029.jsx'
import './calculatorHallRow337.css'

// One thin row of the Hall's working rooms at the head of the calculator (ZURIEL 24.12.2026). The list is read from the
// Hall's own map, never copied: a room that opens or closes there changes here. The row keeps its height while it loads.
export default function CalculatorHallRow337(){
 const {pathname}=useLocation()
 const [rooms,setRooms]=useState([])
 useEffect(()=>{
  let alive=true
  Promise.all([import('../heichal/royal20/map.js'),import('../heichal/royal20/live.js'),import('../heichal/royal20/destinations.js')]).then(([map,open,to])=>{
   if(alive)setRooms(map.allRooms.filter(room=>open.openLabs.has(room.id)).map(room=>({id:room.id,title:room.title.split(' · ')[0],icon:room.icon,href:to.roomHref(room,to.hallBase(pathname))})))
  }).catch(()=>{/* the calculator works without the row */})
  return ()=>{alive=false}
 },[pathname])
 return <nav className="hallRow337" aria-label="כלי ההיכל">
  {rooms.map(room=><Link key={room.id} to={room.href} data-room={room.id}><NavigationIcon2029 name={room.icon} size={18}/><span>{room.title}</span></Link>)}
 </nav>
}
