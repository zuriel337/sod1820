// The structures of the number page, inside the calculator's opened method (ZURIEL 337, 25.12.2026): the same verified cells and the same cuts
// (numberStructureScene2029), shown openly. Nothing is computed here: a cut is a sum of cells the engine already gave.
import React, {useMemo, useState} from 'react'
import {Link} from 'react-router-dom'
import {scene, totalOf, cutName, MaskIcon} from './numberStructureScene2029.jsx'
import {MethodSymbol} from '../gematria2029/RoyalMethods2029.jsx'
import {numberExpressionFocusHref} from '../../lib/research/numberExpressionFocus.js'

const fmt = n => Number(n).toLocaleString('en-US')
const SHAPES = [['', 'אותיות'], ['square', 'מערך ריבועי'], ['triangle', 'מערך משולש']]
const FIRST_CUTS = ['בסיס', 'היקף כולל בסיס', 'פנים ללא בסיס']

export default function NumberStructures2029({expression, methodKey, value, isWord, onWordPage, onTransfer}) {
  const [shape, setShape] = useState('square'), [ids, setIds] = useState([])
  const model = useMemo(() => scene(expression, methodKey, value, null, shape), [expression, methodKey, value, shape])
  // Only a plain letter list can be laid out as a square or a triangle; every other method has its own shape already.
  const shapes = useMemo(() => scene(expression, methodKey, value, null, '')?.kind === 'plain', [expression, methodKey, value])
  if (!model) return null
  const selected = model.every.filter(c => ids.includes(c.id)), amount = totalOf(selected)
  const word = selected.map(c => c.text).join('')
  const cuts = model.kind === 'triangle' ? model.cuts.filter(c => FIRST_CUTS.includes(c.name)) : model.cuts
  const toggle = id => setIds(list => list.includes(id) ? list.filter(x => x !== id) : [...list, id])
  const title = <><MethodSymbol methodKey={methodKey}/> מבנים</>
  const view = <>
    {shapes && <div className="shapes337" role="group" aria-label="צורת המבנה">{SHAPES.map(([key, title]) =>
      <button type="button" data-action-id="structure.shape" key={title} aria-pressed={shape === key} onClick={() => { setShape(key); setIds([]) }}>{title}</button>)}</div>}
    <div className="cells337">{model.line.map((line, i) => <div className="row337" key={i}>
      {line.cells.map(c => <button type="button" data-action-id="structure.cell" key={c.id} aria-pressed={ids.includes(c.id)} onClick={() => toggle(c.id)}>
        {c.from && <small>{c.from} ↓</small>}<b>{c.text}</b><small>{fmt(c.v)}</small></button>)}
      {model.line.length > 1 && <button type="button" data-action-id="structure.row" aria-label={'שורה ' + (i + 1) + ' · ' + fmt(line.v)} onClick={() => setIds(line.cells.map(c => c.id))}>{fmt(line.v)}</button>}
    </div>)}</div>
    {cuts.length > 0 && <div className="cuts337" role="group" aria-label="חתכים">{cuts.map(cut =>
      <button type="button" data-action-id="structure.cut" key={cut.name} aria-pressed={ids.length === cut.ids.length && cut.ids.every(x => ids.includes(x))} onClick={() => setIds(cut.ids)}>
        <MaskIcon model={model} ids={cut.ids}/> {cut.name}</button>)}</div>}
    <div aria-live="polite">{selected.length > 0 && <>
      <p className="picked337">{cutName(model, ids)} · <bdi>{selected.map(c => c.text).join(' ')}</bdi> = <b dir="ltr">{fmt(amount)}</b></p>
      <div className="after337">
        {isWord(word, amount)
          ? <><button type="button" data-action-id="structure.number" onClick={() => onWordPage(word, amount)}>דף המספר {fmt(amount)}</button>
              <button type="button" data-action-id="structure.transfer" onClick={() => onTransfer(word)}>העברה לשורת הקלט · {word}</button></>
          : <Link to={numberExpressionFocusHref(amount)}>דף המספר {fmt(amount)}</Link>}
        <button type="button" data-action-id="structure.whole" onClick={() => setIds([])}>כל הביטוי</button>
      </div>
    </>}</div>
  </>
  // A method that already draws its own rows above keeps its cuts one press away, so the letters are not shown twice.
  return <section className="structures337" aria-label="מבנים וחתכים" data-kind={model.kind} data-dense={model.width > 7 || undefined}>
    {shapes ? <><h4>{title}</h4>{view}</> : <details className="fold337"><summary>{title} וחתכים</summary>{view}</details>}
  </section>
}
