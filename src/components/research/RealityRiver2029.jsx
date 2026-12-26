import React, { Suspense, lazy, memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { splitMessageNumbers } from '../../lib/community/messageNumbers.js';
import { OWNER_REVIEW } from '../../lib/publicLaunch2029.js';
import CanonicalMediaImage2029 from '../experience2029/CanonicalMediaImage2029.jsx';
import RealityStreamFollow2029 from './RealityStreamFollow2029.jsx';
import { use2029Shell } from '../experience2029/Sod2029Shell.jsx';
import ShareActions from '../ShareActions.jsx';
import { worldMediaPublicShare } from '../../lib/research/worldFindingShare.js';
import { getRealityHints } from '../../lib/supabase.js';
import { realityStreamDatePresentation2029, loadPublicRealityStream2029 } from '../../lib/research/topicSourceContext.js';
import { publicMediaCaption, publicMediaTitle } from '../../lib/presentation/contentTitle.js';
import { numberExpressionFocusHref } from '../../lib/research/numberExpressionFocus.js';
import { treatmentVars, use2029Palette } from '../../lib/palette2029.js';
import { recordTimeLabel } from '../../lib/relativeTime2029.js';
import './realityRiver2029.css';

const RecordCipher = lazy(() => import('./RecordCipher2029.jsx'));

// Reuse the admitted occurrence and the existing Number action. A mention in a
// caption is a link, never a verified calculation or an additional stored tag.
function StreamDescription({ item, title, caption, date, tag, onNumber }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const more = [...new Set(item.storedNumbers?.all || [])].filter(n => n !== tag && Number.isSafeInteger(n) && n > 0);
  const text = (caption !== title ? caption : '')?.replace(/[\s—–-]*\/codes\/[^\s)]+/gu, '');
  // תיעוד שכתוב בו צופן: בפירוט הפתוח עומד הצופן עצמו, מאותו רכיב ומאותה רשומה כמו בזרם המלא
  const told = `${title}\n${caption || ''}`, coded = /צופן|\/codes\//u.test(told);
  const number = (n, label, key) => <Link key={key} to={numberExpressionFocusHref(n)}
    onClick={event => onNumber(event,n)} aria-label={`פתיחת חלונית המספר ${label}`}><bdi>{label}</bdi></Link>;
  const gallery = publicMediaCaption(item.legacyPlacement?.galleryName);
  if (!text && !coded && !more.length && !gallery && !date && !item.streamAddedAt) return null;
  return <div className="stream-caption337" data-open={open}>
    <div id={id} className="stream-body337" aria-hidden={!open} role="region" aria-label="פירוט התמונה" tabIndex={open ? 0 : undefined}>
      {text && <p className="r29-picture-detail" dir="auto">{open ? splitMessageNumbers(text).map((part,i) =>
        part.number == null ? part.text : number(part.number,part.text,i)) : text}</p>}
      {open && <>
        {coded && <Suspense fallback={null}><RecordCipher text={told}/></Suspense>}
        {!!more.length && <p className="stream-tags337">מספרים נוספים במקור {more.map(n => number(n,n.toLocaleString('en-US'),n))}</p>}
        {gallery && <p>מתוך {gallery}</p>}
        {item.occurredOn && <p>יום האירוע · <time dateTime={item.occurredOn}>{item.occurredOn.split('-').reverse().join('.')}</time></p>}
        {date && <p>{date.kind === 'עדכון' ? 'יום העדכון באתר' : date.kind} · <time dateTime={date.dateTime}>{date.label}</time></p>}
        {item.streamAddedAt && date?.dateTime !== item.streamAddedAt && <p>נוסף לזרם · <time dateTime={item.streamAddedAt}>{recordTimeLabel(item.streamAddedAt, 'relative')}</time></p>}
      </>}
    </div>
    <button className="stream-toggle337" type="button" aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(!open)}>{open ? 'צמצום הפירוט' : 'לכל הפירוט'}
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
    </button>
  </div>;
}

