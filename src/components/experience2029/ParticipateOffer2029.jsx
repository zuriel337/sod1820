import React, { Suspense, useEffect, useState } from "react";
import { useAuth } from "../../lib/AuthContext.jsx";
import { PARTICIPATE_AFTER_MS, numberPageIsPublic, participateEligible } from "../../lib/community/participateOffer2029.js";
import { claimOffer, decideOffer } from "../../lib/research/offerDecision2029.js";
import { pageIsBusy } from "../../lib/research/softOffer2029.js";

const SoftOffer2029 = React.lazy(() => import("./SoftOffer2029.jsx"));

// "Take part" (337, 25.12.2026): mounted by SaveOffer2029 only after a member saved a calculated finding in this view. It decides nothing about saving; it asks once, after a short
// pause, when the page is quiet, the visit has not asked yet and the finding's number page is public today. The card is the site's one soft offer (SoftOffer2029).
export default function ParticipateOffer2029({ entity }) {
  const auth = useAuth(), member = Boolean(auth.user) && auth.user.is_anonymous !== true;
  const [due, setDue] = useState(false);
  useEffect(() => {
    const target = participateEligible({ member, justSaved: true, entity });
    const place = target ? String(target.value) : null;
    if (!target || decideOffer("participate", { place }) !== "ok") return undefined;
    let alive = true;
    const timer = setTimeout(async () => {
      if (pageIsBusy() || decideOffer("participate", { place }) !== "ok") return;
      const { supabase } = await import("../../lib/supabase.js");
      if (!alive || !supabase || !(await numberPageIsPublic(target.value, supabase)) || !alive) return;
      if (await claimOffer("participate", { place }) && alive) setDue(true);
    }, PARTICIPATE_AFTER_MS);
    return () => { alive = false; clearTimeout(timer); };
  }, [member, entity?.id]);
  if (!due) return null;
  return <Suspense fallback={null}><SoftOffer2029 kind="participate" entity={entity} onClose={() => setDue(false)} /></Suspense>;
}
