import React, { useState, useSyncExternalStore } from "react";
import RoyalTile2029 from "./RoyalTile2029.jsx";
import ShareActions, { SquareSharePreview } from "../ShareActions.jsx";
import RoyalRow2029 from "./RoyalRow2029.jsx";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { adminOpenClosedDestinations } from "./adminOpenDestinations2029.js";
import { useFeatureState } from "../../lib/featureState.js";
import { PUBLIC_READING_RELEASE } from "../../lib/publicReadingRelease2029.js";
import "./royal2029.css";
import "./personalArea2029.css";
import { findingCardUrl, pageOwnShareTitle } from "../../lib/share.js";
import { BRAND_LOCKUP_NAV_2029 } from "../../lib/brandAssets2029.js";
import { requestInstall, subscribeInstallOffer, suppressInstallSuggestion, INSTALL_ACCEPTED_DAYS } from "../../lib/installOffer2029.js";
import { installBrowser, installManualSteps, installMenuKind } from "../../lib/installMenu2029.js";
import "./morePanel2029.css";
import MyPalace2029 from "./MyPalace2029.jsx";

// «שתפו בקהילה» and the QR code: loaded with the share window only.
const ShareMore2029 = React.lazy(() => import("./ShareMore2029.jsx"));

// The body of the ONE bottom-bar "עוד" panel (SystemFrame2029 TRANSIENT.MORE), in Royal Tiles 2029. A projection over existing
// owners only: the frame's actions/tools/search/workspace openers, the existing ShareActions and installOffer2029.
// No new bar, personal centre, install system or store. Order: here → tools & search → personal → the app (wide) → share.

// REVIEW ONLY (isolated branch, until ZURIEL picks the standard): the three visual candidates can be compared by setting
// localStorage "sod2029:royal-candidate-review" to palace | grid | glass. The default is the recommended candidate. This
// switch is removed before merge; it changes presentation only.
const REVIEW_KEY = "sod2029:royal-candidate-review";
const reviewCandidate = () => { try { const v = localStorage.getItem(REVIEW_KEY); return ["palace", "grid", "glass"].includes(v) ? v : "palace"; } catch { return "palace"; } };

const getServerKind = () => null;
// Shown whenever the device can really install, and only then: the browser's own offer (it opens the browser's window), the real
// steps of this browser's menu (iPhone/iPad, Android without an offer, Samsung Internet, Firefox for Android, Chrome/Edge/Safari on a
// computer, or an in-app browser that must open the site in a browser first), or a note inside the installed app. A browser that
// cannot install gets no tile — never a dead button or an unsupported promise. The 14-day dismissal of the automatic suggestion does
// not hide this explicit entry.
export function MoreInstall2029() {
  const kind = useSyncExternalStore(subscribeInstallOffer, installMenuKind, getServerKind);
  const [outcome, setOutcome] = useState(null);
  const [steps, setSteps] = useState(false);
  if (!kind && !outcome) return null;
  const art = <img src={BRAND_LOCKUP_NAV_2029.src} alt="" width="56" height="56" />;
  const install = async () => {
    setOutcome("pending");
    const result = await requestInstall();
    if (result === "accepted") suppressInstallSuggestion(INSTALL_ACCEPTED_DAYS);
    setOutcome(result || "unavailable");
  };
  const manual = kind === "manual" || kind === "ios-manual";
  const stepsList = manual ? installManualSteps() : [];
  const browser = kind === "installed" ? null : installBrowser();
  const hint = browser === "android-inapp" ? "פתיחה בדפדפן והתקנה משם" : browser?.startsWith("desktop-") ? "התקנה כאפליקציה במחשב" : "הוספה למסך הבית";
  const status = { pending: "חלון ההתקנה של הדפדפן פתוח…", accepted: "האפליקציה הותקנה. אפשר לפתוח אותה ממסך הבית.",
    dismissed: "ההתקנה לא הושלמה. אפשר להתקין גם לפי ההוראות כאן.", unavailable: "הדפדפן לא פתח חלון התקנה. אפשר להתקין לפי ההוראות כאן." }[outcome];
  return <section className="sod29-more-section sod29-more-install sod29-royal-wide-wrap" data-more-section="install" data-install-kind={kind || "done"}
    data-install-browser={browser || undefined} aria-label="אפליקציית סוד 1820">
    {kind === "installed" ? <div className="sod29-royal-tile is-wide sod29-more-installed" data-royal-variant="wide">
      <span className="sod29-royal-tile-medal" aria-hidden="true">{art}</span>
      <span className="sod29-royal-tile-text"><strong>אפליקציית סוד 1820</strong><small>האפליקציה מותקנת במכשיר הזה.</small></span>
    </div> : null}
    {kind === "native" && outcome !== "pending" ? <RoyalTile2029 variant="wide" art={art} title="אפליקציית סוד 1820" hint={browser?.startsWith("desktop-") ? "התקנה כאפליקציה במחשב" : "פתיחה מהירה ממסך הבית"}
      action="התקנה" label="התקנה · אפליקציית סוד 1820" onClick={install} testId="install" /> : null}
    {manual && stepsList.length ? <RoyalTile2029 variant="wide" art={art} title="אפליקציית סוד 1820" hint={hint}
      action={steps ? "סגירה" : "איך מתקינים"} label={`${steps ? "סגירה" : "איך מתקינים"} · אפליקציית סוד 1820`} onClick={() => setSteps(open => !open)}
      expanded={steps} controls="sod29-more-install-steps" testId={kind === "ios-manual" ? "install-ios" : "install-manual"} /> : null}
    {status ? <p className="sod29-more-install-status" role="status">{status}</p> : null}
    {manual && steps && stepsList.length ? <ol id="sod29-more-install-steps" className="sod29-more-install-steps">
      {stepsList.map(step => <li key={step}>{step}</li>)}
    </ol> : null}
  </section>;
}