const RiverPicture = memo(function RiverPicture({ item, index, selected, registerCard, roles, compact337=false, onNumber, onLeave }) {
  const [large, setLarge] = useState(false);
  if (!selected && large) setLarge(false);
  const title = publicMediaTitle(item.legacyPlacement?.originalName) || 'תמונה מתוך הזרם';
  const caption = compact337 ? publicMediaCaption(item.legacyPlacement?.originalCaption) : "";
  const date = realityStreamDatePresentation2029(item);
  const share = useMemo(() => worldMediaPublicShare(item, {
    origin: typeof window !== 'undefined' ? window.location.origin : null,
  }), [item]);
  const tag = Number.isSafeInteger(item.storedNumbers?.primary) && item.storedNumbers.primary > 0 ? item.storedNumbers.primary : null;
  const cardRef = useCallback(el => registerCard(item.galleryImageId, el), [item.galleryImageId, registerCard]);
  const Frame = compact337 ? 'button' : Link;
  const frameProps = compact337
    ? { type:'button', 'aria-expanded':large, 'aria-label':(large ? 'הקטנת התמונה' : 'הגדלת התמונה') + ' · ' + title, onClick:() => setLarge(!large) }
    : { to:item.streamHref, 'aria-label':'פתיחת המקור: ' + title };
  return <article aria-hidden={compact337 && !selected ? true : undefined} ref={cardRef} id={`reality-image-${item.galleryImageId}`} tabIndex={-1} className={`r29-picture${selected ? ' is-current' : ''}`} data-river-image={item.galleryImageId}>
    <Frame {...frameProps} className="r29-picture-frame" tabIndex={compact337 && !selected ? -1 : undefined}>
      <span className="r29-image-surface"><CanonicalMediaImage2029 item={item} alt={title} primary={compact337 && selected} thumbnail={compact337 && !selected} loading={selected || index < 3 ? 'eager' : 'lazy'} />
        {date ? <span className="r29-image-date" title={date.description} aria-label={`${date.kind}: ${date.label}. ${date.description}`}>
          <time dateTime={date.dateTime}>{recordTimeLabel(date.dateTime, "relative")}</time><span>{date.kind}</span>
        </span> : <span className="r29-image-date">תאריך לא צוין</span>}
      </span>
      {compact337 && <svg className="stream-zoom337" viewBox="0 0 24 24" aria-hidden="true">
        <path d={large ? 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5' : 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'}/>
      </svg>}
    </Frame>
    {(!compact337 || selected) && <div className="r29-picture-meta">
      {compact337 && <Link className="stream-source337" to={item.streamHref} onClick={onLeave}>למקור <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4 12 12 4M5 4h7v7"/></svg></Link>}
      {tag ? <Link className="r29-num" style={roles.identity} onClick={onNumber ? e => onNumber(e,tag) : undefined} to={numberExpressionFocusHref(tag)} aria-label={onNumber ? `פתיחת חלונית המספר ${tag}` : `לדף המספר ${tag}`}><bdi>{tag.toLocaleString('en-US')}</bdi></Link> : null}
      <div className="r29-picture-copy"><p className="r29-picture-title">{title}</p>
      {compact337 ? <StreamDescription item={item} title={title} caption={caption} date={date} tag={tag} onNumber={onNumber}/> : <>
      {item.legacyPlacement?.galleryName ? <p className="r29-gallery-name">מתוך: {publicMediaCaption(item.legacyPlacement.galleryName)}</p> : null}
      {date?.dateTime !== item.streamAddedAt && item.streamAddedAt
        ? <p className="r29-date">נוסף לזרם · <time dateTime={item.streamAddedAt}>{recordTimeLabel(item.streamAddedAt, "relative")}</time></p> : null}</>}</div>
      {share ? <span className="r29-share" style={roles.share}><ShareActions type="image" {...share} title={title} variant="icon" sourceSurface="home_reality_stream_2029" force /></span> : null}
    </div>}
  </article>;
});

// The owner's own public posts that carry a picture and written gematria are hints of the stream too, with their words beside them.
const publishedHints = () => Promise.all([import('../../lib/research/streamMessages2029.js'), import('../../lib/research/researchViewMode.js')])
  .then(([m, view]) => m.readStreamMessages2029(view.getPublicResearchClient(), { limit: 12 }).then(rows => rows.map(m.messageStreamItem2029)));

/** Legacy river silhouette only. All content is admitted by 2029 source readers. */
export function RealityRiver2029({ items = [], loading = false, failed = false, onRetry, follow = null, targetImageId = null, navigationKey = null }) {
  const view = useRef(null), cards = useRef(new Map()), knob = useRef(null), rail = useRef(null), slider = useRef(null), ticks = useRef(null);
  const geometry = useRef({ max: 0, travel: 0, cards: [] }), frame = useRef(null), positionRef = useRef(0);
  const [position, setPosition] = useState(0);
  const regionId = useId();
  // Colour comes from the shared treatment resolver (Design V2 §"Shared icon and surface color resolution"):
  // actions/selection = action, numeric tags = identity, share = discovery. No local colour table.
  const palette = use2029Palette();
  const roles = useMemo(() => ({ action: treatmentVars(palette, { purpose: 'action' }),
    identity: treatmentVars(palette, { purpose: 'identity' }), share: treatmentVars(palette, { purpose: 'discovery' }) }), [palette]);
  const current = items[position] || items[0];
  const currentTitle = publicMediaTitle(current?.legacyPlacement?.originalName) || 'תמונה מתוך הזרם';
  const currentCaption = publicMediaCaption(current?.legacyPlacement?.originalCaption);
  const date = realityStreamDatePresentation2029(current);
  const numbers = [...new Set([current?.storedNumbers?.primary, ...(current?.storedNumbers?.all || [])])]
    .filter(n => Number.isSafeInteger(n) && n > 0).slice(0, 4);

  const registerCard = useCallback((id, element) => {
    if (element) cards.current.set(id, element); else cards.current.delete(id);
  }, []);
  const synchronize = useCallback(() => {
    const el = view.current;
    if (!el) return;
    const metrics = geometry.current, top = Math.max(0, el.scrollTop);
    const ratio = metrics.max ? Math.min(1, top / metrics.max) : 0;
    // Moving the handle never rerenders cards, shares or the reading panel.
    if (knob.current) knob.current.style.transform = `translate3d(-50%,${ratio * metrics.travel}px,0)`;
    if (slider.current) slider.current.value = String(ratio * 100);
    const index = metrics.cards.findIndex(card => card.bottom > top + 45);
    const next = index < 0 ? Math.max(0, items.length - 1) : index;
    if (positionRef.current !== next) { positionRef.current = next; setPosition(next); }
  }, [items]);
  const schedule = useCallback(() => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => { frame.current = null; synchronize(); });
  }, [synchronize]);
  const seek = value => {
    const el = view.current;
    if (!el) return;
    el.scrollTop = Number(value) / 100 * geometry.current.max;
    schedule();
  };
  const jump = index => {
    const el = view.current, card = geometry.current.cards[index];
    if (!el || !card) return;
    el.scrollTop = Math.max(0, card.top - 12);
    schedule();
  };
  const pointerSeek = event => {
    const bounds = event.currentTarget.getBoundingClientRect();
    seek(Math.max(0, Math.min(100, (event.clientY - bounds.top) / Math.max(1, bounds.height) * 100)));
  };
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    el.scrollTop = 0;
    const measure = () => {
      // Geometry is read on resize/image layout, never once per scroll event.
      geometry.current = { max: Math.max(0, el.scrollHeight - el.clientHeight),
        travel: Math.max(0, (rail.current?.clientHeight || 0) - (knob.current?.offsetHeight || 0)),
        cards: items.map(item => { const card = cards.current.get(item.galleryImageId);
          return { top: card?.offsetTop || 0, bottom: (card?.offsetTop || 0) + (card?.offsetHeight || 0) }; }) };
      // Rail marks sit where the handle rests when that picture is at the top of the window (DOM only, no render).
      const { max, travel, cards: spans } = geometry.current, half = (knob.current?.offsetHeight || 0) / 2;
      ticks.current?.childNodes.forEach((tick, i) => {
        tick.style.top = `${(max ? Math.min(1, Math.max(0, (spans[i]?.top || 0) - 12) / max) : 0) * travel + half}px`;
      });
      schedule();
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    cards.current.forEach(card => observer?.observe(card));
    // Old browsers still refresh geometry when media finish loading.
    el.addEventListener('load', measure, true);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); el.removeEventListener('load', measure, true); window.removeEventListener('resize', measure);
      if (frame.current !== null) cancelAnimationFrame(frame.current); frame.current = null; };
  }, [items, loading, failed, schedule]); // Window progress only, never a viewed/follow signal.

  useEffect(() => {
    if (!targetImageId || loading || failed) return undefined;
    const card = cards.current.get(targetImageId);
    if (!card) return undefined;
    const frameId = requestAnimationFrame(() => {
      card.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      card.focus({ preventScroll: true });
      schedule();
    });
    return () => cancelAnimationFrame(frameId);
  }, [targetImageId, navigationKey, items, loading, failed, schedule]);

  return <section id="reality-stream" className={loading ? "r29-river is-loading" : "r29-river"} style={roles.action} dir="rtl" aria-label="זרם המציאות" data-reality-river>
    <header className="r29-heading"><div><p className="r29-eyebrow">תמונה פותחת סיפור</p>
      <h2>זרם המציאות</h2><p>רגעים, מספרים וסיפורים. גוללים בתמונות, ופותחים את המקור כדי להעמיק.</p></div>
      <Link to="/world?view=gallery&flow=1" className="r29-link">לכל הגלריות ←</Link></header>
    {loading ? <p className="r29-status" role="status">פותחים את התמונות בזרם…</p> : null}
    {failed ? <div className="r29-status" role="alert">לא הצלחנו לפתוח את הזרם כרגע. <button type="button" onClick={onRetry}>לנסות שוב</button></div> : null}
    {!loading && !failed && !items.length ? <p className="r29-status">אין כרגע תמונות ציבוריות זמינות בחלון הזה.</p> : null}
    {!loading && !failed && items.length ? <>
      <div className="r29-progress"><span>בתצוגה: <bdi>{position + 1}</bdi> מתוך <bdi>{items.length}</bdi></span>
        <span>עוד <bdi>{Math.max(0, items.length - position - 1)}</bdi> בהמשך החלון</span></div>
      <div className="r29-stage">
        <aside className="r29-detail" aria-label="הסיפור שבתמונה"><div className="r29-detail-inner" key={current.galleryImageId}>
          <div className="r29-detail-head">
            <span className="r29-detail-thumb" aria-hidden="true"><CanonicalMediaImage2029 item={current} thumbnail alt="" /></span>
            <div><span className="r29-detail-label">מבט מקרוב · תמונה <bdi>{position + 1}</bdi></span><h3>{currentTitle}</h3></div>
          </div>
          <div className="r29-detail-body">
            {date ? <p className="r29-date">{date.kind} · <time dateTime={date.dateTime}>{recordTimeLabel(date.dateTime, "relative")}</time></p> : null}
            {date?.dateTime !== current.streamAddedAt && current.streamAddedAt
              ? <p className="r29-date">נוסף לזרם · <time dateTime={current.streamAddedAt}>{recordTimeLabel(current.streamAddedAt, "relative")}</time></p> : null}
            {current?.legacyPlacement?.galleryName ? <p className="r29-gallery-name">מתוך: {publicMediaCaption(current.legacyPlacement.galleryName)}</p> : null}
            {currentCaption ? <p className="r29-description">{currentCaption}</p> : <p className="r29-description">התמונה פתוחה לעיון במקורה, עם הכיתובים וההקשר שנשמרו איתה.</p>}
          </div>
          <div className="r29-detail-foot">
            {numbers.length ? <><p className="r29-number-label">מספרים שסומנו במקור</p><div className="r29-numbers">{numbers.map(n =>
              <Link key={n} style={roles.identity} to={numberExpressionFocusHref(n)} aria-label={`לדף המספר ${n}`}><bdi>{n.toLocaleString('en-US')}</bdi>
                <svg width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-hidden="true"><path d="m3 9 6-6M3 3h6v6" /></svg></Link>)}</div></> : null}
            <Link className="r29-open" to={current.streamHref} aria-label="למקור ולהקשר">למקור<span className="r29-open-more"> ולהקשר</span> ←</Link>
            <p className="r29-note">התיוגים במקור אינם כשלעצמם אימות חישוב או קשר בעץ.</p>
          </div>
        </div></aside>
        <div className="r29-window" id={regionId} ref={view} onScroll={schedule} tabIndex={0} role="region" aria-label="התמונות בזרם — אפשר לגלול">
          {items.map((item, index) => <RiverPicture key={item.galleryImageId} item={item} index={index}
            selected={index === position} registerCard={registerCard} roles={roles} />)}
          <Link className="r29-end" to="/world?view=gallery&flow=1">יש עוד מה לגלות · לכל הגלריות ←</Link>
        </div>
        <div className="r29-rod"><span aria-hidden="true">תחילה</span><div className="r29-rail" ref={rail}>
          <div className="r29-ticks" ref={ticks} aria-hidden="true">{items.map(item => <i key={item.galleryImageId} />)}</div>
          <div className="r29-knob" ref={knob} aria-hidden="true"><i /><i /><i /></div>
          <input ref={slider} type="range" min="0" max="100" step="0.1" defaultValue="0"
            aria-label="ידית הגלילה של זרם המציאות" aria-controls={regionId}
            aria-valuetext={`תמונה ${position + 1} מתוך ${items.length}`} onChange={event => seek(event.target.value)}
            onPointerDown={event => { event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); pointerSeek(event); }}
            onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) pointerSeek(event); }}
            onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} />
        </div><span aria-hidden="true">המשך</span></div>
      </div>
      <nav className="r29-memory" aria-label="חזרה לתמונות שכבר עברנו בחלון">
        <span>חזרה מהירה</span>{items.slice(0, position + 1).map((item, index) => <button key={item.galleryImageId} type="button"
          aria-label={`חזרה לתמונה ${index + 1}`} aria-current={index === position ? 'true' : undefined} onClick={() => jump(index)}>
          <CanonicalMediaImage2029 item={item} thumbnail alt="" /><bdi>{index + 1}</bdi></button>)}
      </nav>
      <p className="r29-note">חלון מתוך הזרם, לא כל הארכיון. ההתקדמות כאן מתארת גלילה בלבד.
        <span className="r29-note-tags"> התיוגים במקור אינם כשלעצמם אימות חישוב או קשר בעץ.</span></p>
    </> : null}
    {loading ? null : follow}
  </section>;
}

