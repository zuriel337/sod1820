import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { openBarShare } from "../../lib/share/barShare2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import PersonalSaveButton2029 from "../userCenter/PersonalSaveButton2029.jsx";
import { use2029Shell } from "./Sod2029Shell.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { personalActionsLocked } from "../../lib/publicLaunch2029.js";
import { postActionTarget2029, postActionUnits2029 } from "../../lib/research/postActionTarget2029.js";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { useResearchAdd2029 } from "../../lib/research/personalSaveIndicator.js";
import "./royal2029.css";
import "./postReadingActions2029.css";

export default function PostReadingActions2029({ projection, rootRef, articleHtml }) {
  const [unitHosts, setUnitHosts] = useState([]);
  useEffect(() => {
    const root = rootRef.current;
    const post = projection.post;
    const units = postActionUnits2029(post, root);
    const byId = new Map(Array.from(root?.querySelectorAll("[id]") || [], node => [node.id, node]));
    const hosts = units.filter(unit => !byId.get(unit.id)?.hasAttribute("data-elections-former-unit")).map(unit => {
      const host = document.createElement("div");
      host.dataset.postUnitActionHost = unit.id;
      const anchor = byId.get(unit.id);
      const unitDepth = anchor.matches("[data-reading-timeline-unit]") && anchor.querySelector(":scope > details[data-map-depth]");
      if (unitDepth) unitDepth.append(host);
      else anchor.after(host);
      const target = postActionTarget2029(projection, units, unit.id);
      return { host, target };
    });
    setUnitHosts(hosts);
    return () => hosts.forEach(({ host }) => host.remove());
  }, [projection, rootRef, articleHtml]);

  const target = postActionTarget2029(projection);
  if (!target) return null;
  const image = projection.post.image_url;
  return <>
    <PostTargetActions key={target.ref} target={target} image={image} />
    {unitHosts.filter(item => item.target).map(item => createPortal(
      <PostTargetActions target={item.target} image={image} />, item.host, item.target.ref
    ))}
  </>;
}

function postShareItem(target, image) {
  return { type: "post", url: target.url, entityId: target.ref, title: target.title,
    image, sourceSurface: "post_2029", label: target.unitId ? "היחידה" : "הפוסט" };
}

function PostTargetActions({ target, image }) {
  const auth = useAuth();
  const research = useResearch();
  const shell = use2029Shell();
  const navigate = useNavigate();
  const [note, setNote] = useState("");
  const [opening, setOpening] = useState(false);
  const adding = useResearchAdd2029({ research, entity: target.entity, owner: auth.user?.id }), { inResearch } = adding;

  const add = () => {
    if (personalActionsLocked(auth) || !auth.user?.id) {
      shell.openWorkspace?.();
      return;
    }
    setNote("");
    adding.add();
  };

  const share = () => {
    const opened = openBarShare(postShareItem(target, image));
    setNote(opened ? "" : "חלונית השיתוף אינה זמינה כרגע.");
  };

  const reply = async () => {
    if (opening) return;
    setOpening(true);
    // Capture the target on press, before the composer or auth flow loads.
    const href = target.url;
    try {
      const { communityShareDraft } = await import("../../lib/community/communityShareHandoff.js");
      const result = communityShareDraft({ auth, href });
      if (result.ok) navigate("/community/chat");
      else setNote(result.message);
    } catch {
      setNote("לא הצלחנו לפתוח את הטיוטה. אפשר לנסות שוב.");
    } finally {
      setOpening(false);
    }
  };

  const replyLabel = `להגיב ל${target.unitId ? "יחידה" : "פוסט"} בקהילה`;
  const researchLabel = inResearch && !adding.failed ? "במחקר" : "הוסף למחקר";
  return <div className="r29 post-reading-actions" data-post-action-target={target.ref} role="group"
    aria-label={target.unitId ? `פעולות ליחידה · ${target.title}` : "פעולות לפוסט"}>
    <div className="post-reading-action-row">
      <PersonalSaveButton2029 entity={target.entity} royal />
      <button type="button" data-action-id="unit.share" className="r29-btn is-quiet post-reading-share" aria-haspopup="dialog" aria-label="שיתוף" title="שיתוף" onClick={share}>
        <NavigationIcon2029 name="share" size={18} /> <span>שיתוף</span>
      </button>
      {research.researchWorkspaceActive && <button type="button" data-action-id="unit.research" className="r29-btn is-quiet" onClick={add} aria-label={researchLabel} title={researchLabel} aria-pressed={inResearch} disabled={inResearch && !adding.failed}>
        <NavigationIcon2029 name="research" size={18} /> <span>{researchLabel}</span>
      </button>}
      <button type="button" data-action-id="unit.reply" className="r29-btn is-quiet" onClick={reply} aria-label={replyLabel} title={replyLabel} disabled={opening}>
        <NavigationIcon2029 name="conversation" size={18} /> <span>תגובה</span>
      </button>
    </div>
    {note || adding.notice ? <small role="status" data-research-add={adding.phase}>{note || adding.notice}</small> : null}
  </div>;
}
