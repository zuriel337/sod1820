// The question of the Hall: one line of research under the lit gate (the arches are the picture of the frame, lab.css), and two ways in. Typing shows the rooms and the pages of the site for the same words,
// as in every field of the Hall; asking opens the subject in all the calculation spaces, and the walk enters the Hall itself, with a subject or without.
import React from "react"
import {labHref,clean} from "./destinations.js"
import Icon from "../../experience2029/NavigationIcon2029.jsx"
const TRY=["אהבה","ענן, אש","תהלים קיט","337"]
export const askHref=(subject,base)=>labHref("methods",base)+(clean(subject)?"&v=one&q="+encodeURIComponent(subject.trim()):"")
export const walkHref=(subject,base)=>labHref("methods",base)+"&v=walk&walk="+(clean(subject)?"2&q="+encodeURIComponent(subject.trim()):"1")
export default function Discovery({share,go,base,state,query,search,Field}){
 const ask=subject=>go(askHref(subject,base),{state})
 return <div className="ask21">
  <h1>היכל המחקר</h1><p className="inv21">כל גילוי מתחיל בשאלה</p>
  <form role="search" onSubmit={e=>{e.preventDefault();ask(query)}}>
   <label className="find21 write337"><Field aria-label="חיפוש בהיכל: מילה, פרק או מספר" enterKeyHint="search" maxLength={90} placeholder="הקישו כאן מילה" {...{query,search}}/></label>
   <button data-action-id="hall.ask" className="enter21" type="submit">לחקור</button>
  </form>
  <div className="hall-beside walks21"><button data-action-id="hall.walk" className="walk21" type="button" onClick={()=>go(walkHref(query,base),{state})}><Icon name="journey" size={22}/>להיכנס להיכל כמסע</button>{share}</div>
  {!clean(query)&&<p className="try21"><span>למשל</span>{TRY.map(t=><button data-action-id="hall.try" key={t} type="button" onClick={()=>ask(t)}>{t}</button>)}</p>}
 </div>
}
