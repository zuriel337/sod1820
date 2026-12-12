import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell, { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { GroupMessageText, GroupSourceCreator, GroupSourceMedia } from "../research/GroupSourceMeta2029.jsx";
import { fetchGroupSourceArrivals, GROUP_SOURCE_CHANNELS } from "../../lib/research/worldGroupSource.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { GROUP_REVIEW_ENTRY, groupReviewLocation, groupRowEligible, selectGroupRows, groupFocus, groupCursor } from "../../lib/community/communityGroupStream2029.js";
import { splitMessageLinks } from "../../lib/community/messageLinks.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { LAYOUT, SPACE, TYPEFACE } from "../../lib/designTokens.js";
import "../experience2029/royal2029.css";
import "./communityGroupStream2029.css";

const clock = new Intl.DateTimeFormat("he-IL", {timeZone:"Asia/Jerusalem", hourCycle:"h23", hour:"2-digit", minute:"2-digit"});
const symbols = {"torat-haremez":"books", "gilui-yomi":"discovery", "ki-la-hamelucha-gematria":"kingdom"};
const style = {maxWidth:LAYOUT.readingMax, "--group-gap":SPACE[3]+"px", "--group-pad":SPACE[4]+"px", fontFamily:TYPEFACE.body};

function Tabs({groups, pathname}) {
  return <nav className="r29 r29-btn-group group-tabs" style={style} aria-label="אזורי הקהילה">
    <Link className="r29-btn" aria-current={!groups ? "page" : undefined} to={pathname}><Icon name="conversation" size={19}/>צ׳אט הקהילה</Link>
    <Link className="r29-btn" aria-current={groups ? "page" : undefined} to={pathname+GROUP_REVIEW_ENTRY}><Icon name="layers" size={19}/>זרם הקבוצות</Link>
  </nav>;
}

export default function CommunityGroupReview({Chat}) {
  const {hash, search, pathname} = useLocation();
  const navigate = useNavigate();
  const {groups, showTabs, restoreHash} = groupReviewLocation({search, hash});
  useEffect(() => {
    if (restoreHash) navigate({pathname, search, hash:"#groups"}, {replace:true, preventScrollReset:true});
  }, [restoreHash, pathname, search, navigate]);
  const [seen, setSeen] = useState(groups);
  const [chatSeen, setChatSeen] = useState(!groups);
  useEffect(() => { if (groups) setSeen(true); else setChatSeen(true); }, [groups]);
  return <>
    {(chatSeen || !groups) && <React.Activity mode={groups ? "hidden" : "visible"}>
      <Chat leadingContent={showTabs ? <Tabs pathname={pathname} /> : null} />
    </React.Activity>}
    {(seen || groups) && <React.Activity mode={groups ? "visible" : "hidden"}>
      <Sod2029Shell surface="community" title="קהילה" introVariant="none" pageOwnsEmblem>
        <Stream hash={hash} pathname={pathname}/>
      </Sod2029Shell>
    </React.Activity>}
  </>;
}

function SourceContext({item}) {
  const href = worldChannelOccurrenceHref(item.sourceRef, {at:item.arrivalAt});
  const [discussion, setDiscussion] = useState(null);
  useEffect(() => {
    if (item.sourceGroup.key !== "gilui-yomi") return;
    const controller = new AbortController();
    import("../../lib/research/systemFeedPublicSources2029.js")
      .then(m => m.fetchSystemFeedPublicSources2029({signal:controller.signal}))
      .then(({items}) => {
        const thread = items.find(t => t.sourceKind === "community_thread" && t.sourceGroup.key === item.sourceGroup.key
          && t.sourceRefs?.includes(item.sourceRef));
        if (thread && !controller.signal.aborted) setDiscussion(thread);
      }).catch(() => {});
    return () => controller.abort();
  }, [item]);
  return <div className="group-context">
    <span>{item.stateLabel}</span>
    <div className="sod29-action-row">
      {href && <Link className="r29-btn is-quiet" to={href}>למקור המדויק<Icon name="back" size={17}/></Link>}
      {discussion && <Link className="r29-btn" to={discussion.href}>לשרשור בקהילה</Link>}
    </div>
  </div>;
}

function GroupMessage({item, choose, focused}) {
  const {openNumber} = use2029Shell();
  const [open,setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!focused) return;
    setOpen(true);
    ref.current?.focus({preventScroll:true});
    ref.current?.scrollIntoView({block:"center"});
  }, [focused]);
  const group = item.sourceGroup.key;
  function openValue(href) {
    const id = href.split("/").at(-1);
    openNumber({id,type:"number",label:id,href});
  }
  return <article ref={ref} tabIndex={-1} className="group-message" data-focused={focused || undefined}>
    <div className="r29-medal group-symbol" aria-hidden="true"><Icon name={symbols[group]} size={22}/></div>
    <div className="group-copy">
      <div className="group-meta"><GroupSourceCreator item={item}/>
        <time dateTime={item.arrivalAt} aria-label={"התקבל בשעה "+clock.format(new Date(item.arrivalAt))}>{clock.format(new Date(item.arrivalAt))}</time>
      </div>
      <button className="group-name" onClick={()=>choose(group)} aria-label={"סינון לפי "+item.sourceGroupLabel}>{item.sourceGroupLabel}</button>
      <div className="group-body">
        {item.fullText && <p dir="auto">{splitMessageLinks(item.fullText).map((part,index)=>part.link
          ? <a key={index} dir="ltr" href={part.link.href} target="_blank" rel="noreferrer noopener">{part.text}</a>
          : <GroupMessageText key={index} text={part.text} onNumber={openValue}/>)}</p>}
        <GroupSourceMedia item={item}/>
      </div>
      <div className="group-actions">
        <button className="r29-btn" aria-expanded={open} onClick={()=>setOpen(!open)}>
          <Icon name="graph" size={16}/>{open ? "סגירת ההקשר" : "הקשר ושרשור"}
        </button>
        <span>מקור · טרם נבדק</span>
      </div>
      {open && <SourceContext item={item}/>}
    </div>
  </article>;
}

