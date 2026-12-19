// View only (royal design period): renders view-models from communityGroupStream2029.js with canonical tokens; no data access rules,
// palette, cards or animation of its own. Class names and data-* attributes are the hooks for the royal visual language.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell, { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { GroupMessageText, GroupSourceCreator, GroupSourceMedia } from "../research/GroupSourceMeta2029.jsx";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { GROUP_REVIEW_ENTRY, groupReviewLocation, REALITY, STREAM_SOURCES, sourceKey, selectGroupRows, replyContext, groupFocus, loadStreamPage, streamWindow, readCommunityOccurrence, sourceReturnHref } from "../../lib/community/communityGroupStream2029.js";
import { splitMessageLinks } from "../../lib/community/messageLinks.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { LAYOUT, SPACE, TYPEFACE } from "../../lib/designTokens.js";
import "../experience2029/royal2029.css";
import Discussion from "./CommunityDiscussion2029.jsx";
import CommunityStats2029 from "./CommunityStats2029.jsx";
import "./communityGroupStream2029.css";

const clock = new Intl.DateTimeFormat("he-IL", {timeZone:"Asia/Jerusalem", hourCycle:"h23", hour:"2-digit", minute:"2-digit"});
const symbols = {research:"graph",[REALITY]:"community","torat-haremez":"books", "gilui-yomi":"discovery", "ki-la-hamelucha-gematria":"kingdom"};
const style = {maxWidth:LAYOUT.readingMax, "--group-gap":SPACE[3]+"px", "--group-pad":SPACE[4]+"px", fontFamily:TYPEFACE.body};

function CommunityEntry({groups = false, pathname, chatHref = pathname}) {
  const [menu, setMenu] = useState(false);
  const button = useRef(null);
  const navigate = useNavigate();
  const stream = pathname + GROUP_REVIEW_ENTRY;
  const links = [
    [chatHref, "conversation", "צ׳אט הקהילה"],
    [stream, "layers", "קהילת הרמז"],
    ["/codes", "cipher", "צפני הקהילה"],
    ["/community/researchers", "books", "הכתבים"],
  ];
  return <div className="r29 group-tabs" style={style} dir="rtl"
    onKeyDown={event => {
      if (menu && event.key === "Escape") { setMenu(false); button.current.focus(); }
    }}>
    <div className="r29-btn-group group-entry">
      <button type="button" className="r29-btn is-quiet group-toggle" aria-expanded={groups}
        onClick={() => { setMenu(false); navigate(groups ? chatHref : stream); }}>
        <Icon name="layers" size={21}/>קהילת הרמז<span aria-hidden="true"/>
      </button>
      <button type="button" className="r29-btn is-quiet group-menu" ref={button} aria-expanded={menu}
        onClick={() => setMenu(!menu)}>תפריט הקהילה</button>
    </div>
    {menu && <nav aria-label="אזורי הקהילה">
      {links.map(([href, icon, label]) => <Link className="r29-btn" key={href} to={href}
        aria-current={href === (groups ? stream : chatHref) ? "page" : undefined}
        onClick={() => setMenu(false)}><Icon name={icon} size={19}/>{label}</Link>)}
    </nav>}
  </div>;
}

export default function CommunityGroupReview({Chat}) {
  const {hash, search, pathname} = useLocation();
  const navigate = useNavigate();
  const {groups, showTabs, restoreHash, streamHash} = groupReviewLocation({search, hash});
  useEffect(() => {
    if (restoreHash) navigate({pathname, search, hash:streamHash}, {replace:true, preventScrollReset:true});
  }, [restoreHash, streamHash, pathname, search, navigate]);
  // Keep the current chat search and ordering when collapsing the review.
  // Only remember an in-app chat location; never accept a return URL from a query.
  const lastChat = useRef(pathname);
  useEffect(() => {
    if (!groups && showTabs) lastChat.current = pathname + search;
  }, [groups, showTabs, pathname, search]);
  // Activity can retain hidden DOM until the next idle render. Mount the strip only once.
  const [chatSlot, setChatSlot] = useState(null);
  const [groupSlot, setGroupSlot] = useState(null);
  const slot = groups ? groupSlot : showTabs ? chatSlot : null;
  const [seen, setSeen] = useState(groups);
  const [chatSeen, setChatSeen] = useState(!groups);
  useEffect(() => { if (groups) setSeen(true); else setChatSeen(true); }, [groups]);
  return <>
    <CommunityStats2029 enabled={groups || showTabs} slot={slot}/>
    {(chatSeen || !groups) && <React.Activity mode={groups ? "hidden" : "visible"}>
      <Chat statistics={showTabs ? <div className="community-stats-slot" ref={setChatSlot}/> : undefined} leadingContent={showTabs ? <CommunityEntry pathname={pathname} /> : null} />
    </React.Activity>}
    {(seen || groups) && <React.Activity mode={groups ? "visible" : "hidden"}>
      <Sod2029Shell surface="community" title="קהילה" introVariant="none" pageOwnsEmblem>
        <Stream statistics={<div className="community-stats-slot" ref={setGroupSlot}/>} hash={streamHash} pathname={pathname} chatHref={lastChat.current}/>
      </Sod2029Shell>
    </React.Activity>}
  </>;
}

