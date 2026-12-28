import React, { useEffect, useId, useRef, useState } from "react";
import { fetchSiteSearch2029, SITE_SEARCH_GROUPS, siteSearchMoreHref, siteSearchSeries } from "../../lib/research/siteSearch2029.js";
import { siteSearchGematriaHref } from "../../lib/research/siteSearchPlaces2029.js";
import { plainClick, siteSearchKind, useSiteSearch2029 } from "./useSiteSearch2029.js";
import "./siteSearch2029.css";
import { PrivateSearch } from "../gematria2029/CalculatorPrivate337.jsx";

function Highlight({ title, query }) {
  const at = title.toLocaleLowerCase("he").indexOf(query.toLocaleLowerCase("he"));
  if (!query || at < 0) return title;
  return <>{title.slice(0, at)}<mark>{title.slice(at, at + query.length)}</mark>{title.slice(at + query.length)}</>;
}
// One result, the same in the panel and under a field of a page.
function Result({ item, query, auto = false, ...link }) {
  return <a data-action-id="search.result" href={item.href} {...link}>
    <small>{siteSearchKind(item)}</small>
    <strong dir={auto ? "auto" : undefined}><Highlight title={item.title} query={query} /></strong>
    {item.detail && item.detail !== item.title ? <span dir={auto ? "auto" : undefined}>{item.detail}</span> : null}
  </a>;
}
// Site-wide search is its own section; it is not credited to the page it was opened on.
const SITE_SEARCH = Object.freeze({ section: 'site_search' });
export default function SiteSearch2029({ locale = "he", royal = false, query, setQuery, go, reader = fetchSiteSearch2029 }) {
  const telemetry = useRef(null);
  useEffect(() => { let live = true; void import("../../lib/siteActivity2029.js").then(m => { if (live) telemetry.current = m.recordSiteActivity; }).catch(()=>{}); return () => { live = false; }; }, []);
  const listId = useId(), inputRef = useRef(null), typing = useRef(false);
  const [filter, setFilter] = useState("all"), [activeId, setActiveId] = useState(null);
  const [composing, setComposing] = useState(false);
  const { term, invalid, eligible, items, loading, failed, offered, retry } = useSiteSearch2029(query, { filter, composing, reader });
  // Partial groups can arrive in a different order. Keyboard selection follows
  // the identity the person chose, never an index that shifts under Enter.
  const active = items.findIndex(item => item.id === activeId);
  const open = item => { if (item?.href) { telemetry.current?.("select", SITE_SEARCH); go(item.href); } };
  const onLink = (event, item) => {
    if (!plainClick(event)) return;
    event.preventDefault(); open(item);
  };
  useEffect(() => { const id = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true })); return () => cancelAnimationFrame(id); }, []);
  useEffect(() => { setActiveId(null); }, [term, filter]);
  const keyDown = event => {
    if (event.isComposing || event.nativeEvent?.isComposing) return;
    if (["ArrowDown", "ArrowUp"].includes(event.key) && items.length) {
      event.preventDefault();
      setActiveId(previous => {
        const index = items.findIndex(item => item.id === previous);
        const next = event.key === "ArrowDown" ? (index + 1) % items.length : (index <= 0 ? items.length : index) - 1;
        return items[next].id;
      });
    }
    if (event.key === "Enter" && active >= 0 && items[active]) { event.preventDefault(); open(items[active]); }
  };
  useEffect(() => { if (active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, listId]);
  const calculator = eligible ? siteSearchGematriaHref(term) : null;
  // Only the count follows the interface language. Query and original titles
  // retain their own script, including during IME composition.
  const displayCount = royal && /^[a-z]{2,3}$/i.test(locale) ? items.length.toLocaleString(locale) : items.length;
  return <section className="sod29-site-search" aria-label="חיפוש תוכן באתר">
    {!royal && <p>פוסטים, נושאים, סדרות וכותבים. התחילו להקליד ובחרו מההצעות.</p>}
    <form onSubmit={event => { event.preventDefault(); if (eligible) telemetry.current?.("search", SITE_SEARCH); if (items.length) { setActiveId(items[0].id); inputRef.current?.focus(); } else if (!eligible) inputRef.current?.focus(); else retry(); }}>
      <label htmlFor={`${listId}-input`}>מה מחפשים?</label>
      <div className="sod29-site-search-input" data-invalid={royal && invalid ? "true" : undefined}>
        <input data-action-id="search.query" id={`${listId}-input`} ref={inputRef} data-autofocus type="search" dir={royal && query ? "auto" : undefined} role="combobox" autoComplete="off"
          placeholder={royal ? "מספר, חדר, פוסט או כותב" : "פוסט, נושא, סדרה או כותב…"} value={query} maxLength={120}
          onChange={event => { if (!typing.current) { telemetry.current?.("typing", SITE_SEARCH); typing.current = true; } setQuery(event.target.value); }} onBlur={() => { typing.current = false; }} onKeyDown={keyDown}
          onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
          aria-invalid={royal && invalid ? true : undefined} aria-autocomplete="list" aria-expanded={items.length > 0} aria-controls={listId}
          aria-activedescendant={active >= 0 && items[active] ? `${listId}-${active}` : undefined}
          aria-describedby={`${listId}-status`} />
        {query ? <button data-action-id="search.clear" type="button" aria-label="ניקוי החיפוש" onClick={() => { setQuery(""); inputRef.current?.focus(); }}>×</button> : null}
        <button data-action-id="search.submit" type="submit" className={royal ? "sod29-action r29-btn is-primary" : "sod29-action"}>חפש</button>
      </div>
    </form>
    <PrivateSearch />
    <div className="sod29-site-search-filters" role="group" aria-label="סוג התוצאות">
      {[{ key: "all", label: "הכול" }, { key: "places", label: "מקומות באתר" }, ...SITE_SEARCH_GROUPS].map(group => <button data-action-id="search.filter" key={group.key} className={royal ? "r29-chip" : undefined} type="button"
        aria-pressed={filter === group.key} onClick={() => setFilter(group.key)}>{group.label}</button>)}
    </div>
    <p id={`${listId}-status`} role="status" className="sod29-site-search-status">
      {invalid || (!eligible && !items.length ? "הקלידו לפחות שתי אותיות או ספרות להצעות. אפשר גם להתחיל מסדרה:" : loading ? "מחפש באתר…" : items.length ? `${displayCount} הצעות לפתיחה` : failed.length ? "חלק מהתוצאות אינן זמינות כרגע." : "לא נמצאו תוצאות לחיפוש הזה. נסו מילה קצרה יותר.")}
    </p>
    {!eligible && !invalid && !items.length ? <div className="sod29-site-search-start" aria-label="סדרות באתר">
      {siteSearchSeries().filter(item => offered(item.href)).map(item => <a data-action-id="search.series" key={item.id} href={item.href} onClick={event => onLink(event, item)}>{item.title}</a>)}
    </div> : null}
    <ul id={listId} role="listbox" aria-label="השלמות ותוצאות מהאתר" aria-busy={loading}>
      {items.map((item, index) => <li role="none" key={item.id}>
        <Result item={item} query={term} auto={royal} onClick={event => onLink(event, item)} id={`${listId}-${index}`} role="option" aria-selected={active === index} tabIndex={-1} />
      </li>)}
    </ul>
    {failed.length ? <div className="sod29-site-search-failure" role="alert">
      <span>לא ניתן כרגע לקרוא: {failed.map(g => g.label).join(", ")}. התוצאות הזמינות נשארות מוצגות.</span>
      <button data-action-id="search.retry" type="button" onClick={retry}>ניסיון נוסף</button>
    </div> : null}
    {eligible ? <div className="sod29-site-search-more">
      <a data-action-id="search.posts" href={siteSearchMoreHref("posts", term)} onClick={event => onLink(event, { href: siteSearchMoreHref("posts", term) })}>עוד פוסטים</a>
      {offered("/world") ? <a data-action-id="search.world" href={siteSearchMoreHref("world", term)} onClick={event => onLink(event, { href: siteSearchMoreHref("world", term) })}>המשך חיפוש בעולם</a> : null}
      {calculator ? <a data-action-id="search.result" href={calculator} onClick={event => onLink(event, { href: calculator })}>גימטריה של ״{term}״</a> : null}
      <small>מקורות מוצעים לפי שם הכותב. חיפוש בתוך חומרי המקור זמין בעולם.</small>
    </div> : null}
    <small className="sod29-site-search-help">↑ ↓ לבחירה · Enter לפתיחה · Esc לחזרה.</small>
  </section>;
}

