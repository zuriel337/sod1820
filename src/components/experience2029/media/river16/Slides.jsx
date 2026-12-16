import React, { useRef } from "react";
import "./Slides.css";

function Construction({step,hold,entry,en}){
 const canvas=useRef(null);
 React.useEffect(()=>{
 const c=canvas.current.getContext("2d"); if(!c)return;
 const cl=x=>Math.max(0,Math.min(1,x)),tau=Math.PI*2,T=5.5;
 function line(x,y,a,b,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function draw(t){
const k=Math.floor(t/T)%5,p=t%T,alpha=cl(p*3+.16)*cl((T-p)*3),entry=(1-cl(p/.7))**3;
c.setTransform(3,0,0,3,0,0);c.clearRect(0,0,390,94);
for(let i=0;i<55;i++){let q=(t*.13+i*.618)%1;dot(396-q*130,46+Math.sin(i*2.1+q*4)*42,.55+(i%4)*.13,'rgba(255,211,131,'+(.5*Math.sin(q*Math.PI))+')')}
if(k===1)return;
c.save();c.translate(339+entry*35,46);c.globalAlpha=alpha;
let gold='#ffd57b',g=c.createRadialGradient(-8,-8,0,0,0,41);g.addColorStop(0,'#173b6f');g.addColorStop(.85,'#081730');g.addColorStop(1,'#020713');dot(0,0,40,g);
for(let i=0;i<56;i++){let a=tau*i/56+t*.12;line(37*Math.cos(a),37*Math.sin(a),40*Math.cos(a),40*Math.sin(a),i%7?'#927443':gold,.85)}
for(let r of [36,41]){c.strokeStyle=r===41?gold:'#986e30';c.lineWidth=.7;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
if(k===3){
const pts=Array.from({length:14},(_,i)=>[Math.cos(i*tau/14+t*.24)*29,Math.sin(i*tau/14+t*.24)*29]);
for(const [i,v] of pts.entries()){line(...v,...pts[(i+4)%14],'#559cce99',.65);dot(...v,1.5+.6*Math.sin(t*4+i),gold)}
dot(0,0,18,'#0c2042');c.font='bold 22px Georgia';c.fillStyle=gold;c.textAlign='center';c.textBaseline='middle';c.fillText('AI',0,1)
}else{
const abc='אבגדהוזחטיכלמנסעפצקרשת',word=['צופן','בונה','תורה','אורה','שלום'][k];
for(let j=0;j<16;j++){
let row=j>>2,col=j%4,x=19.5-col*13,y=row*13-19.5,f=cl((p-.026*j)/.65),on=col===row&&p>1+row*.48;
c.globalAlpha=alpha*cl(2*f+.12);x+=42*(1-f)**2;y+=Math.sin(j)*24*(1-f)**2;
if(on){c.shadowBlur=18;c.shadowColor='#ffb431';dot(x,y,6.8,'#ffdc84');c.shadowBlur=0}
c.font='bold 11px rubik';c.textBaseline='middle';c.textAlign='center';c.fillStyle=on?'#0c1c35':col===row?'#fff1bf':'#8fb2d7';c.fillText(col===row?word[row]:abc[(j*7+k)%abc.length],x,y+.4)
}
const v=cl((p-1)/1.44);if(v>0&&v<1){c.shadowColor=gold;c.shadowBlur=12;dot(19.5-v*39,v*39-19.5,2.5,'white')}
}
c.restore()}

 const timer=canvas.current.closest("#r16-ticker").querySelector("#r16-timer");
 let frame;
 function paint(){
 const progress=timer.getAnimations()[0]?.effect?.getComputedTiming()?.progress;
 draw(step*T+(progress==null?3.6:Math.max(.22,Math.min(5.2,progress*T))));
 if(!hold)frame=requestAnimationFrame(paint);
 }
 paint();return ()=>cancelAnimationFrame(frame);
 },[step,hold]);
 return <div id="r16-build" className="slide"><canvas ref={canvas} width="1170" height="282" aria-hidden="true"/>
 {step===1&&(<svg id="r16-works" aria-hidden="true" className="crane" viewBox="0 0 100 105" fill="none" stroke="#ffdc86" strokeWidth="1.6" strokeLinejoin="round"><path id="r16-tower" d="M68 89V21L78 6V89H68L78 79L68 68L78 58L68 47L78 36L68 26M7 21H94V27H7ZM7 21L78 6L94 21M12 27L20 21L28 27L36 21L44 27L52 21L60 27L68 21M84 27V38H94V27M63 88H86"/><path d="M5 90H94M15 97H90" opacity=".45"/><g id="r16-hoist"><path d="M30 -21V39L24 45H36L30 39"/><rect x="21" y="45" width="18" height="17" rx="2" fill="#cb8f34"/><text x="30" y="58" fill="#151e32" stroke="none" textAnchor="middle" fontWeight="bold">צ</text></g><path fill="#0d2748" stroke="none" d="M20 0H35V14L20 17Z"/><g fill="#ffe3a0" stroke="none" font-size="13" textAnchor="middle"><text x="30" y="85">א ב ג</text><text x="30" y="72">ת ו ר</text></g></svg>)}
 <div id="r16-copy"><small>{en?'Team update':'הודעת מערכת'} · {entry[0]}</small><b id="r16-txt">{entry[1].split(/(<br>|<em>.*?<\/em>)/g).map((t,i)=>t==='<br>'?<br key={i}/>:t.startsWith('<em>')?<em key={i}>{t.slice(4,-5)}</em>:t)}</b></div></div>
}
function ResearchSlide({mode,step,entry}){
 return <a className="slide reveal" id={mode===2?'r16-yaniv':'r16-timecard'} data-step={step} href={entry[4]} target="_blank" rel="noopener noreferrer">
 {mode===2?(<div className="els" aria-hidden="true"><i className="" style={{"--k":0}}>כ</i><i className="axis" style={{"--k":0}}>א</i><i className="" style={{"--k":0}}>ו</i><i className="" style={{"--k":0}}>א</i><i className="" style={{"--k":0}}>ל</i><i className="" style={{"--k":0}}>ה</i><i className="" style={{"--k":0}}>ש</i><i className="" style={{"--k":0}}>פ</i><i className="" style={{"--k":0}}>ט</i><i className="" style={{"--k":0}}>ו</i><i className="" style={{"--k":0}}>מ</i><i className="" style={{"--k":0}}>ת</i><i className="" style={{"--k":0}}>ה</i><i className="" style={{"--k":0}}>א</i><i className="" style={{"--k":0}}>י</i><i className="" style={{"--k":1}}>מ</i><i className="axis" style={{"--k":1}}>ז</i><i className="" style={{"--k":1}}>ה</i><i className="" style={{"--k":1}}>כ</i><i className="" style={{"--k":1}}>י</i><i className="" style={{"--k":1}}>ש</i><i className="" style={{"--k":1}}>ח</i><i className="" style={{"--k":1}}>ת</i><i className="" style={{"--k":1}}>ע</i><i className="" style={{"--k":1}}>מ</i><i className="" style={{"--k":1}}>כ</i><i className="" style={{"--k":1}}>א</i><i className="" style={{"--k":1}}>ש</i><i className="" style={{"--k":1}}>ר</i><i className="" style={{"--k":1}}>ה</i><i className="" style={{"--k":2}}>פ</i><i className="axis" style={{"--k":2}}>נ</i><i className="" style={{"--k":2}}>י</i><i className="" style={{"--k":2}}>ה</i><i className="" style={{"--k":2}}>ע</i><i className="" style={{"--k":2}}>מ</i><i className="" style={{"--k":2}}>י</i><i className="" style={{"--k":2}}>מ</i><i className="" style={{"--k":2}}>ת</i><i className="" style={{"--k":2}}>ח</i><i className="" style={{"--k":2}}>ת</i><i className="" style={{"--k":2}}>כ</i><i className="" style={{"--k":2}}>ל</i><i className="" style={{"--k":2}}>ה</i><i className="" style={{"--k":2}}>ש</i><i className="" style={{"--k":3}}>ב</i><i className="axis" style={{"--k":3}}>ק</i><i className="" style={{"--k":3}}>ר</i><i className="" style={{"--k":3}}>ש</i><i className="" style={{"--k":3}}>ש</i><i className="" style={{"--k":3}}>ה</i><i className="" style={{"--k":3}}>ו</i><i className="" style={{"--k":3}}>ש</i><i className="" style={{"--k":3}}>ל</i><i className="" style={{"--k":3}}>ש</i><i className="" style={{"--k":3}}>י</i><i className="" style={{"--k":3}}>מ</i><i className="" style={{"--k":3}}>א</i><i className="" style={{"--k":3}}>ל</i><i className="" style={{"--k":3}}>פ</i><i className="" style={{"--k":4}}>ו</i><i className="axis" style={{"--k":4}}>ו</i><i className="" style={{"--k":4}}>י</i><i className="" style={{"--k":4}}>ש</i><i className="" style={{"--k":4}}>א</i><i className="" style={{"--k":4}}>ב</i><i className="" style={{"--k":4}}>ל</i><i className="" style={{"--k":4}}>ע</i><i className="" style={{"--k":4}}>מ</i><i className="" style={{"--k":4}}>א</i><i className="" style={{"--k":4}}>ת</i><i className="" style={{"--k":4}}>ע</i><i className="" style={{"--k":4}}>י</i><i className="" style={{"--k":4}}>נ</i><i className="" style={{"--k":4}}>י</i><i className="" style={{"--k":5}}>ו</i><i className="axis" style={{"--k":5}}>ט</i><i className="" style={{"--k":5}}>פ</i><i className="" style={{"--k":5}}>מ</i><i className="" style={{"--k":5}}>ו</i><i className="" style={{"--k":5}}>י</i><i className="" style={{"--k":5}}>א</i><i className="" style={{"--k":5}}>מ</i><i className="" style={{"--k":5}}>ר</i><i className="" style={{"--k":5}}>מ</i><i className="" style={{"--k":5}}>ש</i><i className="" style={{"--k":5}}>ה</i><i className="" style={{"--k":5}}>ב</i><i className="" style={{"--k":5}}>ז</i><i className="" style={{"--k":5}}>א</i><i className="" style={{"--k":6.0}}>נ</i><i className="run" style={{"--k":6.35}}>ה</i><i className="run" style={{"--k":6.7}}>ע</i><i className="run" style={{"--k":7.05}}>ר</i><i className="run" style={{"--k":7.4}}>ב</i><i className="run" style={{"--k":7.75}}>י</i><i className="run" style={{"--k":8.1}}>מ</i><i className="run" style={{"--k":8.45}}>י</i><i className="run" style={{"--k":8.8}}>ע</i><i className="run" style={{"--k":9.15}}>ש</i><i className="run" style={{"--k":9.5}}>ו</i><i className="run" style={{"--k":9.85}}>א</i><i className="run" style={{"--k":10.2}}>ת</i><i className="run" style={{"--k":10.55}}>ו</i><i className="" style={{"--k":10.899999999999999}}>ע</i></div>):<><div className="sky"><svg viewBox="0 0 140 145" preserveAspectRatio="none" fill="none" aria-hidden="true"><g stroke="#e9faff"><path d="M88 0L71 24L75 31L48 62L66 57L30 109L46 101L17 143" strokeWidth="2.2"/><path d="M72 24L93 35L96 48L119 66L130 84M53 63L32 71L22 85L4 91M46 101L67 110L78 133M96 48L110 45L120 53"/></g></svg></div>{step===2?(<div className="tri" aria-hidden="true"><div><i style={{"--k":1}}>ת</i><i style={{"--k":2}}>תפ</i><i style={{"--k":3}}>תפר</i><i style={{"--k":4}}>תפרצ</i><i style={{"--k":5}}>תפרצי</i></div><div><i style={{"--k":1}}>ב</i><i style={{"--k":2}}>בת</i><i style={{"--k":3}}>בתש</i><i style={{"--k":4}}>בתשפ</i><i style={{"--k":5}}>בתשפז</i></div></div>):<b className="stamp" aria-hidden="true">{["נ״ד","2026","","תשפ״ז","✦"][step]}</b>}</>}
 <div className="copy"><small>{entry[0]}</small><strong>{entry[1]}</strong><span dir="auto">{entry[2]}</span></div>
 </a>
}

export default function EditorialSlides({ mode, step, entry, hold, en }) {
  return mode === 1 ? <Construction step={step} entry={entry} hold={hold} en={en} /> : <ResearchSlide key={step} step={step} mode={mode} entry={entry} />;
}
