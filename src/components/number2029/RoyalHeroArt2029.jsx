import React from "react";

// ZURIEL 337 (18.12.2026) — the central front of the number page, carried from the approved original (the accepted 358 page, `.hero.art`):
// its sapphire-sky SVG art and its interactive numeral (a canvas relief built from the phrases equal to the number) are moved as they are.
// Only the lab's own globals are replaced (colours from the frame, reduced motion, theme, the phrase list and the actions of THIS product).
// The art is decoration (aria-hidden). The numeral's real control (open the root result) and every phrase action stay product code in NumberCore2029.
// Preview-stage work: the art's literal colours are the source's; they move to the palette owner's roles at the visual acceptance.

const SKY = (
  <svg className="rf-sky" viewBox="-320 -183 640 366" aria-hidden="true" focusable="false" fill="none">
   <defs>
   <linearGradient id="alloy846" x2=".36" y2="1"><stop stopColor="#96632e"></stop><stop offset=".19" stopColor="#ffefb2"></stop><stop offset=".37" stopColor="#b68147"></stop><stop offset=".53" stopColor="#fff3c5"></stop><stop offset=".69" stopColor="#936432"></stop><stop offset=".85" stopColor="#ffe09d"></stop><stop offset="1" stopColor="#c8944c"></stop></linearGradient>
   <radialGradient id="soul846" cx="45%" cy="41%" r="59%"><stop stopColor="#103978"></stop><stop offset=".48" stopColor="#102e5f"></stop><stop offset=".82" stopColor="#081735"></stop><stop offset=".953" stopColor="#183e7a"></stop><stop offset="1" stopColor="#020b23"></stop></radialGradient>
   <radialGradient id="flare846"><stop stopColor="#c1f8ff"></stop><stop offset=".09" stopColor="#47eaff"></stop><stop offset=".4" stopColor="#1376ff" stopOpacity=".43"></stop><stop offset="1" stopColor="#0066ff" stopOpacity="0"></stop></radialGradient>
   <g id="petal846"><path d="M0 -49Q-85 -114 0 -155Q85 -114 0 -49Z" stroke="#8cdfff" strokeWidth=".7" opacity=".5"></path><path d="M0 -73Q-65 -114 0 -155Q65 -114 0 -73M-10 -142L0 -118L10 -142" stroke="#e3ba6c" opacity=".65" strokeWidth=".9"></path><path d="M0 -168L4 -151L0 -143L-4 -151Z" fill="url(#alloy846)"></path><circle cy="-151" r="2.5" fill="#286ad5"></circle></g>
   <g id="star846"><circle r="24" fill="url(#flare846)"></circle><path fill="#ffebac" d="M0 -11L1.8 -2L9 0L1.8 2L0 11L-1.8 2L-9 0L-1.8 -2Z"></path></g>
   <g id="gem846"><path d="M0 -23L15 0L0 23L-15 0Z" stroke="url(#alloy846)" strokeWidth="3" fill="#052655"></path><path d="M0 -19L12 0L0 19L-12 0Z" fill="#1958f0"></path><path d="M0 -19L4 1L-12 0Z" fill="#8cdfff"></path><path d="M0 -19L4 1L12 0Z" fill="#287eff"></path><path d="M0 19L4 1L-12 0Z" fill="#0d358d"></path><path d="M-12 0L4 1L12 0" stroke="white" opacity=".8"></path></g>
   <g id="wing846"><path d="M0 -123C94 -136 166 -1 281 -80Q237 -17 137 -28M0 -108C91 -146 193 7 300 -71Q247 -7 134 -24M86 -130Q209 -26 270 -118Q226 -27 117 -72M147 -86Q211 -41 247 -109Q216 -62 147 -86" stroke="url(#alloy846)" opacity=".83" strokeWidth="1.5"></path>
   <path d="M145 -102Q217 -31 289 -120Q236 -43 145 -102M28 -126Q129 -165 259 -33" stroke="#58dfff"></path>
   <g transform="translate(244 -61) rotate(58) scale(.73)"><use href="#gem846"></use></g><use href="#star846" x="217" y="-84"></use><use href="#star846" x="162" y="-99"></use></g>
   </defs>
   <g className="rf-sapphire">
   <g opacity=".8"><use href="#wing846"></use><use href="#wing846" transform="scale(-1 1)"></use><use href="#wing846" transform="scale(-1 -1)"></use><use href="#wing846" transform="scale(1 -1)"></use></g>
   <circle r="165" fill="url(#soul846)" stroke="url(#alloy846)" strokeWidth="3"></circle>
   <circle r="158" stroke="#edcb89" strokeWidth="6" strokeDasharray="1 3.14"></circle><circle r="151" stroke="url(#alloy846)" strokeWidth="2"></circle>
   <g className="rf-slow"><use href="#petal846" transform="rotate(0)"></use><use href="#petal846" transform="rotate(18)"></use><use href="#petal846" transform="rotate(36)"></use><use href="#petal846" transform="rotate(54)"></use><use href="#petal846" transform="rotate(72)"></use><use href="#petal846" transform="rotate(90)"></use><use href="#petal846" transform="rotate(108)"></use><use href="#petal846" transform="rotate(126)"></use><use href="#petal846" transform="rotate(144)"></use><use href="#petal846" transform="rotate(162)"></use><use href="#petal846" transform="rotate(180)"></use><use href="#petal846" transform="rotate(198)"></use><use href="#petal846" transform="rotate(216)"></use><use href="#petal846" transform="rotate(234)"></use><use href="#petal846" transform="rotate(252)"></use><use href="#petal846" transform="rotate(270)"></use><use href="#petal846" transform="rotate(288)"></use><use href="#petal846" transform="rotate(306)"></use><use href="#petal846" transform="rotate(324)"></use><use href="#petal846" transform="rotate(342)"></use></g>
   <circle r="122" stroke="#b5844f" strokeWidth="2"></circle><circle r="117" stroke="#bbeaff" strokeDasharray="1 7" strokeWidth="3"></circle>
   <g stroke="url(#alloy846)" strokeWidth="1.4"><ellipse rx="296" ry="58" transform="rotate(-13)"></ellipse><ellipse rx="296" ry="58" transform="rotate(13)"></ellipse></g>
   <ellipse rx="301" ry="77" stroke="#7cdaff" strokeWidth=".8" strokeDasharray="2 5"></ellipse>
   <use href="#star846" x="279" y="-21"></use><use href="#star846" x="-279" y="21"></use>
   <use href="#gem846" y="-154"></use><use href="#gem846" y="154"></use><use href="#star846" x="0" y="-121"></use>
   <path d="M0 22Q69 105 198 92Q79 122 0 22M0 22Q-69 105 -198 92Q-79 122 0 22" fill="url(#flare846)"></path>
 
   </g>
   <g className="rf-obs" stroke="currentColor">
   <g opacity=".46" strokeWidth="1"><path d="M-310 -114H310M-310 114H310M-246 -158V158M246 -158V158M0 -158V158" strokeDasharray="4 6"></path><circle r="147"></circle><circle r="136" strokeDasharray="2 7" strokeWidth="4"></circle><path d="M-307 0H307M0 -168V168"></path></g>
   <g strokeWidth="3"><path d="M-246 -84V-114H-212M246 -84V-114H212M246 84V114H212M-246 84V114H-212"></path></g><circle cy="-147" r="7" fill="currentColor"></circle><circle cx="246" cy="114" r="5" fill="currentColor"></circle>
 
   </g></svg>
);

