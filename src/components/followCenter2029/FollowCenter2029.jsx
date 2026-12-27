import React from "react";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import IconTile2029 from "../experience2029/IconTile2029.jsx";
import { use2029Palette, treatmentVars } from "../../lib/palette2029.js";
import "../experience2029/royal2029.css";
import "./followCenter2029.css";
import WaitingLine from "../WaitingLine.jsx";

// Presentational 2029 personal update center. Everything arrives through the view model and callbacks:
// there is no store, sender, preference writer or second follow implementation in this file.
const STATE_TEXT = { done: "הושלם", idle: "עוד לא", needed: "נדרש", unavailable: "לא פעיל", loading: "בטעינה", unknown: "לא ידוע" };
const withReturn = (href, returnHref) => {
  if (!href) return null;
  if (!returnHref) return href;
  const [path, hash = ""] = href.split("#");
  return `${path}${path.includes("?") ? "&" : "?"}${new URLSearchParams({ returnTo: returnHref })}${hash ? `#${hash}` : ""}`;
};

function ReadNotice({ state, what, onRetry }) {
  if (state === "loading") return <p className="fc-note" role="status">טוען את {what}…</p>;
  return <div className="fc-note fc-note-alert" role="alert"><span>לא ניתן לקרוא את {what} כרגע. זה לא אומר שאין כלום.</span>{onRetry ? <button type="button" className="r29-btn is-quiet" onClick={onRetry}>ניסיון נוסף</button> : null}</div>;
}

