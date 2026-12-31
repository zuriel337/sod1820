// The footer's "מימד חמש" row (ZURIEL 29.11.2026, 337: restoring the reading flow), rebuilt from the old footer's DimensionFiveRail compact
// (623b8d38a^: src/components/DimensionFiveRail.jsx, shown first in the footer on every page but the Home): a header "🌀 מימד חמש" with a link to
// all of it, then a sideways row of the newest videos as small 3:4 cards with a play mark and a short title. A card opens the vertical
// player (DimensionFiveFeed2029.jsx, the old DimensionFiveFeed) at that video; a card the player cannot play opens its Post.
// 2029 form: "מימד חמש" is a SERIES (Doc37 DEC-SERIES-003/006: a consciousness series of the publisher בדרך לנצח, text, audio and video), so
// the row is a view of that series like the Home's series floor: its members through the existing series reader (contentSeries2029Identity.js
// owns the membership), its name linking to the series page (/2029/posts?series=dimension-five, the one series address) and its publisher.
// The series' small follow bell (the Post's family, ZURIEL 2.12.2026) sits in the header; the footer loads on approach, so it adds nothing to the entry's map
// (Speed Law). Colours, type and radius are the Royal layer's tokens in the three display modes.
// The footer's row follows the whole category (ZURIEL 31.12.2026): a guest creator's Post stands in it by its date, with its own credit. The series, its page and its
// player are unchanged.
// Loaded on approach by the footer (Footer2029.jsx), never with the page; not on the Home, the Heichal or the Bible code (ZURIEL 29.11.2026).
// Measured as a STORY (ZURIEL 29.11.2026: "כל סטורי צריך מדידה"): the story_2029 family (traffic_intelligence_law STORY 2029 EVENT FAMILY,
// in ingest_event v_spec and the request worker), registered when this module loads, as the family asks: content_world "dim5", entry_surface
// "footer", item_ref "post:<id>" (a public Post), index. The two actions the family has no event for (the full Post, share) stay in entry_2029.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchContentSeriesMembers2029, fetchContentSubSeriesMembers2029 } from "../../lib/research/contentSeries2029Projection.js";
import { contentSeriesByKey } from "../../lib/research/contentSeries2029Identity.js";
import { thumb } from "../../lib/img.js";
import { postAddressSlug } from "../../lib/publicPostUrls.js";
import { emit } from "../../lib/events.js";
import { registerStorySpec2029 } from "../../lib/publicReadingStorySpec2029.js";
import SeriesBell2029 from "./SeriesBell2029.jsx";
import "./royal2029.css";
import { usePartReturnPlace } from "../../lib/returnPlace2029.js";
import "./dimensionFive2029.css";
import WaitingLine from "../WaitingLine.jsx";

export const D5_SERIES_KEY = "dimension-five";
export const D5_ROW_LIMIT = 12;   // the old rail: the newest 16, drafts and forum Posts dropped, 12 shown
// The gate of the Home shelf only: the footer row on every other page does not load it.
const GateLazy = React.lazy(() => import("./DimensionFiveEntrance.jsx").then(module => ({ default: module.DimensionFiveGate })));
// The picture a video of the site gets stands in the video's own folder, so a video is known also when its Post does not carry the "וידאו" category.
const isVideo337 = item => item.kind337==="video" || /\/2029\/video\//.test(item.imageUrl || "");
const FeedLazy = React.lazy(() => import("./DimensionFiveFeed2029.jsx"));

registerStorySpec2029();
// The row has two surfaces (ZURIEL 2.12.2026: "פס כרטיסים נגלל למימד חמש באמצע העמוד"): the footer (every page but the Home) and the middle of the Home. The surface is
// the story's entry_surface ("footer" | "home"), so each is measured on its own; the family's fields are tokens, so no new event type is needed.
const SURFACES = Object.freeze({ footer: "footer", home: "home" });
/** story_2029 event for a series item (index is its 1-based position in the rail or the player). */
export function measureDimensionFiveStory2029(eventType, { item = null, index = null, dwellMs = null, surface = "footer" } = {}) {
  emit("story_2029", eventType, { props: { content_world: "dim5", entry_surface: SURFACES[surface] || "footer", item_ref: item?.id != null ? `post:${item.id}` : null, index, dwell_ms: dwellMs } });
}
// impression: once per (item, entry, session), as the family defines it
const impressionsKey = surface => `sod_story_impressions_dim5_${SURFACES[surface] || "footer"}`;
function firstImpression(id, surface = "footer") {
  const IMPRESSIONS_KEY = impressionsKey(surface);
  try {
    const seen = new Set(JSON.parse(sessionStorage.getItem(IMPRESSIONS_KEY) || "[]"));
    if (seen.has(String(id))) return false;
    seen.add(String(id)); sessionStorage.setItem(IMPRESSIONS_KEY, JSON.stringify([...seen].slice(-200)));
    return true;
  } catch { return true; }
}
// The actions the story family has no event for (the full Post, share): entry_2029, the action and the position only.
export const measureDimensionFive2029 = (eventType, props = {}) => emit("entry_2029", eventType, { props: { entry_surface: "footer", action_id: "dimension_five", ...props } });