const seeded = (s) => {
  let a = s >>> 0 || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};

// ───── the original Hero engine (canvas): the number is built from the phrases that equal it ─────
function mountHero(host,cv,N,cfg,env){
  const {RM,seeded}=env;let COL=env.readCols();const fcol=f=>COL[f]||COL.x;
  const ctx=cv.getContext('2d');
  const tl=document.createElement('canvas'),tctx=tl.getContext('2d');
  const mk=document.createElement('canvas'),mctx=mk.getContext('2d',{willReadFrequently:true});
  const txt=String(N.v),phr=cfg.phr,sparse=phr.length<=6&&N.v!==878;
  let W=0,H=0,dpr=1,fs=0,rowH=12,rows=[],mask=null,raf=0,ptr=null,hit=null,reveal=cfg.veil?0:1,last=0,t0=performance.now(),dead=false,stars=[],holdT=0;
  function build(){
    W=Math.max(280,host.clientWidth);const mob=W<560;
    H=Math.round(W*(mob?.551:.54));
    dpr=Math.min(2,Math.max(1.35,window.devicePixelRatio||1));
    for(const c of [cv,tl]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
    cv.style.aspectRatio=W+'/'+H;
    mk.width=W;mk.height=H;
    const fw=800;
    const gap337=Math.round(W*.017)+'px';
    mctx.letterSpacing=gap337;let f=H*0.74;
    mctx.font=`${fw} ${f}px Rubik,'Noto Sans Hebrew',Arial,sans-serif`;
    const w0=mctx.measureText(txt).width;if(w0>W*0.95)f*=W*0.95/w0;
    fs=f;mctx.clearRect(0,0,W,H);mctx.font=`${fw} ${fs}px Rubik,'Noto Sans Hebrew',Arial,sans-serif`;
    mctx.textAlign='center';mctx.textBaseline='alphabetic';mctx.fillStyle='#000';mctx.strokeStyle='#000';mctx.lineJoin='round';mctx.lineWidth=fs*0.009;
    const y=H/2+fs*0.36;mctx.strokeText(txt,W/2,y);mctx.fillText(txt,W/2,y);
    mask=mctx.getImageData(0,0,W,H).data;
    cfg.base=y;
    rowH=Math.max(9,Math.round(fs/(mob?10:14)));
    const rnd=seeded(N.v);
    rows=[];const nR=Math.ceil(H/rowH)+1;
    for(let r=0;r<nR;r++){
      const off=Math.floor(rnd()*phr.length);const items=[];let tw=0;
      tctx.font=`600 ${Math.round(rowH*0.8)}px Rubik,'Noto Sans Hebrew',Arial,sans-serif`;
      const gap=rowH*1.1;
      for(let i=0;i<Math.max(phr.length,1);i++){const p=phr[(off+i)%phr.length];if(!p)break;const w=tctx.measureText(p[0]).width;items.push({p,w,x:tw});tw+=w+gap;if(tw>W*2.4&&items.length>3)break}
      rows.push({y:r*rowH,items,tw:Math.max(tw,1),sp:(r%2?1:-1)*(7+(r%5)*2.2),cur:[]});
    }
    stars=[];const r2=seeded(N.v*7+3);for(let i=0;i<(sparse?26:50);i++)stars.push({x:r2(),y:r2(),r:.4+r2()*1.4,p:r2()*6.28,s:.4+r2()});
  }
  // Static relief is cached for each size, style and palette. The original interactive layer stays intact.
function face846(y){
 const sapphire=env.sapphire()
 const key=[txt,cv.width,cv.height,fs,env.th(),sapphire].join('/')
 if(cfg.finish846!==key){
   const cache=cfg.coat846??=document.createElement('canvas')
   cache.width=cv.width;cache.height=cv.height
   const g=cache.getContext('2d')
   g.setTransform(dpr,0,0,dpr,0,0)
   g.font=ctx.font;g.textAlign='center';g.letterSpacing=ctx.letterSpacing;g.lineJoin='round'
   const paint=(colors,off=0)=>{const grad=g.createLinearGradient(0,y-.74*fs,off,y+.035*fs);colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad}
   const fill=(f,dy=0)=>{g.fillStyle=f;g.fillText(txt,W/2,y+dy)}
   const rim=(f,line,dy=0)=>{g.strokeStyle=f;g.lineWidth=line;g.strokeText(txt,W/2,y+dy)}
   if(sapphire){
    const brass=paint(['#f6ce86','#895020','#ffffe2','#754221','#edb463','#593114','#ffe9b4','#a7672c','#fac777'],fs*.13)
    g.shadowColor='#000d2a';g.shadowBlur=16;rim('#031329',fs*.109,fs*.052)
    g.shadowBlur=0
    for(let j=7;j>=1;j--)rim(j%2?'#6e390d':'#ae6d24',fs*.052,j*fs*.008)
    rim(brass,fs*.068);rim('#774115',fs*.041);rim('#ffefc5',fs*.023)
    fill(paint(['#fff8df','#fbe0a0','#dfa056','#ffefb1','#fff3cc','#dda253','#b97629','#ffe2a2','#fff4c8'],fs*.36))
    rim(paint(['#fff7c7','#f6cc75','#a36b2e','#ffffcc','#c38441']),fs*.011)
   }else{
    fill(COL.ink)
    const pale=env.night()?'#5cb4e3':'#3166a2'
    rim(pale,1.3)
   }
   cfg.finish846=key
 }
 ctx.drawImage(cfg.coat846,0,0,cv.width,cv.height,0,0,W,H)
}

  function alphaAt(x,y){x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return 0;return mask[(y*W+x)*4+3]}
  function frame(ts){
    if(dead)return;
    const t=RM?0:(ts-t0)/1000;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    // כוכבים
    for(const s of stars){const a=.18+.35*(RM?.6:(.5+.5*Math.sin(t*s.s+s.p)));ctx.globalAlpha=a;ctx.fillStyle=COL.gold;ctx.beginPath();ctx.arc(s.x*W,s.y*H,s.r,0,6.28);ctx.fill()}
    ctx.globalAlpha=1;
    const y=cfg.base;ctx.letterSpacing=Math.round(W*.017)+"px";ctx.font=`800 ${fs}px Rubik,'Noto Sans Hebrew',Arial,sans-serif`;ctx.textAlign='center';
    // זוהר הספרה: טבעת זהב דקה, ובתוכה זכוכית כהה
    const LW=sparse?0:fs*0.009;
    ctx.save();ctx.lineJoin='round';
    if([358,878,1088].includes(N.v)&&!sparse){face846(y)}
    else if(sparse){ctx.shadowColor=COL.gold;ctx.shadowBlur=5;ctx.lineWidth=1.8;ctx.strokeStyle=COL.gold2;ctx.strokeText(txt,W/2,y)}
    else{ctx.shadowColor=COL.gold;ctx.shadowBlur=3*Math.max(.35,reveal);const rim=ctx.createLinearGradient(0,y-fs*.8,0,y+fs*.06);
['#573317','#fff6ca','#af6f20','#fff3c7','#ba7529','#fff5c1','#815025','#fff8cc','#b5772d'].forEach((c,i)=>rim.addColorStop(i/8,c));
ctx.lineWidth=LW+Math.max(4.7,W*.011);ctx.strokeStyle=rim;ctx.globalAlpha=.55+.45*reveal;ctx.strokeText(txt,W/2,y);ctx.fillStyle=COL.gold2;ctx.fillText(txt,W/2,y);
      ctx.shadowBlur=0;ctx.globalAlpha=1;ctx.lineWidth=LW;ctx.strokeStyle=COL.bg;ctx.fillStyle=COL.bg;ctx.strokeText(txt,W/2,y);ctx.fillText(txt,W/2,y);
      const cut=ctx.createLinearGradient(0,y-fs*.8,fs*.11,y+fs*.13);
(env.night()?['#a9e3ff','#0c5796','#04234c','#092e59','#041a37','#062344','#072748','#07162b','#174471']: [COL.bg,COL.bg2,COL.sap,COL.bg2,COL.bg]).forEach((c,i,arr)=>cut.addColorStop(i/(arr.length-1),c));ctx.globalAlpha=.84;ctx.fillStyle=cut;ctx.strokeStyle=cut;ctx.strokeText(txt,W/2,y);ctx.fillText(txt,W/2,y)}
    ctx.restore();
    ctx.globalAlpha=1;
    if(!sparse){
      // שכבת טקסט
      tctx.setTransform(dpr,0,0,dpr,0,0);tctx.globalCompositeOperation='source-over';tctx.clearRect(0,0,W,H);
      tctx.font=`600 ${Math.round(rowH*0.8)}px Rubik,'Noto Sans Hebrew',Arial,sans-serif`;tctx.textBaseline='middle';tctx.textAlign='left';
      const gap=rowH*1.1;
      for(const r of rows){
        r.cur.length=0;let off=((t*r.sp)%r.tw+r.tw)%r.tw;
        const cy=r.y+rowH/2;
        for(let rep=-1;rep<3;rep++){
          for(const it of r.items){const x=it.x-off+rep*r.tw;if(x>W||x+it.w<0)continue;
            let a=.9;
            if(ptr){const dx=x+it.w/2-ptr.x,dy=cy-ptr.y,d=Math.hypot(dx,dy);a+=Math.max(0,.38-d/260)}
            tctx.globalAlpha=Math.min(1,a)*reveal;tctx.fillStyle=env.night()?['#fee4aa','#b2e6ff','#e2f4ff','#95d6ff'][it.p[0].length%4]:fcol(it.p[2]);tctx.fillText(it.p[0],x,cy);
            r.cur.push({x,w:it.w,p:it.p,cy})}
        }
      }
      tctx.globalAlpha=1;tctx.globalCompositeOperation='destination-in';tctx.setTransform(1,0,0,1,0,0);tctx.drawImage(mk,0,0,mk.width,mk.height,0,0,tl.width,tl.height);
      ctx.globalAlpha=[358,878,1088].includes(N.v)&&!ptr?(env.sapphire()?.07:.025):1
      ctx.drawImage(tl,0,0,tl.width,tl.height,0,0,W,H);ctx.globalAlpha=1;
      // ערפל הצעיף
      if(reveal<1){const g=ctx.createRadialGradient(W/2,H/2,H*.1,W/2,H/2,W*.55);g.addColorStop(0,'rgba(11,18,32,'+(.0+.5*(1-reveal))+')');g.addColorStop(1,'rgba(11,18,32,'+(.85*(1-reveal))+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
        ctx.globalAlpha=.5*(1-reveal);for(let i=0;i<5;i++){ctx.fillStyle=COL.sap;ctx.beginPath();ctx.ellipse(W*(.1+.2*i)+Math.sin(t*.4+i)*30,H*(.35+.1*Math.sin(t*.3+i*2)),W*.2,H*.18,0,0,6.28);ctx.fill()}ctx.globalAlpha=1}
    } else {
      // דל: הביטויים מרחפים כגחליליות סביב הספרה
      phr.forEach((p,i)=>{const a=t*.25+i*2.4;const rx=W*.32,ry=H*.3;const x=W/2+Math.cos(a)*rx,yy=H/2+Math.sin(a*1.3)*ry*.8-4;
        ctx.font=`700 ${Math.round(fs*.2)}px Rubik,'Noto Sans Hebrew',Arial,sans-serif`;ctx.shadowColor=fcol(p[2]);ctx.shadowBlur=4;ctx.fillStyle=fcol(p[2]);ctx.textAlign='center';ctx.fillText(p[0],x,yy);ctx.shadowBlur=0;
        if(!hit)p._pos={x,y:yy,w:ctx.measureText(p[0]).width}; else p._pos={x,y:yy,w:ctx.measureText(p[0]).width}});
    }
    // עדשה
    if(ptr){
      const g=ctx.createRadialGradient(ptr.x,ptr.y,0,ptr.x,ptr.y,90);g.addColorStop(0,COL.gold+'55');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(ptr.x-90,ptr.y-90,180,180);
      let h=null;
      if(!sparse&&alphaAt(ptr.x,ptr.y)>40&&reveal>.6){
        const r=rows[Math.min(rows.length-1,Math.max(0,Math.floor(ptr.y/rowH)))];
        if(r){let best=1e9;for(const c of r.cur){const mid=c.x+c.w/2;const d=Math.abs(ptr.x-mid)-c.w/2;if(d<best){best=d;h=c}}}
      } else if(sparse){let best=60;for(const p of phr){if(!p._pos)continue;const d=Math.hypot(p._pos.x-ptr.x,p._pos.y-ptr.y);if(d<best){best=d;h={p,x:p._pos.x-p._pos.w/2,w:p._pos.w,cy:p._pos.y}}}}
      if(h){hit=h.p;const fz=Math.round(rowH*1.5);ctx.font=`800 ${fz}px Rubik,'Noto Sans Hebrew',Arial,sans-serif`;const w=ctx.measureText(h.p[0]).width+22;let bx=Math.max(4,Math.min(W-w-4,h.x+h.w/2-w/2));
        ctx.fillStyle=COL.bg2;ctx.strokeStyle=fcol(h.p[2]);ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(bx,h.cy-fz*.95-6,w,fz*1.3,10);ctx.fill();ctx.stroke();
        ctx.fillStyle=fcol(h.p[2]);ctx.textAlign='center';ctx.fillText(h.p[0],bx+w/2,h.cy-fz*.3-3);
      } else hit=null;
    }
    if(!RM&&reveal<1&&cfg.revealing){reveal=Math.min(1,reveal+0.012);if(reveal>=1){cfg.onReveal&&cfg.onReveal()}}
    if(!RM&&showing&&!document.hidden){raf=requestAnimationFrame(frame)}
  }
  function start(){cancelAnimationFrame(raf);last=0;if(RM){reveal=1;frame(0)}else raf=requestAnimationFrame(frame)}
  let showing=true
 const io=new IntersectionObserver(([entry])=>{showing=entry.isIntersecting;if(showing&&!dead)start();else cancelAnimationFrame(raf)})
 io.observe(host)
 const wake=()=>{if(showing&&!dead&&!document.hidden)start()}
 document.addEventListener('visibilitychange',wake)
 const stage=host;
  const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
  stage.addEventListener('pointermove',e=>{ptr=pos(e);if(RM)frame(0)});
  stage.addEventListener('pointerdown',e=>{ptr=pos(e);if(RM)frame(0)});
  stage.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){ptr=null;if(RM)frame(0)}});
  stage.addEventListener('pointerup',e=>{if(e.target.closest('button'))return;ptr=pos(e);if(RM)frame(0);setTimeout(()=>{if(hit&&ptr)cfg.open&&cfg.open(hit[0]);else if(ptr&&!sparse&&alphaAt(ptr.x,ptr.y)>40)cfg.openRoot&&cfg.openRoot()},0)});
  cfg.reveal=()=>{if(RM){reveal=1;frame(0);cfg.onReveal&&cfg.onReveal();return}cfg.revealing=true};
  const ro=new ResizeObserver(()=>{if(dead)return;const w=host.clientWidth;if(Math.abs(w-W)>4){build();start()}});ro.observe(host);
  document.fonts&&document.fonts.ready.then(()=>{if(!dead){build();start()}});
  build();start();
  return{destroy(){dead=true;io.disconnect();document.removeEventListener('visibilitychange',wake);cancelAnimationFrame(raf);ro.disconnect()},redraw(){COL=env.readCols();if(RM)frame(0);else start()}};
}

