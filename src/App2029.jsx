import React, { Suspense, lazy, useEffect, useState, useSyncExternalStore } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/AuthContext.jsx";
import { beginPostReadingSource, beginHomeReadingSource } from "./lib/supabase.js";
import ResearchProvider from "./lib/research/ResearchProvider.jsx";
import RouteScrollReset2029 from "./components/experience2029/RouteScrollReset2029.jsx";
import RazielSessionMount2029 from "./components/experience2029/RazielSessionMount2029.jsx";
import { initGA, trackPageview } from "./lib/analytics.js";
import { initMarketing, trackMarketingPageview } from "./lib/marketing.js";
import { startPageEngagement } from "./lib/engagement.js";
import { ensureIdentity } from "./lib/identity.js";
import { startWebVitals2029 } from "./lib/webVitals2029.js";
import { readingTelemetryPath } from "./lib/publicReadingTelemetry2029.js";
import { installOfferKind, subscribeInstallOffer } from "./lib/installOffer2029.js";
const Calculator2029Page = lazy(() => import("./pages/Calculator2029Page.jsx"));
import Opening2029 from "./components/experience2029/Opening2029.jsx";
import Awakening2029 from "./components/experience2029/Awakening2029.jsx";
import ErrorBoundary2029 from "./components/experience2029/ErrorBoundary2029.jsx";
const CalculatorPro2029Page = lazy(() => import("./pages/CalculatorPro2029Page.jsx"));
import Locked from "./components/MaintenanceLock.jsx";
import FeatureClosedNotice from "./components/experience2029/FeatureClosedNotice2029.jsx";
import { isHeichalWorkspacePath, PUBLIC_READING_RELEASE, publicReadingPath, publicReadingContinuation, publicReadingCapability, PUBLIC_HISTORICAL_LECTURE_PATHS, afterReadableContent2029 } from "./lib/publicReadingRelease2029.js";

// The first Post's code is prepared by the Home itself, after its own top is readable (Home2029Page.jsx; ZURIEL 17.11.2026). It still starts
// before a click, without starting any Post data read.
const loadPublicPostAddress = () => import("./pages/PublicPostAddress2029Page.jsx");
const loadHome = () => import("./pages/Home2029Page.jsx");
const Home2029Page = lazy(loadHome);
let homeCode;
// The Home with its opening, for a reader who comes from another room: both arrive before the room is left.
const loadWholeHome = () => Promise.all([loadHome(), PUBLIC_READING_RELEASE || import.meta.env.VITE_HOME_2029_ENABLED === "true"
  ? import("./components/experience2029/HomeLiving2029.jsx").catch(() => null) : null]).then(([module]) => module, () => null);
