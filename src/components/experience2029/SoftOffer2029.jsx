import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { use2029Shell } from "./Sod2029Shell.jsx";
import { useAuthMethods } from "../../lib/authMethods.js";
import { probeAuthStorage } from "../../lib/authStorage.js";
import { signInWithConfiguredProvider } from "../../lib/auth.js";
import { safePreviewOAuthReturnPath } from "../../lib/oauthReturn.js";
import { canonicalMethodPublicLabel } from "../../lib/presentation/canonicalPresentation.js";
import { participateTarget } from "../../lib/community/participateOffer2029.js";
import { measureSoftOffer, offeredFinding, signInStarted } from "../../lib/research/softOffer2029.js";
import { offerAccepted, offerDismissed } from "../../lib/research/offerDecision2029.js";
import "./royal2029.css";
import "./guestKeepOffer2029.css";
import "./softOffer2029.css";

// The one small offer above the bottom bar, in the surface of the question after a sign-in. It never takes the focus, never covers a dialog and never
// moves the page. "save": keep the finding that is chosen now. "account": a guest already keeps two items here; a place of their own is free.
export default function SoftOffer2029({ kind, entity, keptCount = 0, onSave, onClose }) {
  const shell = use2029Shell(), { pathname, search, hash } = useLocation(), navigate = useNavigate();
  const methods = useAuthMethods(kind === "account");
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const alive = useRef(true), card = useRef(null);
  const finding = offeredFinding(entity), name = finding?.expression || String(entity?.title || "").trim();
  const google = methods.oauth.find(method => method.id === "google" && method.available);

  useEffect(() => { alive.current = true; measureSoftOffer("soft_offer_shown", { kind }); return () => { alive.current = false; }; }, [kind]);
  // Escape closes it, but only when no dialog owns the key.
  useEffect(() => {
    const key = event => { if (event.key === "Escape" && !document.querySelector("[aria-modal=true]")) later(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  const close = () => { if (card.current?.contains(document.activeElement)) document.activeElement.blur?.(); onClose?.(); };
  function later(forever = false) { offerDismissed(kind, { forever }); measureSoftOffer(forever ? "soft_offer_off" : "soft_offer_later", { kind }); close(); }
  const target = participateTarget(entity), accepted = action => { offerAccepted(kind, { place: target ? String(target.value) : null }); measureSoftOffer("soft_offer_accepted", { kind, action }); close(); };
  const save = () => { accepted("save"); onSave?.(); };
  const take = () => { accepted("participate"); if (target) navigate(target.href); };
  const byEmail = () => { accepted("email"); shell.openWorkspace?.(); };
  const byGoogle = async () => {
    // A redirect cannot finish where the browser keeps nothing; the e-mail code does.
    if (probeAuthStorage() === "none") { byEmail(); return; }
    setBusy(true); setFailed(false);
    offerAccepted(kind); measureSoftOffer("soft_offer_accepted", { kind, action: "google" }); signInStarted("google");
    try { const result = await signInWithConfiguredProvider("google", { returnTo: safePreviewOAuthReturnPath(pathname + search + hash) }); if (result?.error) throw result.error; }
    catch { measureSoftOffer("signin_failed", { action: "google" }); if (alive.current) { setBusy(false); setFailed(true); } }
  };

  const body = kind === "participate" && target ? <>
    <p className="soft-offer29-head"><NavigationIcon2029 name="conversation" size={22} /><strong>לשתף את הגילוי הזה עם הקהילה?</strong></p>
    <p className="soft-offer29-item"><bdi>{target.expression}</bdi> · <bdi>{target.value.toLocaleString("he-IL")}</bdi></p>
    <p className="soft-offer29-note">אפשר להוסיף רמז, תובנה או תיעוד בדף המספר. כל תרומה נבדקת לפני שהיא מתפרסמת.</p>
    <div className="r29-btn-group">
      <button data-action-id="offer.participate" type="button" className="r29-btn is-primary" onClick={take}>לכתוב בקהילה</button>
      <button data-action-id="offer.later" type="button" className="r29-btn is-quiet" onClick={() => later()}>לא עכשיו</button>
    </div>
    <button data-action-id="offer.off" type="button" className="soft-offer29-off" onClick={() => later(true)}>בלי הצעות כאלה</button>
  </> : kind === "save" ? <>
    <p className="soft-offer29-head"><NavigationIcon2029 name="save" size={22} /><strong>לשמור את הגילוי הזה?</strong></p>
    {finding ? <p className="soft-offer29-item"><bdi>{finding.expression}</bdi> · <bdi>{finding.value.toLocaleString("he-IL")}</bdi> <small>{canonicalMethodPublicLabel(finding.method)}</small></p> : null}
    <div className="r29-btn-group">
      <button data-action-id="offer.save" type="button" className="r29-btn is-primary" onClick={save}>שמירה</button>
      <button data-action-id="offer.later" type="button" className="r29-btn is-quiet" onClick={() => later()}>לא עכשיו</button>
    </div>
    <button data-action-id="offer.off" type="button" className="soft-offer29-off" onClick={() => later(true)}>בלי הצעות כאלה</button>
  </> : <>
    <p className="soft-offer29-head"><NavigationIcon2029 name="save" size={22} /><strong>הגילוי הזה שלך</strong></p>
    {name ? <p className="soft-offer29-item is-line"><bdi>{name}</bdi></p> : null}
    {keptCount > 1 ? <p className="soft-offer29-note">{keptCount} פריטים שמורים במכשיר הזה</p> : null}
    <p>פתחו מקום אישי לכל הגילויים, המספרים והמחקרים שלכם.{methods.state === "ready" && methods.email ? <> <span className="soft-offer29-free">חינם · ללא צורך בסיסמה</span></> : null}</p>
    {failed ? <p role="alert">הכניסה עם Google לא נפתחה. אפשר להמשיך עם המייל.</p> : null}
    <div className="r29-btn-group">
      {google ? <button data-action-id="offer.google" type="button" className="r29-btn is-primary" disabled={busy} aria-busy={busy} onClick={byGoogle}>המשך עם Google</button> : null}
      <button data-action-id="offer.email" type="button" className={`r29-btn ${google ? "is-quiet" : "is-primary"}`} disabled={busy} onClick={byEmail}>המשך עם המייל שלי</button>
    </div>
    <button data-action-id="offer.later" type="button" className="soft-offer29-off" disabled={busy} onClick={() => later()}>אולי מאוחר יותר</button>
    {/* The same disclosure as the sign-in form: a new account receives the site's updates and can leave from every e-mail. */}
    <p className="soft-offer29-note" data-signup-updates-policy="existing-site-default">בהרשמה לחשבון חדש תקבלו גם עדכוני אתר במייל. אפשר להסיר בכל מייל.</p>
  </>;
  const root = document.querySelector(".sod29-root") || document.body;
  return createPortal(<section ref={card} className="r29 guest-keep29 soft-offer29" dir="rtl" role="region" aria-label={kind === "participate" ? "הצעה לשתף את הגילוי עם הקהילה" : kind === "save" ? "הצעה לשמור את הגילוי" : "הצעה לפתוח מקום אישי"} data-soft-offer={kind}>{body}</section>, root);
}