function SourceContext({item}) {
  // The World reader accepts a timestamp only for a proven group source.
  const channel = item.sourceKind==="channel_update";
  const href = item.sourceKind==="mail_message" ? null : worldChannelOccurrenceHref(item.sourceRef, channel ? {} : {at:item.arrivalAt});
  return <div className="group-context">
    {item.sourceKind!=="mail_message" && <span>{item.stateLabel}</span>}
    <div className="sod29-action-row">
      {href && <Link className="r29-btn is-quiet" to={href} state={{returnTo:sourceReturnHref(item)}}>למקור המדויק<Icon name="back" size={17}/></Link>}
      {channel && item.href && <Link className="r29-btn" to={item.href}>לפרסום המקושר</Link>}
      {channel && <a className="r29-btn" href="https://whatsapp.com/channel/0029Vb7CqG67Noa2cZUPug1k" target="_blank" rel="noopener noreferrer">לערוץ המקורי</a>}
    </div>
    <Discussion source={item} expanded/>
  </div>;
}

function GroupMessage({item, choose, focused, reply}) {
  const {openNumber} = use2029Shell();
  const [open,setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!focused) return;
    setOpen(true);
    ref.current?.focus({preventScroll:true});
    ref.current?.scrollIntoView({block:"center"});
  }, [focused]);
  const group = sourceKey(item);
  const finding = group === "research";
  const mail = item.sourceKind === "mail_message";
  function openValue(href) {
    const id = href.split("/").at(-1);
    openNumber({id,type:"number",label:id,href});
  }
  return <article ref={ref} tabIndex={-1} className="group-message" data-source-ref={item.sourceRef} data-thread={item.threadKey || undefined} data-finding-ref={item.findingRef} data-focused={focused || undefined}>
    <div className="r29-medal group-symbol" aria-hidden="true"><Icon name={symbols[group]} size={22}/></div>
    <div className="group-copy">
      <div className="group-meta"><GroupSourceCreator item={item} prefix={group===REALITY ? "קרדיט · " : ""}/>
        <time dateTime={item.arrivalAt} aria-label={"התקבל בשעה "+clock.format(new Date(item.arrivalAt))}>{clock.format(new Date(item.arrivalAt))}</time>
      </div>
      <button className="group-name" onClick={()=>choose(group)} aria-label={"סינון לפי "+item.sourceGroupLabel}>{item.sourceGroupLabel}</button>
      {reply && <p className="group-reply" data-reply-to={reply.parentRef}>{reply.creator ? <>בתגובה ל{reply.creator}: <q>{reply.excerpt}</q></> : "תגובה בשרשור"}</p>}
      <div className="group-body">
        {mail && item.subject && <strong className="group-subject" dir="auto">{item.subject}</strong>}
        {item.fullText && <p dir="auto">{splitMessageLinks(item.fullText).map((part,index)=>part.link
          ? <a key={index} dir="ltr" href={part.link.href} target="_blank" rel="noreferrer noopener">{part.text}</a>
          : <GroupMessageText key={index} text={part.text} onNumber={openValue}/>)}</p>}
        <GroupSourceMedia item={item}/>
      </div>
      <div className="group-actions">
        {finding ? <>
          <Link className="r29-btn" to={item.href}>לממצא בעולם<Icon name="graph" size={16}/></Link>
          <span>{item.statusLabel}</span>
        </> : <>
          <button className="r29-btn" aria-expanded={open} onClick={()=>setOpen(!open)}>
            <Icon name="graph" size={16}/>{open ? "סגירת ההקשר" : "הקשר ושרשור"}
          </button>
          <span>{mail ? item.stateLabel : "מקור · טרם נבדק"}</span>
        </>}
      </div>
      {finding ? <Discussion finding={item}/> : open && <SourceContext item={item}/>}
    </div>
  </article>;
}

