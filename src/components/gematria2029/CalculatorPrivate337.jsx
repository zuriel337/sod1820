import React,{useEffect,useState} from 'react'
import NavigationIcon2029 from '../experience2029/NavigationIcon2029.jsx'
import {isAnon,setAnon,onAnonChange} from '../../lib/privacy.js'

// Private research next to the writing field (ZURIEL 24.12.2026). It turns on the site's existing "search without saving"
// switch (privacy.js, this browser tab only). traffic_intelligence_law v16 (25.12.2026): with it on, no calculation,
// search, number or phrase is sent. One line, so the squares stay in view.
export default function CalculatorPrivate337(){
 const [on,setOn]=useState(isAnon)
 useEffect(()=>onAnonChange(setOn),[])
 return <div className="private337" data-on={on||undefined}>
  <button type="button" role="switch" aria-checked={on} onClick={()=>setAnon(!on)}>
   <span className="private337-mark"><NavigationIcon2029 name="privacy" size={16}/></span>
   <span className="private337-text"><b>{on?'מחקר פרטי פעיל':'מחקר פרטי'}</b><small>{on?'לא נשלח ולא נספר':'המילה יכולה להופיע בקיר המילים, בלי שם'}</small></span>
   <i aria-hidden="true"/>
  </button>
 </div>
}
