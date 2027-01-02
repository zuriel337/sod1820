import React, { useEffect, useId, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { communityActionsLocked } from "../../lib/publicLaunch2029.js";
import { PUBLIC_READING_RELEASE } from "../../lib/publicReadingRelease2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { catalogSubject, cipherSubject, findingSubject, readDiscussionRoot, readDiscussionRoots, readPublicCipherTarget,
  DISCUSSION_ORIGIN, likeFirstMessage, mergeLikeAnchor, readDiscussionAnchor, resolveDiscussion, ROOT_PAGE, sourceSubject, submitDiscussion } from "../../lib/community/communityDiscussion2029.js";
import { cipherCommentGate } from "../../lib/community/cipherCommentGate2029.js";
import { communityMessageShareUrl } from "../../lib/community/communityMessageShare.js";
import "./communityDiscussion2029.css";
import WaitingLine from "../WaitingLine.jsx";

const Composer = React.lazy(() => import("../experience2029/PostCommentComposer2029.jsx"));
const Thread = React.lazy(() => import("./CommunityLive2029.jsx").then(m => ({default:m.LiveThread})));
const AnchorLike = React.lazy(() => import("./CommunityLive2029.jsx").then(m => ({default:m.LiveLike})));
const ignore = () => {};
// Moves the technical like-holder's likes onto the real root (server, idempotent) with the signed-in session client.
async function retireAnchor(target) {
  const {supabase} = await import("../../lib/supabase.js");
  return mergeLikeAnchor(target,supabase);
}
const waiting = <WaitingLine>טוען את השיחה…</WaitingLine>;

function Conversation({ subject, gate }) {
  const auth = useAuth();
  const instance = useId();
  // The review artifact never opens actions, even for an elevated viewer.
  // A cipher room writes only for a member, and only once its server guard is open (cipherCommentGate); every other subject is unchanged.
  const writable = !PUBLIC_READING_RELEASE && !communityActionsLocked(auth.isAdmin) && (!gate || gate.write);
  const returnTo = useLocation().pathname;
  const client = getPublicResearchClient();
  const [state,setState] = useState({});
  const [edit,setEdit] = useState(null);
  const [version,refresh] = useState(0);
  const [offset,setOffset] = useState(0);
  const [selected,setSelected] = useState(null);
  const [saved,setSaved] = useState(false);
  const [focusPath,setFocusPath] = useState([]);
  const [likeState,setLikeState] = useState("");
  // First like on a message with no comment yet: one click creates (or finds) the technical like-holder and records the like. It is
  // never shown as a message. The signed-in session client is required; the public reader carries no account.
  async function likeFirst() {
    setLikeState("busy");
    try {
      const {supabase} = await import("../../lib/supabase.js");
      const held = await likeFirstMessage(state.target,supabase);
      if (held.missing) { setLikeState("missing"); return; }
      setLikeState(""); if (!held.anchor) setSelected(held.id); refresh(v=>v+1);
    } catch (error) { setLikeState(/community_account_required/.test(error?.message || "") ? "account" : "failed"); }
  }
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function read() {
      const target = await resolveDiscussion(subject,client,controller.signal);
      const {ids,more} = await readDiscussionRoots(target,client,offset);
      const index = selected === "last" ? ids.length-1 : Math.max(0,ids.indexOf(selected));
      const row = ids.length ? await readDiscussionRoot(ids[index],client) : null;
      // Technical like-holder: read only when there is no real root yet; a failed read just hides the control.
      const anchor = target.root ? null : await readDiscussionAnchor(target,client).catch(() => null);
      if (active) setState({target,row,index,ids,more,anchor:row ? null : anchor});
      // A real root now exists but the holder still has likes (merge missed, e.g. a closed tab): a signed-in viewer finishes it once.
      if (active && row && anchor && auth.user) retireAnchor(target).then(done => { if (done && active) refresh(v=>v+1); });
    }
    setState({});
    read().catch(() => { if (active) setState({failed:true}); });
    return () => { active=false; controller.abort(); };
  }, [subject,client,offset,selected,version]);

  const {target,row,index,ids,more,anchor} = state;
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
      {anchor ? <React.Suspense fallback={waiting}><AnchorLike key={anchor.id} row={{id:anchor.id,origin:DISCUSSION_ORIGIN,reactions:anchor.reactions}}/></React.Suspense>
        : <button type="button" className="r29-btn" disabled={likeState==="busy"} onClick={likeFirst} data-like-first>אהבתי</button>}
      {likeState==="account" && <small role="status">כדי לתת לייק צריך להתחבר לחשבון.</small>}
      {likeState==="missing" && <small role="status">אפשרות הלייק להודעה ללא תגובות עדיין לא הופעלה בשרת.</small>}
      {likeState==="failed" && <small role="alert">הלייק לא נשמר. אפשר לנסות שוב.</small>}
    </>}
    {gate?.state === "guest" && !PUBLIC_READING_RELEASE && <Link className="r29-btn" to={`/login?returnTo=${encodeURIComponent(returnTo)}`}>התחברות כדי להגיב</Link>}
    {!writable && gate?.state !== "guest" && gate?.state !== "waiting" && <small>{gate?.state === "member" ? "התגובות בצופן ייפתחו בקרוב." : "בתצוגה זו אפשר לקרוא בלבד."}</small>}
    {writable && edit && <React.Suspense fallback={waiting}>
      {edit.parent && <p>בתגובה להודעה של {edit.parent.authorName}{edit.parent.quote && <> · <q>{edit.parent.quote}</q></>}</p>}
      <Composer key={auth.user?.id} onCancel={()=>setEdit(null)}
        publish={text=>submitDiscussion(target,{text,parent:edit.parent,root:row?.id},client)}
        onDone={({id})=>{
          setEdit(null); setSaved(true);
          if (!edit.parent) { setOffset(0); setSelected(id); setFocusPath([]); retireAnchor(target).then(done => { if (done) refresh(v=>v+1); }); }
          else if (edit.path) setFocusPath([...edit.path,id]);
          refresh(v=>v+1);
        }}/>
    </React.Suspense>}
  </div>;
}