export default function HomeRealityRiver2029({ targetImageId, navigationKey, compact337=false } = {}) {
  const [retry, setRetry] = useState(0), [state, setState] = useState({ status: 'loading', items: [] });
  useEffect(() => {
    let alive = true;
    setState({ status: 'loading', items: [] });
    // Home mounts this reader when the river approaches. Keep the existing
    // public admission, without making the entire entity hub a Home code gate.
    import('../../lib/research/entityHubProjection.js')
      .then(({ fetchGallerySourceContext }) => alive
        ? loadPublicRealityStream2029({ listHints: getRealityHints, fetchSourceContext: fetchGallerySourceContext, listMessages: publishedHints }) : null)
      .then(result => { if (alive) setState({ ...result, status: 'ready' }); })
      .catch(() => { if (alive) setState({ status: 'failed', items: [] }); });
    return () => { alive = false; };
  }, [retry]);
  const Presentation = compact337 ? Panorama337 : RealityRiver2029;
  return <Presentation items={state.items} loading={state.status === 'loading'} failed={state.status === 'failed'}
    targetImageId={targetImageId} navigationKey={navigationKey} onRetry={() => setRetry(n => n + 1)} follow={<RealityStreamFollow2029 source="home_reality_stream_2029" />} />;
}

import * as y from 'react/jsx-runtime';
function Panorama337({items,loading,failed,onRetry,follow,targetImageId}){
 const h=y.jsx,many=y.jsxs,theme=use2029Palette(),roles=React.useMemo(()=>({identity:treatmentVars(theme,{purpose:'identity'}),share:treatmentVars(theme,{purpose:'discovery'})}),[theme]);
 const ref=React.useRef(null),root=React.useRef(null),register=React.useCallback(()=>{},[]);
 const [pause,stop]=React.useState(true),[live,setLive]=React.useState(false);
 const [details,show]=React.useState(false);
 const [visible,setVisible]=React.useState(false);
 const shell=use2029Shell();
 const list=items;
 const navigate=useNavigate(), location=useLocation();
 // Snapshot the existing Home anchor before leaving. Keep the destination
 // canonical and do not create a separate history entry for every swipe.
 const rememberImage=useCallback(event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const id=ref.current?.querySelector('.is-current')?.id;
  if(id && location.hash !== '#'+id)navigate({pathname:location.pathname, search:location.search, hash:'#'+id},
    {replace:true,preventScrollReset:true,state:location.state});
 },[navigate,location]);
 const [position,setPosition]=useState(0);
 const current=Math.min(position,Math.max(0,list.length-1));
 const strip=useRef(null);
 const openNumber=useCallback((event,value)=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||!shell?.openNumber)return;
  event.preventDefault();
  stop(true);
  shell.openNumber({type:'number',id:String(value),label:String(value),href:numberExpressionFocusHref(value)});
 },[shell?.openNumber]);
 const move=useCallback((index,animate=true)=>{
  const el=ref.current,card=el?.children[index];
  if(!card)return;
  el.scrollTo({left:card.offsetLeft-el.children[0].offsetLeft,behavior:live&&animate?'smooth':'instant'});
 },[live]);
 const go=useCallback(delta=>{
  if(list.length)move((current+delta+list.length)%list.length, Math.abs(delta)===1 && current+delta>=0 && current+delta<list.length);
 },[current,list.length,move]);
 // Keep the selected item aligned with the native scroll-snap viewport, including swipes.
 const sync=useCallback(()=>{
  const el=ref.current;
  if(!el?.children[1])return;
  const step=el.children[0].offsetLeft-el.children[1].offsetLeft;
  if(step>0)setPosition(Math.max(0,Math.round(-el.scrollLeft/step)));
 },[]);
 React.useEffect(()=>{
  const el=strip.current,thumb=el?.children[current];
  if(!thumb)return;
  const box=thumb.getBoundingClientRect(),viewport=el.getBoundingClientRect();
  if(box.left<viewport.left||box.right>viewport.right)
   el.scrollBy({left:(box.left+box.right-viewport.left-viewport.right)/2,behavior:'instant'});
 },[current,list.length]);
 React.useEffect(()=>{
  const shell=root.current.closest('.sod29-root'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const read=()=>setLive(!document.hidden&&!motion.matches&&!navigator.connection?.saveData&&shell?.dataset.royalMode==='royal'&&shell?.dataset.frameReducedMotion!=='true');
  read();const mutation=new MutationObserver(read);
  if(shell)mutation.observe(shell,{attributes:true,attributeFilter:['data-royal-mode','data-frame-reduced-motion']});
  const io=window.IntersectionObserver?new IntersectionObserver(([e])=>setVisible(e.isIntersecting&&e.intersectionRatio>=.35),{threshold:[0,.35]}):null;
  io?.observe(root.current);motion.addEventListener('change',read);document.addEventListener('visibilitychange',read);
  return ()=>{io?.disconnect();mutation.disconnect();motion.removeEventListener('change',read);document.removeEventListener('visibilitychange',read)};
 },[]);
 React.useEffect(()=>{
  if(!live||pause||!visible||items.length<2)return;
  const timer=setInterval(()=>{if(!document.querySelector('.sod29-mobile-drawer,[aria-modal="true"]'))go(1)},7600);
  return ()=>clearInterval(timer);
 },[go,live,pause,visible,items]);
 React.useEffect(()=>{
  if(targetImageId&&items.length){
   const node=document.getElementById('reality-image-'+targetImageId);if(node){stop(true);setPosition(items.findIndex(item=>item.galleryImageId===targetImageId));node.focus({preventScroll:true});node.scrollIntoView({block:'center',inline:'center',behavior:'instant'})}
  }
 },[targetImageId,items,location.key]);
 const manual=()=>stop(true);
 const button=(title,path,action)=>h('button',{type:'button','aria-label':title,title,onClick:action,children:h('svg',{viewBox:'0 0 24 24','aria-hidden':true,children:h('path',{d:path})})});
 return many('section',{id:'reality-stream',className:'stream337',ref:root,'aria-labelledby':'riverName337',children:[
  many('header',{className:'head337',children:[h('h2',{id:'riverName337',children:'זרם המציאות'}),h(Link,{to:'/reality#look=book',onClick:rememberImage,children:'לזרם המלא ←'})]}),
  loading?h('p',{role:'status',children:'התמונות בטעינה…'}):failed?h('button',{type:'button',onClick:onRetry,children:'טעינה חוזרת של הזרם'}):!items.length?h('p',{children:'אין כרגע תמונות להצגה'}):
  many(y.Fragment,{children:[
   <div className="stream-stage337">
    <div className="rail337" dir="rtl" ref={ref} role="region" tabIndex={0} aria-label="תמונות מזרם המציאות"
     onPointerDown={manual} onWheel={manual} onFocus={manual} onScroll={sync}
     onMouseEnter={()=>{if(matchMedia('(hover:hover)').matches)manual()}}
     onKeyDown={e=>{if(!e.target.closest('.stream-body337')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();manual();go(e.key==='ArrowLeft'?1:-1)}}}>
     {list.map((item,index)=><RiverPicture key={item.galleryImageId} item={item} index={index} roles={roles}
      selected={index===current} registerCard={register} compact337 onNumber={openNumber} onLeave={rememberImage}/>)}
    </div>
    {list.length>1&&<nav className="stream-picks337" aria-label="בחירת תמונה בזרם" ref={strip} dir="rtl">
     {list.map((item,index)=><button type="button" key={item.galleryImageId}
      aria-current={current===index?'true':undefined}
      aria-label={`תמונה ${index+1} מתוך ${list.length} · ${publicMediaTitle(item.legacyPlacement?.originalName)||'זרם המציאות'}`}
      onClick={()=>{manual();move(index,Math.abs(current-index)===1)}}>
      <CanonicalMediaImage2029 item={item} alt="" thumbnail/>
     </button>)}
    </nav>}
   </div>,
   many('div',{className:'below337',children:[many('button',{type:'button',className:'follow337','aria-expanded':details,onClick:()=>{manual();show(!details)},children:[
    h('svg',{viewBox:'0 0 24 24',width:17,height:17,fill:'none',stroke:'currentColor',strokeWidth:1.6,'aria-hidden':true,children:h('path',{d:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM12 1v2M10 20q2 3 4 0'})}),'מעקב אחרי הזרם']}),many('div',{className:'step337',children:[
    button('לתמונה הקודמת','M9 5l7 7-7 7',()=>{manual();go(-1)}),
    live&&button(pause?'הפעלת התנועה':'עצירת התנועה',pause?'M7 5v14l12-7z':'M9 6v12M15 6v12',()=>stop(!pause)),
    button('לתמונה הבאה','M15 5l-7 7 7 7',()=>{manual();go(1)})]})]}),
    <Link key="galleries" className="stream-all337" to="/world?view=gallery&flow=1" onClick={rememberImage}>לכל הגלריות ←</Link>,
   details&&many('div',{className:'detail337',children:[OWNER_REVIEW&&h('p',{children:'הפריוויו לקריאה בלבד. שינויים במעקב לא יישמרו.'}),follow]})
  ]})
 ]});
}
