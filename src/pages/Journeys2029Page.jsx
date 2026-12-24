import React, { useCallback, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import Locked from "../components/MaintenanceLock.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import supabase from "../lib/supabase.js";
import { applySeo } from "../lib/seo.js";
import JourneysApp2029 from "../components/journeys2029/JourneysApp2029.jsx";
import { createRemoteJourneyStore } from "../lib/journeys2029/journeyStore2029.js";
import { createSiteJourneySources } from "../lib/journeys2029/journeySources2029.js";
import { createJourneyEngine } from "../lib/journeys2029/journeyEngine2029.js";
import { parseJourneysPath } from "../lib/journeys2029/journeyModel2029.js";

// Royal Journeys 2029 (337, package 14a). Loaded lazily, behind lock_journeys (a missing row is closed).
// The route is not wired here: /journeys/* joins the app router through its owners once the 14a gates close
// (docs/reviews/royal-journeys-contract-package-337-20261219/IMPLEMENTATION.md).
const SEO = {
  library: { title: "ספריית המסעות", description: "מסעות מחקר שפורסמו: מתחנה לתחנה בין מספרים, ביטויים, פסוקים, ממצאים ומסמכים." },
  journey: { title: "מסע", description: "מסע מחקר ציבורי באתר סוד 1820." },
};

export default function Journeys2029Page() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const route = parseJourneysPath(location.pathname);
  const store = useMemo(() => createRemoteJourneyStore({ client: supabase }), []);
  const sources = useMemo(() => createSiteJourneySources({ client: supabase }), []);
  const engine = useMemo(() => createJourneyEngine(sources), [sources]);
  const go = useCallback((to, opts) => navigate(to, opts), [navigate]);
  // A public journey names itself once it is read (JourneysApp2029 → journeySeo); a missing or hidden one is noindex.
  const onPublicRead = useCallback((seo) => {
    applySeo(seo ? { title: seo.title, description: seo.description, path: location.pathname }
      : { title: "המסע אינו זמין", description: "", path: location.pathname, noindex: true });
  }, [location.pathname]);
  useEffect(() => {
    if (route.view === "journey") return;   // set on read, above
    const seo = SEO[route.view];
    // Private areas (studio, my journeys) and a missing journey are never indexed; a public journey sets its own title on read.
    applySeo({ title: seo?.title || "המסעות שלי", description: seo?.description || "", path: location.pathname, noindex: !seo });
  }, [route.view, location.pathname]);
  return <Locked flag="lock_journeys" requireFlag allowAdminView>
    <Sod2029Shell surface="journeys" symbol={<NavigationIcon2029 name="journey" />} title="מסעות" description="מסעות מחקר מלכותיים">
      <JourneysApp2029 pathname={location.pathname} hash={location.hash} navState={location.state} onPublicRead={onPublicRead} go={go} store={store} engine={engine} sources={sources} signedIn={Boolean(user)} />
    </Sod2029Shell>
  </Locked>;
}
