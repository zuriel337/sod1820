// Royal Fusion 337 · design/fusion.js + accept358.html. Numeric inputs only.
// No fixtures, page globals, event bus or calculator from the design lab.
import React from "react";
function seeded(s){let a=s>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const dial846=function(){
 const repeat=(count,unit)=>Array.from({length:count},(_,i)=>'<use href="#'+unit+'" transform="rotate('+i*360/count+')"/>').join('')
 return `<svg class="sky846" viewBox="-320 -183 640 366" aria-hidden="true" fill="none">
 <defs>
 <linearGradient id="alloy846" x2=".36" y2="1"><stop stop-color="#96632e"/><stop offset=".19" stop-color="#ffefb2"/><stop offset=".37" stop-color="#b68147"/><stop offset=".53" stop-color="#fff3c5"/><stop offset=".69" stop-color="#936432"/><stop offset=".85" stop-color="#ffe09d"/><stop offset="1" stop-color="#c8944c"/></linearGradient>
 <radialGradient id="soul846" cx="45%" cy="41%" r="59%"><stop stop-color="#103978"/><stop offset=".48" stop-color="#102e5f"/><stop offset=".82" stop-color="#081735"/><stop offset=".953" stop-color="#183e7a"/><stop offset="1" stop-color="#020b23"/></radialGradient>
 <radialGradient id="flare846"><stop stop-color="#c1f8ff"/><stop offset=".09" stop-color="#47eaff"/><stop offset=".4" stop-color="#1376ff" stop-opacity=".43"/><stop offset="1" stop-color="#0066ff" stop-opacity="0"/></radialGradient>
 <g id="petal846"><path d="M0 -49Q-85 -114 0 -155Q85 -114 0 -49Z" stroke="#8cdfff" stroke-width=".7" opacity=".5"/><path d="M0 -73Q-65 -114 0 -155Q65 -114 0 -73M-10 -142L0 -118L10 -142" stroke="#e3ba6c" opacity=".65" stroke-width=".9"/><path d="M0 -168L4 -151L0 -143L-4 -151Z" fill="url(#alloy846)"/><circle cy="-151" r="2.5" fill="#286ad5"/></g>
 <g id="star846"><circle r="24" fill="url(#flare846)"/><path fill="#ffebac" d="M0 -11L1.8 -2L9 0L1.8 2L0 11L-1.8 2L-9 0L-1.8 -2Z"/></g>
 <g id="gem846"><path d="M0 -23L15 0L0 23L-15 0Z" stroke="url(#alloy846)" stroke-width="3" fill="#052655"/><path d="M0 -19L12 0L0 19L-12 0Z" fill="#1958f0"/><path d="M0 -19L4 1L-12 0Z" fill="#8cdfff"/><path d="M0 -19L4 1L12 0Z" fill="#287eff"/><path d="M0 19L4 1L-12 0Z" fill="#0d358d"/><path d="M-12 0L4 1L12 0" stroke="white" opacity=".8"/></g>
 <g id="wing846"><path d="M0 -123C94 -136 166 -1 281 -80Q237 -17 137 -28M0 -108C91 -146 193 7 300 -71Q247 -7 134 -24M86 -130Q209 -26 270 -118Q226 -27 117 -72M147 -86Q211 -41 247 -109Q216 -62 147 -86" stroke="url(#alloy846)" opacity=".83" stroke-width="1.5"/>
 <path d="M145 -102Q217 -31 289 -120Q236 -43 145 -102M28 -126Q129 -165 259 -33" stroke="#58dfff"/>
 <g transform="translate(244 -61) rotate(58) scale(.73)"><use href="#gem846"/></g><use href="#star846" x="217" y="-84"/><use href="#star846" x="162" y="-99"/></g>
 </defs>
 <g class="sapphire846">
 <g opacity=".8"><use href="#wing846"/><use href="#wing846" transform="scale(-1 1)"/><use href="#wing846" transform="scale(-1 -1)"/><use href="#wing846" transform="scale(1 -1)"/></g>
 <circle r="165" fill="url(#soul846)" stroke="url(#alloy846)" stroke-width="3"/>
 <circle r="158" stroke="#edcb89" stroke-width="6" stroke-dasharray="1 3.14"/><circle r="151" stroke="url(#alloy846)" stroke-width="2"/>
 <g class="slow846">${repeat(20,'petal846')}</g>
 <circle r="122" stroke="#b5844f" stroke-width="2"/><circle r="117" stroke="#bbeaff" stroke-dasharray="1 7" stroke-width="3"/>
 <g stroke="url(#alloy846)" stroke-width="1.4"><ellipse rx="296" ry="58" transform="rotate(-13)"/><ellipse rx="296" ry="58" transform="rotate(13)"/></g>
 <ellipse rx="301" ry="77" stroke="#7cdaff" stroke-width=".8" stroke-dasharray="2 5"/>
 <use href="#star846" x="279" y="-21"/><use href="#star846" x="-279" y="21"/>
 <use href="#gem846" y="-154"/><use href="#gem846" y="154"/><use href="#star846" x="0" y="-121"/>
 <path d="M0 22Q69 105 198 92Q79 122 0 22M0 22Q-69 105 -198 92Q-79 122 0 22" fill="url(#flare846)"/>
 <circle r="164" stroke="transparent" stroke-width="32" data-rim846="1"/>
 </g>
 <g class="obs846" stroke="currentColor">
 <g opacity=".46" stroke-width="1"><path d="M-310 -114H310M-310 114H310M-246 -158V158M246 -158V158M0 -158V158" stroke-dasharray="4 6"/><circle r="147"/><circle r="136" stroke-dasharray="2 7" stroke-width="4"/><path d="M-307 0H307M0 -168V168"/></g>
 <g stroke-width="3"><path d="M-246 -84V-114H-212M246 -84V-114H212M246 84V114H212M-246 84V114H-212"/></g><circle cy="-147" r="7" fill="currentColor"/><circle cx="246" cy="114" r="5" fill="currentColor"/>
 <circle r="148" stroke="transparent" stroke-width="32" data-rim846="2"/>
 </g></svg>`
}
const fusionSky=N=>{
 if(!N.distinct)return ''
 const r=seeded(337+N.v),dots=Array.from({length:155},(_,i)=>{
   const x=r()*900-450,y=r()*354-177,size=.45+r()*1.5
   return i%17?'<circle cx="'+x+'" cy="'+y+'" r="'+size+'" opacity="'+(.16+r()*.64)+'"/>':'<path transform="translate('+x+' '+y+')" d="M-5 0Q0 0 0 -9Q0 0 5 0Q0 0 0 9Q0 0 -5 0"/>'
 }).join('')
 const ticks=Array.from({length:120},(_,i)=>'<path transform="rotate('+i*3+')" d="M0 -157v'+(i%10===0?12:i%5===0?7:3)+'"/>').join('')
 return '<svg class="fxSky" viewBox="-465 -186 930 372" aria-hidden="true"><g fill="currentColor">'+dots+'</g><g fill="none" stroke="currentColor"><circle r="161" opacity=".52"/><circle r="142" opacity=".36"/><circle r="166" stroke-dasharray="1 6"/><g opacity=".7">'+ticks+'</g><ellipse rx="365" ry="88" transform="rotate(-13)" opacity=".53"/><ellipse rx="360" ry="94" transform="rotate(13)" opacity=".28"/><path opacity=".65" d="M-431 112 Q-226 155 -104 110 T190 111 T430 116 M-415 118 Q-213 135 -105 115 T183 115 T410 121"/></g><g fill="currentColor"><path d="M0 -185Q2 -162 16 -161Q2 -160 0 -137Q-2 -160 -16 -161Q-2 -162 0 -185"/><path d="M0 150L7 161L0 172L-7 161Z"/></g></svg>'
}
export default React.memo(function FusionDial({number}){
  const value = Number(number)
  if (!Number.isSafeInteger(value)) return null
  const sky = value === 358 ? dial846() : fusionSky({v:value, distinct:true})
  return <span className="fusion-sky" aria-hidden="true" dangerouslySetInnerHTML={{__html:sky}} />
})
