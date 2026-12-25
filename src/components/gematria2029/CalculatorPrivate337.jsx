import React,{useEffect,useState} from 'react'
import NavigationIcon2029 from '../experience2029/NavigationIcon2029.jsx'
import {isAnon,setAnon,onAnonChange} from '../../lib/privacy.js'

// Private research next to the writing field (ZURIEL 24.12.2026). It turns on the site's existing "search without saving"
// switch (privacy.js, this browser tab only). Owner decision be58f8ad: whatever a person searches without it may appear in
// the searches and trends list; with it on, it does not. One line, so the squares stay in view.
export default function CalculatorPrivate337(){
 const [on,setOn]=useState(isAnon)
 useEffect(()=>onAnonChange(setOn),[])
 return <div className="private337" data-on={on||undefined}>
  <button type="button" aria-pressed={on} onClick={()=>setAnon(!on)}><NavigationIcon2029 name="privacy" size={15}/>{on?'מחקר פרטי פעיל':'מחקר פרטי'}</button>
  <p role="status">{on?'לא יופיע ברשימה ובמגמות':'החיפוש נכנס למגמות, בלי שם'}</p>
 </div>
}
