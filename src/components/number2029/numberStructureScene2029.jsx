// The arrays a calculation can be laid out in, and the letters that can be read out of each (moved unchanged from the number page, so the
// number page and the calculator build the same structures from the same verified cells; 25.12.2026).
import React from 'react'
import {isVerifiedMethodTrace,projectGematriaTrace} from '../../lib/research/gematriaTracePresentation.js'
import {methodLetters, miluiLettersV, MILUI_VAR_DEFAULT} from '../../lib/gematria.js'
import {buildMethodProduct} from '../../lib/research/methodProductExpansion2029.js'

export const totalOf=cells=>cells.reduce((v,c)=>v+c.v,0)
// Port of v14 Eo, operating only on verified cells.
function masks(e, t) {
    let r = [], o = (i, l) => {
      let c = e.every.filter((u) => l(u, e.line[u.r])).map((u) => u.id);
      c.length && r.push({ name: i, ids: c });
    }, a = (i, l) => !i.c || i.c === l.cells.length - 1, n = (i) => e.line[i.r + 1]?.block !== e.line[i.r].block, s = (i) => e.line[i.r - 1]?.block !== e.line[i.r].block;
    if (e.triangle) {
      let i = t.k8 === 22 ? s : n;
      o("שוקיים", a), o("פנים ללא שוקיים", (l, c) => !a(l, c)), o("בסיס", i), o("היקף כולל בסיס", (l, c) => i(l) || a(l, c)), o("פנים ללא בסיס", (l, c) => !i(l) && !a(l, c));
    } else {
      let i = (l, c) => a(l, c) || s(l) || n(l) || !e.line[l.r + 1]?.cells[l.c] || !e.line[l.r - 1]?.cells[l.c];
      e.line.length > 1 && e.width > 1 && ["spatial", "fill", "alphabet"].includes(e.kind) && o("מעטפת", i), e.kind === "spatial" && e.width >= 3 && e.line.length >= 2 && e.line[1].cells.length === e.width && o("שלוש צלעות · ח׳", (l) => s(l) || l.c === 0 || l.c === e.width - 1), ["spatial", "fill", "alphabet"].includes(e.kind) && o("פנים", (l, c) => !i(l, c)), e.kind !== "pairs" && e.width > 1 && t.style8 < 3 && (o("אותיות ראשונות", (l) => !l.c), o("אותיות אחרונות", (l, c) => l.c === c.cells.length - 1)), o("פנים השורות", (l, c) => !a(l, c));
    }
    return r;
}
export function scene(text,key,value,trace,shape=''){

 if(!key||!text||text.length>80||value==null)return null
 const product=buildMethodProduct({expression:text,methodKey:key,value,trace})
 const basis=key.includes('גדול')?'גדול':'רגיל'
 const letters=str=>(methodLetters(basis,str)?.segs||[]).map(c=>({text:c.ch,v:c.val}))
 const detail=methodLetters(key,text)
 const fill=product.transferable&&['fill','demiluy','fill_only'].includes(product.family)
 const tri=product.transferable&&product.rows?.length
 let line,kind
 if(fill){
   const ledger=product.ledger||miluiLettersV(text,MILUI_VAR_DEFAULT)?.segs||[]
   line=ledger.map(seg=>{
     const name=product.family==='fill_only'?seg.name.slice(1):seg.name
     const cells=letters(name)
     let limbs
     if(product.family==='demiluy'){
       const mid=miluiLettersV(seg.from,MILUI_VAR_DEFAULT).segs[0].name
       let offset=0
       limbs=miluiLettersV(mid,MILUI_VAR_DEFAULT).segs.map(row=>{
         const part=cells.slice(offset,offset+row.name.length)
         offset+=part.length
         return {letter:row.from,cells:part,v:totalOf(part)}
       })
     }
     return {letter:seg.from,v:totalOf(cells),cells,limbs}
   })
   kind='fill'
 }else if(['קדמי','משולש גדול'].includes(key)&&detail?.segs){
   // The alphabet is a visual expansion only. Reconcile every row with the canonical contribution.
   const alphabet=letters('אבגדהוזחטיכלמנסעפצקרשת'+(basis==='גדול'?'ךםןףץ':''))
   const base=letters(text)
   line=detail.segs.map((seg,i)=>({letter:seg.ch,block:0,v:seg.val,
     cells:alphabet.slice(0,alphabet.findIndex(c=>c.v===base[i]?.v)+1).map(c=>({...c}))}))
   kind='alphabet'
 }else if(tri){
   let block=0
   line=product.rows.map((row,r)=>{
     if(r&&key==='ריבוע'&&row.letters===1)block++
     return {block,v:row.value,cells:letters(row.phrase)}
   })
   kind='triangle'
 }else if(['ריבוע','ריבוע גדול','משולש מדרגות'].includes(key)){
   line=text.split(/\s+/).filter(Boolean).flatMap((word,block)=>{
     const row=letters(word)
     return (methodLetters(key,word)?.segs||[]).map((seg,i)=>({block,v:seg.val,
       cells:(key==='משולש מדרגות'?Array(i+1).fill(row[i]):row.slice(0,i+1)).map(c=>({...c}))}))
   })
   kind='triangle'
 }else if(detail?.type==='diff'){
   line=text.split(/\s+/).filter(Boolean).flatMap((word,block)=>{
     const cells=(methodLetters(key,word)?.segs||[]).map(c=>({text:c.label,v:c.val}))
     return cells.length?[{block,v:totalOf(cells),cells}]:[]
   })
   kind='pairs'
 }else{
   kind=detail?.type==='cipher'?'cipher':detail?.type==='diff'?'pairs':'plain'
   let cells=(detail?.segs||[]).map(c=>({text:c.to||c.ch||c.label||c.from,from:c.to?c.from:null,v:c.val}))
   if(product.family==='cipher'&&product.transferable&&product.ledger){
     cells=product.ledger.map(c=>({from:c.from,text:c.name,v:c.val}))
   }else if(key==='אטבח'){
     // Do not expose a historic substitution before the verified trace is available.
     return null
   }
   if(!cells.length&&isVerifiedMethodTrace(trace,{expression:text,methodKey:key,expectedValue:value})){
     const verified=projectGematriaTrace(trace,{expression:text,methodKey:key,expectedValue:value})
     if(verified.state==='ready'&&verified.kind==='COMPOSITE'&&verified.operator==='sum'){
       kind='composite'
       cells=verified.components.map(c=>({text:c.label,v:c.value}))
     }else if(verified.state==='ready'&&Array.isArray(trace.steps)){
       const steps=trace.steps.flatMap(step=>Array.isArray(step.steps)?step.steps:[step])
       cells=steps.filter(s=>s.token&&Number.isSafeInteger(s.contribution)).map(s=>({text:s.transformed_token||s.token,v:s.contribution}))
     }
   }
   if(shape&&cells.length&&kind==='plain'){
     kind=shape==='triangle'?'triangle':'spatial'
     line=[]
     const width=Math.ceil(Math.sqrt(cells.length))
     for(let i=0;i<cells.length;){
       const part=cells.slice(i,i+(shape==='triangle'?line.length+1:width))
       line.push({block:0,cells:part,v:totalOf(part)})
       i+=part.length
     }
   }else line=[{v:value,cells}]
 }
 if(!line.length||line.some(l=>!l.cells.length||totalOf(l.cells)!==Number(l.v))||totalOf(line)!==Number(value))return null
 const every=line.flatMap((l,r)=>l.cells.map((cell,c)=>Object.assign(cell,{r,c,id:r+'-'+c})))
 const width=Math.max(...line.map(l=>l.cells.length))
 const cuts=masks({triangle:kind==='triangle',kind,line,every,width},{style8:0,k8:key==='משולש הפוך'?22:0})
 return {line,every,cuts,kind,width,basis}
}

// The name of letters that came from an address: the same name the page gives to the same choice.
export function cutName(model,ids){
 return model.cuts.find(m=>m.ids.length===ids.length&&m.ids.every(id=>ids.includes(id)))?.name
  ||(ids.length===1?model.every.find(c=>c.id===ids[0]).text:'בחירה אישית')
}

export function MaskIcon({model,ids}){
 const h=model.line.length,w=model.width
 return <svg aria-hidden="true" className="rf-mask" viewBox={`0 0 ${w*6} ${h*6}`}>{model.every.map(c=>
 <rect key={c.id} x={((model.kind==='triangle'?(w+model.line[c.r].cells.length)/2:w)-1-c.c)*6+.5} y={c.r*6+.5} width="5" height="5" rx="1" fill="currentColor" opacity={!ids||ids.includes(c.id)?1:.2}/>)}</svg>
}
