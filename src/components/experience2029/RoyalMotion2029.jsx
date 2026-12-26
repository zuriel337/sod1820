import "./royal2029.css";
import { ROYAL_ART_KITS_2029, dressRoyalFrame2029 } from "../../lib/royalArtKit2029.js";
import RoyalShellBar2029 from "./RoyalShellBar2029.jsx";
export {shellReady} from "./royalShellPreview2029.js";
// Original Royal Shell 12 · canvas, lockup and gate. The native frame owns navigation.
import React,{useEffect,useRef,useState,useLayoutEffect} from 'react'
import {useCrownPlacement,useExperienceMode,useDisplayPreferences} from '../../lib/experiencePreset2029'
import {useThemePreset} from '../../lib/themePreset2029'
export function Wings({scene,motion,quality}){
 const ref=useRef(null)
 useEffect(()=>{
  const c=ref.current,layer=c.parentElement,g=c.getContext('2d'),q=matchMedia('(prefers-reduced-motion: reduce)')
  layer.dataset.quality='still'
  if(!motion||!g)return
  const link=navigator.connection
  const limited=()=>quality==='fast'||link?.saveData||navigator.deviceMemory<=2||
    (quality!=='full'&&navigator.hardwareConcurrency<=4)
  let lite=limited(),lag=0,count=0,previous=0
  function setQuality(low){
   lite=low;layer.dataset.quality=low?'light':'full'
   w=0;last=0;lag=0;count=0;previous=0
  }
  let w=0,h=0,last=0,time=0,frame,seed=1701
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const points=Array.from({length:125},()=>[rand(),rand(),rand(),rand()])
  const {sin,cos,PI}=Math
  function draw(t){
   frame=requestAnimationFrame(draw)
   // Use the device's actual frame cadence as well as browser hints.
   if(previous&&t-previous>33)lag++
   previous=t
   if(++count>=72){
    if(!lite&&lag>24)setQuality(true)
    count=lag=0
   }
   if(t-last<(lite?64:40))return
   // Reserve mobile compositing time for the travelling crest and sheets.
   // Keep the last rendered sky and never queue missed particle updates.
   const shell=layer.parentElement
   if(shell.dataset.gate&&innerWidth<=980){
    if(shell.dataset.gate==='open'||shell.dataset.overlay==='yes')return
    if(shell.dataset.travel&&t-last<140)return
   }
   time+=Math.min(.08,(t-last)/1000);last=t
   if(w!==c.clientWidth||h!==c.clientHeight){
    w=c.clientWidth;h=c.clientHeight
    if(!w||!h)return
    const d=Math.min(devicePixelRatio,lite?1:1.45,Math.sqrt((lite?620000:1850000)/(w*h)))
    c.width=w*d;c.height=h*d;g.setTransform(d,0,0,d,0,0)
   }
   g.clearRect(0,0,w,h)
   function spark(x,y,r,a,color){
    g.globalAlpha=a;g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()
    if(r>1.12){g.globalAlpha=a*.47;g.fillRect(x-3*r,y-.35,6*r,.7);g.fillRect(x-.35,y-4*r,.7,8*r)}
   }
   const amount=lite?40:w<600?76:points.length
   for(let n=0;n<amount;n++){
    const [i,j,k,p]=points[n]
    let x=i*w,y=j*h,r=.34+1.18*k,a=.52+.39*sin(time*(.6+k)+p*12)
    if(scene===0){x+=4*k*sin(time*.32+p*8);y+=k*time%h;y%=h}
    if(scene===1){x+=sin(time*.6+j*32)*11;y=((j+2-time*(.012+.02*k))%1+1)%1*h;r*=1.3;a*=.8}
    if(scene===2){x+=17*sin(time*.4+j*12);y+=25*cos(time*.35+p*11)}
    spark(x,y,r,a,scene===1||p<.3?'#ffe3a0':'#adf3ff')
   }
   if(scene===0){
    // Light travels along the palace's curved horizon.
    const height=w<=940?Math.max(510,Math.min(h*.8,800)):h
    const top=w<=940?-h*.03:0
    for(let n=0;n<2;n++){
     const a=PI*(1.16+((time*.024+n*.31)%.68))
     const rx=w*(.59+n*.064),ry=height*(.39+n*.088),y=top+1.08*height
     let x=w/2+rx*cos(a),sy=y+ry*sin(a)
     if(x<0||x>w)continue
     let shine=g.createLinearGradient(x-80,sy,x,sy)
     shine.addColorStop(0,'#fbd69500');shine.addColorStop(1,'#ffd480')
     g.globalAlpha=.78;g.strokeStyle=shine;g.lineWidth=1.15
     g.beginPath();g.ellipse(w/2,y,rx,ry,0,Math.max(PI,a-90/rx),a);g.stroke()
     spark(x,sy,1.9,.92,'#fff3c6')
    }
    let u=(time%10)/10
    if(u<.24){let x=w*(.91-1.13*u),y=h*(.045+.96*u);let l=g.createLinearGradient(x,y,x+102,y-55);l.addColorStop(0,'#f6f4ff');l.addColorStop(1,'#a5d7ff00');g.globalAlpha=Math.sin(PI*u/.24);g.strokeStyle=l;g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);g.lineTo(x+102,y-55);g.stroke();spark(x,y,1.3,g.globalAlpha,'white')}
   }else if(scene===3){
    // Orbital highlights travel in the same coordinate system as the atlas.
    const mobile=w<=940
    const H=mobile?Math.min(880,Math.max(530,h*.84)):h
    const R=H*.91*1.28
    for(let i=0;i<(lite?1:3);i++){
     const a=-PI/2+.33+.72*sin(time*.071+i*2.1),scale=[1.025,1.096,1.16][i]
     const x=R*scale*1.27*cos(a),y=R*scale*sin(a)
     spark(.51*w+x*cos(.32)+y*sin(.32),1.62*H+y*cos(.32)-x*sin(.32),1.9,.9,'#bdfaff')
    }
   }else if(scene===1){
    // Paired lantern blooms at successive depths along the vault.
    const mobile=w<=940
    const lit=mobile?[[.135,.39],[.216,.416],[.296,.432]]:[[.164,.465],[.236,.48],[.291,.506]]
    for(let n=0;n<(lite?1:lit.length);n++){
     let [x,y]=lit[n],pulse=.54+.34*sin(time*.94-n*1.42)
     for(const side of [x,1-x]){
      const cx=w*side,cy=h*y,r=Math.min(110,w*.095)/(1+n*.42)
      const glow=g.createRadialGradient(cx,cy,0,cx,cy,r)
      glow.addColorStop(0,'#ffffde');glow.addColorStop(.09,'#ffdc7abc');glow.addColorStop(.31,'#ff8e3c60');glow.addColorStop(1,'#ee7c4b00')
      g.globalAlpha=pulse;g.fillStyle=glow;g.fillRect(cx-r,cy-r,2*r,2*r)
     }
    }
   }else if(scene===2){
    let m=g.createLinearGradient(0,0,w,0)
    ;['#72ffff','#6eddd1','#afe8ff','#c5a2ff','#61e6ff'].forEach((x,i)=>m.addColorStop(i/4,x))
    const lines=lite?7:19
    for(let i=0;i<lines;i++){
     let f=i/(lines-1);g.beginPath()
     const step=lite?16:8
     for(let x=0;x<=w+step;x+=step){
      let k=x/w,y=h*(.42+.12*sin(5*k+time*.38+f)+.106*cos(9*k-time*.21+f)+.088*f)
      g.lineTo(x,y)
     }
     g.lineWidth=i===1?1.3:.66;g.strokeStyle=m;g.globalAlpha=i===1?.42:.14;g.stroke()
     if(i===1||i===lines-1){
      const k=(.5+.445*sin(time*.22+f*PI)),y=h*(.42+.12*sin(5*k+time*.38+f)+.106*cos(9*k-time*.21+f)+.088*f)
      spark(k*w,y,2.1,.88,'#cafff6')
     }
    }
   }
  }
  function play(){
   cancelAnimationFrame(frame);g.clearRect(0,0,w,h)
   layer.dataset.quality='still'
   if(document.hidden||q.matches)return
   setQuality(limited());frame=requestAnimationFrame(draw)
  }
  link?.addEventListener?.('change',play)
  document.addEventListener('visibilitychange',play);q.addEventListener('change',play);play()
  return()=>{cancelAnimationFrame(frame);link?.removeEventListener?.('change',play);g.clearRect(0,0,w,h);document.removeEventListener('visibilitychange',play);q.removeEventListener('change',play)}
 },[motion,scene,quality])
 // One gold for every sign that stands in a medallion (royal2029.css strokes it with url(#r29-metal)). The units are the 24×24 grid of the signs, so a straight line is painted too.
 return <div className="wings" aria-hidden="true"><svg width="0" height="0"><linearGradient id="r29-metal" gradientUnits="userSpaceOnUse" x1="4" y1="1" x2="9" y2="23">{[["hi",.12],["lit",.45],["metal",.78],["lit",1]].map(([role,at]) => <stop key={at} offset={at} style={{stopColor:`var(--s29-metal${role==="metal"?"":`-${role}`})`}}/>)}</linearGradient></svg>
  <div className="vista"/><div className="beam"/><canvas ref={ref}/><div className="shade5"/></div>
}

