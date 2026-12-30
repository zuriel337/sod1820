// Adapted from the owner's Royal Heichal v20 handoff, using the product frame and router.
import React,{useState} from "react"
import {Link,Navigate,useLocation,useNavigationType} from "react-router-dom"
import Icon from "../../experience2029/NavigationIcon2029.jsx"
import {wings,allRooms} from "./map.js"
import {OWNER_HALL} from "../../../lib/publicLaunch2029.js"
import {useLiveLocks} from "../../../lib/featureState.js"
import {gate,hallBase,labHref,palaceHref,activityFor,roomLive,labOpen,wingHref,roomHref,portalHref,wingOf,clean,findRooms,openWings,roomOpen,inBooks,straight,listed} from "./destinations.js"
import {also} from "./live.js"
import Steps2029,{Arrow,around} from "../Steps2029.jsx"
import {useAuth} from "../../../lib/AuthContext.jsx"
import "./gates.css"
import "../writing.css"
import HallRow2029 from "../HallRow2029.jsx"
import {hallVars} from "../roomColours.js"
import {useThemePreset} from "../../../lib/themePreset2029.js"
import {RoyalTools,TrialTools,alcove,badge} from "./Palace.jsx"
import {HallThread,HallLight,HallWords,useHallLights} from "../../gauges2029/HallPulse2029.jsx"
import { PrivateSearch } from "../../gematria2029/CalculatorPrivate337.jsx";
// The rest of the site for the same words, from the one site search (package 17); it loads with the first typed letter.
const SiteResults=React.lazy(()=>import("../../experience2029/SiteSearch2029.jsx").then(m=>({default:m.SiteSearchInline2029})))
// The line of research at the head of the Hall. It is shown while the laboratory of discovery is open (hallRegistrations2029.js).
// The one search field of the Hall: at the gate it is the question, in a wing it finds a room. One field, one identity.
const Field=({query,search,...own})=><input data-action-id="hall.search" type="search" value={query} onInput={e=>search(e.currentTarget.value)} {...own}/>
const Discovery=React.lazy(()=>import("./Discovery.jsx"))
// The books and their walk load with the wing of the sources only.
const Sources=React.lazy(()=>import("./Sources.jsx"))
const listedHere=found=>item=>item.kind==="hall"||item.href==="/heichal"||found.some(r=>roomLive(r)?.to===item.href)
const emblem=(name)=><Icon name={name} size={24}/>
// Illustrations of planned relationships. These never generate a finding.
function Motif({r}){
 const words={mirrors:['ש','ל','ו','ם'],cipher:['מ','ג','ל','ת'],math:['1','2','3','5','8','13'],builder:['מילוי','חתך','מילוי']}
 const tokens=words[r.id]
 if(tokens)return <div className={'tokens21 '+r.id}>{tokens.map((t,i)=><span key={i}>{t}</span>)}</div>
 if(['cross','atlas','automatic','life','journeys'].includes(r.id)){
  const links=r.id==='life'||r.id==='journeys'?'M12 68 Q48 2 88 54T164 49T238 31':'M12 68L52 24L88 54L164 49L202 85L238 31L88 54L12 68M52 24L164 49'
  return <svg className="network21" viewBox="0 0 250 110" aria-hidden="true">
   <path d={links}/>{[[12,68],[88,54],[164,49],[238,31],...(!['life','journeys'].includes(r.id)?[[52,24],[202,85]]:[])].map(([x,y],i)=><circle key={x} cx={x} cy={y} r={i===1?8:5}/>)}
  </svg>
 }
 return emblem(r.icon)
}
function Detail({r,run,open,lit,base}){
 const page=roomLive(r,base),lab=r.action&&(labOpen(r.id)||!activityFor(r.id))
 return <div className="info21">
 <div className={'art21 wing21-'+wingOf(r).id} aria-hidden="true">{alcove(r)||<Motif r={r}/>}{open&&<HallLight lit={lit} rooms={[r]} at="art"/>}</div>
 {open&&<HallWords lit={lit} rooms={[r]}/>}
 <p>{r.summary}</p>
 {open?<>
 <div className="hall-beside">
 {page&&<Link data-action-id="hall.enter" className="enter21" to={page.to} state={{sodResearchIntent:"continue"}}>{page.cta}<Arrow/></Link>}
 {lab&&<button data-action-id={page?undefined:"hall.enter"} className={page?"also21":"enter21"} onClick={()=>run(r.action)}>{r.cta}<Arrow/></button>}
 {also[r.id]&&<Link className="also21" to={also[r.id].to} state={{sodResearchIntent:"continue"}}>{also[r.id].cta}<Arrow/></Link>}
 <HallRow2029 title={r.title+" · היכל המחקר"}/></div>
 <h2>מה עושים כאן</h2>
 <ol>{r.parts.map(x=><li key={x}>{x}</li>)}</ol>
 {r.note&&<p className="note21">{r.note}</p>}
 </>:<><p>הכלי הזה עדיין בהכנה, ואין מה להפעיל בו כרגע.</p><Link className="also21" to="/map">מה עוד בהכנה באתר<Arrow/></Link></>}
 </div>
}