export default function DimensionFiveRow2029({ surface = "footer", exclude = null, category337=null }) {
  const [source, setState] = useState({ loading: true, items: [] });
  const [open, setOpen] = useState(null);   // { index } while the player is open
  const rootRef = useRef(null);
  const spec = contentSeriesByKey(D5_SERIES_KEY);
  const seriesHref = `/2029/posts?series=${encodeURIComponent(D5_SERIES_KEY)}`;

  const home337=category337!==null;
  usePartReturnPlace(rootRef,{active:home337,ready:!source.loading,over:".d5m"});
  const [stars337,tab337]=useState(false), [retry337,reload337]=useState(0);
  useEffect(() => {
    const controller = new AbortController();
    if (home337) setState({ loading:true, items:[] });
    const request = home337 && stars337
      ? fetchContentSubSeriesMembers2029('beyond-the-stars', { media:true, limit:4, signal:controller.signal })
      : home337 ? fetchContentSeriesMembers2029(D5_SERIES_KEY, { media:true, limit:4, signal:controller.signal })
      : import("../../lib/research/dimensionFiveSeries2029.js").then(module => module.fetchDimensionFiveLatest2029({ limit:D5_ROW_LIMIT, signal:controller.signal }));
    request
      .then(items => !controller.signal.aborted && setState({ loading: false, items: exclude && exclude.size ? items.filter(item => !exclude.has(String(postAddressSlug(item.href)))) : items }))
      .catch(() => { if (!controller.signal.aborted) setState({ loading: false, failed:true, items: [] }); });
    return () => controller.abort();
  }, [home337,stars337,retry337]);
  const entries = home337 && !stars337 && !source.loading ? [...category337,...source.items].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||Number(a.id)-Number(b.id)) : null;
  const state=entries ? {...source,items:entries.filter((v,k)=>entries.findIndex(w=>w.id===v.id||w.href===v.href)===k).slice(0,4)} : source;
  const episodeKeys=home337?state.items.map(x=>x.id).join(','):'';

  // Story impressions, one IntersectionObserver for the rail (no polling): a card at least 50% visible for one second, once per session.
  const ready = !state.loading && state.items.length > 0;
  useEffect(() => {
    const el = rootRef.current;
    if (!ready || !el || typeof IntersectionObserver === "undefined") return undefined;
    const timers = new Map();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const index = Number(entry.target.getAttribute("data-story-index"));
        const item = state.items[index];
        if (!item) continue;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (!timers.has(item.id)) timers.set(item.id, setTimeout(() => {
            observer.unobserve(entry.target);
            if (firstImpression(item.id, surface)) measureDimensionFiveStory2029("impression", { item, index: index + 1, surface });
          }, 1000));
        } else if (timers.has(item.id)) { clearTimeout(timers.get(item.id)); timers.delete(item.id); }
      }
    }, { threshold: [0, 0.5] });
    el.querySelectorAll("[data-story-index]").forEach(card => observer.observe(card));
    return () => { timers.forEach(clearTimeout); observer.disconnect(); };
  }, [ready, episodeKeys]); // eslint-disable-line react-hooks/exhaustive-deps

  // The old rail returned nothing once it knew there were no videos; the footer keeps the row's place while it loads (no shift).
  if (!home337 && !state.loading && !state.items.length) return null;
  const openAt = (event, index) => {
    event.preventDefault();
    measureDimensionFiveStory2029("viewer_open", { item: state.items[index], index: index + 1, surface });
    setOpen({ index });
  };
  if(home337) return shelf337({n:state,h:rootRef,y:seriesHref,stars337,tab337,reload337,open:openAt,viewer:open,close:setOpen,spec});
  return <section ref={rootRef} className="d5r29 r29" data-tone="violet" aria-label="מימד חמש — סרטונים" aria-busy={state.loading} data-dimension-five-row={state.loading ? "loading" : "ready"} data-dimension-five-surface={surface}>
    <div className="d5r29-head">
      <span className="d5r29-name"><Link className="d5r29-series" to={seriesHref}><span aria-hidden="true">🌀</span> {spec?.label || "מימד חמש"}</Link>
        {spec?.publisherLabel ? <small>סדרה · {spec.publisherLabel}</small> : <small>סדרה</small>}</span>
      <SeriesBell2029 seriesKey={D5_SERIES_KEY} label={spec?.label || "מימד חמש"} source={surface === "home" ? "home_dimension_five_2029" : "footer_dimension_five_2029"} />
      <Link className="d5r29-all" to={seriesHref}>לכל הפוסטים בסדרה <span aria-hidden="true">←</span></Link>
    </div>
    <ul className="d5r29-row">
      {state.loading
        ? Array.from({ length: 6 }, (_, i) => <li key={i} className="d5r29-card is-skel" aria-hidden={i ? "true" : undefined}>
          <span className="d5r29-media" />{i === 0 ? <WaitingLine as="span" className="d5r29-status">טוען את סרטוני מימד חמש…</WaitingLine> : null}</li>)
        // A guest creator's Post is not a chapter of the series: it is not counted as one, it names its creator, and it opens as its page (as on the Home).
        : state.items.map((item, index) => <li key={item.id} className="d5r29-card" data-story-index={item.guest337 ? undefined : index}>
          <Link to={item.href} onClick={item.guest337 ? undefined : event => openAt(event, index)} data-dimension-five-card={item.id}>
            <span className="d5r29-media">
              {item.imageUrl ? <img src={thumb(item.imageUrl, 200) || item.imageUrl} alt="" loading="lazy" decoding="async" /> : <span className="d5r29-glyph" aria-hidden="true">🌀</span>}
              <i aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></i>
            </span>
            <span className="d5r29-title">{item.title}</span>
            {item.guest337 && item.author ? <small className="d5r29-by" dir="auto">{item.author}</small> : null}
          </Link>
        </li>)}
    </ul>
    {open ? <React.Suspense fallback={null}>
      <FeedLazy items={state.items} startIndex={open.index} onClose={() => setOpen(null)} surface={surface} />
    </React.Suspense> : null}
  </section>;
}

