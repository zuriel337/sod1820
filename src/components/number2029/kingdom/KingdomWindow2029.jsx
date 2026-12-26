// The central discovery window (ZURIEL 25.12.2026): the chosen method's value, and what lives around it, one category at a
// time. The house number never changes here; only the value being looked at does.
import React, {useMemo, useState} from 'react'
import {Link} from 'react-router-dom'
import {knownCount, useKingdomRead} from './kingdomData2029.js'
import {buildWorldCards} from '../../../lib/presentation/numberWorldCards.js'
import {canonicalGraphRelationTitle} from '../../../lib/presentation/canonicalPresentation.js'
import {humanContentTitle} from '../../../lib/presentation/contentTitle.js'
import {numberWorldHref} from '../../../lib/research/numberWorldMaterial2029.js'
import {verseIdentity} from '../../../lib/research/tanakhVerseIdentity.js'
import {worldVerseLocation} from '../../../lib/research/worldLandingNavigation.js'
import {publicPostHref} from '../../../lib/publicPostUrls.js'
import {publicCreditName} from '../../../lib/publicIdentity.js'
import {useGemOpen2029} from '../../experience2029/GemOperand2029.jsx'

export const FACETS = [
  ['phrases', 'ביטויים שווים'], ['worlds', 'עולמות'], ['crossings', 'הצלבות'], ['sources', 'תורה ומקורות'],
  ['codes', 'צפנים וממצאים'], ['docs', 'נהרות ותיעודים'], ['books', 'ספרים ומסעות'], ['tree', 'עץ האחד'], ['raziel', 'רזיאל'],
]

export function facetCounts(p) {
  const n = p.value, d = p.discovery
  const ready = d.value === n
  return {
    phrases: p.matches.length || null,
    worlds: ready ? d.worldCards.length || null : null,
    crossings: (p.crossings.length + p.meetings.length) || null,
    sources: knownCount('sources', n),
    codes: (knownCount('codes', n) || 0) + (ready ? d.findings.length : 0) || null,
    docs: ready ? (d.surface.posts?.length || 0) + (d.surface.galleries?.length || 0) + (d.surface.insights?.length || 0) || null : null,
    books: knownCount('books', n),
    tree: ready ? d.relations.length || null : null,
    raziel: null,
  }
}

export function useDiscovery(discovery) {
  const {value, ready, topics, worlds, relations, findings, sources, surface} = discovery
  const worldCards = useMemo(() => buildWorldCards(worlds, topics), [worlds, topics])
  return {value: ready ? value : null, topics, worldCards, relations, findings, sources, surface}
}

const Wait = ({n}) => <p className="nk-note" role="status">טוען את מה שחי סביב {n}…</p>
const None = ({children}) => <p className="nk-note">{children}</p>

