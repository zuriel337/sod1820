import React, { useId, useState } from "react";
import "./joinUpdates337.css";
import { NewsletterSignup2029 } from "../StayUpdatedCTA.jsx";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { trackWhatsappJoin } from "../../lib/tracking.js";
import { siteLinkById } from "../../../supabase/functions/_shared/siteLinkRegistry.js";

// ZURIEL 29.12.2026: one button for updates, not a pair. The person asks to join, and only then chooses where: WhatsApp, or the one existing mail form with
// its consent. The same button stands in the footer of every page and in the notice on the Home.
export default function JoinUpdates2029({ tone = "is-quiet", surface }) {
  const [open, setOpen] = useState(false);
  const id = useId(), whatsapp = siteLinkById("whatsapp");
  return <div className="join337">
    <button type="button" className={`r29-btn ${tone}`} data-action-id="updates.join" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>הרשמה לעדכונים</button>
    <div id={id} className="join337-ways" hidden={!open}>
      {open ? <><p>איפה נוח לכם לקבל?</p>
        <NewsletterSignup2029 variant="compact" submitLabel="במייל" mark={<NavigationIcon2029 name="mail" size={20} />}>
          {whatsapp ? <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" onClick={() => trackWhatsappJoin(surface)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.900A8.500 8.500 0 1 1 8.300 19Z" /><path d="M9 8.500c0 3.700 2.800 6.500 6.500 6.500l.6-1.900-2-1-1 .9a5 5 0 0 1-2.100-2.100l.9-1-1-2Z" /></svg>
            בוואטסאפ<span className="join337-sr"> (נפתח בלשונית חדשה)</span></a> : null}
        </NewsletterSignup2029></> : null}
    </div>
  </div>;
}
