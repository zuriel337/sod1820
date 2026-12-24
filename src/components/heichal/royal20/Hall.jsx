// Adapted from the owner's Royal Heichal v20 handoff, using the product frame and router.
import React,{useState} from "react"
import {Link,useLocation,useNavigationType} from "react-router-dom"
import Icon from "../../experience2029/NavigationIcon2029.jsx"
import {wings,allRooms} from "./map.js"
import {OWNER_HALL} from "../../../lib/publicLaunch2029.js"
import {useLiveLocks} from "../../../lib/featureState.js"
import {gate,hallBase,labHref,activityFor,roomLive,labOpen,wingHref,roomHref,portalHref,wingOf,clean,findRooms,openWings,roomOpen} from "./destinations.js"
import {also} from "./live.js"
import {useAuth} from "../../../lib/AuthContext.jsx"
import "./gates.css"
// The rest of the site for the same words, from the one site search (package 17); it loads with the first typed letter.
const SiteResults=React.lazy(()=>import("../../experience2029/SiteSearch2029.jsx").then(m=>({default:m.SiteSearchInline2029})))
// The line of research at the head of the Hall. It is shown while the laboratory of discovery is open (hallRegistrations2029.js).
// The one search field of the Hall: at the gate it is the question, in a wing it finds a room. One field, one identity.
const Field=({query,search,...own})=><input data-action-id="hall.search" type="search" value={query} onInput={e=>search(e.currentTarget.value)} {...own}/>
const Discovery=React.lazy(()=>import("./Discovery.jsx"))
const listedHere=item=>item.kind==="hall"||item.href==="/heichal"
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
function Detail({r,run,open}){
 const page=roomLive(r),lab=r.action&&(labOpen(r.id)||!activityFor(r.id))
 return <div className="info21">
 <div className={'art21 wing21-'+wingOf(r).id} aria-hidden="true"><Motif r={r}/></div>
 <p>{r.summary}</p>
 {open?<>
 {page&&<Link data-action-id="hall.enter" className="enter21" to={page.to}>{page.cta}<span aria-hidden="true">←</span></Link>}
 {lab&&<button data-action-id={page?undefined:"hall.enter"} className={page?"also21":"enter21"} onClick={()=>run(r.action)}>{r.cta}<span aria-hidden="true">←</span></button>}
 {also[r.id]&&<Link className="also21" to={also[r.id].to}>{also[r.id].cta} <span aria-hidden="true">←</span></Link>}
 <h2>מה עושים כאן</h2>
 <ol>{r.parts.map(x=><li key={x}>{x}</li>)}</ol>
 {r.note&&<p className="note21">{r.note}</p>}
 </>:<><p>הכלי הזה עדיין בהכנה, ואין מה להפעיל בו כרגע.</p><Link className="also21" to="/map">מה עוד בהכנה באתר <span aria-hidden="true">←</span></Link></>}
 </div>
}

