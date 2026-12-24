import React,{useEffect,useState} from 'react'
import NavigationIcon2029 from '../experience2029/NavigationIcon2029.jsx'
import {isAnon,setAnon,onAnonChange} from '../../lib/privacy.js'

// Private research next to the writing field (ZURIEL 24.12.2026). It is the site's existing "search without saving" switch
// (privacy.js, this browser tab only): the search wall and the activity events, which feed trends and statistics, are not
// sent. It does not change what a number page view counts, and it says so.
export default function CalculatorPrivate337(){
 const [on,setOn]=useState(isAnon)
 useEffect(()=>onAnonChange(setOn),[])
 return <div className="private337" data-on={on||undefined}>
  <button type="button" aria-pressed={on} onClick={()=>setAnon(!on)}><NavigationIcon2029 name="privacy" size={16}/>{on?'מחקר פרטי פעיל':'מחקר פרטי'}</button>
  <p role="status">{on?'מה שתקליד מעכשיו לא נשמר בחיפושים ולא נספר במגמות.':'החיפוש נספר במגמות הציבוריות, בלי שם.'}</p>
 </div>
}