function Phrases(p) {
  const [own, setOwn] = useState(false), [all, setAll] = useState(false), [q, setQ] = useState('')
  const [shown, setShown] = useState(24)
  const gem = useGemOpen2029()
  const byMethod = p.matches.filter(r => r.items.some(i => i.methodKey === p.methodKey))
  const rows = own
    ? p.expressions.map(e => ({phrase: e.phrase, items: [{methodKey: 'רגיל', label: 'רגיל'}]}))
    : all || !byMethod.length ? p.matches : byMethod
  const visible = q ? rows.filter(r => r.phrase.includes(q)) : rows
  return <>
    <div className="nk-sub" role="group" aria-label="אילו ביטויים">
      <button type="button" aria-pressed={!own && !all && !!byMethod.length} disabled={!byMethod.length} onClick={() => {setOwn(false); setAll(false); setShown(24)}}>ב{p.caption} <b>{byMethod.length}</b></button>
      <button type="button" aria-pressed={!own && (all || !byMethod.length)} onClick={() => {setOwn(false); setAll(true); setShown(24)}}>בכל השיטות <b>{p.matches.length}</b></button>
      <button type="button" aria-pressed={own} onClick={() => {setOwn(true); setShown(24)}}>ביטויי {p.root} <b>{p.total || p.expressions.length}</b></button>
    </div>
    <input className="nk-filter" type="search" placeholder="חיפוש ברשימה" aria-label="חיפוש בביטויים" value={q} onChange={e => setQ(e.target.value)}/>
    {p.loading && !own ? <Wait n={p.fmt(p.value)}/> : !visible.length ? <None>אין ביטויים להצגה כאן.</None> :
      <ul className="nk-rows nk-phrases">{visible.slice(0, shown).map(r => <li key={r.phrase}>
        <button type="button" aria-pressed={r.phrase === p.text} onClick={() => p.select(r.phrase, own ? 'רגיל' : (r.items.find(i => i.methodKey === p.methodKey) || r.items[0]).methodKey)}>{r.phrase}</button>
        <button type="button" className="nk-val" aria-label={'חלונית ' + (own ? p.root : p.value) + ' · ' + r.phrase}
          onClick={() => gem({expression: r.phrase, value: own ? p.root : p.value, method: own ? 'רגיל' : (r.items.find(i => i.methodKey === p.methodKey) || r.items[0]).methodKey})}>{r.items.map(p.label).join(' · ')}</button>
      </li>)}</ul>}
    {visible.length > shown ? <button type="button" className="nk-link" onClick={() => setShown(s => s + 24)}>עוד ביטויים ({visible.length - shown})</button>
      : own && p.total > p.expressions.length ? <button type="button" className="nk-link" disabled={p.expressionsLoading} onClick={p.loadMore}>טען ביטויים נוספים</button> : null}
  </>
}

function Worlds(p) {
  const d = p.data
  if (d.value !== p.value) return <Wait n={p.fmt(p.value)}/>
  if (!d.worldCards.length && !d.topics.length) return <None>עוד אין עולמות או התכנסויות שפורסמו סביב {p.fmt(p.value)}.</None>
  return <>
    <ul className="nk-rows">{d.worldCards.map(w => <li key={w.id}>
      <Link to={w.raw?.slug && w.raw?.title ? '/topic/' + encodeURIComponent(w.raw.slug) : numberWorldHref({value: p.value, kind: 'topics'})}>
        <b>{w.label}</b>{w.summary ? <small>{w.summary.slice(0, 90)}</small> : null}</Link>
      {w.count ? <span className="nk-val">{w.count}</span> : null}</li>)}</ul>
    <Link className="nk-link" to={numberWorldHref({value: p.value, kind: 'topics'})}>כל ההתכנסויות של {p.fmt(p.value)}</Link>
  </>
}

function Crossings(p) {
  if (p.crossingsLoading) return <None>טוען הצלבות…</None>
  return <>
    {p.crossings.length ? <ul className="nk-rows">{p.crossings.slice(0, 12).map(c => <li key={c.partner}>
      <button type="button" onClick={() => p.showCrossing(c)}><b>{p.text} ↔ {c.partner}</b><small>{c.methods.map(m => p.label(m) + ' ' + p.fmt(m.value)).join(' · ')}</small></button></li>)}</ul>
      : <None>אין כרגע הצלבות ל"{p.text}".</None>}
    {p.meetings.length ? <><h4>מפגשי שיטות · {p.fmt(p.value)}</h4>
      <ul className="nk-rows">{p.meetings.slice(0, 12).map((m, i) => <li key={i}>
        <button type="button" onClick={() => p.select(m.partner, m.methods.at(-1).methodKey)}><b>{m.partner}</b><small>{m.methods.map(k => k.owner + ' · ' + p.label(k)).join(' ↔ ')}</small></button></li>)}</ul></> : null}
    <button type="button" className="nk-link" onClick={() => p.goSection('rf-cross')}>המפה הגרפית של ההצלבות ↓</button>
  </>
}

