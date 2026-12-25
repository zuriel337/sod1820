import { use2029Shell } from "./Sod2029Shell.jsx";
import React, { Suspense, useEffect, useRef, useState } from "react";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import RoyalRow2029 from "./RoyalRow2029.jsx";
// The newest public gematrias with their dates, and the site totals, at the very top (ZURIEL 25.12.2026). Lazy: it reads through the discovery centre's own readers.
const PersonalLatestGematrias2029 = React.lazy(() => import("./PersonalLatestGematrias2029.jsx"));
import { PERSONAL_GROUPS } from "../../lib/userCenter/personalArea2029.js";
import "./royal2029.css";
import "./personalLook2029.css";
import "./personalArea2029.css";

// "האזור האישי שלי" in the language of "עכשיו" and "עוד" (Royal 2029): the account first, then compact cards under clear headings, with the
// long lists (research and saved items, follows, Raziel) opening on demand. Presentation only: the frame hands in the model
// (personalCards), the existing section nodes and its existing openers. No data is read, stored or decided here.
//
// Interaction contract (one entry, one destination per capability):
//   module/href cards -> onNavigate(card)   section "research" | "follow" | "companion" -> opens its list here
//   section "raziel" | "hints"              -> onAction(card)   { signIn } -> focuses the account form on top
// A card that is closed (locked / building) is a labelled status with the real reason, never a button.

const HUE = Object.fromEntries(PERSONAL_GROUPS.map(group => [group.id, group.hue]));

function Card({ card, onPress }) {
  return <RoyalRow2029 icon={card.icon} title={card.title} hint={card.hint} state={card.state} reason={card.reason} kind={HUE[card.group] || "me"}
    data={{ "data-action-id": "personal.card", "data-workspace-card": card.id, "data-card-state": card.state }} onPress={() => onPress(card)} />;
}

function Disclosure({ id, open, onToggle, icon, title, hint, children, hue = "research", cardId }) {
  const bodyId = `pa29-${id}-body`;
  return <section className={`pa29-more r29-card${open ? " is-open" : ""}`} data-r29-kind={hue} data-workspace-section={id} data-workspace-card={cardId || undefined}>
    <button data-action-id="personal.section" type="button" className="pa29-more-head" aria-expanded={open} aria-controls={bodyId} onClick={() => onToggle(id)}>
      <span className="pa29-medal r29-medal" aria-hidden="true"><NavigationIcon2029 name={icon} size={20} /></span>
      <span className="pa29-card-text"><strong>{title}</strong>{hint ? <small>{hint}</small> : null}</span>
      <span className="pa29-chev" aria-hidden="true" />
    </button>
    {/* A lazy part inside a list must suspend only this list: the frame-level boundary would hide the whole panel and reset its scroll. */}
    {open ? <div className="pa29-more-body" id={bodyId}><Suspense fallback={<p role="status" className="pa29-loading">טוען…</p>}>{children}</Suspense></div> : null}
  </section>;
}