// The same results under a field that a page already has (Home, the Hall). The field, its look and what its own button does stay with the page; `field`
// is the element around it. ↓ enters the list, ↑ from the first result returns to the field; the first Esc only closes the list and keeps the words. `except` is what the page already lists itself.
export function SiteSearchInline2029({ query, go, field, at, except = null, onClose = null }) {
  const list = useRef(null);
  const { term, eligible, items: all, loading, failed, retry } = useSiteSearch2029(query);
  const items = except ? all.filter(item => !except(item)) : all;
  const calculator = eligible ? siteSearchGematriaHref(term) : null;
  const follow = href => event => {
    if (!plainClick(event)) return;
    event.preventDefault();
    void import("../../lib/siteActivity2029.js").then(m => m.recordSiteActivity("select", SITE_SEARCH)).catch(() => {});
    go(href);
  };
  useEffect(() => {
    const box = field?.current;
    if (!box) return undefined;
    const keyDown = event => {
      if (event.isComposing) return;
      if (event.key === "Escape" && onClose) { event.preventDefault(); onClose(); box.querySelector("input")?.focus(); return; }
      if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
      const input = box.querySelector("input"), stops = [input, ...(list.current?.querySelectorAll("a") || [])];
      const from = stops.indexOf(document.activeElement), next = from + (event.key === "ArrowDown" ? 1 : -1);
      if (from < 0 || next < 0 || next >= stops.length) return;
      event.preventDefault(); stops[next].focus();
    };
    const away = event => { if (onClose && !box.contains(event.target)) onClose(); };
    box.addEventListener("keydown", keyDown); document.addEventListener("pointerdown", away);
    return () => { box.removeEventListener("keydown", keyDown); document.removeEventListener("pointerdown", away); };
  }, [field, onClose]);
  if (!eligible && !items.length) return null;
  const words = loading ? "מחפש באתר…" : items.length ? `${items.length} הצעות מהאתר` : failed.length ? "חלק מהתוצאות אינן זמינות כרגע." : "לא נמצאו תוצאות באתר. נסו מילה קצרה יותר.";
  return <section className="ssi29" data-at={at} aria-label="הצעות מהאתר" ref={list}>
    <p role="status">{words}{!loading && failed.length ? <button type="button" onClick={retry}>ניסיון נוסף</button> : null}</p>
    {items.length || calculator ? <ul>
      {items.map(item => <li key={item.id}><Result item={item} query={term} auto onClick={follow(item.href)} /></li>)}
      {calculator ? <li><Result item={{ href: calculator, label: "מחשבון", title: `גימטריה של ״${term}״` }} query="" auto onClick={follow(calculator)} /></li> : null}
    </ul> : null}
  </section>;
}