export function GateMark(){
 return <svg className="gateMark" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
  <path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>
 </svg>
}


// Each flourish starts outside the full square of the original lockup.
// Never scale one continuous line across the lettering.
export function HomeCrownLight(){
 return <>
  {['left','right'].map(side=>
   <svg key={side} aria-hidden="true" className={'goldWing '+side+'Wing'} viewBox="0 0 110 18" preserveAspectRatio="none" fill="none">
    <path d="M5 13 C24 13 27 5 55 5 L110 5 M25 13 Q40 8 58 8 H87" stroke="currentColor" strokeWidth=".85" vectorEffect="non-scaling-stroke"/>
    <path d="M8 9 Q33 1 52 1" stroke="currentColor" strokeWidth=".7" strokeDasharray="1 5" vectorEffect="non-scaling-stroke"/>
    <path d="M0 13 5 11 10 13 5 15Z M33 7.5 36 5.5 39 6 36 8Z" fill="currentColor"/>
   </svg>)}
  <span className="goldPass" style={{maskImage:'url(/brand/2029/canonical-lockup-384.webp)'}} aria-hidden="true"/>
  <span className="rubyLight" aria-hidden="true"/>
 </>
}

// V12 CrownTravel FLIP across native route mounts. Keep only numeric bounds
// between rooms, never a DOM node, a document or a second copy of the logo.
let departed
// A private review build may compare kits with ?art=<name>; the site always wears the first.
const artKit=()=>OWNER_REVIEW&&ROYAL_ART_KITS_2029.find(kit=>kit.name===new URLSearchParams(window.location.search).get('art'))||ROYAL_ART_KITS_2029[0]
export function useRoyalMotion({enabled,location,surface,narrow,navOpen,transientKind}){
 const seal=useRef(null)
 const place=useCrownPlacement(),mode=useExperienceMode(),preset=useThemePreset()
 const hall=enabled && OWNER_HALL && location.pathname==='/' && new URLSearchParams(location.search).get('royal-room')==='heichal'
 const path=hall?'/heichal':location.pathname
 const entry=!hall&&(surface==='home'||path==='/start')
 const side=place===2||(place===1&&!entry)?'right':'center'
 const room=entry?'home':path.includes('gematria')?'calculator':path.includes('heichal')?'heichal':surface
 // The entrance scene belongs to the Home page alone; the introduction page stands in the open space, like every other room.
 const scene=entry&&path!=='/start'?0:room==='heichal'?1:/community|study|books/.test(room)?2:3
 const {motion:reduce,layout:preferred,reading,contrast,opaque,pinned,quality}=useDisplayPreferences()
 const layout=reading?'read':preferred
 const active=enabled&&!reduce&&mode==='royal'&&room!=='community'
 const shrink=entry&&layout==='auto'
 const away=layout==='read'||layout==='focus'||(layout==='auto'&&/^(post|topic|book)$/.test(surface))
 useLayoutEffect(()=>{
  if(!enabled||!seal.current)return
  const el=seal.current,root=el.closest('.sod29-root'),bar=el.closest('header')
  // Fixed side rails and the browser scrollbar gutter do not share an origin.
  // Measure only at entry and resize. No scroll-frame layout reads.
  function position(){
    const bounds=bar.getBoundingClientRect()
    const axis=root.querySelector('.sod29-command-island')?.getBoundingClientRect()
    const center=axis?.width ? axis.left+axis.width/2 : document.documentElement.clientWidth/2
    bar.closest('.sod29-main')?.style.setProperty('--rs-x',(bounds.left+innerWidth/2-center)+'px')
  }
  position()
  const observer=new ResizeObserver(position)
  observer.observe(bar)
  window.addEventListener('resize',position)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let animation
  function finish(){
    delete root.dataset.travel
    delete bar.dataset.travel
    animation?.cancel()
    animation=null
  }
  function run(){
   const start=departed
   departed=null
   if(!active||place!==1||!start||start.path===path||start.side===side||
      start.viewport!==innerWidth||performance.now()-start.at>2400||document.hidden||
      reduced.matches||!el.animate)return
   const to=el.getBoundingClientRect(),old=start.rect
   const dx=old.left+old.width/2-to.left-to.width/2
   const dy=old.top+old.height/2-to.top-to.height/2
   if(!old.width||!to.width||Math.abs(dx)<1)return
   const base=getComputedStyle(el).transform
   const pose=(x,y,s)=>'translate3d('+x+'px,'+y+'px,0) '+(base==='none'?'':base)+' scale('+s+')'
   animation=el.animate([{transform:pose(dx,dy,old.width/to.width)},{transform:pose(0,0,1)}],
    {id:'royal-crown-transfer',duration:460,easing:'cubic-bezier(.37,0,.30,1)'})
   root.dataset.travel=side
   bar.dataset.travel=side
   animation.onfinish=finish
  }
  run()
  reduced.addEventListener('change',finish)
  window.addEventListener('resize',finish)
  document.addEventListener('visibilitychange',finish)
  return ()=>{
   if(active&&place===1&&!reduced.matches&&root.dataset.fold!=='away'&&el.isConnected){
    departed={rect:el.getBoundingClientRect(),path,side,viewport:innerWidth,at:performance.now()}
   }else departed=null
   finish()
   observer.disconnect()
   window.removeEventListener('resize',position)
   reduced.removeEventListener('change',finish)
   window.removeEventListener('resize',finish)
   document.removeEventListener('visibilitychange',finish)
  }
 },[enabled,path,side,place,active])
 useLayoutEffect(()=>{
  if(!enabled||!narrow||pinned||!seal.current||(!shrink&&!away))return
  const header=seal.current.closest('header'),root=header.closest('.sod29-root')
  let last=scrollY,frame=0
  function paint(){
   frame=0
   const y=Math.max(0,scrollY)
   if(y<12||navOpen||transientKind||header.contains(document.activeElement))root.dataset.fold='shown'
   else if(shrink)root.dataset.fold=y>65?'small':y<32?'shown':(root.dataset.fold||'shown')
   else if(away&&Math.abs(y-last)>28){root.dataset.fold=y>last&&y>90?'away':'shown';last=y}
  }
  const scroll=()=>{if(!frame)frame=requestAnimationFrame(paint)}
  paint()
  window.addEventListener('scroll',scroll,{passive:true})
  return ()=>{window.removeEventListener('scroll',scroll);cancelAnimationFrame(frame);delete root.dataset.fold}
 },[shrink,away,narrow,enabled,navOpen,transientKind,pinned])
 // Every picture, material and light of the room comes from the one art kit, before the first paint of the room.
 useLayoutEffect(()=>{if(enabled)dressRoyalFrame2029(document.querySelector('.sod29-root'),path==='/start'?'open':room,artKit())},[enabled,room,path])
 // The marker names a kind of surface only. No identifier, counter,
 // observer or analytics request is attached to it.
 const identity=roomFor(location) || room
 const metricScope=({home:"site",number:"number",world:"branch",heichal:"tool",calculator:"tool",els:"tool",community:"community"})[identity]
 return {hall,scene,entry,active,reduce,quality,backdrop:quality==='full'&&active&&!reading&&!contrast&&!opaque&&layout!=="focus"&&layout!=="research",seal,identity,attributes:enabled?{
  'data-rs-metric-scope':metricScope,
  'data-scene':'one','data-illumination':scene,'data-room':room,'data-placement':side,
  'data-royal-mode':mode,'data-gate':navOpen?'open':'rest','data-overlay':transientKind?'yes':'no',
  'data-light':preset,'data-entry':entry?'yes':'no'
 }:{}}
}

