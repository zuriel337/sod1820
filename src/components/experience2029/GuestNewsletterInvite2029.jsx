import React from "react";
import { NewsletterSignup2029 } from "../StayUpdatedCTA.jsx";
import { confirmGuestNewsletterInvite2029 } from "./useGuestNewsletterInvite2029.js";
import { BRAND_LOCKUP_NAV_2029 } from "../../lib/brandAssets2029.js";
import "./guestNewsletterInvite2029.css";

// Compact site-updates invitation (ZURIEL 29.11.2026): the crown, a short title (the sheet header), one sentence, the email field and
// the join button of the existing 2029 form. No feature list, no long explanation, no scrolling on a phone.
// Loading this sheet never subscribes, creates an account, or starts push/AI; it never opens by itself on a Post.
export default function GuestNewsletterInvite2029({ onClose }) {
  return <section className="sod29-newsletter-invite" dir="rtl" data-newsletter-invite="site-updates">
    <img className="sod29-newsletter-invite-logo" src={BRAND_LOCKUP_NAV_2029.src} alt={BRAND_LOCKUP_NAV_2029.alt} width={BRAND_LOCKUP_NAV_2029.width} height={BRAND_LOCKUP_NAV_2029.height} />
    <p className="sod29-newsletter-invite-line">גילויים, מחקרים וכלים חדשים, ישירות למייל. בלי הצפה.</p>
    <NewsletterSignup2029 submitLabel="הצטרפות" onSubscribed={confirmGuestNewsletterInvite2029} />
    <button type="button" className="sod29-newsletter-invite-later" onClick={onClose}>אולי אחר כך</button>
  </section>;
}
