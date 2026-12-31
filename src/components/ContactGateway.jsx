import React, { useEffect, useMemo, useState } from "react";
import NavigationIcon2029 from "./experience2029/NavigationIcon2029.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { actionAccess2029 } from "../lib/actionAccess2029.js";
import { publicLaunchActionsLocked } from "../lib/publicLaunch2029.js";
import { copyLink } from "../lib/share.js";
import { contactSourceHref } from "./experience2029/contactSource2029.js";
import { sendContactMessage } from "../lib/supabaseApi2029.js";
import { getMyCommunityHintStatuses } from "../lib/community.js";
import IssueReport from "./IssueReport.jsx";
import ReportHint from "./ReportHint.jsx";

const MAX_INTAKE = 800;

const normalize = (value) => String(value ?? "").trim().slice(0, MAX_INTAKE);
const CONTEXT_KEY_RE = /[^a-zA-Z0-9_.:-]/g;
const boundContextKey = (value) => {
  const text = String(value ?? "").replace(CONTEXT_KEY_RE, "").slice(0, 64);
  return text || null;
};

export function buildContactGatewayContext({ surface = null, capability = null, concept = null, learnStage = null, actionTried = null, sourceHref = null } = {}) {
  const source = contactSourceHref(sourceHref);
  return {
    surface: boundContextKey(surface),
    capability: boundContextKey(capability),
    concept: boundContextKey(concept),
    learn_stage: boundContextKey(learnStage),
    action_tried: boundContextKey(actionTried),
    ...(source ? { source_href: source } : {}),
  };
}

const HINT_RE = /(רמז|מצאתי|מספר|שלט|צילום|תמונה|פסוק|גימטר|source|hint|number)/i;
const ISSUE_RE = /(לא עובד|תקלה|שגיא|בעיה|נשבר|לא נפתח|לא מגיב|איטי|נתקע|באג|bug|error|broken|לא\s+(?:היה\s+לי\s+)?ברור|מבלבל|לא הבנתי)/i;
const IDEA_RE = /(חסר|רעיון|הצעה|הלוואי|צריך שיהיה|feature|idea|suggest|improve|שיפור)/i;

export function classifyContactIntent(raw) {
  const text = normalize(raw);
  if (!text) return null;
  if (ISSUE_RE.test(text)) return "issue";
  if (IDEA_RE.test(text)) return "idea";
  if (HINT_RE.test(text)) return "hint";
  return "contact";
}

export const CONTACT_GATEWAY_CHOICES = Object.freeze([
  { id: "issue", icon: "!", label: "משהו לא עובד", hint: "תקלה, שגיאה או משהו שלא ברור" },
  { id: "hint", icon: "✦", label: "מצאתי רמז", hint: "מספר, תמונה, מקור או חיבור שמצאתם" },
  { id: "idea", icon: "+", label: "חסר לי משהו / יש לי רעיון", hint: "בקשה, שיפור או יכולת שהייתם רוצים" },
  { id: "contact", icon: "✉", label: "רוצה לכתוב לנו", hint: "פנייה כללית לצוות" },
]);

const HINT_STATUS_COPY = Object.freeze({
  pending: { label: "התקבל", detail: "ממתין לבדיקה" },
  approved: { label: "אושר", detail: "עבר בדיקה" },
  published: { label: "פורסם", detail: "נכנס למערכת הציבורית" },
  rejected: { label: "לא אושר", detail: "נבדק ולא פורסם" },
});

