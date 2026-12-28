// The head of the opened method (ZURIEL 337, 25.12.2026): a crown (the symbol, the value large in ink, under a gold arch) tied to the tile
// that was pressed by one gold thread. Back and forward are the Hall's own (Steps2029). The closed calculator is not styled from here.
import React, {useEffect, useRef, useState} from 'react'
import Steps2029 from '../heichal/Steps2029.jsx'
import {MethodSymbol} from './RoyalMethods2029.jsx'
import HallDial2029 from '../heichal/HallDial2029.jsx'
import "../experience2029/royal2029.css";
import './calculatorCrown337.css'

// From the middle of the pressed tile, across to the middle of the panel, and down into the seal.
function Thread({host, methodKey}) {
  const [at, setAt] = useState(null)
  useEffect(() => {
    const place = () => {
      const tile = Array.from(host.current?.closest('.chips')?.querySelectorAll('[data-open666]') || []).find(node => node.dataset.open666 === methodKey)?.closest('.tile666')
      const box = host.current?.getBoundingClientRect(), from = tile?.getBoundingClientRect()
      // Only a tile right above the panel is tied: in the other views the board is elsewhere.
      if (!box || !from || from.bottom > box.top + 40 || box.top - from.bottom > 40) return setAt(null)
      const w = Math.round(box.width), x = Math.round(Math.min(w - 8, Math.max(8, from.left + from.width / 2 - box.left)))
      setAt(prior => prior?.w === w && prior.x === x ? prior : {w, x})
    }
    place()
    if (typeof ResizeObserver === 'undefined' || !host.current) return
    const watch = new ResizeObserver(place)
    watch.observe(host.current)
    return () => watch.disconnect()
  }, [host, methodKey])
  if (!at) return null
  const {w, x} = at, c = w / 2, turn = Math.sign(c - x) * 10
  const path = Math.abs(c - x) < 24 ? `M${x} 0 C${x} 24 ${c} 22 ${c} 48`
    : `M${x} 0 V14 Q${x} 24 ${x + turn} 24 H${c - turn} Q${c} 24 ${c} 34 V48`
  return <svg className="thread337" key={methodKey + ':' + x} width={w} height="50" viewBox={`0 0 ${w} 50`} aria-hidden="true">
    <path d={path} pathLength="1"/><circle cx={x} cy="3" r="3.5"/><circle cx={c} cy="47" r="2.5"/>
  </svg>
}

export default function CalculatorCrown337({methodKey, caption, value, text, before, after, onClose}) {
  const head = useRef(null)
  return <div className="crown337head" ref={head}>
    <Thread host={head} methodKey={methodKey}/>
    <button type="button" className="r29-btn fold666" data-action-id="calculator.close" aria-label="סגירת הפירוט" onClick={onClose}>×</button>
    <Steps2029 label="בין השיטות" back={before} next={after}>
      <span className="sigil337" aria-hidden="true"><MethodSymbol methodKey={methodKey}/></span>
      <strong className="crownName337">{caption}</strong>
    </Steps2029>
    <HallDial2029 number={value}/>
    <p className="crownText337"><bdi>{text}</bdi></p>
  </div>
}