function Stream({hash,pathname}) {
  const [page,setPage] = useState({rows:[],cursor:null,started:false});
  const [loading,setLoading] = useState(true);
  const [failed,setFailed] = useState(false);
  const [focus,setFocus] = useState(null);
  const [filters,setFilters] = useState(false);
  const [group,setGroup] = useState("");
  const [query,setQuery] = useState("");
  const [oldest,setOldest] = useState(false);
  const [following,setFollowing] = useState(false);
  const busy = useRef(false);
  const scroll = useRef(0);
  const toolbar = useRef(null);
  const navigate = useNavigate();
  const target = groupFocus(hash);

  async function load() {
    if (busy.current || page.cursor === "blocked") return;
    busy.current = true;
    setFailed(false); setLoading(true);
    try {
      let cursor = page.cursor;
      // Observe only the page boundary before the canonical adapter drops ineligible rows.
      const client = getPublicResearchClient();
      const rows = await fetchGroupSourceArrivals({limit:40, before:page.cursor, rpc:async (...args)=>{
        const response = await client.rpc(...args);
        if (!Array.isArray(response.data)) throw Error("group page unavailable");
        cursor = groupCursor(response.data, page.cursor);
        return response;
      }});
      setPage(prev=>({rows:selectGroupRows([...prev.rows,...rows]),cursor,started:true}));
    } catch { setFailed(true); }
    finally { busy.current = false; setLoading(false); }
  }
  useEffect(()=>{ if (!page.started) void load(); }, [page.started]);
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
    import("../../lib/research/worldChannelOccurrence2029.js")
      .then(m=>m.readWorldChannelOccurrence(target.sourceRef,{at:target.at}))
      .then(item=>{ if (active) setFocus(groupRowEligible(item) ? {item} : {failed:true}); })
      .catch(()=>{ if (active) setFocus({failed:true}); });
    return ()=>{ active=false; };
  }, [hash]);
  const rows = selectGroupRows(page.rows,group,query,oldest).filter(row=>row.sourceRef !== focus?.item?.sourceRef);
  function choose(key) {
    setGroup(key); setFilters(true);
    if (focus) navigate(pathname+GROUP_REVIEW_ENTRY,{replace:true});
    toolbar.current?.scrollIntoView({block:"center"});
  }
  function reset() {setGroup("");setQuery("");setOldest(false);}
  return <section className="r29 community-groups" style={style} dir="rtl" aria-label="זרם הקבוצות">
    <header className="group-heading">
      <div className="group-eyebrow"><Icon name="community" size={18}/>בית הקהילה</div>
      <h1 style={{fontFamily:TYPEFACE.display}}>זרם הקבוצות</h1>
      <p>הודעות מקור מכל הקבוצות במקום אחד</p>
    </header>
    <Tabs pathname={pathname} groups/>
    <div className="group-toolbar" ref={toolbar}>
      <div className="group-controls">
        <strong>{GROUP_SOURCE_CHANNELS[group] || "כל הקבוצות"}</strong>
        <button className="r29-btn" aria-expanded={filters} onClick={()=>{setFilters(!filters);setFollowing(false);}}>
          <Icon name="filter" size={18}/>סינון{group||query||oldest ? " •" : ""}
        </button>
        <button className="r29-btn" aria-expanded={following} onClick={()=>{setFollowing(!following);setFilters(false);}}>
          <Icon name="save" size={18}/>מעקב
        </button>
      </div>
      {following && <p role="status">מעקב אחרי קבוצות עדיין אינו זמין. לא נשלחות התראות.</p>}
      {filters && <div className="group-filters">
        <div className="group-options" role="group" aria-label="בחירת קבוצה">
          {Object.entries({"":"כל הקבוצות", ...GROUP_SOURCE_CHANNELS}).map(([key,label])=>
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
      <p role="status">{focus.loading?"מאתרים את ההודעה…":focus.failed?"הודעת המקור אינה זמינה בזרם הזה.":"הגעת מ״עכשיו״ להודעת המקור"}</p>
      {focus.item && <><p>{bilingualDateLabel(focus.item.arrivalAt)}</p><GroupMessage item={focus.item} choose={choose} focused/></>}
      <Link className="r29-btn" to={pathname+GROUP_REVIEW_ENTRY} replace>לכל ההודעות</Link>
    </aside>}
    {rows.map((item,i)=>{
      const date=bilingualDateLabel(item.arrivalAt);
      return <React.Fragment key={item.sourceRef}>
        {(!i || date !== bilingualDateLabel(rows[i-1].arrivalAt)) && <h2 className="group-date">{date}</h2>}
        <GroupMessage item={item} choose={choose}/>
      </React.Fragment>;
    })}
    <footer className="group-tail" aria-live="polite">
      {!loading && !failed && !rows.length && !focus && <p>אין הודעות מתאימות בעמודים שנטענו.</p>}
      {failed && <p role="alert">לא ניתן לטעון את ההודעות כרגע.</p>}
      {page.cursor === "blocked" && <p>הטעינה נעצרה כדי לשמור על סדר ההודעות.</p>}
      {loading ? <p role="status">טוען הודעות…</p> : (failed || page.cursor && page.cursor !== "blocked") &&
        <button className="r29-btn" onClick={load}>{failed?"ניסיון נוסף":"טעינת הודעות קודמות"}</button>}
      <small>תצוגה פרטית לקריאה · הודעת מקור אינה ממצא מאומת</small>
    </footer>
  </section>;
}
