import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import { HOME_SEARCH_SCOPES, homeSearchHref } from "../../lib/homeSearch2029.js";

// The Home opening search (ZURIEL 2.12.2026): the field, the where-to-search choice and the submit. Destinations and rules: lib/homeSearch2029.js.
export default function HomeSearch2029({ onNavigate }) {
  const navigate = useNavigate();
  const [scopeKey, setScopeKey] = useState("posts");
  const [term, setTerm] = useState("");
  const scope = HOME_SEARCH_SCOPES.find(item => item.key === scopeKey);
  const submit = event => {
    const href = homeSearchHref(scopeKey, term);
    if (!href) return;
    event.preventDefault();
    onNavigate?.(href);
    navigate(href);
  };
  return <form className="h29-royal-search" action="/2029/posts" method="get" role="search" aria-label="חיפוש באתר" onSubmit={submit}>
    <div className="h29-royal-search-row">
      <input className="sod29-input" type="search" name="q" maxLength={160} required placeholder={scope.placeholder} aria-label={scope.label}
        value={term} onChange={event => setTerm(event.target.value)} />
      <button className="r29-btn is-primary" type="submit">חיפוש</button>
    </div>
    <div className="h29-royal-search-scopes r29" role="group" aria-label="היכן לחפש">
      {HOME_SEARCH_SCOPES.map(item => <button key={item.key} type="button" className="r29-chip" aria-pressed={item.key === scopeKey} onClick={() => setScopeKey(item.key)}>{item.chip}</button>)}
    </div>
  </form>;
}
