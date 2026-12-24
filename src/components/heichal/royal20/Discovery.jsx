// The question of the Hall: one line of research under the lit gate. Typing shows the rooms and the pages of the site for the same words, as in every
// field of the Hall; asking opens the laboratory of discovery with the subject already inside.
import React from "react"
import {hallOf} from "../../books2029/royal/walk/hallArt.js"
import {useThemePreset} from "../../../lib/themePreset2029.js"
import {labHref,clean} from "./destinations.js"
const TRY=["אהבה","ענן, אש","תהלים קיט","337"]
export const askHref=(subject,base)=>labHref("methods",base)+(clean(subject)?"&v=walk&walk=2&q="+encodeURIComponent(subject.trim()):"")
export default function Discovery({go,base,state,query,search}){
 const light=useThemePreset(),[wide,widen]=React.useState(()=>matchMedia("(min-width:760px)").matches)
 React.useEffect(()=>{const m=matchMedia("(min-width:760px)"),on=()=>widen(m.matches);m.addEventListener("change",on);return ()=>m.removeEventListener("change",on)},[])
 const art=hallOf(light,wide),ask=subject=>go(askHref(subject,base),{state})
 return <div className="ask21">
  <img src={art.src} alt="" style={{objectPosition:art.end}} decoding="async" draggable="false"/>
  <h1>היכל המחקר</h1><p className="inv21">כל גילוי מתחיל בשאלה</p>
  <form role="search" onSubmit={e=>{e.preventDefault();ask(query)}}>
   <label className="find21"><input aria-label="מה חוקרים? אפשר גם לחפש כלי בהיכל" type="search" enterKeyHint="search" maxLength={90} placeholder="מילה, פרק או מספר" value={query} onInput={e=>search(e.currentTarget.value)}/></label>
   <button className="enter21" type="submit">לחקור</button>
  </form>
  {!clean(query)&&<p className="try21"><span>למשל</span>{TRY.map(t=><button key={t} type="button" onClick={()=>ask(t)}>{t}</button>)}</p>}
 </div>
}
