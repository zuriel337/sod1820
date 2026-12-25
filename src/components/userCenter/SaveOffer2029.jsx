import React, { Suspense, useEffect, useState } from "react";
import { OFFER_DWELL_MS, offeredFinding, pageIsBusy, softOfferAllowed, softOfferShown } from "../../lib/research/softOffer2029.js";

const SoftOffer2029 = React.lazy(() => import("../experience2029/SoftOffer2029.jsx"));

// The offers of ONE save control: "save this finding?" while a calculated finding is chosen and not saved, and the offer of an account after a guest's second item.
// The card itself is loaded only when it is about to be shown.
export default function SaveOffer2029({ save, entity }) {
  const [due, setDue] = useState(null);
  const finding = offeredFinding(entity), id = finding ? entity.id : null;
  const open = Boolean(id) && !save.saved && !save.guestKept && !save.busy && save.phase === "idle";
  useEffect(() => {
    setDue(null);
    if (!open || !softOfferAllowed("save")) return undefined;
    // Only where one finding is the choice of the page: a list of findings asks nothing. The visit's one offer is claimed here, so two controls of the same finding never ask twice.
    const timer = setInterval(() => {
      if (pageIsBusy() || new Set(Array.from(document.querySelectorAll("[data-save-finding]"), el => el.dataset.saveFinding)).size !== 1) return;
      clearInterval(timer);
      if (softOfferAllowed("save")) { softOfferShown("save"); setDue(id); }
    }, OFFER_DWELL_MS);
    return () => clearInterval(timer);
  }, [open, id]);
  const account = save.accountOffer > 0, ask = open && due === id && id !== null;
  if (!account && !ask) return null;
  return <Suspense fallback={null}>
    <SoftOffer2029 key={account ? "account" : "save"} kind={account ? "account" : "save"} entity={entity} keptCount={save.accountOffer}
      onSave={save.save} onClose={account ? save.closeOffer : () => setDue(null)} />
  </Suspense>;
}
