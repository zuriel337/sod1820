// Three alternatives for the מלכות view of the number page (ZURIEL 25.12.2026), for comparison in the preview only.
// מגילה · כתר · עץ. They share one discovery window and every action of the current stage; only the form differs.
// מצפה and מסע are not touched, and the current מלכות stays as it is.
import React, {useEffect, useRef, useState} from 'react'
import {MethodSymbol} from '../../gematria2029/RoyalMethods2029.jsx'
import {famOf} from './kingdomData2029.js'
import {ActiveLine, FACETS, FacetPanel, facetCounts, useDiscovery} from './KingdomWindow2029.jsx'
import "../../experience2029/royal2029.css";
import './numberKingdom2029.css'

function useWide() {
  const [wide, set] = useState(() => window.matchMedia('(min-width:780px)').matches)
  useEffect(() => {
    const q = window.matchMedia('(min-width:780px)'), apply = e => set(e.matches)
    q.addEventListener('change', apply)
    return () => q.removeEventListener('change', apply)
  }, [])
  return wide
}

// Turn the shortest way round, so a ring never spins almost a full circle to move one place.
function useTurn(target) {
  const at = useRef(target ?? 0)
  if (target != null) at.current += ((target - at.current) % 360 + 540) % 360 - 180
  return at.current
}

function MethodButton({p, m, className = '', style, symbol = 30}) {
  const value = m.computedValue
  return <button type="button" className={'nk-method ' + className} style={style} data-fam={famOf(m.methodKey)} aria-pressed={m.methodKey === p.methodKey}
    disabled={p.methodsLoading} title={p.label(m) + ' · ' + (value == null ? 'נדרשת בחירה בהקשר' : p.fmt(value))} onClick={() => p.changeMethod(m.methodKey)}>
    <span className="nk-gem" style={{width: symbol, height: symbol}}><MethodSymbol methodKey={m.methodKey}/></span>
    <span className="nk-method-name">{p.label(m)}</span>
    <b dir="ltr">{value == null ? 'הקשר' : p.fmt(value)}</b>
  </button>
}

const Methods = ({p, children}) => p.methodsError
  ? <button type="button" className="nk-link" onClick={p.retry}>טעינה חוזרת של השיטות</button>
  : !p.methods.length ? <p className="nk-note nk-methods-wait" role="status">{p.methodsLoading ? 'טוען שיטות…' : 'בחרו ביטוי לחישוב'}</p> : children

// Many methods at entry, the rest one tap away; the chosen one is always among those shown.
function atEntry(p, limit) {
  if (p.methods.length <= limit) return p.methods
  const shown = p.methods.slice(0, limit), picked = p.methods.find(m => m.methodKey === p.methodKey)
  if (picked && !shown.includes(picked)) shown[limit - 1] = picked
  return shown
}

function Rest({p, shown}) {
  const [open, setOpen] = useState(false)
  const rest = p.methods.filter(m => !shown.includes(m))
  if (!rest.length) return null
  return <>
    {open ? <div className="nk-grid nk-rest">{rest.map(m => <MethodButton key={m.methodKey} p={p} m={m} symbol={26}/>)}</div> : null}
    <button type="button" className="nk-link nk-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'סגירת השיטות הנוספות' : 'עוד ' + rest.length + ' שיטות'}</button>
  </>
}

function Ident({p}) {
  return <p className="nk-ident">
    <button type="button" onClick={() => p.goSection('rf-biography')} aria-label={'מהות וחתימות · ' + p.text}><b>{p.text || p.fmt(p.root)}</b> <small>✧ מהות</small></button>
    <button type="button" onClick={p.onWorld}>כניסה לעולם</button>
  </p>
}

function Grid({p}) {
  const shown = atEntry(p, 12)
  return <Methods p={p}>
    <div className="nk-grid">{shown.map(m => <MethodButton key={m.methodKey} p={p} m={m}/>)}</div>
    <Rest p={p} shown={shown}/>
  </Methods>
}

function Dial({p}) {
  const disc = useRef()
  const n = p.methods.length
  // two rings of twelve and eight: what a phone holds without the jewels touching
  const shown = atEntry(p, 20)
  const rings = [shown.slice(0, 12), shown.slice(12)]
  const idx = rings.map(r => r.findIndex(m => m.methodKey === p.methodKey))
  // the chosen jewel stands at the crown's tip; the other ring sits half a step off, so nothing hides behind it
  const place = r => !rings[r].length ? null : idx[r] >= 0 ? -idx[r] * 360 / rings[r].length : 180 / rings[r].length
  const turns = [useTurn(place(0)), useTurn(place(1))]
  const tilt = e => {
    if (e.pointerType !== 'mouse') return
    const box = disc.current.getBoundingClientRect()
    disc.current.style.setProperty('--ry', ((e.clientX - box.left) / box.width - .5) * 12 + 'deg')
    disc.current.style.setProperty('--rx', ((e.clientY - box.top) / box.height - .5) * -12 + 'deg')
  }
  const rest = () => { disc.current.style.removeProperty('--rx'); disc.current.style.removeProperty('--ry') }
  const active = p.methods.find(m => m.methodKey === p.methodKey)
  return <div className="nk-dial" onPointerMove={tilt} onPointerLeave={rest}>
    <div className="nk-disc" ref={disc}>
      <svg className="nk-orbits" viewBox="0 0 400 400" aria-hidden="true" fill="none">
        <circle cx="200" cy="200" r="196"/><circle cx="200" cy="200" r="172" className="nk-spin" strokeDasharray="1 7"/>
        <circle cx="200" cy="200" r="118"/><circle cx="200" cy="200" r="86" className="nk-spin back" strokeDasharray="28 12"/>
        <path d="M184 256l8 7 8-12 8 12 8-7-3.5 17h-25z" className="nk-crownmark"/>
      </svg>
      {rings.map((ring, r) => ring.map((m, i) => <MethodButton key={m.methodKey} p={p} m={m} symbol={r ? 24 : 28} className={r ? 'nk-jewel inner' : 'nk-jewel'}
        style={{'--a': i * 360 / ring.length + turns[r] + 'deg'}}/>))}
      <div className="nk-center">
        <small>בית המספר</small>
        <h1 style={{'--digits': String(p.root).length}}>{p.root}</h1>
        {active ? <span data-fam={famOf(active.methodKey)}>{p.label(active)} <b dir="ltr">{active.computedValue == null ? '' : p.fmt(active.computedValue)}</b></span> : null}
      </div>
    </div>
    {!n ? <Methods p={p}/> : null}
  </div>
}