// The bar's own fields never reach ShareActions as props; everything else a page sent does.
function shareActionProps(share) {
  const { description: _description, option: _option, href, label, surface, disclosure: _d, note: _n, url: _url, variant: _variant, compact: _compact, ...rest } = share;
  return { ...rest, url: href, sourceSurface: share.sourceSurface || surface };
}

function shareSubjectPath(href) {
  try { const url = new URL(href); return decodeURIComponent(url.host + url.pathname).replace(/\/$/, ""); } catch { return ""; }
}

export default function MorePanel2029({ royal = false, onPalace, railPinned, onPinRail, palaceOnly, shareOnly = false, context = "", onAction, onTools, onSearch, personal, onPersonal,
  isAdmin = false, onDestination, onNumber = null, numberLocked = false, onShare: openPageShare = null, hallReview = false, toolDockReturn = null, share: given = null, actionsBuilding = false, toolsBuilding = false }) {
  // A page's own share item (barShare2029.js) names its link `url`; the bar's page link names it `href`.
  // Use the active page owner. The generic public link remains the fallback.
  // A private room has no shareable URL. Only offer its explicit public number action.
  const labResult = !shareOnly && hallReview && typeof document !== "undefined"
    && document.querySelector("[data-lab-drawer]") && document.querySelector(".research337 [data-share-current=true]:enabled");
  const onShare=openPageShare && (() => {
    const trigger=document.querySelector(".royal-shell [data-share-current=true]:enabled");
    if(trigger)trigger.click();
    else if(share?.href) openPageShare();
  });
  const [choice,setChoice]=useState(null);
  const options=given?.alternatives;
  const selected=options?.[choice?.options===options ? choice?.index : 0] || given;
  const share = selected && { ...selected, href: selected.href || selected.url };
  const title = shareOnly && share?.href && (share.title || pageOwnShareTitle(typeof window === "undefined" ? null : window.location));
  // Only public data from the current share, never the private return link or family/date fields.
  const fallback = title && findingCardUrl({kind:"page",expression:share.type==="post"?title.slice(0,42):"סוד 1820"})+"&format=square";
  let photo = share?.image || fallback;
  if (title && !share.image && share.type==="calculator" && share.sourceSurface==="community-calculator") {
    const params = new URL(share.href, "https://sod1820.co.il").searchParams;
    if (!params.get("mode") && params.get("w") && /^\d+$/.test(params.get("result"))) {
      photo = findingCardUrl({kind:"calc",expression:params.get("w"),method:params.get("method"),value:params.get("result")})+"&format=square";
    }
  }
  const [candidate] = useState(reviewCandidate);
  const adminDestinations = adminOpenClosedDestinations(isAdmin);
  const hasAdminHeichal = adminDestinations.some(item => item.id === "heichal");
  const heichal = useFeatureState("lock_heichal", { requireFlag: true, active: !shareOnly && (PUBLIC_READING_RELEASE || hasAdminHeichal), readPublic: true });
  const showPublicHeichal = hallReview || PUBLIC_READING_RELEASE && !hasAdminHeichal && !heichal.loading && heichal.publicState === "open";
  const destinations = adminDestinations.filter(item => item.id !== "heichal" || (!hallReview && !heichal.loading && heichal.allowed));
  // Design V2 §14 (ZURIEL 19.11.2026, preview): the Personal Area's components (Royal 2029 layer) — centered section headings with the
  // diamond rule, the shared royal rows, royal-blue primary actions — and one ShareActions in its royal presentation.
  const heading = (id, text) => <h3 id={id} className="pa29-h is-centered"><span className="r29-rule" aria-hidden="true">◆</span>{text}<span className="r29-rule" aria-hidden="true">◆</span></h3>;
  if(palaceOnly)return <div className="sod29-more pa29 r29"><MyPalace2029 railPinned={railPinned} onPinRail={onPinRail} /></div>;
  return <div className="sod29-more pa29 r29" data-more-panel={shareOnly ? "share" : "full"} data-royal-candidate={candidate} data-r29-kind="site">
    {!shareOnly ? <>
      {context ? <p className="sod29-more-context"><small>ההקשר לפעולות</small><strong dir="auto">{context}</strong></p> : null}
      <section className="pa29-group" data-more-section="main" aria-labelledby="sod29-more-tools">
        {heading("sod29-more-tools", "כלים וחיפוש")}
        <div className="pa29-cards">
          {onShare && (share?.href || labResult) ? <RoyalRow2029 icon="share" title="שיתוף" hint="מה שמוצג כאן" kind="site" onPress={onShare} data={{ "data-royal-tile": "share" }} /> : null}
          {/* ZURIEL 19.11.2026: gimatria is a direct shortcut here (it returned to the bar, 17.12.2026); its own lock_number state, never "כלים". */}
          {onNumber ? <RoyalRow2029 icon="number" title="גימטריה" hint="מספר, ביטוי ושיטות חישוב" state={numberLocked ? "locked" : "live"} reason="נעולה כרגע" kind="site" onPress={onNumber} data={{ "data-royal-tile": "number" }} /> : null}
          <RoyalRow2029 icon="search" title="חיפוש" hint="בכל האתר" kind="site" onPress={onSearch} data={{ "data-royal-tile": "search" }} />
          {/* Share left the bar (337, 17.12.2026); this row opens the same one canonical share window (ShareActions), no second share system. */}
          {showPublicHeichal ? <RoyalRow2029 icon="heichal" title="היכל" hint="סביבת המחקר" kind="site" onPress={() => onDestination({ href: hallReview ? "/?royal-room=heichal" : "/heichal" })} data={{ "data-royal-tile": "heichal" }} /> : null}
          {/* Closed · בבנייה comes from the frame's useFeatureState (site_flags), never from a local flag; the row opens the closed notice. */}
          <RoyalRow2029 icon="action" title="פעולות" hint={actionsBuilding ? "סגור · בבנייה" : context ? "על מה שמוצג כאן" : "על העמוד הזה"} kind="site" onPress={onAction} data={{ "data-royal-tile": "actions" }} />
          <RoyalRow2029 icon="tools" title="כלים" hint={toolsBuilding ? "סגור · בבנייה" : "כלי המחקר לעמוד"} kind="site" onPress={onTools} data={{ "data-royal-tile": "tools" }} />
          {toolDockReturn ? <RoyalRow2029 icon="cipher" title="חזור לכלי הצופן" hint="חזרה לכלי שהיה פתוח" kind="site" onPress={toolDockReturn} data={{ "data-royal-tile": "tool-return" }} /> : null}
        </div>
      </section>
      <section className="pa29-group" data-more-section="personal" aria-labelledby="sod29-more-me">
        {heading("sod29-more-me", "האזור האישי")}
        <div className="pa29-cards">
          <RoyalRow2029 icon="personal" title={personal?.signedIn ? "האזור שלי" : "כניסה"} hint={personal?.signedIn ? (personal.name || "שמירות ומסע אישי") : "שמירות, מחקר והמשך מהמקום שעצרתם"}
            kind="site" onPress={onPersonal} data={{ "data-royal-tile": "personal" }} />
        </div>
      </section>
      {royal && <RoyalRow2029 icon="settings" title="תצוגה ונגישות" hint="הארמון שלי" kind="site" onPress={onPalace} />}
      {destinations.length ? <section className="pa29-group" data-more-section="admin" aria-labelledby="sod29-more-admin">
        {heading("sod29-more-admin", "תפריט מנהל")}
        <div className="pa29-cards">
          {destinations.map(item => <RoyalRow2029 key={item.id} icon="layers" title={item.label} hint={item.id === "heichal" ? "סביבת המחקר" : "יעד סגור לציבור"} kind="site" onPress={() => onDestination(item)} data={{ "data-royal-tile": `admin-${item.id}` }} />)}
        </div>
      </section> : null}
      <MoreInstall2029 />
    </> : null}
    {/* ZURIEL 19.11.2026 (one expanding bar): sharing has its own bar button, so the full "עוד" no longer repeats it.
        The cipher tool bar reaches the same global bar through "מערכת". */}
    {!shareOnly ? null : share?.href ? <section className="sod29-more-section sod29-panel-share" data-more-section="share"
      aria-label="שיתוף העמוד" data-share-owner="ShareActions">
      {options && <div className="share337" role="group" aria-label="מה לשתף">
        {options.map((item,index)=><button type="button" className="r29-btn" key={item.option}
          aria-pressed={selected===item} onClick={()=>setChoice({options,index})}>{item.option}</button>)}
      </div>}
      {/* the panel's own title already says "שיתוף העמוד"; the subject names exactly what is shared (the words ShareActions sends) */}
      <div className="sod29-more-share-subject pa29-hall r29-hall is-feature" data-share-subject="true" data-r29-kind="site">
        {photo && <SquareSharePreview key={photo} image={photo} fallback={fallback}/>}
        {!options && <small>{royal && share.label ? <>משתפים את <bdi>{share.label}</bdi></> : share.label ? `משתפים את ${share.label}` : "משתפים את"}</small>}
        <strong dir="auto">{title}</strong>
        {share.description && <p>{share.description}</p>}
        <span dir="ltr" title={royal ? shareSubjectPath(share.href) : undefined}>{shareSubjectPath(share.href)}</span>
      </div>
      {share.disclosure?.length ? <details className="sod29-more-share-what">
        <summary>מה יישלח</summary>
        {Array.isArray(share.disclosure) && share.disclosure.length ? <dl className="sod29-more-share-sent" aria-label="מה יישלח">
          {share.disclosure.map(([key, value]) => <div key={key}><dt>{key}</dt><dd dir="auto">{value}</dd></div>)}
        </dl> : null}
      </details> : null}
      {/* A page's own share button sends its ShareActions props through the bar (barShare2029.js): same component, channels and telemetry. */}
      <React.Fragment key={share.href}><ShareActions channels={["native", "whatsapp", "telegram", "facebook", "copy"]} force {...shareActionProps(share)} variant="royal" /></React.Fragment>
      {share.note ? <p className="sod29-more-share-note">{share.note}</p> : null}
      <React.Suspense fallback={null}><ShareMore2029 href={share.href} title={share.title || ""} label={share.label || ""} type={share.type || "page"} /></React.Suspense>
    </section> : <p className="sod29-more-note" data-more-section="share">אין קישור ציבורי לשיתוף מתוך העמוד האישי.</p>}
  </div>;
}