export default function PersonalHome2029({ signedIn, name, email, avatar, stats, follows, inbox, cards, primary, onPrimary, onNavigate, onAction,
  slots = {}, focusSection = null, onSectionHandled, guestLists = false, onReport }) {
  const [open, setOpen] = useState({});
  const accountRef = useRef(null);
  const { openPalace } = use2029Shell();
  const toggle = id => setOpen(value => ({ ...value, [id]: !value[id] }));
  const reveal = id => {
    setOpen(value => ({ ...value, [id]: true }));
    // After the list has rendered and the frame has settled its own focus. An instant jump: a glide is cancelled when the list loads in.
    const toTop = () => document.querySelector(`.pa29 [data-workspace-section="${id}"]`)?.scrollIntoView?.({ block: "start", behavior: "auto" });
    setTimeout(toTop, 160); setTimeout(toTop, 800);   // again once the list's own data has loaded in and the panel is tall enough
  };
  const focusAccount = () => {
    accountRef.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    requestAnimationFrame(() => accountRef.current?.querySelector?.("input:not([type=hidden]),button")?.focus?.({ preventScroll: true }));
  };
  // The frame can ask for a section (for example, the main action "המחקר והשמורים").
  useEffect(() => { if (focusSection) { reveal(focusSection); onSectionHandled?.(); } }, [focusSection]); // eslint-disable-line react-hooks/exhaustive-deps
  const press = card => {
    const to = card.to || {};
    if (to.signIn) return focusAccount();
    if (to.section === "research" || to.section === "follow" || to.section === "companion") return reveal(to.section);
    if (to.section) return onAction?.(card);
    return onNavigate?.(card);
  };
  const act = action => {
    if (action.to?.signIn) return focusAccount();
    if (action.to?.section === "research") return reveal("research");
    return onPrimary?.(action);
  };
  const coins = [
    follows?.status === "ready" ? { k: "follows", v: follows.topics.length, l: "עוקב" } : null,
    inbox?.status === "ready" ? { k: "unread", v: inbox.unread, l: "חדשות" } : null,
    stats?.level != null ? { k: "level", v: stats.level, l: "שלב" } : null,
    stats?.credits != null ? { k: "credits", v: stats.credits, l: "קרדיטים" } : null,
  ].filter(Boolean);
  const guestCards = signedIn ? null : cards.filter(card => card.state === "live");
  const identity = <div className="pa29-id">
    <span className="pa29-avatar r29-medal" aria-hidden="true">{avatar}</span>
    <div className="pa29-id-text">
      <strong>{signedIn ? (name || "החשבון שלי") : "אורח"}</strong>
      <small dir="ltr">{signedIn ? (email || "") : "לא מחובר"}</small>
    </div>
    {signedIn ? <button data-action-id="personal.settings" type="button" className="r29-btn is-quiet pa29-settings" onClick={focusAccount}><NavigationIcon2029 name="settings" size={18} />הגדרות</button>
      : <span className="r29-badge pa29-badge" data-pa29-badge="out">אורח</span>}
  </div>;
  // The "account" section marker belongs to ONE element: the account entry itself (AccountConnection2029 in the frame, the contract's owner).
  // This wrapper only lays it out and is the focus/scroll target, under its own hook.
  const accountNode = <div className="pa29-account" data-pa29-account ref={accountRef}>{slots.account}</div>;
  // How the palace looks and what is still being built: beside the account for a guest, at the end for a member, after their own research.
  const house = <>
    {openPalace ? <RoyalRow2029 icon="settings" title="הארמון שלי" hint="תצוגה ונגישות" kind="site" data={{ "data-action-id": "personal.palace" }} onPress={openPalace} /> : null}
    <aside className="pa29-build r29-card" data-r29-kind="ember" data-pa29-build aria-label="האזור האישי בבנייה">
      <span className="r29-badge pa29-build-badge" aria-hidden="true">בבנייה</span>
      <p><strong>האזור האישי בבנייה.</strong> חלק מהכרטיסים עדיין נסגרים בכוונה, וכל כרטיס כזה אומר מה חסר.</p>
      {onReport ? <button data-action-id="personal.report" type="button" className="pa29-report" data-pa29-report onClick={onReport}>נתקלתם בתקלה? דווחו כאן ←</button> : null}
    </aside>
  </>;
  const listsNode = (
      <section className="pa29-group pa29-lists" aria-label="רזיאל">
        <Disclosure id="companion" open={!!open.companion} onToggle={toggle} icon="raziel" hue="hint" title="רזיאל באזור האישי" hint="הצעה לצעד הבא, לפי בקשה בלבד">{slots.raziel}</Disclosure>
      </section>
  );
  return <div className="pa29 r29" data-personal-area="2029" data-signed-in={signedIn ? "true" : "false"} data-pa29-look="sapphire">
    <Suspense fallback={<div style={{ minBlockSize: 168, marginBlockEnd: 14 }} aria-hidden="true" />}><PersonalLatestGematrias2029 /></Suspense>
    <section className="pa29-hall r29-hall is-feature" data-r29-kind="me" data-workspace-section="pulse" aria-label="החשבון שלי">
      {identity}
      {/* The research comes first (ZURIEL 072593a4): what was active, then what was saved and pinned last; the account's own form is at the end of the page. */}
      {signedIn ? <h2 className="pa29-treasure">אוצר המחקרים שלי</h2> : null}
      {primary ? <div className="pa29-actions"><button data-action-id="personal.primary" type="button" className="pa29-primary" data-pa29-primary={primary.id} onClick={() => act(primary)}>{primary.label}</button></div> : null}
      {signedIn ? slots.treasure : accountNode}
      {coins.length ? <div className="pa29-coins" data-pa29-count={coins.length} aria-label="תמונת מצב אישית">
        {coins.map(coin => <span key={coin.k} className="r29-coin pa29-coin" data-pa29-coin={coin.k}><b>{coin.v}</b><small>{coin.l}</small></span>)}
      </div> : null}
    </section>

    {signedIn ? null : house}

    {!signedIn && !guestLists ? <>
      {slots.guestNote ? <div className="pa29-note r29-card" data-r29-kind="research">{slots.guestNote}</div> : null}
      <section className="pa29-more r29-card" data-r29-kind="research" aria-label="מה יש באזור האישי אחרי כניסה">
        <details className="pa29-guest-list">
          <summary data-action-id="personal.guest"><span className="pa29-card-text"><strong>מה יש באזור האישי</strong><small>אחרי כניסה: פרופיל, דף, שמורים, הודעות ועוד</small></span><span className="pa29-chev" aria-hidden="true" /></summary>
          <ul className="pa29-guest-ul">{guestCards.map(card => <li key={card.id}><b>{card.title}</b><small>{card.hint}</small></li>)}</ul>
        </details>
      </section>
    </> : <>
      {PERSONAL_GROUPS.map(group => {
        const rows = cards.filter(card => card.group === group.id);
        if (!rows.length) return null;
        const headId = `pa29-group-${group.id}`;
        return <section key={group.id} className="pa29-group" aria-labelledby={headId} data-pa29-group={group.id}>
          <h3 id={headId} className="pa29-h"><span className="r29-rule" aria-hidden="true">◆</span>{group.title}</h3>
          <div className="pa29-cards">{rows.map(card => card.to?.section === "research" || card.to?.section === "follow"
            ? <Disclosure key={card.id} id={card.to.section} cardId={card.id} open={!!open[card.to.section]} onToggle={toggle} icon={card.icon} title={card.title} hint={card.hint}>{slots[card.to.section]}</Disclosure>
            : <Card key={card.id} card={card} onPress={press} />)}</div>
        </section>;
      })}
      {listsNode}
      {signedIn ? <section className="pa29-group" data-pa29-group="settings" aria-label="ניהול החשבון"><h3 className="pa29-h"><span className="r29-rule" aria-hidden="true">◆</span>ניהול החשבון</h3>{accountNode}{house}</section> : null}
    </>}
  </div>;
}