function MyCommunityHintStatusLoop({ user }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);

  useEffect(() => {
    let alive = true;
    if (!open || !user) return undefined;
    setItems(null);
    getMyCommunityHintStatuses(20).then((rows) => { if (alive) setItems(rows); }).catch(() => { if (alive) setItems([]); });
    return () => { alive = false; };
  }, [open, user]);

  if (!user) return null;
  return <section className="sod29-contact-status-loop">
    <button type="button" className="sod29-contact-status-trigger" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
      <span>הדיווחים שלי</span><strong>{open ? "סגור" : "הצג סטטוס"}</strong>
    </button>
    {open ? <div className="sod29-contact-status-list" role="status">
      {items === null ? <div className="sod29-contact-status-empty">טוען…</div> : null}
      {items?.map((item) => {
        const meta = HINT_STATUS_COPY[item.status] || { label: item.status || "התקבל", detail: "סטטוס הדיווח" };
        return <article key={item.id} className="sod29-contact-status-row" data-status={item.status || "unknown"}>
          <div><strong>{item.number ? `רמז · ${item.number}` : "רמז ששלחתם"}</strong><small>{String(item.description || "").slice(0, 100) || "ללא תיאור"}</small></div>
          <div className="sod29-contact-status-state"><b>{meta.label}</b><small>{meta.detail}</small></div>
        </article>;
      })}
      {items?.length === 0 ? <div className="sod29-contact-status-empty">עדיין אין דיווחי רמז שמורים לחשבון הזה.</div> : null}
    </div> : null}
  </section>;
}


// The notice stands above the send button; both come into view together, so the second try is never below the edge.
const showSecondTry = notice => notice?.nextElementSibling?.scrollIntoView?.({ block: "center" });

