// The Hall on the home page: one gate, and behind it the whole depth of the Hall with a lamp for every open room. Scrolling walks the visitor in: the
// gate, the lamps and the far picture stand at their own distances in one CSS perspective, so nothing here needs three.js. The rooms are the open ones
// of hallRegistrations2029.js, as in the Hall itself, and the two ways in are the Hall's own: the plain way and the walk.
import React,{useEffect,useRef,useState} from "react"
import {Link} from "react-router-dom"
import Icon from "../../experience2029/NavigationIcon2029.jsx"
import {useLiveLocks} from "../../../lib/featureState.js"
import {royalRoomVars,use2029Palette} from "../../../lib/palette2029.js"
import {useThemePreset} from "../../../lib/themePreset2029.js"
import {prefersReducedMotion} from "../../../lib/spatial/gpuCapability.js"
import {gate,openWings,roomHref,roomOpen} from "./destinations.js"
import {walkHref} from "./Discovery.jsx"
import nightWide from "./art/gate-night-wide.webp"
import nightTall from "./art/gate-night-tall.webp"
import dayWide from "./art/gate-day-wide.webp"
import dayTall from "./art/gate-day-tall.webp"
import hallNight from "./art/hall-night.webp"
import hallNightSmall from "./art/hall-night-small.webp"
import hallDay from "../../books2029/royal/walk/art/hall-day-wide.webp"
import "./gates.css"
import "./homeEntrance.css"

const WIDE="(min-width:760px)"
/** How far the visitor has walked in: 0 when the gate comes into sight, 1 when it stands before the eyes. */
const walked=(top,height)=>{const t=Math.max(0,Math.min(1,(height*.9-top)/(height*.82)));return t*t}
export default function HomeEntrance(){
 const rooms=openWings(useLiveLocks()).filter(w=>!w.personal&&!w.trial).flatMap(w=>w.items),walk=roomOpen("methods")
 const night=useThemePreset()==="dark",colours=royalRoomVars(use2029Palette()),stage=useRef(null),[wide,widen]=useState(()=>matchMedia(WIDE).matches)
 useEffect(()=>{const m=matchMedia(WIDE),on=()=>widen(m.matches);m.addEventListener("change",on);return ()=>m.removeEventListener("change",on)},[])
 useEffect(()=>{
  const el=stage.current;if(prefersReducedMotion()||!window.IntersectionObserver)return
  let frame=0;const set=()=>{frame=0;el.style.setProperty("--in",walked(el.getBoundingClientRect().top,innerHeight).toFixed(3))},on=()=>{frame||=requestAnimationFrame(set)}
  const near=new IntersectionObserver(([e])=>{removeEventListener("scroll",on);if(e.isIntersecting){on();addEventListener("scroll",on,{passive:true})}},{rootMargin:"120px"})
  near.observe(el);return ()=>{near.disconnect();removeEventListener("scroll",on);cancelAnimationFrame(frame)}
 },[])
 return <section id="hall21" className="home-hall29" dir="rtl" data-night={night||undefined} style={colours} aria-labelledby="home-hall29">
  <Link className="hh-stage" to={gate} ref={stage} tabIndex={-1} aria-hidden="true">
   <span className="hh-walk">
    <img className="hh-far" src={night?wide?hallNight:hallNightSmall:hallDay} alt="" loading="lazy" decoding="async" draggable="false"/>
    {rooms.map((r,i)=><span key={r.id} className="hh-lamp" style={{"--side":i%2?-1:1,"--row":Math.floor(i/2)}}><Icon name={r.icon} size={26}/></span>)}
    <img className="hh-gate" src={night?wide?nightWide:nightTall:wide?dayWide:dayTall} alt="" loading="lazy" decoding="async" draggable="false"/>
   </span>
  </Link>
  <div className="hh-say">
   <h2 id="home-hall29">היכל המחקר</h2>
   <p>{rooms.length} חדרים פתוחים, ונושא אחד שעובר ביניהם.</p>
   <div className="hh-ways"><Link className="enter21" to={gate}>להיכנס להיכל</Link>{walk&&<Link className="walk21" to={walkHref("",gate)}><Icon name="journey" size={22}/>להיכנס כמסע</Link>}</div>
  </div>
  <nav className="hh-rooms" aria-label="החדרים הפתוחים בהיכל">{rooms.map(r=><Link key={r.id} to={roomHref(r)}><Icon name={r.icon} size={24}/><span>{r.title.split(" · ")[0]}</span></Link>)}</nav>
 </section>
}
