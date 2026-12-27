// The discovery window's own reads (ZURIEL 25.12.2026). Everything here comes through an existing public reader and is
// asked for only when its category is opened; equal phrases, worlds, topics, relations, findings and posts are the
// projection the number page already loads for the active value. No new engine, no preload.
import {useEffect, useState} from 'react'
import {fetchVersesByGematria} from '../../../lib/research/verseGematriaSources.js'
import {fetchPublicLibrary2029} from '../../../lib/research/publicLibraryContinuity2029.js'
import {readBookPassages2029} from '../../../lib/bookPassages2029.js'

const cache = new Map()
const READERS = {
  sources: n => fetchVersesByGematria(n, {limit: 12}).then(r => ({rows: r.verses || [], count: r.count ?? (r.verses || []).length})),
  codes: n => fetchPublicLibrary2029({kind: 'codes', anchor: n, limit: 12}).then(r => ({rows: r.items || [], count: (r.items || []).length, more: r.more})),
  books: n => readBookPassages2029({value: n, limit: 8}).then(r => ({rows: r.items || [], count: r.total || 0})),
}

export function useKingdomRead(facet, value) {
  const key = READERS[facet] && Number.isSafeInteger(value) && value > 0 ? facet + ':' + value : null
  const [state, setState] = useState({key: null})
  useEffect(() => {
    if (!key) return
    if (cache.has(key)) { setState({key, ...cache.get(key)}); return }
    let live = true
    setState({key, loading: true})
    READERS[facet](value).then(data => {
      cache.set(key, data)
      if (cache.size > 30) cache.delete(cache.keys().next().value)
      if (live) setState({key, ...data})
    }, () => { if (live) setState({key, error: true}) })
    return () => { live = false }
  }, [key])
  if (!key) return null
  if (state.key === key) return state
  return cache.has(key) ? {key, ...cache.get(key)} : {key, loading: true}
}

// What is already known without asking again, for the counts on the categories.
export function knownCount(facet, value) {
  return cache.get(facet + ':' + value)?.count ?? null
}

// The product's own colour families of the methods (calculatorIlluminated337.css).
export const famOf = k => k.startsWith('גדול') ? 'great' : k.includes('משולש') || k === 'קדמי' ? 'tri' : k.includes('מסתתר') ? 'hidden' : k.includes('ריבוע') ? 'square' : k.includes('מילוי') ? 'fill' : 'base'
