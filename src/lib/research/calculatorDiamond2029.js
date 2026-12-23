// Calculator-337-Diamond-Shell · source A, lines 243–289.
// Keep the composite in the registry. This module projects its two verified row products only.
import {METHODS,normalizeForCalc} from '../gematria.js'
import {COMPOSITE_BY_KEY} from './compositeMethods.js'
import {buildMethodProduct} from './methodProductExpansion2029.js'
const regular=METHODS.find(method=>method.key==='רגיל')

// v14's five triangle masks. The suffix product has its base at row zero.
function triangleMasks({line,every},side) {
 const edge=cell=>!cell.c||cell.c===line[cell.r].cells.length-1
 const base=cell=>cell.r===(side?0:line.length-1)
 return [['שוקיים',edge],['פנים ללא שוקיים',c=>!edge(c)],['בסיס',base],
  ['היקף כולל בסיס',c=>edge(c)||base(c)],['פנים ללא בסיס',c=>!edge(c)&&!base(c)]]
  .map(([name,test])=>({name,ids:every.filter(test).map(cell=>cell.id)})).filter(mask=>mask.ids.length)
}
function pickCells(op,index,{d,x,masks}){
 if(op==='set')return {ids8:masks[index].ids,title8:masks[index].name}
 if(op==='cell'){
  const ids=new Set(d.manual8?d.ids8:[])
  if(!ids.delete(index))ids.add(index)
  return {ids8:[...ids],title8:ids.size?'בחירה ידנית':''}
 }
 const cells=op==='row'?x.line[index].cells:x.every.filter(cell=>cell.c===index)
 return {ids8:cells.map(cell=>cell.id),title8:(op==='row'?'שורה ':'עמודה ')+(index+1)}
}
export const diamondKey='משולש מילה+משולש הפוך'
const diamondParts=COMPOSITE_BY_KEY[diamondKey].atoms
export function diamondView(t,v,rows,prior,original,en){
 const text=normalizeForCalc(t)
 if(!v||!text||!/^[א-ת ]+$/.test(text))return null
 const key=JSON.stringify([t,v,diamondKey])
 const state=prior?.key===key ? prior : {key,scope:2,split:false,sides:[]}
 const halves=diamondParts.map((m,i)=>{
  const value=rows.find(y=>y.m===m)?.v
  const product=buildMethodProduct({expression:t,methodKey:m,value})
  if(product?.kind!=='rows'||!product.transferable)return null
  let index=0
  const line=product.rows.map(({phrase,value:rowValue},r)=>({
   rowValue,cells:Array.from(phrase.replace(/\s/g,'')).map((letter,c)=>({id:index++,r,c,text:letter,v:regular.fn(letter)}))
  }))
  const every=line.flatMap(row=>row.cells)
  if(every.reduce((sum,item)=>sum+item.v,0)!==value)return null
  const x={line,every,whole:value,width:line.length}
  const masks=triangleMasks(x,i)
  const locked=prior?.sides?.[i]?.lock14
  const mask=locked&&masks.find(entry=>entry.name===locked)
  const d=state.sides[i]||{ids8:mask?.ids||[],title8:mask?.name||'',lock14:mask?.name||''}
  const set=new Set(d.ids8),cells=every.filter(c=>set.has(c.id))
  return {x,d,m,i,cells,masks,part:{word:cells.map(c=>c.text).join(''),n:cells.reduce((n,c)=>n+c.v,0)}}
 })
 if(halves.some(x=>!x)||halves[0].x.whole+halves[1].x.whole!==v)return null
 const size=halves[0].x.width
 const sourceCells=halves.flatMap(({i,cells})=>cells.map(({id,r,c,text,v})=>({id:i+':'+id,r,c,text,v,half:i,position:i?r+c:c})))
 const ids=sourceCells.map(c=>c.id)
 const active=halves.filter(h=>h.cells.length)
 const word=active.map(h=>h.part.word).join(' ')
 const cutAmount=active.reduce((s,h)=>s+h.part.n,0)
 if(cutAmount!==sourceCells.reduce((s,c)=>s+c.v,0))return null
 const scope=state.scope, same=active.length===2&&active[0].d.title8===active[1].d.title8
 const cutTitle=same?(en?'Both':'שניהם')+' · '+active[0].d.title8:active.map(h=>h.m+' · '+h.d.title8).join(' + ')
 const focus={...original,ids,sourceCells,cutTitle,cutAmount,word,structure:'diamond',scope,halves:halves.map(h=>({method:h.m,value:h.x.whole,selected:h.cells.length?h.part.n:0,ids:h.d.ids8}))}
 const selection={...state,sides:halves.map(h=>h.d)}
 return {focus,halves,selection,scope,active,size}
}
export function diamondCommand(pair,code,which){
 const {selection,halves,scope}=pair
 const [kind,index]=code.split(':')
 if(kind==='split')return {...selection,split:!selection.split}
 const nextScope=kind==='scope'?Number(index):(which!=null&&scope!==2?which:scope)
 const patch=halves.map(h=>{
  const {i,d,x}=h
  const clear=()=>({...d,ids8:[],title8:'',manual8:false,lock14:'',explain:false})
  if(kind==='scope'||kind==='reset')return clear()
  const isTarget=which==null?(scope===2||scope===i):which===i
  if(!isTarget)return (kind==='cell'||kind==='middleCell')&&scope===2&&d.manual8?d:clear()
  const position=kind==='middle'?i?0:x.line.length-1:kind==='middleCell'?x.line[i?0:x.line.length-1].cells[+index].id:+index
  const op=kind==='middle'||kind==='total'?'row':kind==='middleCell'?'cell':kind
  if(op==='set'&&!h.masks[position])return clear()
  const picked=pickCells(op,position,h)
  return {...d,...picked,manual8:op==='cell'&&!!picked.ids8.length,explain:false,lock14:''}
 })
 return {...selection,scope:nextScope,sides:patch}
}