// The opening is already visible during a direct entry. Keep it mounted
// while the route resolves instead of scheduling another Suspense retry.
// Only the module is reused, never props, identity or the Home reader.
let preparedHome, readyHome;
function PreparedHome(props) {
  const [Page, setPage] = useState(() => readyHome || (preparedHome ? null : false));
  React.useLayoutEffect(() => {
    if (Page !== null) return;
    let active = true;
    preparedHome.then(module => {
      if (active) setPage(() => module?.default || false);
    });
    return () => { active = false; };
  }, [Page]);
  if (Page === false) return <Home2029Page {...props} />;
  return Page ? <Page {...props} /> : <Loading2029 />;
}
// Used by the public release only; the other build has no frame of its own here.
const HomeFrame2029 = PUBLIC_READING_RELEASE ? lazy(() => import("./components/experience2029/HomeFrame2029.jsx")) : null;
const World2029Page = lazy(() => import("./pages/World2029Page.jsx"));
// /stats (ZURIEL 21.11.2026): public statistics page, loaded on demand only (Speed Law).
const Stats2029Page = lazy(() => import("./pages/Stats2029Page.jsx"));
const BeitMidrash2029Page = lazy(
  () => import("./pages/BeitMidrash2029Page.jsx")
);
const Books2029Page = lazy(() => import("./pages/Books2029Page.jsx"));
const RoyalBooks2029Page = lazy(() => import("./pages/RoyalBooks2029Page.jsx"));
const Els2029Page = lazy(() => import("./pages/Els2029Page.jsx"));
const PublicHistory2029Page = lazy(() => import("./pages/PublicHistory2029Page.jsx"));
const PublicArchive2029Page = lazy(() => import("./pages/PublicArchive2029Page.jsx"));
const RealityPublicReading2029Page = lazy(() => import("./pages/RealityPublicReading2029Page.jsx"));
const PublishedFindings2029Page = lazy(() => import("./pages/PublishedFindings2029Page.jsx"));
const Heichal2029Page = lazy(() => import("./pages/Heichal2029Page.jsx"));
const PublicContributor2029Page = lazy(() => import("./pages/PublicContributor2029Page.jsx"));
const WriterPersonal2029Page = lazy(() => import("./pages/WriterPersonal2029Page.jsx"));
const WriterMe2029Redirect = lazy(() => import("./pages/WriterPersonal2029Page.jsx").then((module) => ({ default: module.WriterMe2029Redirect })));
const PublicContributorFrame2029 = lazy(() => import("./components/experience2029/Sod2029Shell.jsx"));
const Researcher2029Page = lazy(() => import("./pages/Researcher2029Page.jsx"));
const Number2029Page = lazy(() => import("./pages/Number2029Page.jsx"));
const Topic2029Page = lazy(() => import("./pages/Topic2029Page.jsx"));
const Gallery2029Page = lazy(() => import("./pages/Gallery2029Page.jsx"));
const Posts2029Page = lazy(() => import("./pages/Posts2029Page.jsx"));
const LifeJourney2029Page = lazy(() => import("./pages/LifeJourney2029Page.jsx"));
const loadPost = () => import("./pages/Post2029Page.jsx");
const Post2029Page = lazy(loadPost);
const Video2029Page = lazy(() => import("./pages/Video2029Page.jsx"));
const ControlPlane2029Page = lazy(() => import("./pages/ControlPlane2029Page.jsx"));
// ADMIN_CENTER_UNIFIED_337: the administration centre entrance (front · gates · depth) over the existing Control Plane; admin only.
const AdminCenter2029Page = lazy(() => import("./pages/AdminCenter2029Page.jsx"));
const EntityHubPreviewPage = lazy(() => import("./pages/EntityHubPreviewPage.jsx"));
const Campaign718Page2029 = lazy(() => import("./pages/Campaign718Page2029.jsx"));
const EarlyAccess2029Page = lazy(() => import("./pages/EarlyAccess2029Page.jsx"));
const Start2029Page = lazy(() => import("./pages/Start2029Page.jsx"));
const Community2029Page = lazy(() => import("./pages/Community2029Page.jsx"));
const CommunityChatTransition2029Page = lazy(() => import("./pages/CommunityChatTransition2029Page.jsx"));
const AuthPage = lazy(() => import("./pages/Auth2029Page.jsx"));
const OAuthCallback2029 = lazy(() => import("./pages/OAuthCallback2029.jsx"));
const publicFoundationPreview = import.meta.env.VITE_PUBLIC_FOUNDATION_PREVIEW === "true" || PUBLIC_READING_RELEASE;
const PublicPostAddress2029Page = lazy(loadPublicPostAddress);
const NumberAddress2029Page = lazy(() => import("./pages/NumberAddress2029Page.jsx"));
const PublicServices2029Page = lazy(() => import("./pages/PublicServices2029Page.jsx"));
const PostsTaxonomy2029Page = lazy(() => import("./pages/PostsTaxonomy2029Page.jsx"));
const CommunityCalculator2029Page = lazy(() => import("./pages/CommunityCalculator2029Page.jsx"));
const PublicLibraryContinuity2029Page = lazy(() => import("./pages/PublicLibraryContinuity2029Page.jsx"));
const PublicContinuity2029Page = lazy(() => import("./pages/PublicContinuity2029Page.jsx"));

// Gallery pilot reuses the existing World document route and lock. No parallel
// document rewrite, global navigation change or Legacy route is introduced.
function WorldEntry2029() {
  const { search } = useLocation();
  return new URLSearchParams(search).get("view") === "gallery"
    ? <Gallery2029Page /> : <World2029Page />;
}

