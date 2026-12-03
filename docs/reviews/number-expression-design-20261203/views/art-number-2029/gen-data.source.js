const fs=require('fs');
const L=require('./live.json'),U=require('./data.json'),X=require('./extra.json');
const decode=s=>(s||'').replace(/&#8211;/g,'–').replace(/&quot;/g,'"').replace(/&#8230;/g,'…').replace(/&amp;/g,'&');
const famOf=c=>{
  if(/משיח|גאולה|מלכות|דוד|אוצרות הגילוי|ישות$/.test(c)&&c!=='ישות')return 'g';
  if(/יהוה|שם|אלוה/.test(c))return 'n';
  if(/פסוק|תורה|מספר-אם|מילה/.test(c))return 't';
  if(/מאגר_ערכים|מנוקה אוטומטית/.test(c))return 'd';
  if(/מהחיפושים|כללי|גימטריה|קבוצת|סין|ישות|תשעה/.test(c))return 'l';
  return 'x'};
const POSTS={ // curated: id -> image file (shipped locally)
 5009:'n1820_crown.jpg',5084:'n1820_birkat.jpg',2606:'n1820_banner.jpg',1697:'n1237_angel.jpg',15:'n424_sea.jpg',5113:'n631_salt.jpg'};
const RR=require('./raw_rows.json'),RV=require('./raw_verses.json');
const D={N:{},P:{},ANCH:U.anchorsStrip,RICH:U.richest};
for(const k of ['1820','1237','14','424','631','4029','9002']){
  const o=L[k];
  const eq=o.eq.map(e=>[e.p,e.m,famOf(e.c),e.c]);
  // order: standard(רגיל) first, then by method count desc, shorter first within method
  const mc=o.methods;
  eq.sort((a,b)=>((a[1]==='רגיל')?0:1)-((b[1]==='רגיל')?0:1)||(mc[b[1]]||0)-(mc[a[1]]||0)||a[0].length-b[0].length);
  const n={v:+k,rows:o.rows,distinct:o.distinct,methods:mc,eq:eq.slice(0,170).map(e=>[e[0],e[1],e[2]]),
   nb:o.nb.slice(0,8).map(n=>[n.value,Math.round(n.weight*10)/10,n.via_topic,n.via_gallery]),
   vs:((RV[k]||{}).verses||[]).map(v=>({ref:v.ref,text:v.text})),vn:(RV[k]||{}).count||0,
   posts:o.posts.filter(p=>!p.err).slice(0,6).map(p=>({id:p.id,slug:p.slug,t:decode(p.title).split(' | ')[0],d:(p.date||'').slice(0,10),img:POSTS[p.id]||null}))};
  const u=U.numbers[k];
  if(u){n.anchor=u.anchor||null;n.cipher=u.cipher||null;n.math=u.math||null;n.nbNote=u.nbNote||null}
  n.tlm=X.TLM[k]||null;n.fam=X.FAM[k]||null;n.cross=(X.CROSS_REAL.num||{})[k]||null;n.hist=X.HIST[k]||null;n.can=X.CAN[k]||null;n.rare=X.RARE[k]||null;n.sys=X.SYS[k]||null;n.worlds=X.LIVE_WORLDS[k]||null;
  {const bm={};for(const r of RR[k]){(bm[r.method]=bm[r.method]||[]).push([r.phrase,famOf(r.category||'')])}
   for(const m in bm){bm[m].sort((a,b)=>a[0].length-b[0].length||a[0].localeCompare(b[0],'he'))}n.bm=bm}
  D.N[k]=n;
}
D.P=Object.fromEntries(Object.entries(U.phrases).map(([k,v])=>[v.t,{std:v.std,rows:v.rows}]));
fs.writeFileSync('src/data.js','const D='+JSON.stringify(D)+';');
console.log(fs.statSync('src/data.js').size, Object.keys(D.P));
for(const k in D.N)console.log(k,D.N[k].eq.length,D.N[k].posts.map(p=>p.id+':'+(p.img||'-')).join(' '));