const CipherComments = React.lazy(() => import("../experience2029/CipherComments2029.jsx"));

// History state is a locator only. Reopen the public library before rendering
// anything, including a title, and keep the discussion on the same cipher ID.
export function CipherConversation({ id, slug }) {
  const [item, setItem] = useState();
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    import("../../lib/community/communityDiscussion2029.js")
      .then(m => m.readPublicCipherTarget(id,slug,{signal}))
      .then(row => { if (!signal.aborted) setItem(row); })
      .catch(() => { if (!signal.aborted) setItem(null); });
    return () => controller.abort();
  }, [id,slug]);
  if (item === undefined) return <p role="status">בודקים את פרסום הצופן…</p>;
  if (!item) return <p role="alert">השיחה על הצופן אינה זמינה.</p>;
  return <aside className="group-arrival" aria-label="שיחה על צופן">
    <h2><Link to={item.href+"#cipher-research"}>{item.title}</Link></h2>
    <React.Suspense fallback={<p role="status">טוען תגובות…</p>}>
      <CipherComments cipherId={item.id} cipher={item} inCommunity/>
    </React.Suspense>
    <Link className="r29-btn" replace to={"/community/chat"+GROUP_REVIEW_ENTRY}>חזרה לזרם</Link>
  </aside>;
}