// Design review on an existing document route; does not open public Community
// navigation or require a competing edit to the deployment rewrite configuration.
function HomeEntry2029() {
  const location = useLocation();
  const { user, loading } = useAuth();
  const identity = user?.id || "guest";
  const [direct] = useState(() => location.key === "default");
  const [source, setSource] = useState(null);
  useEffect(() => { if (PUBLIC_READING_RELEASE && !preparedHome) void loadHome().catch(() => {}); }, []);
  React.useLayoutEffect(() => {
    if (!PUBLIC_READING_RELEASE || loading) return undefined;
    const request = beginHomeReadingSource({ readCards: options => import("./lib/research/homeLaunchPosts2029.js").then(module => module.getHomeLaunchPostCards(options)) });
    setSource({ key: location.key, identity, read: request.read });
    return () => request.cancel();
  }, [location.key, identity, loading]);
  // Moving here from another room: that room stays until the Home's code has arrived (foundation 27). A direct entry has the document's own opening.
  const Home = (PUBLIC_READING_RELEASE && !direct && React.use(homeCode ||= loadWholeHome())?.default) || Home2029Page;
  if (!PUBLIC_READING_RELEASE) return new URLSearchParams(location.search).get("preview") === "community"
    ? <Community2029Page /> : <PreparedHome />;
  // The frame needs neither the Home body nor its principal-owned read.
  // The latter is still cancelled and replaced when the address/identity changes.
  const waiting = <div data-first-words-slot />;
  const home = <HomeFrame2029>
    <Suspense fallback={waiting}>
      {loading || source?.key !== location.key || source?.identity !== identity
        ? waiting : <Home primaryReader={source.read} insideFrame />}
    </Suspense>
  </HomeFrame2029>;
  return direct ? <Suspense fallback={<Loading2029 />}>{home}</Suspense> : home;
}
// Only a real WordPress ?p= address needs its document identity adapter.
function PublicHomeEntry2029() {
  const { search } = useLocation();
  return new URLSearchParams(search).get("p")
    ? <PublicPostAddress2029Page home={<HomeEntry2029 />} />
    : <HomeEntry2029 />;
}
function PostEntry2029() {
  const { slug } = useParams();
  const { user, loading } = useAuth();
  const identity = user?.id || "guest";
  const [source, setSource] = useState(null);
  useEffect(() => { if (PUBLIC_READING_RELEASE) void loadPost().catch(() => {}); }, []);
  useEffect(() => {
    if (!PUBLIC_READING_RELEASE || loading) return undefined;
    const request = beginPostReadingSource(slug);
    setSource({ slug, identity, read: request.read });
    return () => request.cancel();
  }, [slug, identity, loading]);
  if (!PUBLIC_READING_RELEASE) return <Post2029Page />;
  if (loading || source?.slug !== slug || source.identity !== identity) return <Loading2029 />;
  return <Post2029Page sourceReader={source.read} />;
}
// An imported WordPress post is served at its original address `/<slug>`, the address search engines serve and visitors open. Its source read
// used to begin only after the page code had arrived and mounted, one whole read after the code; it now begins together with that code, exactly as
// PostEntry2029 does for `/post/:slug` (the same route-owned read, cancelled on a change of address or identity, with no shared data cache). The code
// is requested in the first render, as React.lazy does for the element this entry replaces, without waiting for the account to resolve (a signed-in
// visitor's read does wait, as on `/post/:slug`). Builds without the public release (protected previews) keep the plain page.
function PublicPostAddressEntry2029() {
  const { slug } = useParams();
  const { user, loading } = useAuth();
  const identity = user?.id || "guest";
  const [source, setSource] = useState(null);
  void loadPublicPostAddress().catch(() => {});
  useEffect(() => {
    if (!PUBLIC_READING_RELEASE || loading) return undefined;
    const request = beginPostReadingSource(slug);
    setSource({ slug, identity, read: request.read });
    return () => request.cancel();
  }, [slug, identity, loading]);
  if (!PUBLIC_READING_RELEASE) return <PublicPostAddress2029Page />;
  if (loading || source?.slug !== slug || source.identity !== identity) return <Loading2029 />;
  return <PublicPostAddress2029Page sourceReader={source.read} />;
}
const HomePreview2029Page = lazy(() => import("./pages/HomePreview2029Page.jsx"));

// Branch-only prototype. Production builds do not register or import this surface
// unless explicitly enabled; no global navigation/route ownership is promoted.
const kingdomPreviewEnabled = import.meta.env.VITE_KINGDOM_PREVIEW === "true";
const Kingdom2029Page = kingdomPreviewEnabled
  ? lazy(() => import("./pages/Kingdom2029Page.jsx")) : null;
const followCenterPreviewEnabled = import.meta.env.VITE_FOLLOW_CENTER_PREVIEW === "true";
// Start the same public Home chunk before providers mount. Never start
// a data read here. Query-based Post, preview and continuation routes wait
// for the router as before. React.lazy uses the browser's module cache.
if (typeof window !== "undefined" && !window.location.search && !window.location.hash &&
    ((publicFoundationPreview && !followCenterPreviewEnabled && window.location.pathname === "/")
      || window.location.pathname === "/2029")) {
  // Resolve both chunks together before mounting the composed route.
  // Do not suspend an already-mounted frame a second time for its opening.
  preparedHome = loadWholeHome().then(module => {
    readyHome = module?.default;
    return module;
  });
}
const FollowCenterPreview2029Page = followCenterPreviewEnabled
  ? lazy(() => import("./pages/FollowCenterPreview2029Page.jsx")) : null;
// The protected Raziel Preview only (VITE_RAZIEL_ENTRY_PREVIEW): ordinary builds neither register nor import it.
const razielEntryPreviewEnabled = import.meta.env.VITE_RAZIEL_ENTRY_PREVIEW === "true";
const RazielPreviewEntry2029 = razielEntryPreviewEnabled
  ? lazy(() => import("./pages/RazielPreviewEntry2029.jsx")) : null;
const integratedPreviewEnabled = import.meta.env.VITE_INTEGRATED_PREVIEW === "true";
const IntegratedPreview2029Page = integratedPreviewEnabled
  ? lazy(() => import("./pages/IntegratedPreview2029Page.jsx")) : null;
