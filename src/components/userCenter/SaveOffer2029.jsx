import React, { Suspense, useEffect, useRef, useState } from "react";
import { OFFER_DWELL_MS, offeredFinding, pageIsBusy, softOfferAllowed } from "../../lib/research/softOffer2029.js";

const SoftOffer2029 = React.lazy(() => import("../experience2029/SoftOffer2029.jsx"));
const ParticipateOffer2029 = React.lazy(() => import("../experience2029/ParticipateOffer2029.jsx"));

// The offers of ONE save control: "save this finding?" while a calculated finding is chosen and not saved, the offer of an account after a guest's second item,
// and (337) "take part" after a member saved it in this view: that one is a lazy part of its own, loaded only after such a save.
// The card itself is loaded only when it is about to be shown.
export default function SaveOffer2029({ save, entity }) {
  const [due, setDue] = useState(null);
  const finding = offeredFinding(entity), id = finding ? entity.id : null;
  const was = useRef([id, save.saved]);
  if (was.current[0] !== id) was.current = [id, save.saved];   // what was already kept when this finding came into view asks nothing
  const open = Boolean(id) && !save.saved && !save.guestKept && !save.busy && save.phase === "idle";
  useEffect(() => {
    setDue(null);
    if (!open || !softOfferAllowed("save")) return undefined;
    // Only where one finding is the choice of the page: a list of findings asks nothing. The visit's one offer is claimed here, so two controls of the same finding never ask twice.
    let alive = true;
    const timer = setInterval(() => {
      if (pageIsBusy() || new Set(Array.from(document.querySelectorAll("[data-save-finding]"), el => el.dataset.saveFinding)).size !== 1) return;
      clearInterval(timer);
      import("../../lib/research/offerDecision2029.js").then(d => d.claimOffer("save")).then(ok => { if (ok && alive) setDue(id); }, () => {});   // the one decision for every offer
    }, OFFER_DWELL_MS);
    return () => { alive = false; clearInterval(timer); };
  }, [open, id]);
  const account = save.accountOffer > 0, ask = open && due === id && id !== null;
  if (id && save.saved && !was.current[1] && !save.guest) return <Suspense fallback={null}><ParticipateOffer2029 entity={entity} /></Suspense>;
  if (!account && !ask) return null;
  return <Suspense fallback={null}>
    <SoftOffer2029 key={account ? "account" : "save"} kind={account ? "account" : "save"} entity={entity} keptCount={save.accountOffer}
      onSave={save.save} onClose={account ? save.closeOffer : () => setDue(null)} />
  </Suspense>;
}