function RoyalHeroStage({ root, look = "sapphire", phrases = [], onOpenPhrase, onOpenRoot }) {
  const hostRef = React.useRef(null);
  const cvRef = React.useRef(null);
  const live = React.useRef({});
  live.current = { onOpenPhrase, onOpenRoot };
  const key = phrases.join("\u0001");
  React.useEffect(() => {
    const host = hostRef.current, cv = cvRef.current;
    if (!host || !cv) return undefined;
    const frame = host.closest("[data-frame-theme-preset]");
    const RM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const env = {
      RM, seeded,
      sapphire: () => look !== "observatory",
      night: () => (frame?.dataset.frameThemePreset || "dark") === "dark",
      th: () => ((frame?.dataset.frameThemePreset || "dark") === "dark" ? "night" : "day"),
      readCols: () => {
        // The custom properties hold token formulas (color-mix); the canvas needs plain #rrggbb so an alpha suffix stays valid.
        const probe = document.createElement("canvas"); probe.width = probe.height = 1; const pc = probe.getContext("2d", { willReadFrequently: true });
        const cs = getComputedStyle(host);
        const g = (n) => { const v = cs.getPropertyValue(n).trim(); if (!v) return v; pc.clearRect(0, 0, 1, 1); pc.fillStyle = "#000"; pc.fillStyle = v; pc.fillRect(0, 0, 1, 1); const d = pc.getImageData(0, 0, 1, 1).data; return "#" + [d[0], d[1], d[2]].map((x) => x.toString(16).padStart(2, "0")).join(""); };
        const c = { bg: g("--rh-bg"), bg2: g("--rh-bg2"), ink: g("--rh-ink"), gold: g("--rh-gold"), gold2: g("--rh-gold2"), sap: g("--rh-sap"), x: g("--rh-x") };
        c.g = c.n = c.t = c.d = c.l = c.x; return c;
      },
    };
    const phr = (key ? key.split("\u0001") : []).map((p) => [p, "regular", "x"]);
    const hero = mountHero(host, cv, { v: Number(root), distinct: phr.length }, {
      phr, veil: false, open: (p) => live.current.onOpenPhrase?.(p), openRoot: () => live.current.onOpenRoot?.(),
    }, env);
    const wake = () => hero.redraw();
    const mo = new MutationObserver(wake);
    if (frame) mo.observe(frame, { attributes: true, attributeFilter: ["data-frame-theme-preset", "data-rf-look"] });
    return () => { mo.disconnect(); hero.destroy(); };
  }, [root, look, key]);
  return <div className="rf-stage" ref={hostRef} data-depth="mid">
    {SKY}
    <canvas ref={cvRef} role="img" aria-label={`${root} — יצירה שבנויה מ־${phrases.length} הביטויים ששווים למספר. הרשימה המלאה מופיעה בהמשך הדף כקישורים.`} />
  </div>;
}

export default React.memo(RoyalHeroStage);
