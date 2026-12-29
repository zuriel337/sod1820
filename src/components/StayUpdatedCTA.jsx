import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/AuthContext.jsx";
import { SUPABASE_URL } from "../lib/supabase.js";
import { submitNewsletterSignup, probeSiteUpdatesSignup } from "../lib/newsletterSignup.js";

// Native presentation of the same newsletter owner. Consent is separate from
// login and following. Tests substitute the transport; never send a test email.
export function NewsletterSignup2029({ submitLabel = "הרשמה לעדכוני האתר", onSubscribed = null, variant = "card", mark = null, children = null } = {}) {
  const compact = variant === "compact";
  const { user } = useAuth();
  const [availability, setAvailability] = useState("idle");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState("idle");
  const pending = useRef(null);
  useEffect(() => {
    pending.current?.abort(); pending.current = null;
    setEmail(""); setConsent(false); setState("idle"); setAvailability("idle");
    return () => { pending.current?.abort(); pending.current = null; };
  }, [user?.id]);
  async function prepareForm() {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller; setAvailability("checking"); setState("idle");
    try {
      await probeSiteUpdatesSignup({ endpoint: `${SUPABASE_URL}/functions/v1/newsletter-signup`, signal: controller.signal });
      if (!controller.signal.aborted) setAvailability("ready");
    } catch {
      if (!controller.signal.aborted) { setAvailability("unavailable"); setState("unavailable"); }
    } finally { if (pending.current === controller) pending.current = null; }
  }
  async function submit(event) {
    event.preventDefault();
    if (availability !== "ready") return;
    if (pending.current || !consent) return;
    const controller = new AbortController();
    pending.current = controller; setState("loading");
    try {
      const result = await submitNewsletterSignup({ email, consent, purpose: "site-updates" }, {
        endpoint: `${SUPABASE_URL}/functions/v1/newsletter-signup`, signal: controller.signal,
      });
      if (!controller.signal.aborted) { setState(result.status); setEmail(""); setConsent(false); onSubscribed?.(result); }
    } catch (error) {
      if (!controller.signal.aborted) {
        const unavailable = error?.message === "newsletter-purpose-unavailable";
        if (unavailable) setAvailability("unavailable");
        setState(error?.message === "newsletter-verification-required" ? "verification-required" : unavailable ? "unavailable" : "error");
      }
    }
    finally { if (pending.current === controller) pending.current = null; }
  }
  const label = submitLabel;
  const saved = state === "new" || state === "exists";
  const askWords = <>{mark}{availability === "checking" ? "בודקים זמינות…" : availability === "unavailable" ? "בדיקת זמינות מחדש" : label}</>;
  // In the footer the button is a plain small link, the twin of the WhatsApp entry beside it; the card keeps its own.
  const askButton = compact ? <button type="button" onClick={prepareForm} disabled={availability === "checking"} aria-busy={availability === "checking"}>{askWords}</button>
    : <button type="button" className="sod29-action" onClick={prepareForm} disabled={availability === "checking"} aria-busy={availability === "checking"}>{askWords}</button>;
  // Contract: a control and the text/link next to it always sit in one `sod29-action-row` (gap owned by the primitive),
  // never as bare siblings that rely on whitespace.
  const privacyLink = <a href="/privacy">פרטיות</a>;
  const form = <form onSubmit={submit} className={compact ? "sod29-actions sod29-updates-form" : "sod29-actions"} aria-busy={state === "loading"}>
    <label>כתובת דוא״ל <input type="email" autoComplete="email" dir="ltr" required maxLength={120} value={email} onChange={e => setEmail(e.target.value)} disabled={state === "loading"} /></label>
    <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} disabled={state === "loading"} style={{ width: "auto", minHeight: "auto", accentColor: "var(--s29-accent)" }} /> אני רוצה לקבל במייל את עדכוני האתר.</label>
    <button type="submit" className={compact ? "r29-btn is-primary" : "sod29-action"} disabled={!consent || state === "loading"}>{state === "loading" ? "רושמים…" : label}</button>
  </form>;
  const notices = <>
    {state === "verification-required" ? <p role="alert">נדרש אימות בעלות על הכתובת לפני שינוי העדפות הרשמה קיימות.</p> : null}
    {state === "unavailable" ? <p role="alert">ההרשמה לעדכוני האתר עדיין אינה זמינה. הכתובת לא נשלחה להרשמה כללית.</p> : null}
    {state === "error" ? <p role="alert">ההרשמה לא הושלמה. אפשר לבדוק את הכתובת ולנסות שוב.</p> : null}
  </>;
  if (compact) {
    // Footer strip: one small line on every width. No heading, no card.
    return <section className="r29 sod29-site-updates sod29-site-updates--compact" aria-label="עדכוני האתר">
      {availability === "ready" && !saved ? form : null}
      <div className="sod29-action-row">
        {children}
        {saved ? <span role="status">ההרשמה לעדכוני האתר נשמרה.</span> : availability === "ready" ? null : askButton}
        {privacyLink}
      </div>
      {notices}
    </section>;
  }
  return <section className="sod29-section sod29-site-updates" aria-label="עדכוני האתר">
    <h2>עדכוני האתר</h2>
    <p>פרסומים חדשים וחלקים שנפתחים, במייל.</p>
    {availability !== "ready" ? <div className="sod29-action-row">{askButton}{privacyLink}</div> : saved ? <p role="status">ההרשמה לעדכוני האתר נשמרה.</p> : form}
    {notices}
    {availability === "ready" || saved ? <div className="sod29-action-row">{privacyLink}</div> : null}
  </section>;
}

// "הישאר מעודכן" (2.12.2026, ZURIEL: "הצג רק יכולות שעובדות בפועל"): the old default export was removed. It had no importer, inserted an address straight into
// subscribers without the consent checkbox and the verified newsletter-signup function, said "אימות חד-פעמי" which it did not do, and offered browser push although no sender
// exists for it. Every live surface uses NewsletterSignup2029 above (explicit consent, purpose site-updates, server verification).