export function RazielSeal(){return <svg viewBox="0 0 72 72" width="60" height="60" aria-hidden="true"><g stroke="currentColor" fill="none" strokeWidth=".85"><circle cx="36" cy="36" r="27"/><circle cx="36" cy="36" r="32" strokeDasharray="1 4"/>{[0,45,90,135].map(x=><ellipse key={x} cx="36" cy="36" rx="12" ry="33" transform={'rotate('+x+' 36 36)'}/>)}</g><path fill="currentColor" d="M36 13Q38 34 59 36Q38 38 36 59Q34 38 13 36Q34 34 36 13"/></svg>}

import { Link, useLocation } from "react-router-dom";
import { OWNER_HALL, OWNER_REVIEW } from "../../lib/publicLaunch2029.js";
import {useRoyalShell2029} from "./royalShellPreview2029.js";
import NavigationIcon from "./NavigationIcon2029.jsx";
import { shownGematria } from "../../lib/research/shownGematria2029.js";
import { STRONG_HINT_CATEGORY_NAME } from "../../lib/postCategoryIdentity.js";

const hues={home:"#ffcd78",world:"#68decf",heichal:"#ddabff",posts:"#8cbfff",journey:"#ff997e",community:"#f9acd2",calculator:"#68d6ff",number:"#ffcf77",books:"#b4c9fe",study:"#ffb982",els:"#7de4ac"};
const branches={
  home:[["/","הבית החי"],["discover","שערי גילוי"],["/reality","זרם המציאות"]],
  world:[["/category/"+encodeURIComponent(STRONG_HINT_CATEGORY_NAME),STRONG_HINT_CATEGORY_NAME],["/#hl29-now","העת הזאת"],["/post?series=reality-map","מפת המציאות"],[null,"עץ החיים","בהקמה"],["/languages","שפות"],["/findings","ממצאים שפורסמו"]],
  posts:[["/reality","זרם המציאות"],["/post#posts-series-title","סדרות"],["/verified","פוסטים מאומתים"],["/timeline","ציר הזמן"]],
  heichal:[],
  community:[["/community/chat","צ׳אט הקהילה"],[null,"קהילת הרמז","סגור"],[null,"צפני הקהילה","סגור"],["/community/researchers","הכתבים"]],
  els:[["/code","הצופן התנ״כי"],["/codes","ספריית הצפנים"]]
};
const gateMarks={
  world:["discovery","now","map","graph","letters","research"],
  posts:["signal","layers","check","journal"],
  community:["conversation","community","cipher","edit"],
  heichal:["calculator"],els:["scan","books"]
};
function roomFor(route){
  if(OWNER_HALL && route.pathname==="/" && new URLSearchParams(route.search).get("royal-room")==="heichal")return "heichal";
  if(route.search.includes("series=reality-map") || route.hash==="#hl29-now")return "world";
  const part=route.pathname.split("/")[1];
  if (part==="heichal" || part==="היכל" || part===encodeURIComponent("היכל"))return "heichal";
  return ({"":"home",world:"world",languages:"world",findings:"world",category:"world",code:"els",els:"els",codes:"els",
    post:"posts",verified:"posts",reality:"posts",timeline:"posts",community:"community",gematria:"calculator",number:"number",books:"books","beit-midrash":"study"})[part];
}