function Portals({open}){
 const location=useLocation()
 return ( <section className="portals21" aria-label="אגפי ההיכל" style={{'--gates':open.length}}>
 {open.map(w=><Link data-action-id="hall.wing" key={w.id} data-wing={w.id} to={portalHref(w,hallBase(location.pathname))} state={{labFrom:location.state?.labFrom,sodResearchIntent:"continue"}} className={'wing21-'+w.id}>
 <span className="arch21"><span className="skylight21"/><i>✦</i><span className="medal21">{emblem(w.icon)}</span></span>
 <b>{w.title}</b><small>{w.items.map(r=>r.title.split(' · ')[0]).join(', ')}</small></Link>)}
 </section>
)
}
export function HomeGates(){
 const locks=useLiveLocks(),open=openWings(locks)
 return <section id="hall21" className="home-gates20" dir="rtl" aria-label="שערי היכל המחקר">
  <Link className="gate-title20" to={gate}>שערי היכל המחקר <span>←</span></Link>
  {roomOpen("methods",locks)&&<Link className="also21" to={labHref("methods")}>מעבדת הגילוי: נותנים נושא ומתחילים לחקור <span aria-hidden="true">←</span></Link>}
  <Portals open={open}/>
 </section>
}
export default function Hall({go,openWorkspace}){
 const location=useLocation(),params=new URLSearchParams(location.search)
 const base=hallBase(location.pathname)
 const {isAdmin}=useAuth() // the research environment is still the administrator's
 const nav=useNavigationType()
 React.useLayoutEffect(()=>{if(nav==="PUSH")window.scrollTo({top:0,behavior:"instant"})},[location.key,nav])
 const [query,search]=useState(''),court=React.useRef(null)
 const locks=useLiveLocks(),open=openWings(locks)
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
   if(room?.action===action)go(labHref(room.id,base),{state})
 }
 const found=clean(query)?findRooms(query,locks):null
 const list=found||wing?.items
 const row=r=><button data-action-id="hall.room" key={r.id} className="line21" data-room-id={r.id} onClick={()=>select(wingOf(r),r)}>{emblem(r.icon)}<b>{r.title}<small>{r.summary}</small></b><span aria-hidden="true"><bdi dir="ltr">‹</bdi></span></button>
 const upTo=back?back.title:'היכל המחקר'
 return <section id="hall21" dir="rtl"><div className={'court21 '+(wing?'wing21-'+wing.id:'home21')}><div className="gate-body" ref={court}>
 {wing?<div className="crumb21"><button data-action-id="hall.crumb" onClick={()=>select()}>{!room&&<Icon name="back" size={16}/>}היכל המחקר</button>{room&&back&&<><span aria-hidden="true"><bdi dir="ltr">‹</bdi></span><button onClick={()=>select(wing)}>{wing.title}</button></>}</div>:null}
 {room?<section className="detail21" data-room={room.id}><h1>{room.title}</h1><Detail r={room} run={run} open={roomOpen(room.id,locks)}/><button data-action-id="hall.return" className="return21" onClick={()=>select(back)}>חזרה אל {upTo}</button></section>:<>
 {!wing&&roomOpen('methods',locks)?<React.Suspense fallback={<div className="ask21"/>}><Discovery {...{go,base,state,query,search,Field}}/></React.Suspense>:<>
 <h1>{wing?wing.title:'היכל המחקר'}</h1>
 {wing&&!found&&<div className="art21 wing-art21" aria-hidden="true">{emblem(wing.icon)}</div>}
 {!wing&&<p className="inv21">כל גילוי מתחיל בשאלה</p>}
 <label className="find21"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><Field aria-label="חיפוש בהיכל" placeholder="חיפוש בכל אגפי ההיכל" {...{query,search}}/></label></>}
 {list?<section className="rooms21">
 {found?<small role="status">{found.length?(found.length===1?'כלי אחד מתאים':found.length+' כלים מתאימים'):'אין בהיכל כלי בשם הזה'}</small>:null}
 {list.map(row)}
 {OWNER_HALL&&!found&&wing.id==='sources'&&<button className="return21" onClick={()=>run('gates')}>פתיחת שערי הספרים</button>}
 {found?<React.Suspense fallback={null}><SiteResults at="hall" query={query} go={go} field={court} except={listedHere}/></React.Suspense>:null}
 <button data-action-id="hall.all" className="return21" onClick={()=>select()}>כל שערי ההיכל</button>
 </section>:<>
 <Portals open={open}/>
 <div className="divider21">✧</div>
 <div className="continued21">{base==="/heichal"&&isAdmin&&<button data-action-id="hall.workspace" onClick={()=>go("/heichal?workspace=research",{state})}>סביבת המחקר</button>}<button data-action-id="hall.journey" onClick={()=>run('journey')}>האזור האישי</button><button data-action-id="hall.home" onClick={()=>go('/')}>דף הבית</button></div>

 </>}
 </>}

 </div></div></section>
}