const DialRest = ({p}) => <Rest p={p} shown={atEntry(p, 20)}/>

function Canopy({p}) {
  const wide = useWide(), cols = wide ? 8 : 4, row = 84
  const shown = atEntry(p, wide ? 24 : 16)
  const height = Math.max(1, Math.ceil(shown.length / cols)) * row + 8
  const spot = i => ({x: 100 - (i % cols + .5) * 100 / cols, y: Math.floor(i / cols) * row + 34 + (i % 2) * 10})
  const limb = i => {
    const {x, y} = spot(i)
    return `M${x} ${y} C ${x} ${y + 70}, 50 ${height - 36}, 50 ${height + 34}`
  }
  const picked = shown.findIndex(m => m.methodKey === p.methodKey)
  return <Methods p={p}>
    <div className="nk-canopy" style={{height: height + 34}}>
      <svg viewBox={`0 0 100 ${height + 34}`} preserveAspectRatio="none" aria-hidden="true" fill="none">
        {shown.map((m, i) => <path key={m.methodKey} d={limb(i)}/>)}
        {picked >= 0 ? <path key={'live' + p.methodKey} d={limb(picked)} className="live" pathLength="100"/> : null}
      </svg>
      {shown.map((m, i) => <MethodButton key={m.methodKey} p={p} m={m} symbol={34} className="nk-fruit"
        style={{left: spot(i).x + '%', top: spot(i).y - 26, width: 100 / cols + '%'}}/>)}
    </div>
    <Rest p={p} shown={shown}/>
  </Methods>
}

function Facets({facet, setFacet, counts, vertical}) {
  return <nav className={'nk-facets' + (vertical ? ' vertical' : '')} aria-label="מה חי סביב הערך">
    {FACETS.map(([id, name]) => <button type="button" key={id} data-facet={id} aria-pressed={facet === id} onClick={e => {
      setFacet(id)
      if (!vertical) e.currentTarget.parentElement.scrollTo({left: e.currentTarget.offsetLeft - e.currentTarget.parentElement.clientWidth / 2 + e.currentTarget.clientWidth / 2, behavior: 'auto'})
    }}><span>{name}</span>{counts[id] ? <b>{counts[id]}</b> : null}</button>)}
  </nav>
}

const lastFacet = new Map()

export default function NumberKingdom2029({variant, ...p}) {
  const data = useDiscovery(p.discovery)
  const [facet, setState] = useState(() => lastFacet.get(p.root) || 'phrases')
  const setFacet = id => { lastFacet.set(p.root, id); setState(id) }
  const panel = {...p, data, fam: famOf(p.methodKey || '')}
  const counts = facetCounts({...panel, discovery: data})
  const tree = variant === 'tree'
  const view = <div className="nk-view" id="rf-around" tabIndex={-1}>
    {p.value == null ? <p className="nk-note">השיטה "{p.caption}" דורשת סימון בהקשר. הפירוט מופיע מתחת לחלון.</p> : <FacetPanel facet={facet} {...panel}/>}
  </div>
  const shared = <>
    {p.pulse}
    {p.aiAside}
    <div className="nk-search" id="rf-expressions">{p.searchBox}</div>
  </>
  return <div className={'nk nk-' + variant} data-kingdom={variant}>
    {variant === 'scroll' ? <header className="nk-head">
      {p.ribbon}
      <h1 className="nk-illum" style={{'--digits': String(p.root).length}}>{p.root}</h1>
      <Ident p={p}/>
    </header> : null}
    {variant === 'crown' ? <header className="nk-head">{p.ribbon}<Dial p={p}/><DialRest p={p}/><Ident p={p}/></header> : null}
    {tree ? <header className="nk-head">
      {p.ribbon}
      <div id="rf-calc"><Canopy p={p}/></div>
      <div className="nk-root">
        <h1 style={{'--digits': String(p.root).length}}>{p.root}</h1>
        <svg viewBox="0 0 320 46" aria-hidden="true" fill="none"><path d="M160 0v14M160 14C130 16 96 22 20 44M160 14c-14 8-28 16-52 30M160 14v30M160 14c14 8 28 16 52 30M160 14c30 2 64 8 140 30"/></svg>
      </div>
      <Ident p={p}/>
    </header> : null}
    {shared}
    <section className="nk-window" id={tree ? undefined : 'rf-calc'} aria-label="חלון הגילוי">
      {variant === 'scroll' ? <Grid p={p}/> : null}
      <ActiveLine {...panel}/>
      {tree ? <div className="nk-limbs"><Facets facet={facet} setFacet={setFacet} counts={counts} vertical/>{view}</div>
        : <><Facets facet={facet} setFacet={setFacet} counts={counts}/>{view}</>}
      <div className="nk-tools">{p.tools}</div>
    </section>
  </div>
}
