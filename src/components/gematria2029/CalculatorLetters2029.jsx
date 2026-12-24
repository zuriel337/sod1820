import React from 'react'
import {CLIENT_GEMATRIA_METHODS} from '../../lib/research/gematriaCalculationContract.js'

// The chosen value at the head of the calculator, with its letters (ZURIEL 24.12.2026). No second engine: each letter
// is asked of the same method the tile uses, and the row is shown only when the letters add up to the value on screen.
const HEBREW=/[א-ת]/g
export function letterRows(text,methodKey,value){
 const fn=CLIENT_GEMATRIA_METHODS.find(item=>item.key===methodKey)?.fn
 if(!fn||!value)return null
 const words=String(text||'').split(/[\s־-]+/).map(word=>(word.match(HEBREW)||[]).map(letter=>({letter,value:fn(letter)}))).filter(word=>word.length)
 const letters=words.flat()
 if(!letters.length||letters.length>40)return null
 return letters.reduce((sum,item)=>sum+item.value,0)===value?words:null
}

const fmt=n=>Number(n).toLocaleString('en-US')

export default function CalculatorLetters2029({text,methodKey,label,value,onOpen,share}){
 const words=letterRows(text,methodKey,value)
 return <div className="result337">
  <div className="resultRow337">
   <button type="button" className="resultValue337" disabled={!onOpen} onClick={onOpen} aria-label={value?label+' '+fmt(value)+' · לדף המספר':label}>
    <b dir="ltr">{value?fmt(value):'—'}</b><span>{label}</span><small>לדף המספר ←</small>
   </button>
   {share}
  </div>
  {words&&<ol className="resultLetters337" aria-label={'ערך כל אות · '+label}>
   {words.map((word,i)=><li key={i}>{word.map((item,j)=><span key={j}><b>{item.letter}</b><bdi>{fmt(item.value)}</bdi></span>)}</li>)}
  </ol>}
 </div>
}