function Panel({ target, expanded, gate }) {
  const id = useId();
  const [open,toggle] = useState(expanded);
  const {user} = useAuth();
  // Keep the subject stable across parent re-renders. A different target remounts Panel.
  const [subject] = useState(target);
  return <div className="r29 shared-discussion" dir="rtl">
    {!expanded && <button className="r29-btn is-quiet" type="button" aria-expanded={open}
      aria-controls={id} onClick={()=>toggle(v=>!v)}>{open ? "סגירת השיחה" : "שיחה בקהילה"}</button>}
    <div id={id} hidden={!open}>{open && <Conversation key={user?.id || "reader"} subject={subject} gate={gate}/>}</div>
  </div>;
}

// A published cipher: the library is asked again (router state is never trusted); a cipher that is not public shows no discussion at all.
function CipherRoom({ cipher, expanded }) {
  const auth = useAuth();
  const [item,setItem] = useState(undefined);
  useEffect(() => {
    let active = true;
    readPublicCipherTarget(cipher.id,cipher.slug).then(found => { if (active) setItem(found || null); }, () => { if (active) setItem(null); });
    return () => { active = false; };
  }, [cipher.id,cipher.slug]);
  const target = cipherSubject(cipher.id,cipher.slug);
  if (item === undefined || !target) return null;
  const gate = cipherCommentGate({item,auth});
  if (gate.state === "hidden") return null;
  return <Panel key={JSON.stringify(target)} target={target} expanded={expanded} gate={gate}/>;
}

export default function CommunityDiscussion2029({ source, finding, catalog, cipher, expanded=false }) {
  if (cipher && !source && !finding && !catalog) return <CipherRoom cipher={cipher} expanded={expanded}/>;
  const target = source ? sourceSubject(source) : finding ? findingSubject(finding)
    : catalog ? catalogSubject(catalog) : cipher && cipherSubject(cipher.id,cipher.slug);
  if (!target) return null;
  return <Panel key={JSON.stringify(target)} target={target} expanded={expanded}/>;
}