function Sources(p) {
  const read = useKingdomRead('sources', p.value)
  const d = p.data
  return <>
    {!read || read.loading ? <Wait n={p.fmt(p.value)}/> : read.error ? <None>הפסוקים לא נטענו כרגע.</None> : !read.rows.length ? <None>אין פסוק ששווה {p.fmt(p.value)} בגימטריה רגילה.</None> :
      <ul className="nk-rows nk-verses">{read.rows.map(v => {
        const m = String(v.ref).match(/^(.+?)\s+(\d+):(\d+)$/)
        const href = m ? worldVerseLocation(verseIdentity({book: m[1], chapter: m[2], verse: m[3]})) : null
        return <li key={v.ref + v.text}>{href ? <Link to={href}><b>{v.text}</b><small>{v.label || v.ref}</small></Link> : <span><b>{v.text}</b><small>{v.label || v.ref}</small></span>}</li>
      })}</ul>}
    {d.value === p.value && d.sources.length ? <Link className="nk-link" to={numberWorldHref({value: p.value, kind: 'sources'})}>{d.sources.length} מקורות נוספים בעולם</Link> : null}
    <button type="button" className="nk-link" onClick={() => p.goSection('number-verses')}>הפסוקים המלאים בדף ↓</button>
  </>
}

function Codes(p) {
  const read = useKingdomRead('codes', p.value)
  const d = p.data
  return <>
    {!read || read.loading ? <Wait n={p.fmt(p.value)}/> : read.error ? <None>הצפנים לא נטענו כרגע.</None> : !read.rows.length ? <None>עוד לא פורסם צופן סביב {p.fmt(p.value)}.</None> :
      <ul className="nk-rows nk-thumbs">{read.rows.map(c => <li key={c.id}><Link to={'/codes/' + encodeURIComponent(c.slug)}>
        {c.miniImage || c.image ? <img src={c.miniImage || c.image} alt="" width="56" height="42" loading="lazy" decoding="async"/> : null}
        <span><b>{c.title}</b><small>{c.term ? c.term + (c.skip ? ' · דילוג ' + c.skip : '') : publicCreditName(c.author)}</small></span></Link></li>)}</ul>}
    {d.value === p.value && d.findings.length ? <><h4>ממצאים</h4><ul className="nk-rows">{d.findings.slice(0, 8).map((f, i) => <li key={f.id || i}>
      <Link to={f.id ? '/world?finding=' + encodeURIComponent(f.id) : numberWorldHref({value: p.value, kind: 'findings'})}><b>{humanContentTitle(f.title || f.label || f.summary || 'ממצא', {max: 90})}</b></Link></li>)}</ul></> : null}
    <Link className="nk-link" to={'/codes?anchor=' + p.value}>כל הצפנים סביב {p.fmt(p.value)}</Link>
  </>
}

function Docs(p) {
  const d = p.data
  if (d.value !== p.value) return <Wait n={p.fmt(p.value)}/>
  const posts = d.surface.posts || [], images = (d.surface.galleries || []).filter(g => g.thumb_url || g.image_url), insights = d.surface.insights || []
  return <>
    {images.length ? <div className="nk-strip">{images.slice(0, 10).map(g => <Link key={g.id} to={numberWorldHref({value: p.value, kind: 'media'})}>
      <img src={g.thumb_url || g.image_url} alt={g.name || 'תמונה'} width="96" height="96" loading="lazy" decoding="async"/></Link>)}</div> : null}
    {posts.length ? <ul className="nk-rows">{posts.map(post => <li key={post.wp_id}><Link to={publicPostHref(post)}><b>{post.title}</b><small>פוסט</small></Link></li>)}</ul> : null}
    {insights.length ? <ul className="nk-rows">{insights.slice(0, 4).map(i => <li key={i.id}><span><b>{i.title || String(i.body || '').slice(0, 80)}</b><small>תיעוד</small></span></li>)}</ul> : null}
    {!posts.length && !images.length && !insights.length ? <None>עוד אין תיעודים שפורסמו סביב {p.fmt(p.value)}.</None> : null}
    <Link className="nk-link" to={'/reality#look=book&number=' + p.value}>ספר הרמזים של {p.fmt(p.value)}</Link>
    <Link className="nk-link" to={numberWorldHref({value: p.value, kind: 'media'})}>כל המדיה בעולם</Link>
  </>
}