export default function FollowCenter2029({ model, channelPanel = null, returnHref = null, readChange = "idle", loadedPage = false, onMarkAllRead, onOpenUpdate, onUnfollow, onRetry, onSignIn, onVerifyIdentity, onChannelStart, onChannelConfirm, onChannelCancel, onChannelRevoke }) {
  const { principal, updates, following, channels, lifecycle, inputs } = model;
  const palette = use2029Palette();
  const tv = (purpose, state = "active") => treatmentVars(palette, { purpose, state });
  const guest = principal === "guest";
  return <section className="fc" aria-labelledby="fc-title" data-principal={principal}>
    <header className="fc-head">
      <div className="fc-title-row">
        <IconTile2029 name="now" purpose="identity" size={28} tile={56} className="fc-tile" />
        <div>
          <p className="fc-eyebrow">האזור האישי</p>
          <h1 id="fc-title">העדכונים שלי</h1>
          <p className="fc-lede">מה חדש, אחרי מי ומה אתם עוקבים, ואיך תרצו לקבל עדכונים. עוקבים בבחירה שלכם בלבד.</p>
        </div>
      </div>
      <ol className="fc-life" aria-label="ארבעת שלבי המעקב, כל אחד נפרד">
        {lifecycle.map((step) => <li key={step.key} data-state={step.state} style={tv(step.state === "done" ? "action" : step.state === "needed" ? "discovery" : "ordinary", step.state === "done" || step.state === "needed" ? "active" : "unavailable")}>
          <b>{step.label}</b><span className="fc-life-state">{STATE_TEXT[step.state]}</span><small>{step.note}</small>
        </li>)}
      </ol>
    </header>

    {principal === "loading" ? <WaitingLine className="fc-note">בודק את החשבון…</WaitingLine> : null}
    {guest ? <div className="fc-guest" role="note">
      <div><strong>אתם עוקבים כאורחים</strong>
        <p>המעקב נשמר בזהות האורח במכשיר הזה. הצעד הבא הוא אימות זהות בלבד. ערוץ עדכון נבחר בנפרד, אחרי שמתחברים.</p></div>
      <div className="fc-actions">
        <button type="button" className="r29-btn is-primary" onClick={onVerifyIdentity}>אימות זהות</button>
        <button type="button" className="r29-btn is-quiet" onClick={onSignIn}>התחברות</button>
      </div>
    </div> : null}

    <div className="fc-grid">
      <section className="fc-card fc-updates" style={tv("discovery")} aria-labelledby="fc-updates-title">
        <div className="fc-card-head">
          <h2 id="fc-updates-title">מה חדש</h2>
          {updates.state === "ready" && updates.unread ? <button type="button" className="fc-link" disabled={readChange === "pending"} aria-busy={readChange === "pending"} onClick={onMarkAllRead}>{readChange === "pending" ? "מסמן כנקרא…" : `סמן הכול כנקרא (${updates.unread}${loadedPage ? " מוצגים" : ""})`}</button> : null}
        </div>
        {readChange === "failed" ? <div className="fc-note fc-note-alert" role="alert"><span>לא התקבל אישור סימון כנקרא. העדכונים שלא אושרו נשארים ללא שינוי.</span><button type="button" className="r29-btn is-quiet" onClick={() => onRetry?.("updates")}>ניסיון נוסף</button></div> : null}
        {updates.state !== "ready" ? <ReadNotice state={updates.state} what="העדכונים" onRetry={() => onRetry?.("updates")} /> : null}
        {updates.state === "ready" && !updates.items.length ? <p className="fc-empty">אין עדכונים עדיין. כשמשהו חדש יופיע אצל מי שאתם עוקבים, הוא יגיע לכאן.</p> : null}
        {updates.state === "ready" && updates.items.length ? <ul className="fc-list">
          {updates.items.map((item) => {
            const href = withReturn(item.href, returnHref);
            return <li key={item.id} className="fc-update" data-unread={item.unread} style={tv(item.unread ? "action" : "ordinary")}>
              <div className="fc-update-top">
                {item.unread ? <span className="fc-dot" role="img" aria-label="לא נקרא" /> : null}
                <h3>{item.title}</h3>
              </div>
              {item.body ? <p className="fc-body">{item.body}</p> : null}
              <p className="fc-meta"><time>{item.time}</time>
                {item.why ? <span className="fc-why">כי אתם עוקבים אחרי <b className="fc-why-name"><span className="fc-icon-sm" aria-hidden="true"><NavigationIcon2029 name={item.why.icon} size={16} /></span> {item.why.label}</b>{item.why.kind ? ` · ${item.why.kind}` : ""}</span> : null}</p>
              {href ? <a className="fc-open" href={href} onClick={event => onOpenUpdate?.(item, event, href)}>לצפייה בתוכן <span aria-hidden="true">←</span></a> : null}
            </li>;
          })}
        </ul> : null}
      </section>

      <div className="fc-side">
        <section className="fc-card" style={tv("action")} aria-labelledby="fc-follow-title">
          <h2 id="fc-follow-title">במעקב שלי</h2>
          <ul className="fc-inputs" aria-label="שלושה סוגי קלט נפרדים">
            {inputs.map((input) => <li key={input.key} data-active={input.active} style={tv(input.active ? "action" : "secondary", input.active ? "active" : "unavailable")}><b>{input.label}</b><span>{input.note}</span></li>)}
          </ul>
          {following.state !== "ready" ? <ReadNotice state={following.state} what="רשימת המעקב" onRetry={() => onRetry?.("following")} /> : null}
          {following.state === "ready" && !following.groups.length ? <p className="fc-empty">עוד לא בחרתם לעקוב אחרי כותב, מספר או נושא. כפתור «עקוב» בדף כותב או בנושא יוסיף אותו לכאן.</p> : null}
          {following.state === "ready" ? following.groups.map((group) => <div key={group.key} className="fc-group">
            <h3>{group.heading}</h3>
            <ul className="fc-list">
              {group.items.map((entry) => {
                const href = withReturn(entry.href, returnHref);
                return <li key={entry.topic} className="fc-follow-row" data-change={entry.change} style={tv("action", entry.change === "pending" ? "loading" : "active")}>
                  <IconTile2029 name={entry.icon} purpose="action" state={entry.change === "pending" ? "loading" : "active"} />
                  {href ? <a className="fc-name" href={href}>{entry.label}</a> : <span className="fc-name">{entry.label}</span>}
                  <button type="button" className="r29-btn is-quiet" aria-label={`${entry.topics?.length > 1 ? "ביטול כל המעקבים" : "ביטול מעקב"}: ${entry.label}`} aria-busy={entry.change === "pending"} disabled={entry.change === "pending"} onClick={() => onUnfollow?.(entry.topic)}>
                    {entry.change === "pending" ? "מבטל…" : <>עוקב <NavigationIcon2029 name="check" size={16} /></>}</button>
                  {entry.note ? <p className="fc-row-note">{entry.note}</p> : null}
                  {entry.change === "failed" ? <p className="fc-row-error" role="alert">לא התקבל אישור ביטול. המעקב עדיין פעיל. רעננו ונסו שוב.</p> : null}
                  {!href && group.key === "כתב" ? <p className="fc-row-note">אין דף ציבורי יחיד ומאומת לכותב הזה, לכן אין קישור.</p> : null}
                </li>;
              })}
            </ul>
          </div>) : null}
        </section>

        <section className="fc-card" style={tv("ordinary")} aria-labelledby="fc-channel-title" data-channel-panel={channelPanel ? channelPanel.serverState : "none"}>
          <h2 id="fc-channel-title">איך לעדכן אותי</h2>
          {channelPanel ? <>
            <p className="fc-note-plain">{channelPanel.note}</p>
            <ul className="fc-list fc-channels" aria-label="ערוצי העדכון">
              {channelPanel.rows.map((row) => <li key={row.key} className="fc-chan" data-channel={row.key} data-status={row.status} style={tv(row.status === "on" ? "action" : "ordinary", row.status === "on" || row.status === "off" ? "active" : "unavailable")}>
                <IconTile2029 name={row.icon} purpose={row.status === "on" ? "action" : "ordinary"} state={row.status === "unavailable" || row.status === "unknown" || row.status === "needs" ? "unavailable" : "active"} />
                <div className="fc-chan-text">
                  <strong>{row.label}<span className="fc-chip" data-on={row.status === "on"}>{row.status === "on" ? "פעיל" : row.status === "needs" ? "נדרש חיבור" : row.status === "confirm" ? "נדרש אישור" : row.status === "paused" ? "מושהה" : row.status === "unknown" ? "לא נבדק" : row.status === "unavailable" ? "לא זמין עדיין" : "כבוי"}</span></strong>
                  <small>{row.line}</small>
                  {row.evidence ? <small className="fc-chan-evidence">{row.evidence}</small> : null}
                  {row.consentText ? <p className="fc-chan-consent" role="note">{row.consentText}</p> : null}
                  {row.error ? <p className="fc-row-error" role="alert">{row.error}</p> : null}
                </div>
                {row.action.kind === "start" ? <button type="button" className="r29-btn is-primary fc-chan-act" disabled={row.action.disabled} onClick={() => onChannelStart?.(row.key)}>{row.action.label}</button> : null}
                {row.action.kind === "confirm" ? <div className="fc-chan-act fc-chan-confirm">
                  <button type="button" className="r29-btn is-primary" disabled={row.action.disabled} aria-busy={row.action.disabled || undefined} onClick={() => onChannelConfirm?.(row.key)}>{row.action.label}</button>
                  <button type="button" className="r29-btn is-quiet" disabled={row.action.disabled} onClick={() => onChannelCancel?.()}>{row.action.cancelLabel}</button>
                </div> : null}
                {row.action.kind === "revoke" ? <button type="button" className="r29-btn is-quiet fc-chan-act" disabled={row.action.disabled} aria-busy={row.action.disabled || undefined} aria-label={`ביטול הסכמה: ${row.label}`} onClick={() => onChannelRevoke?.(row.key)}>{row.action.label}</button> : null}
              </li>)}
            </ul>
          </> : <p className="fc-note-plain">מצב הערוצים לא נקרא כרגע.</p>}
        </section>
      </div>
    </div>
  </section>;
}