import * as p from 'react/jsx-runtime';
function shelf337({n,h,y,stars337,tab337,reload337,open,viewer,close,spec}){
 const make=p.jsx,many=p.jsxs,kind={video:'וידאו',audio:'שמע',article:'מאמר'};
 const star=spec.subSeries.find(x=>x.key==='beyond-the-stars');
 const tab=(flag,label)=>make('button',{type:'button','aria-pressed':stars337===flag,onClick:()=>tab337(flag),children:label});
 // The newest video leads the shelf, whole and large; under it stands the gate, and then the latest ones (ZURIEL 29.12.2026).
 const newest=n.items.findIndex(isVideo337);
 const episode=(item,j)=>{
  const external=item.guest337||item.kind337==='article';
  const title=item.title.replace(/\s*\|\s*מימד חמש\s*$/,'');
  const what=isVideo337(item)?'video':item.kind337,media=kind[what]||kind.article;
  const cover=many('span',{className:'cover337',children:[
    item.imageUrl&&make('img',{src:item.imageUrl,loading:'lazy',decoding:'async',alt:'',onError:e=>{e.currentTarget.hidden=true}}),
    many('span',{className:'media337',children:[make('svg',{'aria-hidden':true,width:13,height:13,viewBox:'0 0 16 16',fill:'currentColor',children:make('path',{d:what==='video'?'M4 2L14 8L4 14Z':what==='audio'?'M7 2L14 1V5L9 6V12A3 3 0 1 1 7 9Z':'M2 3h12v2H2zM2 7h12v2H2zM2 11h8v2H2z'})}),media]})
  ]});
  return make(j===newest?'div':'li',{className:j===newest?'newest337':undefined,'data-story-index':item.guest337?undefined:j,children:many(Link,{className:'episode337',to:item.href,'data-dimension-five-card':item.id,
    onClick:external?undefined:event=>{if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)open(event,j)},
    children:[cover,make('strong',{dir:/[א-ת]/.test(title)?'rtl':'auto',children:title}),make('small',{dir:'auto',children:item.author})]})},item.id);
 };
 const lead=newest<0?null:episode(n.items[newest],newest);
 const episodes=n.items.map((item,j)=>j===newest?null:episode(item,j)).filter(Boolean);
 return many('section',{ref:h,className:'space337','aria-label':spec.label,'data-dimension-five-row':n.loading?'loading':'ready',children:[
  many('header',{className:'head337',children:[make('h2',{children:spec.label}),make(Link,{to:y,children:'לסדרה המלאה ←'})]}),
  many('div',{className:'tabs337',children:[tab(false,'האחרונים'),star&&tab(true,star.label),make(SeriesBell2029,{seriesKey:D5_SERIES_KEY,label:spec.label,source:'home_dimension_five_2029'})]}),
  n.loading?make('div',{className:'newest337',children:make(WaitingLine,{children:'הפרקים בטעינה…'})}):lead,
  make('div',{className:'gate337',children:make(React.Suspense,{fallback:null,children:make(GateLazy,{place:'home'})})}),
  n.loading?null:episodes.length?make('ul',{className:'episodes337',tabIndex:0,'aria-label':stars337?star.label:spec.label,children:episodes}):!lead&&!n.failed&&make('p',{role:'status',children:'אין כרגע פרקים להצגה'}),
  n.failed&&make('button',{type:'button',onClick:()=>reload337(x=>x+1),children:'טעינת הפרקים מחדש'}),
  viewer&&make(React.Suspense,{fallback:make(WaitingLine,{children:'הנגן בטעינה…'}),children:make(FeedLazy,{items:n.items,startIndex:viewer.index,onClose:()=>close(null),surface:'home'})})
 ]});
}