function Books(p) {
  const read = useKingdomRead('books', p.value)
  return <>
    {!read || read.loading ? <Wait n={p.fmt(p.value)}/> : read.error ? <None>הספרים לא נטענו כרגע.</None> : !read.rows.length ? <None>עוד אין קטע בספר אהבת תורה סביב {p.fmt(p.value)}.</None> :
      <ul className="nk-rows">{read.rows.map(b => <li key={b.ref}><Link to={b.href}><b>{b.title}</b><small>{[b.why, b.credit].filter(Boolean).join(' · ')}</small></Link></li>)}</ul>}
    <h4>מסעות</h4>
    <button type="button" className="nk-link" onClick={p.onJourneyView}>המסע של המספר {p.fmt(p.root)}</button>
    <Link className="nk-link" to="/journeys">כל המסעות</Link>
  </>
}

function Tree(p) {
  const d = p.data
  if (d.value !== p.value) return <Wait n={p.fmt(p.value)}/>
  const here = '/number/' + p.value
  return <>
    {d.relations.length ? <><h4>קשרים מתועדים בעץ</h4><ul className="nk-rows">{d.relations.slice(0, 14).map((r, i) => {
      // the projection hands findings; the edge itself, with both ends, is inside each one
      const edge = r.projection?.relations?.[0] || r
      const mine = [edge.from, edge.to].find(end => end?.type === 'number' && end.label === String(p.value))
      const other = mine === edge.to ? edge.from : edge.to
      const title = canonicalGraphRelationTitle(edge, {anchorId: mine?.id})
      return <li key={r.id || i}>{other?.href ? <Link to={other.href}><b>{title}</b></Link> : <span><b>{title}</b></span>}</li>
    })}</ul></> : <None>עוד אין קשרים מתועדים בעץ סביב {p.fmt(p.value)}.</None>}
    <Link className="nk-link" to={numberWorldHref({value: p.value, kind: 'findings'})}>{p.fmt(p.value)} בעץ האחד</Link>
  </>
}

function Raziel(p) {
  return <div className="nk-raziel">
    <p>להמשיך מכאן עם "{p.text}" · {p.caption} · {p.fmt(p.value)}. בית המספר נשאר {p.fmt(p.root)}.</p>
    <button type="button" className="nk-primary" onClick={() => p.askRaziel('number_context', {resultValue: p.value})}>לשאול את רזיאל על {p.fmt(p.value)}{p.razielLocked ? ' · בבנייה' : ''}</button>
    <button type="button" className="nk-link" onClick={p.onContinue}>המשך מהניתוח שעל המסך</button>
    <button type="button" className="nk-link" onClick={() => p.analyze('תוצאה')}>ניתוח בינה מלאכותית ↑</button>
  </div>
}

const PANELS = {phrases: Phrases, worlds: Worlds, crossings: Crossings, sources: Sources, codes: Codes, docs: Docs, books: Books, tree: Tree, raziel: Raziel}

export function FacetPanel({facet, ...p}) {
  const Panel = PANELS[facet] || Phrases
  return <Panel {...p} key={p.value}/>
}

// The one line that keeps the house number and the active value apart.
export function ActiveLine(p) {
  return <div className="nk-active" data-fam={p.fam} aria-live="polite">
    <span className="nk-active-text"><small>{p.caption} של</small> <b>{p.text}</b></span>
    <strong dir="ltr">{p.value == null ? 'הקשר' : p.fmt(p.value)}</strong>
    <span className="nk-active-acts">
      {p.value != null && p.value !== p.root ? <button type="button" onClick={() => p.onResult(p.value)}>לדף {p.fmt(p.value)}</button> : null}
      <button type="button" onClick={p.quick} disabled={p.value == null}>חלונית</button>
    </span>
    {p.value != null && p.value !== p.root ? <small className="nk-anchor">מסתכלים על {p.fmt(p.value)} · בית המספר נשאר {p.fmt(p.root)}</small> : null}
  </div>
}
