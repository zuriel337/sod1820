import React, { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { communityActionsLocked } from "../../lib/publicLaunch2029.js";
import { PUBLIC_READING_RELEASE } from "../../lib/publicReadingRelease2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { catalogSubject, cipherSubject, findingSubject, readDiscussionRoot, readDiscussionRoots,
  ensureLikeAnchor, resolveDiscussion, ROOT_PAGE, sourceSubject, submitDiscussion } from "../../lib/community/communityDiscussion2029.js";
import { communityMessageShareUrl } from "../../lib/community/communityMessageShare.js";
import "./communityDiscussion2029.css";

const Composer = React.lazy(() => import("../experience2029/PostCommentComposer2029.jsx"));
const Thread = React.lazy(() => import("./CommunityLive2029.jsx").then(m => ({default:m.LiveThread})));
const ignore = () => {};
const waiting = <p role="status">טוען את השיחה…</p>;

function Conversation({ subject }) {
  const auth = useAuth();
  const instance = useId();
  // The review artifact never opens actions, even for an elevated viewer.
  const writable = !PUBLIC_READING_RELEASE && !communityActionsLocked(auth.isAdmin);
  const client = getPublicResearchClient();
  const [state,setState] = useState({});
  const [edit,setEdit] = useState(null);
  const [version,refresh] = useState(0);
  const [offset,setOffset] = useState(0);
  const [selected,setSelected] = useState(null);
  const [saved,setSaved] = useState(false);
  const [focusPath,setFocusPath] = useState([]);
  const [likeState,setLikeState] = useState("");
  async function likeFirst() {
    setLikeState("busy");
    try {
      const anchor = await ensureLikeAnchor(state.target,client);
      if (anchor.missing) { setLikeState("missing"); return; }
      setLikeState(""); setSelected(anchor.id); refresh(v=>v+1);
    } catch { setLikeState("failed"); }
  }
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function read() {
      const target = await resolveDiscussion(subject,client,controller.signal);
      const {ids,more} = await readDiscussionRoots(target,client,offset);
      const index = selected === "last" ? ids.length-1 : Math.max(0,ids.indexOf(selected));
      const row = ids.length ? await readDiscussionRoot(ids[index],client) : null;
      if (active) setState({target,row,index,ids,more});
    }
    setState({});
    read().catch(() => { if (active) setState({failed:true}); });
    return () => { active=false; controller.abort(); };
  }, [subject,client,offset,selected,version]);

  const {target,row,index,ids,more} = state;
  if (state.failed) return <p role="alert">לא הצלחנו לפתוח את השיחה. <button type="button" className="r29-btn"
    onClick={() => refresh(v=>v+1)}>ניסיון נוסף</button></p>;
  if (!target) return waiting;
  function move(direction) {
    const next = index + direction;
    setSaved(false); setFocusPath([]);
    if (ids[next]) setSelected(ids[next]);
    else {
      setSelected(direction < 0 ? "last" : null);
      setOffset(n => Math.max(0,n + direction*ROOT_PAGE));
    }
  }
  const url = row && communityMessageShareUrl(window.location.href,[row.id]);
  const href = url && url.slice(window.location.origin.length);
  return <div className="discussion-body">
    {saved && <p role="status">התגובה נשלחה. השיחה מציגה תגובות גלויות בלבד.</p>}
    {row ? <>
      <div className="discussion-links">
        {href && <Link to={href}>לשרשור בקהילה ←</Link>}
        {!edit && (offset > 0 || ids.length > 1 || more) && <>
          <button type="button" className="r29-btn" disabled={!offset && !index} onClick={()=>move(-1)}>חדשה יותר</button>
          <button type="button" className="r29-btn" disabled={!more && index === ids.length-1} onClick={()=>move(1)}>קודמת</button>
        </>}
      </div>
      <div className="sod29-community">
        <React.Suspense fallback={waiting}>
          <Thread instance={instance} focusPath={focusPath} key={row.id} row={row} accountProfiles={{}} replyCounts={{}} refreshToken={version}
            onRepliesLoaded={ignore} onReply={writable && !edit ? (parent,path) => setEdit({parent,path}) : undefined}/>
        </React.Suspense>
      </div>
    </> : <p>אין עדיין שיחה ציבורית מקושרת.</p>}
    {writable && !edit && !row && !target.root && target.allowNew !== false && <>
      <button type="button" className="r29-btn" onClick={()=>setEdit({})}>תגובה חדשה</button>
      <button type="button" className="r29-btn" disabled={likeState==="busy"} onClick={likeFirst} data-like-first>אהבתי</button>
      {likeState==="missing" && <small role="status">אפשרות הלייק להודעה ללא תגובות עדיין לא הופעלה בשרת.</small>}
      {likeState==="failed" && <small role="alert">הלייק לא נשמר. אפשר לנסות שוב.</small>}
    </>}
    {!writable && <small>בתצוגה זו אפשר לקרוא בלבד.</small>}
    {writable && edit && <React.Suspense fallback={waiting}>
      {edit.parent && <p>בתגובה להודעה של {edit.parent.authorName}{edit.parent.quote && <> · <q>{edit.parent.quote}</q></>}</p>}
      <Composer key={auth.user?.id} onCancel={()=>setEdit(null)}
        publish={text=>submitDiscussion(target,{text,parent:edit.parent,root:row?.id},client)}
        onDone={({id})=>{
          setEdit(null); setSaved(true);
          if (!edit.parent) { setOffset(0); setSelected(id); setFocusPath([]); }
          else if (edit.path) setFocusPath([...edit.path,id]);
          refresh(v=>v+1);
        }}/>
    </React.Suspense>}
  </div>;
}

function Panel({ target, expanded }) {
  const id = useId();
  const [open,toggle] = useState(expanded);
  const {user} = useAuth();
  // Keep the subject stable across parent re-renders. A different target remounts Panel.
  const [subject] = useState(target);
  return <div className="r29 shared-discussion" dir="rtl">
    {!expanded && <button className="r29-btn is-quiet" type="button" aria-expanded={open}
      aria-controls={id} onClick={()=>toggle(v=>!v)}>{open ? "סגירת השיחה" : "שיחה בקהילה"}</button>}
    <div id={id} hidden={!open}>{open && <Conversation key={user?.id || "reader"} subject={subject}/>}</div>
  </div>;
}

export default function CommunityDiscussion2029({ source, finding, catalog, cipher, expanded=false }) {
  const target = source ? sourceSubject(source) : finding ? findingSubject(finding)
    : catalog ? catalogSubject(catalog) : cipher && cipherSubject(cipher.id,cipher.slug);
  if (!target) return null;
  return <Panel key={JSON.stringify(target)} target={target} expanded={expanded}/>;
}