function Stream({hash,pathname,chatHref,statistics}) {
  const cipher = useLocation().state?.communityCipher;
  const [page,setPage] = useState({});
  const [loading,setLoading] = useState(true);
  const [focus,setFocus] = useState(null);
  const [filters,setFilters] = useState(false);
  const [group,setGroup] = useState("");
  const [query,setQuery] = useState("");
  const [oldest,setOldest] = useState(false);
  const busy = useRef(false);
  const scroll = useRef(0);
  const toolbar = useRef(null);
  const navigate = useNavigate();
  const target = groupFocus(hash);

  const windowed = streamWindow(page,group);
  async function load() {
    if (busy.current || !windowed.more.length) return;
    busy.current = true;
    setLoading(true);
    try {
      setPage(await loadStreamPage(getPublicResearchClient(),page,group));
    } finally { busy.current = false; setLoading(false); }
  }
  useEffect(()=>{ if (!page.groups && !page.channel && !page.research && !page.mail) void load(); }, [page]);
  // A previously admitted item can expire while the stream remains open.
  useEffect(()=>{
    const deadlines = [...(page.channel?.rows || []),focus?.item].map(r=>Date.parse(r?.expiresAt)).filter(Number.isFinite);
    if (!deadlines.length) return;
    const timer = setTimeout(()=>{
      setPage(prev=>prev.channel?.rows ? {...prev,channel:{...prev.channel,rows:selectGroupRows(prev.channel.rows)}} : {...prev});
      setFocus(prev=>Date.parse(prev?.item?.expiresAt)<=Date.now() ? {failed:true} : prev);
    },Math.max(0,Math.min(2147483647,Math.min(...deadlines)-Date.now())));
    return ()=>clearTimeout(timer);
  },[page,focus]);
  useLayoutEffect(()=>{
    const restore = requestAnimationFrame(()=>window.scrollTo(0,scroll.current));
    return ()=>{ cancelAnimationFrame(restore); scroll.current = window.scrollY; };
  }, []);
  useEffect(()=>{
    if (!hash.startsWith("#groups/")) {setFocus(null); return;}
    let active=true;
    setGroup(""); setQuery(""); setFilters(false);
    if (!target) { setFocus({failed:true}); return; }
    setFocus({loading:true});
    readCommunityOccurrence(getPublicResearchClient(),target)
      .then(item=>{ if (active) setFocus(item ? {item} : {failed:true}); })
      .catch(()=>{ if (active) setFocus({failed:true}); });
    return ()=>{ active=false; };
  }, [hash]);
  const rows = selectGroupRows(windowed.rows,group,query,oldest).filter(row=>row.findingRef || row.sourceRef !== focus?.item?.sourceRef);
  const bySource = new Map(rows.map(row => [row.sourceRef,row]));
  function choose(key) {
    setGroup(key); setFilters(true);
    if (focus) navigate(pathname+GROUP_REVIEW_ENTRY,{replace:true});
    toolbar.current?.scrollIntoView({block:"center"});
  }
  function reset() {setGroup("");setQuery("");setOldest(false);}
  return <section className="r29 community-groups" style={style} dir="rtl" aria-label="קהילת הרמז">
    <CommunityEntry pathname={pathname} chatHref={chatHref} groups/>
    <header className="group-heading">
      <div className="group-eyebrow"><Icon name="community" size={18}/>בית הקהילה</div>
      <h1 style={{fontFamily:TYPEFACE.display}}>קהילת הרמז</h1>
      <p>שיח הקהילה, הודעות מקור, מיילים של הכותבים וממצאים מהעולם</p>
    </header>
    {statistics}
    {hash === "#groups" && typeof cipher?.id === "string" && typeof cipher.slug === "string" &&
      <CipherConversation key={cipher.id+"/"+cipher.slug} id={cipher.id} slug={cipher.slug}/>}
    <div className="group-toolbar" ref={toolbar}>
      <div className="group-controls">
        <strong>{STREAM_SOURCES[group] || "כל המקורות"}</strong>
        <button className="r29-btn" aria-expanded={filters} onClick={()=>{setFilters(!filters);}}>
          <Icon name="filter" size={18}/>סינון{group||query||oldest ? " •" : ""}
        </button>
      </div>
      {filters && <div className="group-filters">
        <div className="group-options" role="group" aria-label="בחירת מקור">
          {Object.entries({"":"כל המקורות", ...STREAM_SOURCES}).map(([key,label])=>
            <button className="r29-btn" key={key} aria-pressed={group===key} onClick={()=>choose(key)}>{label}</button>)}
        </div>
        <input className="r29-input" type="search" placeholder="חיפוש הודעה, כותב או מספר" aria-label="חיפוש בהודעות שנטענו" maxLength={160}
          value={query} onChange={event=>setQuery(event.target.value)}/>
        <div className="group-controls">
          <select className="r29-input" aria-label="סדר ההודעות" value={oldest?"old":"new"} onChange={event=>setOldest(event.target.value==="old")}>
            <option value="new">חדשות תחילה</option><option value="old">ישנות תחילה</option>
          </select>
          <button className="r29-btn" onClick={reset}>איפוס</button>
        </div>
        <small>החיפוש והמיון חלים על ההודעות שנטענו.</small>
      </div>}
    </div>
    {focus && <aside className="group-arrival">
      <p role="status">{focus.loading?"מאתרים את ההודעה…":focus.failed?"הודעת המקור אינה זמינה בזרם הזה.":"הודעת המקור שנבחרה"}</p>
      {focus.item && <><p>{bilingualDateLabel(focus.item.arrivalAt)}</p><GroupMessage item={focus.item} choose={choose} focused/></>}
      <Link className="r29-btn" to={pathname+GROUP_REVIEW_ENTRY} replace>לכל ההודעות</Link>
    </aside>}
    {rows.map((item,i)=>{
      const date=bilingualDateLabel(item.arrivalAt);
      return <React.Fragment key={item.findingRef || item.sourceRef}>
        {(!i || date !== bilingualDateLabel(rows[i-1].arrivalAt)) && <h2 className="group-date">{date}</h2>}
        <GroupMessage item={item} choose={choose} reply={replyContext(item,bySource)}/>
      </React.Fragment>;
    })}
    <footer className="group-tail" aria-live="polite">
      {!loading && !windowed.failed && !rows.length && !focus && <p>אין הודעות מתאימות בעמודים שנטענו.</p>}
      {windowed.failed && <p role="alert">טעינת אחד המקורות נכשלה. ייתכן שחסרות הודעות.</p>}
      {windowed.blocked && <p>הטעינה נעצרה כדי לשמור על סדר ההודעות.</p>}
      {loading ? <p role="status">טוען הודעות…</p> : windowed.more.length > 0 &&
        <button className="r29-btn" onClick={load}>{windowed.failed?"ניסיון נוסף":"טעינת הודעות קודמות"}</button>}
      <small>תצוגה פרטית לקריאה · הודעת מקור אינה ממצא מאומת</small>
    </footer>
  </section>;
}