function currentLeaf(route,href){
  const [path,hash]=href.split("#");
  if(hash)return route.pathname+route.search===path && route.hash==="#"+hash;
  if(href==="/")return (route.pathname==="/" || route.pathname==="/2029") && !route.search && !route.hash;
  if(href==="/code" && route.pathname==="/els")return true;
  return href.includes("?") ? route.pathname+route.search===href :
    route.pathname===path || (href==="/codes" && route.pathname.startsWith("/codes/"));
}
const WingTree20=React.lazy(()=>import("../heichal/royal20/Tree.jsx"));
function Tree({item,label,preserveReturnFor,onNavigate,expanded,treeControl,children}){
  const route=useLocation();
  const id=React.useId();
  const {branch,choose,rooms}=treeControl;
  const active=roomFor(route);
  const sym=item.symbol;
  const links=expanded && !item.locked && branches[sym];
  const manual=branch?.key===route.key;
  const show=links && (manual ? branch.room : active)===sym;
  const discovery=show && manual && branch.discovery;
  const gates=rooms.filter(x=>x.to && !x.locked && ["calculator","world","heichal","els"].includes(x.symbol));
  const depart=href=>event=>{
    if(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    preserveReturnFor(href);onNavigate?.();
  };
  return <div className="rs-node" data-room={sym} data-current={active===sym||undefined} style={{"--gem":hues[sym]}}>
    {children}
    {links && <button className="rs-branch" type="button" aria-label={"שערי " + label} aria-expanded={!!show}
      aria-controls={show?id:undefined} onClick={()=>choose({key:route.key,room:show?null:sym})}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 4 6 9l5 5" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg>
    </button>}
    {show && <div className="rs-children" id={id}>
      {sym==="heichal" ? <React.Suspense fallback={<span>פותח שערים…</span>}>
        <WingTree20 route={route} labFrom={treeControl.labFrom || route.state?.labFrom} depart={depart}/>
      </React.Suspense> : <>
      {sym!=="home" && <button className="rs-gallery" type="button" aria-expanded={!!discovery}
        onClick={()=>choose({key:route.key,room:sym,discovery:!discovery})}>
        <NavigationIcon name="discovery"/>{discovery?"חזרה לענפים":"שערי גילוי"} · {label}
      </button>}
      {discovery && sym!=="home" ? <div className="rs-paths">
        {links.map(([href,text,status],i)=>{
          const caption=<><NavigationIcon name={gateMarks[sym][i]}/><span>{text}{status && " · "+status}</span></>;
          return href ? <Link key={text} to={href} aria-current={currentLeaf(route,href)?"page":undefined} onClick={depart(href)}
            state={sym==="heichal" && treeControl.labFrom ? {labFrom:treeControl.labFrom,sodResearchIntent:"continue"} : undefined}>{caption}</Link>
            : <span key={text} aria-disabled="true">{caption}</span>;
        })}
      </div> : links.map(([href,text,status])=>href==="discover" ?
        <React.Fragment key={text}>
          <button type="button" aria-expanded={!!discovery} onClick={()=>choose({key:route.key,room:sym,discovery:!discovery})}>{text}
            <svg viewBox="0 0 20 20" width="21" height="21" stroke="currentColor" fill="none" aria-hidden="true"><path d="M10 1Q11 9 19 10Q11 11 10 19Q9 11 1 10Q9 9 10 1Z"/></svg>
          </button>
          {discovery && <div className="rs-paths">{gates.map(g=><Link key={g.symbol} to={g.to} onClick={depart(g.to)} style={{"--gem":hues[g.symbol]}}>
            <NavigationIcon name={g.symbol}/><span>{g.label}{g.building?" · בבנייה":""}</span></Link>)}</div>}
        </React.Fragment> :
        href ? <Link to={href} key={text}
          state={sym==="heichal" && treeControl.labFrom ? {labFrom:treeControl.labFrom,sodResearchIntent:"continue"} : undefined}
          aria-current={currentLeaf(route,href)?"page":undefined} onClick={depart(href)}>{text}</Link> :
          <span aria-disabled="true" key={text}>{text} · {status}</span>)}
      </>}
    </div>}
  </div>;
}
function PanelTitle({symbol,kicker,title}){
  return <div className="sod29-frame-panel-title">
    <span className="sod29-frame-panel-icon r29-medal" aria-hidden="true">
      <NavigationIcon name={symbol} size={23}/>
    </span>
    <div>
      {kicker && kicker!==title && <small dir="auto">{kicker}</small>}
      <strong dir="auto">{title}</strong>
    </div>
  </div>;
}
function Resize({size,resize}){
  const next=(size+1)%3;
  const label="גובה החלונית · "+["קטן","בינוני","מלא"][size]+" · מעבר לגובה "+["קטן","בינוני","מלא"][next];
  return <button type="button" className="rs-resize" onClick={()=>resize(next)} title={label} aria-label={label}>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 12h16M7 7l5-4 5 4M7 17l5 4 5-4"/></svg>
  </button>;
}
function FocusLine({surface,location,context,pageContext,returnExact,returns,hall}){
  const lab=hall && new URLSearchParams(location.search).get("lab")==="gematria";
  const world=location.pathname==="/world" && new URLSearchParams(location.search).get("focus")==="context";
  if(!lab && !world && surface!=="number")return null;
  const from=lab ? context?.returnTo?.lens==="number" && context.returnTo : pageContext;
  const s=from?.selection,d=from?.dimensions;
  if(!s?.expression || (!lab && !d?.expressionFocusExplicit))return null;
  const root=from.subject?.id;
  const changed=lab && context?.selection?.sourceRef==="heichal-v14" &&
    context.selection.resultValue!==(d?.cutValue ?? s.resultValue);
  const direct = returns?.source;
  const backToNumber=lab || (world && returns?.previous?.lens==="number");
  return <nav className="rs-focus" aria-label="מיקוד המחקר">
    <div><strong>{changed && "בכניסה · "}{root && <>עוגן <bdi>{root}</bdi> · </>}<bdi>{s.expression}</bdi></strong>
      <span>{s.method==="קדמי"?"משולש · קדמי":s.method} <bdi>{s.resultValue}</bdi>
        {d?.cutLabel && <> · {d.cutLabel} <bdi>{d.cutValue}</bdi></>}</span></div>
    {returns?.previous && <button type="button" data-lab-return={lab||undefined} onClick={()=>returnExact()}
      aria-label={"חזרה לתחנה הקודמת · "+returns.previous.label}>חזרה{backToNumber && root?" לדף "+root:""} <NavigationIcon name="back"/></button>}
    {direct?.subject?.type==="number" && direct.selection?.expression && <button type="button"
      onClick={()=>returnExact("source")}>חזרה ל{direct.selection.expression} <bdi>{direct.subject.id}</bdi></button>}
  </nav>;
}
function closeSheet(done){
    const sheet = document.querySelector('.royal-shell[data-royal-mode="royal"] .sod29-mobile-drawer');
    if(sheet?.animate && !document.documentElement.hasAttribute("data-s29-motion") && !matchMedia("(prefers-reduced-motion: reduce)").matches){
      if(sheet.getAnimations().some(a=>a.id==="gate-out"))return true;
      const a=sheet.animate([{opacity:1,transform:"translateX(0)"},{opacity:0,transform:"translateX(18px)"}],
        {id:"gate-out",duration:165,easing:"ease-in",fill:"forwards"});
      a.onfinish=()=>{if(sheet.isConnected){done()}};
      return true;
    }

  return false
}
function Compass(){return <svg aria-hidden="true" viewBox="-50 -50 100 100" className="rose" fill="none" stroke="currentColor"><circle r="41"/><circle r="37" strokeDasharray="1 4.81"/>{[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+')'} d="M0 -46L2 -40L0 -33L-2 -40Z" fill="currentColor"/>)}<g transform="rotate(32)"><path d="M0 -30L8 0 0 30 -8 0Z"/><path fill="currentColor" d="M0 -30V0H-8ZM0 30V0H8Z"/></g><circle r="3"/></svg>}
const CalculatorExperience = React.lazy(() =>
  import("../../pages/CalculatorPro2029Page.jsx").then(module => ({default:module.ProExperience})));