function Portals({open,locks,lit}){
 const location=useLocation()
 return ( <section className="portals21 gates21" aria-label="המקורות והמרחב האישי" style={{'--gates':open.length}}>
 {open.map(w=><Link data-action-id="hall.wing" key={w.id} data-wing={w.id} to={portalHref(w,hallBase(location.pathname),locks)} state={{labFrom:location.state?.labFrom,sodResearchIntent:"continue"}} className={'wing21-'+w.id}>
 <span className="arch21"><span className="skylight21"/><HallLight lit={lit} rooms={w.items} at="gate"/><i>✦</i><span className="medal21">{emblem(w.icon)}</span></span>
 <b>{w.title}</b><small>{w.items.map(r=>r.title.split(' · ')[0]).join(', ')}</small><HallWords lit={lit} rooms={w.items}/></Link>)}
 </section>
)
}
export {default as HomeGates} from "./HomeEntrance.jsx"
export default function Hall({go,openWorkspace}){
 const light=useThemePreset(),location=useLocation(),params=new URLSearchParams(location.search)
 const base=hallBase(location.pathname)
 const {isAdmin}=useAuth() // the research environment is still the administrator's
 const nav=useNavigationType()
 React.useLayoutEffect(()=>{if(nav==="PUSH")window.scrollTo({top:0,behavior:"instant"})},[location.key,nav])
 const [query,search]=useState(''),court=React.useRef(null)
 const locks=useLiveLocks(),open=openWings(locks),lit=useHallLights()
 const room=allRooms.find(r=>r.id===(params.get('lab')||params.get('room')))
 const wing=room ? wingOf(room) : open.find(w=>w.id===params.get('wing'))
 // The way back from a room: its wing, or the Hall itself when the wing holds nothing else that is open.
 const back=wing&&open.find(w=>w.id===wing.id)?.items.length>1 ? wings.find(w=>w.id===wing.id) : null
 const state={labFrom:location.state?.labFrom,sodResearchIntent:"continue"}
 function select(w,r){go(r?roomHref(r,base):w?wingHref(w,base):base,{state})}
 function run(action){
   if(action==='journey')return openWorkspace()
   if(action==='site')return go('/map')
   if(!labOpen(room?.id))return
   if(action==='gates')return go(labHref('sources19',base),{state})
   // The Tanakh is entered through its palace; the picker by verse and value is one step further in.
   if(action==='tanakh'&&roomOpen('methods',locks))return go(palaceHref(base),{state})
   if(room?.action===action)go(labHref(room.id,base),{state})
 }
 const found=clean(query)?findRooms(query,locks):null
 const books=!room&&inBooks(wing,locks),direct=straight(room,base,locks)
 const list=found||listed(wing,locks)
 const row=r=><button data-action-id="hall.room" key={r.id} className="line21" data-room-id={r.id} onClick={()=>select(wingOf(r),r)}>{alcove(r)||emblem(r.icon)}<b>{r.title}{badge(r)}<small>{r.summary}</small><HallWords lit={lit} rooms={[r]}/></b><HallLight lit={lit} rooms={[r]} at="sign"/><Arrow/></button>
 const beside=room?listed(open.find(w=>w.id===wing.id),locks):[]
 // The way back stands between the neighbours of a room; a room that is alone in its wing has only the way back.
 const upTo=back?back.title:'היכל המחקר',home=<button data-action-id="hall.return" className="return21" onClick={()=>select(back)}>חזרה אל {upTo}</button>
 if(direct)return <Navigate replace to={direct} state={state}/>
 const up=<button data-action-id="hall.crumb" onClick={()=>select()}>{!room&&<Icon name="back" size={16}/>}היכל המחקר</button>
 return <>{books&&<React.Suspense fallback={<div className="src-wait"/>}><Sources title={wing.title} up={up} state={state}/></React.Suspense>}
 <section id="hall21" dir="rtl" style={hallVars(light)}><div className={'court21 '+(wing?'wing21-'+wing.id:'home21')}><div className={books?"gate-body src-tools":"gate-body"} ref={court}>
 {wing&&!books?<div className="crumb21">{up}{room&&back&&<><span aria-hidden="true"><bdi dir="ltr">‹</bdi></span><button onClick={()=>select(wing)}>{wing.title}</button></>}{!room&&<HallRow2029 title={wing.title+" · היכל המחקר"}/>}</div>:null}
 {room?<section className="detail21" data-room={room.id}><h1>{room.title}{badge(room)}</h1><Detail r={room} run={run} base={base} open={roomOpen(room.id,locks)} lit={lit}/>{beside.length>1?<Steps2029 label="בין חדרי האגף" {...around(beside,room.id,id=>select(wing,allRooms.find(r=>r.id===id)))} first="החדר הראשון" last="החדר האחרון">{home}</Steps2029>:home}</section>:<>
 {!wing&&roomOpen('methods',locks)?<React.Suspense fallback={<div className="ask21"/>}><Discovery share={<HallRow2029/>} {...{go,base,state,query,search,Field}}/></React.Suspense>:<>
 {books?<h2>כלים שעובדים על המקורות</h2>:<h1>{wing?wing.title:'היכל המחקר'}</h1>}
 {wing&&!books&&!found&&<div className="art21 wing-art21" aria-hidden="true">{emblem(wing.icon)}</div>}
 {!wing&&<p className="inv21">כל גילוי מתחיל בשאלה</p>}
 <label className="find21 write337"><Field aria-label="חיפוש בהיכל" placeholder="הקישו מה לחפש בהיכל" {...{query,search}}/></label><PrivateSearch/></>}
 {!wing&&!found&&<HallThread/>}
 {found||wing?<section className="rooms21">
 {found?<small role="status">{found.length?(found.length===1?'כלי אחד מתאים':found.length+' כלים מתאימים'):'אין בהיכל כלי בשם הזה'}</small>:null}
 {list.map(row)}
 {OWNER_HALL&&!found&&wing.id==='sources'&&<button className="return21" onClick={()=>run('gates')}>פתיחת שערי הספרים</button>}
 {found?<React.Suspense fallback={null}><SiteResults at="hall" query={query} go={go} field={court} except={listedHere(found)}/></React.Suspense>:null}
 <button data-action-id="hall.all" className="return21" onClick={()=>select()}>כל שערי ההיכל</button>
 </section>:<>
 {open.filter(w=>w.royal||w.lab).map(w=><RoyalTools key={w.id} wing={w} {...{base,state,lit}}/>)}
 <Portals open={open.filter(w=>!w.royal&&!w.lab&&!w.trial)} locks={locks} lit={lit}/>
 <div className="divider21">✧</div>
 {open.filter(w=>w.trial).map(w=><TrialTools key={w.id} wing={w} {...{base,state}}/>)}
 <div className="continued21">{base==="/heichal"&&isAdmin&&<button data-action-id="hall.workspace" onClick={()=>go("/heichal?workspace=research",{state})}>סביבת המחקר</button>}<button data-action-id="hall.journey" onClick={()=>run('journey')}>האזור האישי</button><button data-action-id="hall.home" onClick={()=>go('/')}>דף הבית</button></div>

 </>}
 </>}

 </div></div></section></>
}