// Isolated, unlinked Books governance-review surface. Ordinary builds neither
// register nor import it; the existing /2029/control document route keeps the
// preview out of public navigation and avoids creating a production route.
const bookPublicationReviewPreviewEnabled = import.meta.env.VITE_BOOK_PUBLICATION_REVIEW_PREVIEW === "true";
const BookPublicationReview2029Page = bookPublicationReviewPreviewEnabled
  ? lazy(() => import("./pages/BookPublicationReview2029Page.jsx")) : null;
const BentovFindingsProduct2029Page = bookPublicationReviewPreviewEnabled
  ? lazy(() => import("./pages/BentovFindingsProduct2029Page.jsx")) : null;
const BooksLibraryJourney2029Page = bookPublicationReviewPreviewEnabled
  ? lazy(() => import("./pages/BooksLibraryJourney2029Page.jsx")) : null;
const DaatTevunotTree2029Page = bookPublicationReviewPreviewEnabled
  ? lazy(() => import("./pages/DaatTevunotTree2029Page.jsx")) : null;
const AhavatTorahSystem2029Page = bookPublicationReviewPreviewEnabled
  ? lazy(() => import("./pages/AhavatTorahSystem2029Page.jsx")) : null;
const SeferYetzirahWorld2029Page = bookPublicationReviewPreviewEnabled
  ? lazy(() => import("./pages/SeferYetzirahWorld2029Page.jsx")) : null;

function Loading2029() { return <Opening2029 />; }

// Install suggestion: nothing is loaded or rendered unless there is something to
// suggest (the browser offers installation, or iOS needs the manual steps; see
// lib/installOffer2029.js).
const InstallSuggestion2029 = lazy(() => import("./components/experience2029/InstallSuggestion2029.jsx"));
// Its chunk is requested on demand, so a stale deployment can fail it outside the Routes boundary: it must never take the app down.
function InstallSuggestionMount2029() {
  const kind = useSyncExternalStore(subscribeInstallOffer, installOfferKind, () => null);
  return kind ? <ErrorBoundary2029 fallback={null}><Suspense fallback={null}><InstallSuggestion2029 kind={kind} /></Suspense></ErrorBoundary2029> : null;
}

// A failed lazy route chunk (new deployment) or a render error shows a Hebrew fallback instead of unmounting the app;
// the fallback resets when the address changes.
function RouteErrorBoundary2029({ children }) {
  const { pathname } = useLocation();
  return <ErrorBoundary2029 resetKey={pathname}>{children}</ErrorBoundary2029>;
}

// One first-party page view per history entry. The effect below runs again whenever this component is mounted again, and a mount is
// not a page view: until 13.11.2026 the component sat inside ResearchProvider, whose keyed child is replaced when the account
// state resolves ("auth:pending" -> guest/account), so every direct entry and refresh wrote two visits. It is now mounted beside
// that subtree, and this record keeps a second mount (or a development double effect) from counting the same entry twice.
let measuredEntry2029 = null;
let marketedEntry2029 = null;
// A redirect hop (an alias address that is replaced at once) is not a page view either: the visit is written only if the address
// is still the same after this delay.
const PAGE_VIEW_SETTLE_MS = 150;