// ZURIEL 22.12.2026: every gematria on the site opens this one calculator. A clicked expression arrives with its method;
// a bare number opens on its leading exact expression (the same order the Number window uses), else on the Number window.
const numberOf = target => Number.isSafeInteger(target?.resultValue) ? target.resultValue : /^\d+$/.test(target?.id || "") ? Number(target.id) : null;
function QuickCalculator({ payload, target, open }) {
  const onNumber = () => open("number", target, { window: true });
  const seed = payload.quick ? payload.seed || "" : target?.expression || (target?.type === "phrase" ? target.label : "") || "";
  const number = payload.quick || seed ? null : numberOf(target);
  const [lead, setLead] = useState(null);
  const fallback = useRef(onNumber);
  fallback.current = onNumber;
  useEffect(() => {
    if (!number) return undefined;
    const controller = new AbortController(), { signal } = controller;
    import("../../lib/research/leadingNumberExpression2029.js")
      .then(reader => reader.leadingNumberExpression(number, signal), () => "")
      .then(text => { if (signal.aborted) return; if (text) setLead({ number, text }); else fallback.current(); });
    return () => controller.abort();
  }, [number]);
  const text = number ? lead?.number === number ? lead.text : null : seed;
  const method = payload.quick ? payload.method : number ? "רגיל" : target?.method || "";
  return <>
        {text == null ? <div role="status">פותח מחשבון…</div> : <React.Suspense fallback={<div role="status">פותח מחשבון…</div>}>
          <CalculatorExperience key={text + "|" + method} quick initialPoint={payload.point} initialExpression={text} initialMethod={method} />
        </React.Suspense>}
        <button type="button" className="r29-btn is-quiet" onClick={onNumber}>חלונית המספר{number ? " " + number : ""}</button>
  </>;
}
const extras = {QuickCalculator,Compass,RoyalShellBar2029,Wings,HomeCrownLight,GateMark,RazielSeal,Tree,FocusLine,Resize,PanelTitle};
export default function RoyalSkin({children,closeGate,openNumber,...props}){
 const opener=useRef(openNumber)
 opener.current=openNumber
 useEffect(()=>{
  const take=event=>{
   if(event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
   const subject=shownGematria(event.target.closest?.('a[href*="/number/"]'),location.pathname)
   if(!subject||!opener.current)return
   event.preventDefault();event.stopPropagation();opener.current(subject)
  }
  document.addEventListener('click',take,true)
  return ()=>document.removeEventListener('click',take,true)
 },[])
 const enabled=useRoyalShell2029()
 const motion=useRoyalMotion({...props,enabled})
 useLayoutEffect(()=>{
  closeGate.current=closeSheet
  return ()=>{closeGate.current=null}
 },[closeGate])
 return children(motion,extras)
}
