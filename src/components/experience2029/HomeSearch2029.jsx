import React, { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { HOME_SEARCH_SCOPES, homeSearchHref } from "../../lib/homeSearch2029.js";
import { PrivateSearch } from "../gematria2029/CalculatorPrivate337.jsx";

// The results of the site search (package 17) load with the first typed letter; the form itself is drawn, and works, without them.
const Suggestions = React.lazy(() => import("./SiteSearch2029.jsx").then(module => ({ default: module.SiteSearchInline2029 })));

// The Home search (ZURIEL 2.12.2026; its place is below the rooms since 24.12.2026): the field, the where-to-search choice and the submit. Destinations and rules: lib/homeSearch2029.js.
export default function HomeSearch2029({ onNavigate }) {
  const navigate = useNavigate();
  const [scopeKey, setScopeKey] = useState("posts");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const form = useRef(null), close = useCallback(() => setOpen(false), []);
  const go = href => { setOpen(false); onNavigate?.(href); navigate(href); };
  const scope = HOME_SEARCH_SCOPES.find(item => item.key === scopeKey);
  const submit = event => {
    const href = homeSearchHref(scopeKey, term);
    if (!href) return;
    event.preventDefault();
    go(href);
  };
  return <form className="h29-royal-search" action="/2029/posts" method="get" role="search" aria-label="חיפוש באתר" onSubmit={submit} ref={form}
    onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(); }}>
    <div className="h29-royal-search-row">
      <input className="sod29-input" type="search" name="q" maxLength={160} required placeholder={scope.placeholder} aria-label={scope.label}
        value={term} onChange={event => { setTerm(event.target.value); setOpen(true); }} />
      <button className="r29-btn is-primary" type="submit">חיפוש</button>
    </div>
    <div className="h29-royal-search-scopes r29" role="group" aria-label="היכן לחפש">
      {HOME_SEARCH_SCOPES.map(item => <button key={item.key} type="button" className="r29-chip" aria-pressed={item.key === scopeKey} onClick={() => setScopeKey(item.key)}>{item.chip}</button>)}
    </div>
    <PrivateSearch />
    {open && term.trim() ? <React.Suspense fallback={null}><Suggestions at="home" query={term} go={go} field={form} onClose={close} /></React.Suspense> : null}
  </form>;
}
