import React, { useMemo, useState } from "react";
import { copyLink } from "../../lib/share.js";
import { openBarShare } from "../../lib/share/barShare2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import BellGlyph from "../BellGlyph.jsx";
import PersonalSaveButton2029 from "../userCenter/PersonalSaveButton2029.jsx";
import { use2029Shell } from "./Sod2029Shell.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { personalActionsLocked } from "../../lib/publicLaunch2029.js";
import { postActionTarget2029 } from "../../lib/research/postActionTarget2029.js";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { useResearchAdd2029 } from "../../lib/research/personalSaveIndicator.js";
import { openPostFollow } from "../../lib/research/postFollowOpenStore2029.js";
import { usePostFollowTargets, usePostFollowing } from "./postFollowShared2029.js";
import "./royal2029.css";
import "./postReadingActions2029.css";


// ONE compact row for every Post (ZURIEL 25.11.2026, the Hall's language): save · share · follow (one bell) · add to research (only where the research workspace is open).
// The bell opens THE follow panel of the Post (RoyalSheet2029 through PostFollowDialog2029; ZURIEL 26.11.2026: one panel for one action, the same one the invitation before
// the comments opens). It offers only targets with a verified updates route and never starts mail, push or WhatsApp; where follows are still closed to the public it says so.
export default function PostActionBar2029({ projection }) {
  const auth = useAuth();
  const research = useResearch();
  const shell = use2029Shell();
  const [note, setNote] = useState("");
  const [followApproached, setFollowApproached] = useState(false);
  const prepareFollow = () => setFollowApproached(true);
  const { ready } = usePostFollowTargets(projection.sourcePost, followApproached);
  const following = usePostFollowing(ready.map(item => item.topic));
  const target = postActionTarget2029(projection);
  const source = projection.sourcePost?.content;
  const hasPrayerText = useMemo(() => typeof source === "string" && /<(?:p|blockquote)\b[^>]*\sdata-prayer-text(?=[\s=/>])/i.test(source), [source]);
  const adding = useResearchAdd2029({ research, entity: target?.entity, owner: auth.user?.id });
  if (!target) return null;
  const { inResearch } = adding;
  const add = () => {
    if (personalActionsLocked(auth) || !auth.user?.id) { shell.openWorkspace?.(); return; }
    setNote("");
    adding.add();
  };
  const share = () => setNote(openBarShare({ type: "post", url: target.url, entityId: target.ref, title: target.title, image: projection.post.image_url, description: String(projection.post.excerpt||"").replace(/<[^>]*>/g," ").trim().slice(0,135), sourceSurface: "post_2029", label: "הפוסט" }) ? "" : "חלונית השיתוף אינה זמינה כרגע.");
  // Only text explicitly selected by the post editor is available to copy.
  const copyPrayer = async event => {
    const article = event.currentTarget.closest(".sod29-reading-post");
    const blocks = article?.querySelectorAll(".sod29-reading-source :is(p, blockquote)[data-prayer-text]");
    if (!blocks?.length) { setNote("נוסח התפילה עדיין נטען."); return; }
    const text = Array.from(blocks).filter(block => !block.parentElement?.closest("[data-prayer-text]")).map(block => {
      const copy = block.cloneNode(true);
      for (const br of copy.querySelectorAll("br")) br.replaceWith(document.createTextNode("\n"));
      return copy.textContent;
    }).join("\n\n");
    setNote(await copyLink(text) ? "נוסח התפילה הועתק." : "ההעתקה אינה זמינה בדפדפן הזה.");
  };
  const researchLabel = inResearch && !adding.failed ? "במחקר" : "הוסף למחקר";
  return <div className="r29 post-reading-actions post-action-bar" data-post-action-target={target.ref} role="group" aria-label="פעולות לפוסט">
    <div className="post-reading-action-row">
      {hasPrayerText && <button type="button" data-action-id="post.prayer" className="r29-btn is-quiet" onClick={copyPrayer}>העתקת נוסח התפילה</button>}
      <PersonalSaveButton2029 entity={target.entity} royal />
      <button type="button" data-action-id="post.share" data-share-current="true" className="r29-btn is-quiet post-reading-share" aria-haspopup="dialog" aria-label="שיתוף" title="שיתוף" onClick={share}>
        <NavigationIcon2029 name="share" size={18} /> <span>שיתוף</span>
      </button>
      <button type="button" data-action-id="post.follow" className="r29-btn is-quiet" aria-haspopup="dialog" aria-pressed={following === true} aria-label={following ? "עוקב — ניהול המעקב" : "מעקב"} title={following ? "עוקב" : "מעקב"} onPointerEnter={prepareFollow} onFocus={prepareFollow} onClick={() => { prepareFollow(); openPostFollow(); }}>
        <BellGlyph size={18} filled={following === true} /> <span>{following ? "עוקב" : "מעקב"}</span>
      </button>
      {research.researchWorkspaceActive ? <button type="button" data-action-id="post.research" className="r29-btn is-quiet" onClick={add} aria-label={researchLabel} title={researchLabel} aria-pressed={inResearch} disabled={inResearch && !adding.failed}>
        <NavigationIcon2029 name="research" size={18} /> <span>{researchLabel}</span>
      </button> : null}
    </div>
    {note || adding.notice ? <small role="status" data-research-add={adding.phase}>{note || adding.notice}</small> : null}
  </div>;
}