function ContactForm({ kind, initialText, pathname, contactContext, user, onDone }) {
  const idea = kind === "idea";
  const [name, setName] = useState(() => user?.user_metadata?.display_name || user?.user_metadata?.full_name || "");
  const [email, setEmail] = useState(() => user?.email || "");
  const [message, setMessage] = useState(() => normalize(initialText));
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    /* Explicit contact insertion approved independently of account/newsletter. */
    const body = normalize(message);
    if (!body) { setFailed(false); setError("כתבו לנו כמה מילים כדי שנדע במה לעזור."); return; }
    if (!idea && email.trim().length < 3) { setFailed(false); setError("כדי שנוכל לחזור אליכם, הוסיפו אימייל."); return; }
    setBusy(true);
    setError("");
    try {
      const safePath = String(pathname || "").split(/[?#]/)[0].slice(0, 200);
      const contextLine = [
        contactContext?.surface ? `surface=${contactContext.surface}` : null,
        contactContext?.capability ? `capability=${contactContext.capability}` : null,
        contactContext?.concept ? `concept=${contactContext.concept}` : null,
        contactContext?.learn_stage ? `learn_stage=${contactContext.learn_stage}` : null,
        contactContext?.action_tried ? `action_tried=${contactContext.action_tried}` : null,
        safePath ? `path=${safePath}` : null,
        contactContext?.source_href ? `source=${contactContext.source_href}` : null,
      ].filter(Boolean).join(" · ");
      await sendContactMessage({
        name: name.trim() || "גולש",
        email: email.trim() || "no-reply@sod1820.co.il",
        subject: idea ? "💡 רעיון / משהו חסר ב-SOD1820" : "✉️ פנייה מ-SOD1820",
        message: contextLine ? `${body}\n\n[${contextLine}]` : body,
      });
      setSent(true);
    } catch {
      /* The outcome may be unknown (a lost reply), so it is stated as unconfirmed and never resent on its own. */
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return <section className="sod29-frame-state state-empty" role="status">
      <span className="sod29-frame-state-icon" aria-hidden="true">✓</span>
      <div><strong>קיבלנו, תודה</strong><div>{idea ? "הרעיון נכנס לבדיקה." : "הפנייה הגיעה לצוות."}</div></div>
      {onDone ? <button className="sod29-action" type="button" onClick={onDone}>סגור</button> : null}
    </section>;
  }

  return <form className="sod29-contact-form" onSubmit={submit}>
    <div className="sod29-panel-lead">
      <div className="sod29-kicker">{idea ? "רעיון / משהו חסר" : "כתבו לנו"}</div>
      <h3>{idea ? "מה הייתם רוצים שיהיה כאן?" : "מה תרצו לספר לנו?"}</h3>
      <p>{idea ? "ספרו במילים שלכם. המיקום באתר מצורף אוטומטית כדי שנבין את ההקשר." : "אפשר לכתוב כאן פנייה כללית לצוות."}</p>
    </div>

    <label className="sod29-contact-field">
      <span>הודעה</span>
      <textarea data-autofocus rows={5} maxLength={MAX_INTAKE} value={message} onChange={(e) => { setMessage(e.target.value); setCopied(false); }} />
      <small>{message.length}/{MAX_INTAKE}</small>
    </label>
    <div className="sod29-contact-row">
      <label className="sod29-contact-field"><span>שם (לא חובה)</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="sod29-contact-field"><span>{idea ? "אימייל (לא חובה)" : "אימייל"}</span><input dir="ltr" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    </div>
    {contactContext?.source_href ? <p className="sod29-contact-privacy" style={{ overflowWrap: "anywhere" }}>מקור הפנייה: <bdi dir="ltr">{contactContext.source_href}</bdi></p> : null}
    {PUBLIC_READING_RELEASE ? <div role="status"><p>אפשר להעתיק את הטיוטה ולשמור אותה אצלכם.</p><button type="button" className="sod29-action" onClick={async () => setCopied(await copyLink(message + (contactContext?.source_href ? `\n\n${contactContext.source_href}` : "")))}>{copied ? "הטיוטה הועתקה" : "העתקת הטיוטה"}</button></div> : null}
    {error ? <div className="sod29-contact-error" role="alert">{error}</div> : null}
    {failed ? <section ref={showSecondTry} className="sod29-frame-state state-error r29" data-contact-failed>
      <span className="sod29-frame-state-icon" aria-hidden="true">!</span>
      <div role="alert"><strong>{busy ? "שולחים שוב…" : idea ? "לא הצלחנו לשלוח את הרעיון" : "לא הצלחנו לשלוח את הפנייה"}</strong><div>לא התקבל אישור שההודעה הגיעה. מה שכתבתם נשאר בטופס. בדקו את החיבור לאינטרנט ונסו שוב.</div></div>
    </section> : null}
    <button className="sod29-action primary" type="submit" disabled={busy}>{busy ? "שולח…" : failed ? "ניסיון נוסף" : "שליחה"}</button>
  </form>;
}

export default function ContactGateway({
  pathname,
  sourceHref = null,
  surface = null,
  capability = null,
  concept = null,
  learnStage = null,
  actionTried = null,
  initialText = "",
  locale = null,
  onDone,
  onOpenPrivateHints = null,
}) {
  const auth = useAuth() || {}, { user } = auth;
  const actionsLocked = !actionAccess2029("hint.send", auth).allowed;
  const [text, setText] = useState(() => normalize(initialText));
  const [mode, setMode] = useState(null);
  const [hintMounted, setHintMounted] = useState(false);

  const contactContext = useMemo(() => buildContactGatewayContext({
    surface,
    capability,
    concept,
    learnStage,
    actionTried,
    sourceHref,
  }), [surface, capability, concept, learnStage, actionTried, sourceHref]);
  const suggested = useMemo(() => classifyContactIntent(text), [text]);

  const choose = (id) => {
    setMode(id);
    if (id !== "hint") setHintMounted(false);
  };

  if (mode === "issue") {
    return <div className="sod29-contact-gateway-detail">
      <button className="sod29-contact-back" type="button" onClick={() => setMode(null)}><NavigationIcon2029 name="back" size={18} /> חזרה</button>
      <IssueReport
        pathname={pathname}
        sourceHref={contactContext.source_href || null}
        surface={surface}
        capability={capability}
        concept={contactContext.concept}
        learnStage={contactContext.learn_stage}
        actionTried={contactContext.action_tried}
        locale={locale}
        initialText={text}
        onDone={onDone}
      />
    </div>;
  }

  if (mode === "hint" && actionsLocked) return <div role="status"><p>שליחת רמזים ושמירה באזור הפרטי אינן זמינות בגרסה זו.</p><button type="button" className="sod29-contact-back" onClick={() => setMode(null)}><NavigationIcon2029 name="back" size={18} /> חזרה</button></div>;

  if (mode === "hint") {
    return <div className="sod29-contact-gateway-detail">
      <button className="sod29-contact-back" type="button" onClick={() => { setMode(null); setHintMounted(false); }}><NavigationIcon2029 name="back" size={18} /> חזרה</button>
      <div className="sod29-panel-lead">
        <div className="sod29-kicker">מצאתי רמז</div>
        <h3>איפה הרמז צריך להישמר?</h3>
        <p>רמז פרטי נשמר רק במסע החיים שלך. הגשה לצוות מיועדת לבדיקה ואפשרות לפרסום.</p>
      </div>
      {!hintMounted ? <div className="sod29-contact-choice-grid" aria-label="בחירת מסלול לרמז">
        {onOpenPrivateHints ? <button type="button" onClick={onOpenPrivateHints}>
          <span className="sod29-contact-choice-icon" aria-hidden="true">◇</span>
          <span><strong>{user ? "שמור במסע הפרטי שלי" : "התחבר ושמור במסע הפרטי"}</strong><small>אותו ענף רמזים פרטי באזור האישי ובמסע החיים</small></span>
        </button> : null}
        <button type="button" onClick={() => setHintMounted(true)}>
          <span className="sod29-contact-choice-icon" aria-hidden="true">↗</span>
          <span><strong>שלח לבדיקה ולפרסום</strong><small>מסלול תרומה ציבורי נפרד, בכפוף לבדיקה</small></span>
        </button>
      </div> : <ReportHint label="פתחו דיווח רמז" initialDescription={text} autoOpen />}
    </div>;
  }

  if (mode === "idea" || mode === "contact") {
    return <div className="sod29-contact-gateway-detail">
      <button className="sod29-contact-back" type="button" onClick={() => setMode(null)}><NavigationIcon2029 name="back" size={18} /> חזרה</button>
      <ContactForm kind={mode} initialText={text} pathname={pathname} contactContext={contactContext} user={user} onDone={onDone} />
    </div>;
  }

  return <section className="sod29-contact-gateway" data-contact-gateway="true" data-contact-learn-context={contactContext.concept ? "true" : "false"}>
    <div className="sod29-panel-lead">
      <div className="sod29-kicker">דווחו על בעיה · דברו איתנו</div>
      <h3>מה קרה כאן?</h3>
      <p>תקלה, משהו לא ברור, רעיון או רמז — כתבו במילים שלכם, והמערכת תציע את המסלול המתאים.</p>
    </div>


    <label className="sod29-contact-field">
      <span>ספרו לנו מה קרה או מה חסר לכם…</span>
      <textarea data-autofocus rows={4} maxLength={MAX_INTAKE} value={text} onChange={(e) => setText(e.target.value)} />
      <small>{text.length}/{MAX_INTAKE}</small>
    </label>

    {text.trim() ? <button className="sod29-contact-suggest" type="button" onClick={() => choose(suggested || "contact")}>
      <span>ניתוב מוצע</span>
      <strong>{CONTACT_GATEWAY_CHOICES.find((item) => item.id === suggested)?.label || "רוצה לכתוב לנו"}</strong>
      <span aria-hidden="true">←</span>
    </button> : null}

    <div className="sod29-contact-choice-grid" aria-label="אפשרויות דיווח ופנייה">
      {CONTACT_GATEWAY_CHOICES.filter(choice => !actionsLocked || choice.id !== "hint").map((choice) => <button key={choice.id} type="button" onClick={() => choose(choice.id)}>
        <span className="sod29-contact-choice-icon" aria-hidden="true">{choice.icon}</span>
        <span><strong>{choice.label}</strong><small>{choice.hint}</small></span>
      </button>)}
    </div>

    {!actionsLocked ? <MyCommunityHintStatusLoop user={user} /> : null}

    {contactContext.source_href ? <p className="sod29-contact-privacy" style={{ overflowWrap: "anywhere" }}>מקור הפנייה: <bdi dir="ltr">{contactContext.source_href}</bdi></p> : null}
    <p className="sod29-contact-privacy">המיקום הנוכחי באתר יכול להצטרף לפנייה כדי שלא תצטרכו להסביר מאיפה הגעתם. הודעה, רמז, תקלה ומחקר נשארים סוגים נפרדים במערכת.</p>
  </section>;
}
