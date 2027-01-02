import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CommunityLive2029 from "../components/community2029/CommunityLive2029.jsx";
import LegacyOpenWebChat2029 from "../components/community2029/LegacyOpenWebChat2029.jsx";
import WaitingLine from "../components/WaitingLine.jsx";

function HistoricalForumDiscussions() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    setResult(null);
    import("../lib/publicContinuityReaders2029.js")
      .then(({ loadPublicForumIndexPage2029 }) => loadPublicForumIndexPage2029(page, { signal: controller.signal }))
      .then(data => { if (!controller.signal.aborted) setResult(data); })
      .catch(() => { if (!controller.signal.aborted) setResult({ error: true }); });
    return () => controller.abort();
  }, [open, page, attempt]);
  return <details className="sod29-section" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>דיונים מארכיון הפורום</summary>
    {open && (!result ? <WaitingLine>טוען דיונים…</WaitingLine> : result.error
      ? <button type="button" onClick={() => setAttempt(value => value + 1)}>ניסיון נוסף</button>
      : <>
        {result.items.length ? <ul>{result.items.map(item => <li key={item.id}><Link to={item.href}>{item.title}</Link></li>)}</ul> : <p>אין דיונים זמינים בעמוד זה.</p>}
        {page > 1 && <button type="button" onClick={() => setPage(value => value - 1)}>לעמוד הקודם</button>}
        {result.hasMore && <button type="button" onClick={() => setPage(value => value + 1)}>לעמוד הבא</button>}
      </>)}
  </details>;
}

// Reuse the existing rail in the public reader and isolated review only.
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
// Reserve the same mobile row or desktop column throughout both lazy imports.
import "../components/experience2029/orGeulaStory2029.css";
const ChatStories = PUBLIC_READING_RELEASE || typeof __OR_GEULA_CHAT_STORY_REVIEW__ !== "undefined" && __OR_GEULA_CHAT_STORY_REVIEW__
  ? React.lazy(() => import("../components/experience2029/HomeOrGeulaStories2029.jsx").then(m => ({ default: m.ChatStories2029 }))) : null;

const GroupReview = import.meta.env?.ROYAL_GROUP_REVIEW === true
  ? React.lazy(() => import("../components/community2029/CommunityGroupStream2029.jsx")) : null;

export default function CommunityChatTransition2029Page() {
  if (GroupReview) return <React.Suspense fallback={<WaitingLine>טוען את הקהילה…</WaitingLine>}>
    <GroupReview Chat={Chat} />
  </React.Suspense>;
  return <Chat />;
}

// The one gate of the community at the head of the main chat (337, 29.12.2026): closed until the community is open or in the isolated review build. Lazy, so the chat's own bytes do not move.
// While it is closed the condition is the review build's own flag, written here: a flag imported from another module leaves an unused chunk in the public build and grows the entry's
// preload list (speed budget). The commit that opens the community (REMEZ_OPEN) must add it here too; test/community-spaces-337.test.mjs fails if it does not.
const SpacesGate = import.meta.env.VITE_COMMUNITY_ONE_PREVIEW === "true" ? React.lazy(() => import("./CommunitySpacesGate.jsx")) : null;

function Chat({ leadingContent = null, statistics }) {
  const [params] = useSearchParams();
  const showStories = ChatStories && !["thread", "reply", "path", "claim", "member", "memberCard"].some(k => params.has(k));
  return <CommunityLive2029
    leadingContent={<>{SpacesGate && !params.has("thread") && !params.has("member") ? <React.Suspense fallback={<div className="cs-slot" aria-hidden="true" />}><SpacesGate /></React.Suspense> : null}{leadingContent}{showStories ? <React.Suspense fallback={<div className="og29-slot" aria-hidden="true" />}><ChatStories /></React.Suspense> : null}</>}
    statistics={statistics}
    canonicalPath="/community/chat"
    trailingContent={<><HistoricalForumDiscussions /><LegacyOpenWebChat2029 /></>}
  />;
}