// Same telemetry owners as the legacy runtime; only the renderer/runtime boundary differs.
function RouteEffects2029() {
  const { pathname, key: entryKey } = useLocation();
  const auth = useAuth();
  const measurementAuth = React.useRef(auth);
  measurementAuth.current = auth;
  const measurementEntry = React.useRef({ pathname, key: entryKey });
  // Query/hash-only history changes do not create a view, including when
  // authentication resolves afterwards. Leaving for an unmeasured route does.
  if (measurementEntry.current.pathname !== pathname) measurementEntry.current = { pathname, key: entryKey };

  useEffect(() => {
    if (!PUBLIC_READING_RELEASE || auth.loading || auth.isAdmin
      || !["sod1820.co.il", "www.sod1820.co.il"].includes(window.location.hostname)
      || /^\/books\/[^/]+\/?$/.test(pathname)) return undefined;
    const telemetryPath = readingTelemetryPath(pathname);
    if (!telemetryPath) return undefined;
    const entry = `${measurementEntry.current.key}\n${pathname}`;
    let stopped = false, stopEngagement, stopWaiting;
    // Readable content first (ZURIEL 16.11.2026): once the address has settled, the visit is written when the page's content is on screen
    // (afterReadableContent2029), or at once if the reader leaves or switches away first. Engagement time counts from that moment.
    const settle = setTimeout(() => {
      stopWaiting = afterReadableContent2029(pathname, () => {
        void import("./lib/visits.js").then(({ trackVisit, startPublicPageEngagement }) => {
          if (stopped || measurementAuth.current.isAdmin) return;
          if (measuredEntry2029 !== entry) {
            measuredEntry2029 = entry;
            trackVisit(telemetryPath, { measurementPath: pathname });
          }
          stopEngagement = startPublicPageEngagement(pathname);
        }).catch(() => {});
      }, { idle: false, onHidden: true });
    }, PAGE_VIEW_SETTLE_MS);
    return () => { stopped = true; clearTimeout(settle); stopWaiting?.(); stopEngagement?.(); };
  }, [pathname, auth.loading, auth.user?.id, auth.isAdmin]);

  useEffect(() => {
    if (PUBLIC_READING_RELEASE) {
      // Production only. Existing RUM writes anonymous performance events;
      // it does not bridge identities, start marketing, or activate a system.
      return startWebVitals2029({ publicReading: true,
        shouldMeasure: () => !measurementAuth.current.loading && !measurementAuth.current.isAdmin });
    }
    if (integratedPreviewEnabled || (kingdomPreviewEnabled && pathname === "/2029/kingdom")) return undefined;
    initGA();
    initMarketing();
    ensureIdentity();
    const stopWebVitals = startWebVitals2029();
    return () => { try { stopWebVitals?.(); } catch { /* observability never blocks runtime */ } };
  }, []);

  useEffect(() => {
    // Admins are not public visitors (ZURIEL 18.11.2026): GA and Meta wait for the verified profile and skip an admin account.
    // Each address entry reaches them once, also when the account resolves or changes afterwards.
    if (!PUBLIC_READING_RELEASE || auth.loading || auth.isAdmin) return undefined;
    {
      if (!["sod1820.co.il", "www.sod1820.co.il"].includes(window.location.hostname)) return undefined;
      // CanonicalBookAlias2029 always redirects this route. A slow render can
      // outlive the settle timer; only /book/:slug is a real content page view.
      if (/^\/books\/[^/]+\/?$/.test(pathname)) return undefined;
      const telemetryPath = readingTelemetryPath(pathname);
      if (!telemetryPath) return undefined;
      // Readable content first (ZURIEL 16.11.2026): the optional Google and Meta scripts start only after every public page's readable
      // content is on screen and the document has loaded, at the first idle moment (afterReadableContent2029, bounded). A canceled
      // navigation cannot initialize a stale page view.
      const entry = `${measurementEntry.current.key}\n${pathname}`;
      if (marketedEntry2029 === entry) return undefined;
      let stopPageview;
      const stopWaiting = afterReadableContent2029(pathname, () => {
        if (measurementAuth.current.isAdmin || marketedEntry2029 === entry) return;
        marketedEntry2029 = entry;
        initGA({ publicReading: true, path: telemetryPath });
        stopPageview = trackPageview(pathname, { publicReading: true });
        // Meta Pixel (ZURIEL 11.11.2026): same admitted routes and timing as GA; bots are filtered inside marketing.js.
        initMarketing();
        trackMarketingPageview();
      }, { onHidden: true });   // same exits as the visit above (ZURIEL 9.12.2026): a reader who switches away before the idle moment is still one GA page view
      return () => { stopWaiting(); stopPageview?.(); };
    }
  }, [pathname, auth.loading, auth.isAdmin]);

  useEffect(() => {
    if (PUBLIC_READING_RELEASE) return undefined;
    if (integratedPreviewEnabled || (kingdomPreviewEnabled && pathname === "/2029/kingdom")) return undefined;
    // Internal Control Plane is operational/admin traffic, not public product analytics.
    if (pathname.startsWith("/2029/control") || pathname === "/admin") return undefined;
    const timer = setTimeout(() => {
      trackPageview(pathname);
      trackMarketingPageview();
    }, 350);
    // The reading release does not run visit telemetry. Keep its calendar/admin
    // dependencies out of that entry graph as well as skipping the operation.
    void import("./lib/visits.js").then(({ trackVisit }) => trackVisit(pathname)).catch(() => {});
    startPageEngagement(pathname);
    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}

// Unknown addresses end in the 2029 not-found page; there is no other document to hand off to.
function CanonicalBookAlias2029() {
  const { slug } = useParams();
  const location = useLocation();
  return <Navigate replace to={`${slug ? `/book/${encodeURIComponent(slug)}` : "/books"}${location.search}${location.hash}`} />;
}

// The library and its books are one page for every visitor (RoyalBooks2029Page says which); the same page opens the owner's desk (?view=desk).
function BooksEntry2029() {
  const { isAdmin, loading } = useAuth(), { slug } = useParams();
  if (!isAdmin || !slug || slug === "ahavat-torah") return <Locked flag="lock_books" homeHref="/2029"><RoyalBooks2029Page /></Locked>;
  if (PUBLIC_READING_RELEASE && (!isAdmin || loading || slug === "ahavat-torah")) return <Locked flag="lock_books" homeHref="/2029"><PublicLibraryContinuity2029Page kind="books" /></Locked>;
  return <Locked flag="lock_books" requireFlag allowAdminView homeHref="/2029"><RoyalBooks2029Page desk={<Books2029Page />} /></Locked>;
}

function ElsAddressAlias2029() {
  const location = useLocation();
  return <Navigate replace to={`/code${location.search || ""}${location.hash || ""}`} />;
}

// Existing shared result links retain their original result presentation. The share-link parser is read with the calculator, not in every
// page's opening graph (ZURIEL 16.11.2026, readable content first); the Pro calculator, which most visits open, downloads alongside it.
const GematriaEntry2029 = lazy(() => {
  void import("./pages/CalculatorPro2029Page.jsx").catch(() => {});
  return import("./lib/research/calculator2029Viral.js").then(({ parseCalculatorShareState }) => ({
    default: function GematriaEntry2029() {
      const { search } = useLocation();
      // Decided once, on arrival: the shared-result page clears the address when the recipient starts typing a name of their own, and
      // re-deciding then replaced that page (and the name being typed) with the professional calculator (found 20.11.2026, live).
      const shared = React.useRef(parseCalculatorShareState(search).isShared);
      return shared.current
        ? <Calculator2029Page />
        : <CalculatorPro2029Page />;
    },
  }));
});

function ControlEntry2029() {
  const { search } = useLocation();
  if (!bookPublicationReviewPreviewEnabled) return <ControlPlane2029Page />;
  const params = new URLSearchParams(search);
  const reviewRequested = params.get("surface") === "books-publication-review";
  const findingsProductRequested = params.get("surface") === "bentov-findings-product";
  const libraryJourneyRequested = params.get("surface") === "books-library-journey";
  const daatTevunotTreeRequested = params.get("surface") === "daat-tevunot-tree";
  const ahavatTorahSystemRequested = params.get("surface") === "ahavat-torah-system";
  const seferYetzirahWorldRequested = params.get("surface") === "sefer-yetzirah-world";
  const unifiedBooksReaderRequested = params.get("surface") === "books-unified-reader";
  const slug = params.get("book") || "";
  if (unifiedBooksReaderRequested) {
    return <Books2029Page previewSlug={slug} />;
  }
  if (seferYetzirahWorldRequested && SeferYetzirahWorld2029Page) {
    return <SeferYetzirahWorld2029Page />;
  }
  if (ahavatTorahSystemRequested && AhavatTorahSystem2029Page) {
    return <AhavatTorahSystem2029Page />;
  }
  if (daatTevunotTreeRequested && DaatTevunotTree2029Page) {
    return <DaatTevunotTree2029Page />;
  }
  if (libraryJourneyRequested && BooksLibraryJourney2029Page) {
    return <BooksLibraryJourney2029Page />;
  }
  if (findingsProductRequested && BentovFindingsProduct2029Page) {
    return <BentovFindingsProduct2029Page />;
  }
  if (reviewRequested && BookPublicationReview2029Page) {
    return <BookPublicationReview2029Page key={slug} slug={slug} />;
  }
  return <ControlPlane2029Page />;
}

function FramedGate2029({ flag, surface, title, children }) {
  return <Locked flag={flag} requireFlag allowAdminView homeHref="/2029" renderBlocked={state =>
    <PublicContributorFrame2029 surface={surface} title={title} introVariant="compact"><FeatureClosedNotice state={state} title={title} to="/world" /></PublicContributorFrame2029>
  }>{children}</Locked>;
}

// ZURIEL 1.12.2026 (337): Heichal permissions stay as they are in Production until a separate approval. The admin Heichal
// workspace opens only in the protected World/Heichal review build, the one build that defines VITE_WORLD_DRAFTS_REVIEW "true".
const HEICHAL_ADMIN_WORKSPACE_2029 = import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true";
function PublicReadingBoundary({ children }) {
  const location = useLocation();
  const { isAdmin, loading } = useAuth();
  if (HEICHAL_ADMIN_WORKSPACE_2029 && isHeichalWorkspacePath(location.pathname)) {
    if (loading) return <Loading2029 />;
    if (isAdmin === true) return children;
    return <Navigate replace to="/findings" />;
  }
  const continuation = PUBLIC_READING_RELEASE ? publicReadingContinuation(location.pathname, location.search, location.hash) : null;
  const state = PUBLIC_READING_RELEASE ? publicReadingPath(location.pathname, { isAdmin: !loading && isAdmin, search: location.search }) : null;
  if (continuation) return <Navigate replace to={continuation} />;
  const capability = PUBLIC_READING_RELEASE ? publicReadingCapability(location.pathname, location.search) : null;
  if (state === "closed" && capability) return <PublicContinuity2029Page kind="status" {...capability}
    links={capability.links.map(([href, label]) => [href === '/login' ? `/login?returnTo=${encodeURIComponent(location.pathname + location.search + location.hash)}` : href, label])} />;
  if (state === "closed") return <>
    {isAdmin && <aside role="status" className="sod29-card" data-admin-view="service-unavailable" dir="rtl">🔒 תצוגת מנהל · סגור לציבור. השירות באזור זה עדיין אינו זמין בגרסת הקריאה.</aside>}
    <PublicServices2029Page kind="launch-closed" />
  </>;
  if (state === "missing") return <PublicServices2029Page kind="not-found" />;
  if (state === "admin-view") return <div key={loading ? "loading" : "admin"}>
    <aside role="status" className="sod29-card" data-admin-view="full-access" dir="rtl">תצוגת מנהל · הכלים פתוחים עבורך. האזור סגור לציבור.</aside>
    {children}
  </div>;
  return children;
}

export default function App2029() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <RouteScrollReset2029 />
        {/* Measurement stays outside ResearchProvider: its keyed subtree is replaced when the account state resolves. */}
        <RouteEffects2029 />
        <ResearchProvider>
          <InstallSuggestionMount2029 />
          <Awakening2029 />
          {/* One temporary in-memory Raziel session is projected by both desktop and mobile chrome. */}
          <RazielSessionMount2029>
            <RouteErrorBoundary2029><Suspense fallback={<Loading2029 />}>
              <PublicReadingBoundary><Routes>
              <Route path="/2029" element={<HomeEntry2029 />} />
              {publicFoundationPreview && <>
                <Route path="/" element={followCenterPreviewEnabled
                  ? <PublicContributorFrame2029 surface="community" title="מרכז עדכונים" introVariant="none"><FollowCenterPreview2029Page /></PublicContributorFrame2029>
                  : <PublicHomeEntry2029 />} />
                <Route path="/post" element={<Posts2029Page />} />
                <Route path="/verified" element={<Posts2029Page verifiedOnly />} />
                <Route path="/number" element={<PublicServices2029Page kind="number-search" />} />
                <Route path="/number/:value" element={<Locked flag="lock_number" requireFlag homeHref="/2029"><NumberAddress2029Page /></Locked>} />
                <Route path="/gallery" element={<Locked flag="lock_world" homeHref="/2029"><Gallery2029Page /></Locked>} />
                <Route path="/gematria" element={<GematriaEntry2029 />} />
                <Route path="/tag/:slug" element={<PostsTaxonomy2029Page />} />
                <Route path="/category/:slug" element={<PostsTaxonomy2029Page />} />
                <Route path="/community" element={<Community2029Page />} />
                <Route path="/community/calculator" element={<CommunityCalculator2029Page />} />
                <Route path="/community/researchers" element={<PublicContinuity2029Page kind="people" />} />
                <Route path="/members" element={<PublicContinuity2029Page kind="people" />} />
                <Route path="/community/comments" element={<PublicContinuity2029Page kind="comments" />} />
                <Route path="/forum" element={<PublicContinuity2029Page kind="forum" />} />
                <Route path="/forum/:id" element={<PublicContinuity2029Page kind="forum" />} />
                {PUBLIC_HISTORICAL_LECTURE_PATHS.map(path => <Route key={path} path={path} element={<PublicContinuity2029Page kind="historical-lectures" title="הרצאות המקור" />} />)}
                <Route path="/or-geula" element={<PublicContinuity2029Page kind="or-geula" />} />
                <Route path="/or-geula/video/:id" element={<PublicContinuity2029Page kind="or-geula" />} />
                <Route path="/contact" element={<PublicContinuity2029Page kind="contact" />} />
                <Route path="/codes" element={<PublicLibraryContinuity2029Page kind="codes" />} />
                <Route path="/codes/:slug" element={<PublicLibraryContinuity2029Page kind="codes" />} />
                {["privacy", "unsubscribe", "updates", "map"].map(kind => <Route key={kind} path={`/${kind}`} element={<PublicServices2029Page kind={kind} />} />)}
                <Route path="/:slug" element={<PublicPostAddressEntry2029 />} />
              </>}
              {integratedPreviewEnabled && <Route path="/2029/preview" element={<IntegratedPreview2029Page />} />}
              {followCenterPreviewEnabled && <Route path="/2029/preview/follow-center" element={<PublicContributorFrame2029 surface="community" title="מרכז עדכונים" introVariant="none"><FollowCenterPreview2029Page /></PublicContributorFrame2029>} />}
              <Route path="/2029/home-preview" element={<HomePreview2029Page />} />
              <Route path="/melech-hamisparim/718" element={<Campaign718Page2029 />} />
              <Route path="/early-access" element={<EarlyAccess2029Page />} />
              {kingdomPreviewEnabled && <Route path="/2029/kingdom" element={<Kingdom2029Page />} />}
              <Route path="/2029/gematria" element={<GematriaEntry2029 />} />
              <Route path="/2029/gematria/viral" element={<Calculator2029Page />} />
              <Route path="/2029/calculator" element={<CalculatorPro2029Page />} />
              <Route path="/stats" element={<Stats2029Page />} />
              <Route path="/start" element={<Start2029Page />} />
              <Route
                path="/beit-midrash"
                element={<BeitMidrash2029Page />}
              />
              <Route
                path="/beit-midrash/:method"
                element={<BeitMidrash2029Page />}
              />
              <Route path="/world" element={<Locked flag="lock_world" homeHref="/2029"><WorldEntry2029 /></Locked>} />
              <Route path="/topic/:slug" element={<Locked flag="lock_world" homeHref="/2029"><Topic2029Page /></Locked>} />
              <Route path="/2029/posts" element={<Posts2029Page />} />
              {import.meta.env.VITE_FUNCTIONAL_UNIFIED_PREVIEW === "true" && <Route path="/posts" element={<Posts2029Page />} />}
              {(import.meta.env.VITE_FUNCTIONAL_UNIFIED_PREVIEW === "true" || PUBLIC_READING_RELEASE) && <Route path="/research" element={<GematriaEntry2029 />} />}
              {PUBLIC_READING_RELEASE && <Route path="/timeline" element={<PublicHistory2029Page path="/timeline" />} />}
              {PUBLIC_READING_RELEASE && <Route path="/broadcasts" element={<PublicHistory2029Page path="/broadcasts" />} />}
              {PUBLIC_READING_RELEASE && <Route path="/archive" element={<PublicArchive2029Page />} />}
              {PUBLIC_READING_RELEASE && <Route path="/reality" element={<RealityPublicReading2029Page />} />}
              {PUBLIC_READING_RELEASE && <Route path="/cross" element={<PostsTaxonomy2029Page />} />}
              {PUBLIC_READING_RELEASE && <Route path="/languages" element={<PostsTaxonomy2029Page />} />}
              <Route path="/login" element={<AuthPage />} />
              <Route path="/auth/callback" element={<OAuthCallback2029 />} />
              <Route path="/community/chat" element={<CommunityChatTransition2029Page />} />
              <Route path="/2029/journey" element={<FramedGate2029 flag="lock_life_journey" surface="journey" title="מסע החיים"><LifeJourney2029Page /></FramedGate2029>} />
              <Route path="/post/:slug" element={<PostEntry2029 />} />
              <Route path="/video/:assetId" element={<Video2029Page />} />
              <Route path="/books" element={<BooksEntry2029 />} />
              <Route path="/books/:slug" element={<CanonicalBookAlias2029 />} />
              <Route path="/book/:slug" element={<BooksEntry2029 />}><Route path="*" /></Route>
              <Route path="/code" element={<FramedGate2029 flag="lock_els" surface="els" title="הצופן התנ״כי"><Els2029Page /></FramedGate2029>} />
              <Route path="/els" element={<ElsAddressAlias2029 />} />
              {PUBLIC_READING_RELEASE && <Route path="/findings" element={<PublishedFindings2029Page />} />}
              <Route path="/heichal" element={<Locked flag="lock_heichal" requireFlag allowAdminView homeHref="/2029"><Heichal2029Page /></Locked>} />
              <Route path="/היכל" element={<Locked flag="lock_heichal" requireFlag allowAdminView homeHref="/2029"><Heichal2029Page /></Locked>} />
              <Route path="/community/researcher/me" element={<PublicContributorFrame2029 surface="community" title="הדף שלי" introVariant="none"><WriterMe2029Redirect /></PublicContributorFrame2029>} />
              {razielEntryPreviewEnabled && <Route path="/2029/raziel" element={<PublicContributorFrame2029 surface="home" title="רזיאל" introVariant="none"><RazielPreviewEntry2029 /></PublicContributorFrame2029>} />}
              <Route path="/2029/me/:module" element={<PublicContributorFrame2029 surface="community" title="האזור האישי" introVariant="none"><WriterPersonal2029Page /></PublicContributorFrame2029>} />
              <Route path="/community/researcher/:slug" element={<PublicContributorFrame2029 surface="community" title="דף כותב" introVariant="none"><PublicContributor2029Page /></PublicContributorFrame2029>} />
              <Route path="/researcher/:slug" element={<Locked flag="lock_world" homeHref="/2029"><Researcher2029Page /></Locked>} />
              <Route path="/2029/number/:value" element={<Locked flag="lock_number" requireFlag homeHref="/2029">{publicFoundationPreview ? <NumberAddress2029Page /> : <Number2029Page />}</Locked>} />
              <Route path="/entity-hub-preview/:type/:key" element={<EntityHubPreviewPage />} />
              <Route path="/2029/control" element={<ControlEntry2029 />} />
              <Route path="/admin" element={<AdminCenter2029Page />} />
              <Route path="*" element={<PublicServices2029Page kind="not-found" />} />
              </Routes></PublicReadingBoundary>
            </Suspense></RouteErrorBoundary2029>
          </RazielSessionMount2029>
        </ResearchProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
