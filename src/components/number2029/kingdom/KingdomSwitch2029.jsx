import React, {useState} from 'react'

// Preview comparison only (ZURIEL 25.12.2026: he chooses the direction before it is built for good). The live domains
// never show it, and the current מלכות stays the default.
const LIVE = /^(www\.)?sod1820\.co\.il$|^sod1820\.vercel\.app$/
export const KINGDOMS = [['', 'הנוכחית'], ['scroll', 'מגילה'], ['crown', 'כתר'], ['tree', 'עץ']]
const KEY = 'sod2029:malchut-preview'
const valid = id => KINGDOMS.some(([k]) => k === id)

export function useKingdomPreview() {
  const [choice, set] = useState(() => {
    if (typeof window === 'undefined' || LIVE.test(window.location.hostname)) return ''
    const asked = new URLSearchParams(window.location.search).get('malchut')
    if (asked != null && valid(asked)) { try { sessionStorage.setItem(KEY, asked) } catch {} return asked }
    try { const saved = sessionStorage.getItem(KEY); return saved && valid(saved) ? saved : '' } catch { return '' }
  })
  const choose = id => { try { sessionStorage.setItem(KEY, id) } catch {} set(id) }
  return [choice, typeof window !== 'undefined' && !LIVE.test(window.location.hostname) ? choose : null]
}

export default function KingdomSwitch2029({choice, onChoose}) {
  if (!onChoose) return null
  return <div role="group" aria-label="השוואת חלופות מלכות" data-kingdom-switch style={{display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 0, margin: '0 auto 6px', padding: '0 4px', fontSize: 14}}>
    <small style={{opacity: .75, paddingInlineEnd: 4}}>להשוואה:</small>
    {KINGDOMS.map(([id, name]) => <button type="button" key={id || 'now'} aria-pressed={choice === id} onClick={() => onChoose(id)}
      style={{minHeight: 40, padding: '0 9px', background: 'none', boxShadow: 'none', borderRadius: 0, color: 'inherit', font: 'inherit', fontWeight: choice === id ? 700 : 400, border: 0, borderBottom: choice === id ? '3px solid var(--gold)' : '3px solid transparent', cursor: 'pointer'}}>{name}</button>)}
  </div>
}
