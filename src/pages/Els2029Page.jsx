import RoyalGaugeSlot2029, { gaugeDrawing } from "../components/gauges2029/RoyalGaugeSlot2029.jsx";
import { captureElsUi } from "../lib/research/elsTelemetryRuntime2029.js";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import Sod2029Shell, { FrameState, use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import Els2029Representation from "../components/experience2029/Els2029Representation.jsx";
import ElsMatrixProfileSwitch from "../components/experience2029/ElsMatrixProfileSwitch.jsx";
import ElsModeHelp2029, { ElsConstructionNotice2029 } from "../components/experience2029/ElsModeHelp2029.jsx";
import ElsNativeClassic2029 from "../components/experience2029/ElsNativeClassic2029.jsx";
import ElsSavedPoster2029 from "../components/experience2029/ElsSavedPoster2029.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import ElsAdvancedSearch2029 from "../components/experience2029/ElsAdvancedSearch2029.jsx";
import ElsRegisteredAdvanced2029 from "../components/experience2029/ElsRegisteredAdvanced2029.jsx";
import ElsGuidedDiscovery2029 from "../components/experience2029/ElsGuidedDiscovery2029.jsx";
import "../components/experience2029/els2029-research.css";
import ElsSavedLibrary2029, { ElsRecentCiphers2029 } from "../components/experience2029/ElsSavedLibrary2029.jsx";
import { getMatrixBySlug, getMatrixById } from "../lib/elsMatrices.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { hasExactSavedMatrix, savedMatrixWorkspaceHref } from "../lib/elsSavedMatrix.js";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { supabase } from "../lib/supabase.js";
import { buildEls2029ReplayRequest, els2029ReplaySelectionKey, verifyEls2029Selection } from "../lib/research/els2029ReplayClient.js";
import { projectEls2029Result } from "../lib/research/els2029Projection.js";
import { projectEls2029Layers } from "../lib/research/els2029Layers.js";
import { buildElsRazielSurfaceContext } from "../lib/research/elsRazielContext.js";
import { ELS_MATRIX_PROFILE, projectElsMatrixProfile } from "../lib/research/els2029MatrixMode.js";
import { actionAccess2029 } from "../lib/actionAccess2029.js";
import { applySeo } from "../lib/seo.js";
import FeatureClosedNotice from "../components/experience2029/FeatureClosedNotice2029.jsx";
import { useFeatureState } from "../components/MaintenanceLock.jsx";
import { useElsJourneyReopen } from "../lib/research/useElsJourneyReopen.js";
import { useOptionalRazielSession2029 } from "../components/experience2029/RazielSessionMount2029.jsx";
import { elsMatrixReadingMode } from "../lib/research/elsMatrixReadingPresentation.js";
import { elsMatrixReadingReturnLoad } from "../lib/research/elsMatrixReadingActivity.js";
import { elsResearchReturnLoad } from "../lib/research/elsResearchReturnSnapshot.js";
import { razielPublicLabel, razielSubjectLabel, surfaceContextForRoute2029 } from "../components/experience2029/razielSessionSeam2029.js";
import { readElsMatrixShare } from "../lib/elsMatrixShare.js";
import { reviewedCipherMatrix } from "../lib/research/cipherPresentationReview.js";
import { inlineMatrixImage } from "../lib/elsMatrixImage.js";
import { cipherMediaPreview } from "../components/experience2029/elsCipherMedia2029.js";
import { publicNowMediaHref } from "../lib/research/systemFeedPublicSources2029.js";
const WallLine337 = gaugeDrawing(() => import("../components/gauges2029/SearchWall337.jsx"));

const clean = (value) => String(value ?? "").trim();
const ELS_DESCRIPTION = "חפשו דילוגי אותיות, קראו את המקור ושמרו ממצאים להמשך מחקר.";
const CipherAnchors2029 = import.meta.env?.VITE_ELS_UNIFIED_WORKSPACE === "true"
  ? React.lazy(() => import("../components/experience2029/SavedCipherContinuation2029.jsx").then(module => ({ default: module.CipherAnchors2029 }))) : null;

function StateRow({ label, value, state = "ready" }) {
  return <div className="sod29-state" data-state={state}>
    <small>{label}</small>
    <b>{value}</b>
  </div>;
}

function ElsActiveContext({ research, context }) {
  const [pendingReset, setPendingReset] = useState(null);
  const [notice, setNotice] = useState(null);
  const summaryRef = useRef(null);
  const active = Boolean(context?.subject || context?.selection || context?.journey);
  const confirming = active && pendingReset === context;
  const selection = context?.selection;
  const els = selection?.entityType === "els";
  const pendingSteps = context?.journey?.pendingSteps?.length || 0;
  const clear = () => {
    if (!confirming) return;
    const ok = research.clearResearchContext?.();
    setPendingReset(null);
    setNotice({ context: ok ? null : context, text: ok ? "ההקשר נוקה. המטריצה והתוצאות נשארו כפי שהיו. בחירת מופע חדש תיצור הקשר חדש."
      : "ההקשר לא נוקה. נסו שוב כשהחשבון זמין." });
    summaryRef.current?.focus();
  };
  return <div className="els29-active-context" data-els-active-context>
    <details>
      <summary data-action-id="els.context" ref={summaryRef}>{active ? "הקשר מחקר פעיל" : "ללא הקשר מחקר פעיל"}</summary>
      <div className="els29-active-context-body">
        {active ? <>
          {context.subject ? <p>נושא המחקר: <bdi>{razielSubjectLabel(context.subject)}</bdi></p> : null}
          {els ? <p>בחירה בצופן: <bdi>{razielPublicLabel(selection.term, "מופע ללא ביטוי")}</bdi>
            {selection.corpus === "torah" ? " · תורה" : selection.corpus === "tanakh" ? " · כל התנ״ך" : ""}
            {Number.isSafeInteger(selection.skip) && Math.abs(selection.skip) >= 2 ? <> · דילוג <bdi>{Math.abs(selection.skip)}</bdi></> : null}
          </p> : <p>אין מופע צופן שנבחר בהקשר הזה.</p>}
          <p>זהו מוקד המחקר שמלווה את המעבר בין דפי האתר, לא סימן שסריקה פועלת.</p>
          {confirming ? <div className="els29-context-confirm" role="group" aria-label="אישור ניקוי הקשר">
            <p>לנתק את הנושא, הבחירה והמסלול הפעיל? המטריצה, התוצאות והשיחות השמורות לא יימחקו. סריקות פעילות ימשיכו.</p>
            {pendingSteps > 0 ? <p role="alert">במסלול יש <bdi>{pendingSteps}</bdi> צעדים שעדיין לא נשמרו. ניקוי ההקשר יסיר אותם מהמסלול הפעיל.</p> : null}
            <div><button data-action-id="els.keep" className="sod29-action" type="button" onClick={() => { setPendingReset(null); summaryRef.current?.focus(); }}>השאר את ההקשר</button>
              <button data-action-id="els.confirm" className="sod29-action" type="button" onClick={clear}>כן, נקה הקשר</button></div>
          </div> : <button data-action-id="els.clear" className="sod29-action" type="button" disabled={!research.clearResearchContext}
            onClick={() => { setNotice(null); setPendingReset(context); }}>נקה הקשר</button>}
        </> : <p>אין נושא או מופע שמלווים כרגע את המחקר. אפשר להמשיך לחפש; בחירת מופע חדש תעדכן את ההקשר.</p>}
        {notice && notice.context === context ? <p role="status">{notice.text}</p> : null}
      </div>
    </details>
  </div>;
}


function ElsRazielEntry({ researchContext, projection, layers, planSummary, ready }) {
  const shell = use2029Shell();
  const surfaceContext = useMemo(
    () => ready
      ? buildElsRazielSurfaceContext({ researchContext, projection, layers, planSummary, includeText: true })
      : null,
    [ready, researchContext, projection, layers, planSummary]
  );
  const available = Boolean(surfaceContext?.occurrence?.occurrenceRef);

  return <button data-action-id="els.raziel"
    className={available && !shell.razielLocked ? "sod29-action primary" : "sod29-action"}
    type="button"
    disabled={!available || shell.razielLocked}
    data-els-raziel-entry={shell.razielLocked ? "locked" : available ? "context-ready" : "building"}
    onClick={() => {
      if (!available) return;
      shell.openRaziel({
        razielMicroIntent: "explain_els_occurrence",
        elsSurfaceContext: surfaceContext,
      });
    }}
    title={shell.razielLocked ? "רזיאל נעול עד השלמת ההגדרה והאימות" : available
      ? "פתח את אותו רזיאל עם context של המופע המאומת"
      : "רזיאל יקבל context רק אחרי exact replay מאומת"}
  >
    {shell.razielLocked ? "✦ רזיאל · נעול" : available ? "✦ רזיאל · פתח על הממצא" : "✦ רזיאל · ממתין למופע מאומת"}
  </button>;
}

function ElsNativeWithRaziel({ razielSession, researchContext, projection, layers, planSummary, replayReady, ...props }) {
  const shell = use2029Shell();
  const { isAdmin } = useAuth();
  const mode = elsMatrixReadingMode(import.meta.env.VITE_ELS_MATRIX_READING_MODE);
  const analyze = async (context, options = {}) => {
    if (mode === "off" || !isAdmin || !razielSession?.submitElsMatrixReading || shell.razielLocked) return { ok: false, error: "reading_disabled" };
    if (mode === "preview" && options.op !== "preview") return { ok: false, error: "reading_disabled" };
    const selected = projection?.selectedOccurrence;
    const matching = replayReady && selected?.start === context.axis.start && selected?.skip === context.axis.skip && selected?.dir === context.axis.dir
      && (selected?.corpusId || projection?.corpusId) === context.axis.corpusId;
    const surfaceContext = matching ? buildElsRazielSurfaceContext({ researchContext, projection, layers, planSummary, includeText: true }) : null;
    if (!surfaceContext?.occurrence?.occurrenceRef) return { ok: false, error: "replay_pending_or_changed" };
    shell.openRaziel({ razielMicroIntent: "explain_els_occurrence", elsSurfaceContext: { ...surfaceContext, matrixAnalysisRequested: true } });
    return razielSession.submitElsMatrixReading({ ...options, context });
  };
  return <ElsNativeClassic2029 {...props} onRazielMatrix={analyze} matrixReading={{ mode, isAdmin, session: razielSession,
    locked: shell.razielLocked, onCancel: razielSession?.cancelActiveTurn }} />;
}

// The read-only admin screen does not mount operational hooks, saved-record
// readers or replay/engine controls. It is an honest service-readiness view.
// ZURIEL 5.11: in the public release the Bible code is open in its Classic mode only, with the public cipher library (read).
// Guided discovery, Research, advanced search, the AI scan and Raziel stay for the administrator.
export default function Els2029Page(props) {
  const auth = useAuth(), { user, profile } = auth;
  // Every auth event (a token refresh, the tab coming back into view) re-verifies the same account and empties its profile for a moment.
  // The page below is keyed on the access level, so reading isAdmin as it flickered remounted the whole Bible code for the administrator:
  // a new engine, the entry seed searched again, the current search gone. The level decided for an account holds until its profile is back.
  const decided = useRef({ userId: null, publicClassic: null });
  const revalidating = Boolean(user?.id) && !profile && decided.current.userId === user.id && decided.current.publicClassic !== null;
  const publicClassic = revalidating ? decided.current.publicClassic : !actionAccess2029("els.workspace", auth).allowed;
  if (!revalidating) decided.current = { userId: user?.id || null, publicClassic };
  return <OperationalEls2029Page key={publicClassic ? "public-classic" : "full"} {...props} publicClassic={publicClassic} />;
}
// ZURIEL 6.11: Classic and Research are open to every visitor, and since 27.12.2026 a search in them needs an account; Guided discovery, AI and Raziel stay with the administrator.
function OperationalEls2029Page({ previewAdvanced = false, publicClassic = false, publication = null }) {
  const guidedVisible = !publicClassic && import.meta.env?.VITE_ELS_GUIDED_DISCOVERY === "visible";
  const research = useResearch();
  const razielSession = useOptionalRazielSession2029();
  const location = useLocation();
  const sharedMatrix = useMemo(() => readElsMatrixShare(location.hash), [location.hash]);
  // ZURIEL 18.11.2026: no research context on the Bible code without an explicit request. A subject or a selection left by another page
  // is carried in only by an explicit continuation (the existing sodResearchIntent "continue" links) or an unsaved research path.
  const [continueIntent] = useState(() => location.state?.sodResearchIntent === "continue");
  const [ownActivity, setOwnActivity] = useState(false);
  const [loadsDismissed, setLoadsDismissed] = useState(false);
  const { user, isAdmin, verified, loading: authLoading } = useAuth();
  const registeredAdvanced = Boolean(verified && user?.id && user?.is_anonymous !== true);
  const [params, setParams] = useSearchParams();
  const library = publication ? null : params.get("library");
  const [workspaceVisited, setWorkspaceVisited] = useState(!library);
  const [searchRevision, setSearchRevision] = useState(0);
  const [savedRevision, setSavedRevision] = useState(0);
  const [openRevision, setOpenRevision] = useState(0);
  useEffect(() => { if (!library) setWorkspaceVisited(true); }, [library]);
  const showLibrary = view => setParams(current => { const next = new URLSearchParams(current);next.set("library", view);return next; });
  const closeLibrary = () => setParams(current => { const next = new URLSearchParams(current);next.delete("library");return next; });
  const cipherSlug = publication ? null : params.get("cipher");
  const recordId = publication ? (!loadsDismissed ? publication.recordId : null) : params.get("record");
  const directSavedOpen = Boolean(cipherSlug || recordId);
  const incomingPoster = location.state?.cipherPoster;
  const fromPublication = Boolean(recordId && !cipherSlug && (publication || incomingPoster?.recordId === recordId));
  const publicPoster = fromPublication
    ? inlineMatrixImage(publication?.poster) || publicNowMediaHref(publication?.poster ?? incomingPoster?.src) : null;
  // Keep the clicked card in memory only for the exact pending navigation and viewer.
  const clicked = useRef(null);
  const pendingPoster = publicPoster || (!authLoading && clicked.current?.viewer === (user?.id || "guest")
    && clicked.current.revision === openRevision
    && (cipherSlug ? clicked.current.slug === cipherSlug : recordId && clicked.current.id === recordId)
    ? clicked.current.src : null);
  const findingId = params.get("finding") || "";
  const discoveryId = params.get("discovery") || "";
  const { journeyLoad: findingJourneyLoad, status: findingStatus } = useElsJourneyReopen(findingId);
  const [findingNotice, setFindingNotice] = useState("");
  useEffect(() => {
    setFindingNotice("");
    if (!findingId || ["none", "ok", "not-els"].includes(findingStatus)) return undefined;
    const timer = setTimeout(() => setFindingNotice(findingStatus === "not-found"
      ? "הממצא לא נמצא בסביבת המחקר שלך."
      : findingStatus === "corpus-mismatch"
        ? "הממצא נשמר בקורפוס אחר (תורה או תנ״ך) מזה שבשחזור שלו, ולכן לא נפתח. שום מופע אחר לא הוצג במקומו."
        : findingStatus === "occurrence-mismatch"
          ? "מזהה המופע של הממצא סותר את המיקום השמור שלו, ולכן הוא לא נפתח. שום מופע אחר לא הוצג במקומו."
          : "לא נשמר מיקום מדויק לממצא הזה — אפשר לחפש את המונח מחדש."), 1200);
    return () => clearTimeout(timer);
  }, [findingId, findingStatus]);
  const recordKey = `${authLoading ? "loading" : user?.id || "guest"}|${cipherSlug || ""}|${recordId || ""}|${openRevision}`;
  const [recordState, setSavedRecord] = useState({ key: null, row: null, error: false });
  // Hide the previous account/URL's record during the render that precedes the next fetch.
  const savedRecord = recordState.key === recordKey ? recordState
    : { loading: Boolean(cipherSlug || recordId), row: null, error: false };
  useEffect(() => {
    if (!savedRecord.loading || authLoading || clicked.current?.viewer !== (user?.id || "guest")) clicked.current = null;
  }, [savedRecord.loading, authLoading, user?.id]);
  const presentationMatrix = useMemo(() => reviewedCipherMatrix(savedRecord.row), [savedRecord.row]);
  useEffect(() => {
    let alive = true;
    if (!cipherSlug && !recordId) { setSavedRecord({ key: recordKey, loading: false, row: null, error: false });return; }
    setSavedRecord({ key: recordKey, loading: true, row: null, error: false });
    if (authLoading) return;
    (cipherSlug ? getMatrixBySlug(cipherSlug) : getMatrixById(recordId))
      .then(row => {
        // A public entry remains public even for an owner who can also read private rows.
        const admitted = !publication || (row?.visibility === "public"
          && (row.status === "published" || (row.self_published && ["draft", "pending"].includes(row.status))));
        if (alive) setSavedRecord({ key: recordKey, loading: false, row: admitted ? row : null, error: !admitted || !row });
      })
      .catch(() => { if (alive) setSavedRecord({ key: recordKey, loading: false, row: null, error: true }); });
    return () => { alive = false; };
  }, [recordKey]);
  const elsState = useFeatureState("lock_els");
  const carriesContext = continueIntent || (research.context?.journey?.pendingSteps?.length || 0) > 0;
  // What this page shows and replays: the shared context once the person asked to continue it or acted here; a neutral one until then.
  const context = useMemo(() => surfaceContextForRoute2029(research.context || null, { surface: "els", intent: carriesContext || ownActivity ? "continue" : null }),
    [research.context, carriesContext, ownActivity]);
  const subject = context?.subject || null;
  const selection = context?.selection || null;
  const elsSelection = selection?.entityType === "els";
  const locator = elsSelection ? clean(selection?.locator) : "";
  const journey = context?.journey || null;
  const replayRequest = useMemo(() => buildEls2029ReplayRequest(selection), [selection]);
  const replayKey = useMemo(() => els2029ReplaySelectionKey(selection), [selection]);
  const [replay, setReplay] = useState({
    loading: false,
    state: "CONTEXT_REQUIRED",
    result: null,
    traceId: null,
    error: null,
  });
  // Three projections share the same mounted engine. Entering or switching a mode never
  // starts a scan or an AI call; Guided starts only on its explicit submit.
  const requested = publication ? "classic" : clean(params.get("mode")).toLowerCase();
  const [matrixProfile, setMatrixProfile] = useState(() => {
    if (requested === "research") return ELS_MATRIX_PROFILE.RESEARCH;
    if (requested === "classic" || directSavedOpen || sharedMatrix.present) return ELS_MATRIX_PROFILE.CLASSIC;
    // ZURIEL 6.11: the Bible code opens in Research for everyone. Guided discovery is hidden for everyone, administrator
    // included, until the AI is connected; the code stays behind VITE_ELS_GUIDED_DISCOVERY=visible.
    if (requested === "guided" && guidedVisible) return ELS_MATRIX_PROFILE.GUIDED;
    return ELS_MATRIX_PROFILE.RESEARCH;
  });
  const savedProfile = requested === "research" ? ELS_MATRIX_PROFILE.RESEARCH : ELS_MATRIX_PROFILE.CLASSIC;
  useEffect(() => {
    if (directSavedOpen) setMatrixProfile(savedProfile);
  }, [cipherSlug, recordId, directSavedOpen, savedProfile]);
  const workspaceMode = matrixProfile === ELS_MATRIX_PROFILE.RESEARCH ? "research" : "classic";
  const matrixReview = import.meta.env.VITE_ELS_MATRIX_FIRST_REVIEW === "true";
  const unifiedRelease = import.meta.env.VITE_ELS_UNIFIED_WORKSPACE === "true";
  const reviewLayout = (!publication && matrixReview ? params.get("layout") : null) ?? (unifiedRelease || matrixReview ? "research-flow" : null);
  const compactLayoutRequested = (matrixReview || unifiedRelease) && ["compact", "research-flow"].includes(reviewLayout);
  const workspaceHref = (row, mode = workspaceMode) => {
    const href = savedMatrixWorkspaceHref(row, mode);
    return matrixReview && compactLayoutRequested && href.includes("?") ? href + "&layout=" + reviewLayout : href;
  };
  const openCipher = (row, visibleImage) => {
    clicked.current = { id: row.id, slug: row.slug, src: inlineMatrixImage(visibleImage) || cipherMediaPreview(row, 960) || publicNowMediaHref(row.matrixImage) || inlineMatrixImage(row.matrixImage),
      viewer: user?.id || "guest", revision: openRevision + 1 };
    setOpenRevision(value => value + 1);
    setParams(new URLSearchParams(workspaceHref(row).split("?")[1]));
  };
  const [researchLoad, setResearchLoad] = useState(null);
  const [researchProbe, setResearchProbe] = useState(null);
  const [exactStatus, setExactStatus] = useState("idle");
  const [automaticSummary, setAutomaticSummary] = useState(null);
  const pendingProbeRef = useRef(null);
  const [formsPreviewRequest, setFormsPreviewRequest] = useState(null);
  const formsRequestSeq = useRef(0);
  const pendingFormsRef = useRef(new Map());
  useEffect(() => () => {
    for (const pending of pendingFormsRef.current.values()) { clearTimeout(pending.timer); pending.reject(new Error("forms_preview_cancelled")); }
    pendingFormsRef.current.clear();
  }, []);
  const deriveCanonicalForms = expressions => new Promise((resolve, reject) => {
    const requestId = ++formsRequestSeq.current;
    const timer = setTimeout(() => {
      pendingFormsRef.current.delete(requestId);
      setFormsPreviewRequest(current => current?.requestId === requestId ? null : current);
      reject(new Error("forms_preview_timeout"));
    }, 6000);
    pendingFormsRef.current.set(requestId, { resolve, reject, timer });
    setFormsPreviewRequest({ requestId, expressions });
  });
  const receiveFormsPreview = result => {
    const pending = pendingFormsRef.current.get(result?.requestId);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingFormsRef.current.delete(result.requestId);
    setFormsPreviewRequest(null);
    pending.resolve(Array.isArray(result.rows) ? result.rows : []);
  };
  useEffect(() => { setResearchLoad(null); setResearchProbe(null); setExactStatus("idle"); setAutomaticSummary(null); pendingProbeRef.current = null; }, [cipherSlug, recordId]);
  // Explicit return from the global scan indicator. Only a current-session turn can resolve
  // this pointer; a stale URL/Reload never starts an AI scan or substitutes another occurrence.
  const readingReturnKey = useRef(null);
  useEffect(() => {
    const turnId = location.state?.elsReadingReturnTurnId;
    if (!turnId || readingReturnKey.current === location.key) return;
    readingReturnKey.current = location.key;
    const item = elsMatrixReadingReturnLoad(razielSession, turnId);
    if (!item) { setFindingNotice("הסריקה אינה בשיחה הנוכחית. פתחו את השיחה השמורה או בחרו את המופע המקורי."); return; }
    pendingProbeRef.current = null;
    setResearchProbe(null); setExactStatus("idle"); setResearchLoad({ ...item, researchNonce: `${turnId}:${location.key}` });
    setMatrixProfile(ELS_MATRIX_PROFILE.CLASSIC); setWorkspaceVisited(true);
  }, [location.key, location.state, razielSession]);
  const researchReturnKey = useRef(null);
  useEffect(() => {
    const id = location.state?.elsResearchReturnTaskId;
    if (!id || researchReturnKey.current === location.key) return;
    researchReturnKey.current = location.key;
    const task = research.elsResearchOperation?.task;
    if (task?.id !== id) { setFindingNotice("המחקר אינו זמין בלשונית או בחשבון הנוכחי. לא הופעלה סריקה חדשה."); return; }
    pendingProbeRef.current = null; setResearchProbe(null); setExactStatus("idle");
    setResearchLoad({ ...elsResearchReturnLoad(task), researchNonce: `${id}:${location.key}` });
    setMatrixProfile(ELS_MATRIX_PROFILE.RESEARCH); setWorkspaceVisited(true);
  }, [location.key, location.state, research.elsResearchOperation?.task]);
  const requestExactSkip = request => {
    pendingProbeRef.current = request.requestId;
    setExactStatus("probing");
    setResearchProbe(request);
  };
  const receiveExactSkip = result => {
    if (result.requestId !== pendingProbeRef.current) return;
    pendingProbeRef.current = null;
    setResearchProbe(null);
    if (!result.ok || !Number.isSafeInteger(result.start) || ![1, -1].includes(result.dir) || !result.corpusId) {
      setExactStatus("failed"); return;
    }
    setExactStatus("verified");
    setResearchLoad({ term: result.term, scope: result.scope, skip: result.skip, dir: result.dir,
      start: result.start, hitId: result.hitId, corpusId: result.corpusId, words: [], researchNonce: result.requestId });
  };
  // Stable entry seed only. Once Classic is live, the canonical tzofen state flows into ResearchProvider
  // and becomes the replayable 2029 selection; do not remount the tool on every context update.
  const [classicSeed] = useState(() => clean(params.get("term") || params.get("q") || (carriesContext ? selection?.term || subject?.label : "") || ""));
  const legacySkip = Number(params.get("skip"));
  const legacyMatrix = classicSeed && Number.isSafeInteger(legacySkip) && Math.abs(legacySkip) >= 2
    ? { search_term: classicSeed, skip_distance: legacySkip, scope: params.get("scope") === "tanakh" ? "tanakh" : "torah", positions: null }
    : null;

  // A new search is a new subject. Without this the shared context kept the subject of an earlier page or search and only swapped the
  // selection under it. An explicit continuation keeps its subject.
  const ownSubject = value => {
    const term = clean(value);
    if (!term) return;
    setOwnActivity(true);
    if (carriesContext || !research.updateResearchContext) return;
    const current = research.context?.subject;
    if (current?.type === "phrase" && current.id === term) return;
    research.updateResearchContext({ subject: { id: term, type: "phrase", label: term, href: `/research?tool=els&q=${encodeURIComponent(term)}` }, selection: null, lens: "els" });
  };
  const entryTerm = clean(researchLoad?.term || savedRecord.row?.search_term || (loadsDismissed ? "" : sharedMatrix.loadItem?.term || findingJourneyLoad?.term)
    || params.get("term") || params.get("q") || "");
  useEffect(() => { ownSubject(entryTerm); }, [entryTerm]); // eslint-disable-line react-hooks/exhaustive-deps
  // A finding or a shared matrix from the address applies once. After the person searches, it must not load again over that search
  // (it did when its data arrived late); a new address applies again.
  useEffect(() => { setLoadsDismissed(false); }, [findingId, location.hash]);
  const beginSearch = (kind, payload, origin) => {
    setSearchRevision(value => value + 1);
    if (origin !== "user") return;
    pendingProbeRef.current = null; setResearchProbe(null); setExactStatus("idle");
    setResearchLoad(null); setLoadsDismissed(true);
    if (directSavedOpen && !publication) setParams(current => {
      const next = new URLSearchParams(current);
      next.delete("cipher");
      next.delete("record");
      next.set("mode", workspaceMode);
      return next;
    });
    ownSubject(payload?.axis || payload?.term || payload?.terms?.[0]);
  };

  useEffect(() => {
    if (elsState.loading || elsState.blocked || !replayKey) {
      setReplay({ loading: false, state: "CONTEXT_REQUIRED", result: null, traceId: null, error: null });
      return undefined;
    }

    let alive = true;
    setReplay({ loading: true, state: "VERIFYING", result: null, traceId: null, error: null });
    verifyEls2029Selection(selection, (body) => supabase.functions.invoke("els-search-bridge", { body }))
      .then((verified) => {
        if (!alive) return;
        setReplay({
          loading: false,
          state: verified.state,
          result: verified.result,
          traceId: verified.traceId,
          error: verified.error,
        });
      })
      .catch((error) => {
        if (!alive) return;
        setReplay({
          loading: false,
          state: "FAILED",
          result: null,
          traceId: null,
          error: String(error?.message || error || "bridge_error"),
        });
      });
    return () => { alive = false; };
  }, [replayKey, elsState.loading, elsState.blocked]); // replayKey fully identifies the bounded request

  const replayProjection = useMemo(
    () => projectEls2029Result(replay.result),
    [replay.result]
  );
  const replayLayers = useMemo(
    () => projectEls2029Layers(replayProjection),
    [replayProjection]
  );
  const exactReplayReady = Boolean(replayRequest);
  const replayMatched = replay.state === "MATCH";
  const layeredReady = replayLayers?.contract === "els_2029_layers_v1"
    && Array.isArray(replayLayers.layers)
    && replayLayers.layers.length > 0;
  const profileModel = useMemo(() => projectElsMatrixProfile({
    profile: matrixProfile,
    replayMatched,
    researchSignal: layeredReady ? "WARM" : "COLD",
    razielAvailable: replayMatched && layeredReady,
  }), [matrixProfile, replayMatched, layeredReady]);
  const guidedProfile = profileModel.profile === ELS_MATRIX_PROFILE.GUIDED;
  const advancedResearchProfile = profileModel.profile === ELS_MATRIX_PROFILE.RESEARCH;
  const researchProfile = profileModel.profile !== ELS_MATRIX_PROFILE.CLASSIC;
  const guidedRunActive = guidedProfile && researchLoad?.guidedDiscovery === true;

  useEffect(() => {
    if (!publication) applySeo({ title: "הצופן התנ״כי — חיפוש דילוגי אותיות בתורה", description: "חפשו מילה בדילוגי אותיות (ELS) בתורה, ראו אותה במטריצה וקראו את הפסוקים שסביבה.", path: "/code", noindex: location.search !== "" });
    research.updateResearchContext?.({ lens: "els" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadingSavedMatrix = pendingPoster && !library
    ? <div className="els29-matrix-entry-loading" role="status"><ElsSavedPoster2029 src={pendingPoster} className="els29-saved-poster" alt="תמונת המטריצה השמורה" eager /><strong>קורא את פרטי הצופן…</strong></div>
    : <FrameState kind="loading" title="טוען את הצופן השמור" progress={{ phase: "קורא את פרטי הצופן" }}>הממצאים והגדרות המטריצה נטענים.</FrameState>;

  if (elsState.loading) {
    if (publication) return loadingSavedMatrix;
    return <Sod2029Shell introVariant={library ? "none" : "compact"} wide help="els" surface="els" symbol="✦" eyebrow="הצופן התנ״כי · חיפוש ומחקר" title="ELS" description={ELS_DESCRIPTION}>
      <FrameState kind="loading" title="טוען את מצב ELS" progress={{ phase: "בודק את מצב היכולת הקנוני", compact: true }}>המערכת מוודאת שהיכולת זמינה לפני פתיחת סביבת המחקר.</FrameState>
    </Sod2029Shell>;
  }

  if (elsState.blocked) {
    if (publication) return <FeatureClosedNotice state={elsState} title="הצופן התנ״כי" to="/codes" />;
    return <Sod2029Shell introVariant={library ? "none" : "compact"} wide help="els" surface="els" symbol="✦" eyebrow="הצופן התנ״כי · חיפוש ומחקר" title="ELS" description={ELS_DESCRIPTION}>
      <FeatureClosedNotice state={elsState} title="ELS" to="/world" />
    </Sod2029Shell>;
  }

  const openedSavedPage = directSavedOpen && !library && !guidedProfile && Boolean(savedRecord.row);
  const exactPublicPage = openedSavedPage && savedRecord.row.status === "published"
    && savedRecord.row.visibility === "public" && hasExactSavedMatrix(presentationMatrix);
  const unifiedWorkspace = compactLayoutRequested && reviewLayout === "research-flow" && !library && !guidedProfile;
  const compactWorkspace = compactLayoutRequested && (exactPublicPage || (unifiedWorkspace && openedSavedPage));
  const matrixFirst = compactWorkspace || (matrixReview && reviewLayout === "matrix-first"
    && exactPublicPage && !researchProfile);
  const normalLayoutParams = new URLSearchParams(params);
  normalLayoutParams.set("layout", "standard");
  normalLayoutParams.delete("intro");
  const workspaceTools = <>
    {!library ? <ElsConstructionNotice2029 /> : null}
    {!library ? <nav className="els29-mode-selector" aria-label="מצבי הצופן התנ״כי">
      <ElsMatrixProfileSwitch profile={matrixProfile} onChange={setMatrixProfile} allowed={guidedVisible ? null : [ELS_MATRIX_PROFILE.RESEARCH, ELS_MATRIX_PROFILE.CLASSIC]} />
      {savedRecord.row ? <button data-action-id="els.new" className="sod29-action" type="button" onClick={() => { setMatrixProfile(guidedVisible ? ELS_MATRIX_PROFILE.GUIDED : ELS_MATRIX_PROFILE.RESEARCH);setParams({}); }}>חיפוש חדש</button> : null}
    </nav> : null}
    {!library ? <ElsModeHelp2029 profile={matrixProfile} /> : null}
  </>;
  const recentCiphers = <ElsRecentCiphers2029 onOpen={openCipher} onLibrary={showLibrary} workspaceMode={workspaceMode}
    collapseSignal={searchRevision} revision={savedRevision} enabled={!library} strip={compactWorkspace || unifiedWorkspace}
    activityStrip={unifiedWorkspace} workspaceHref={workspaceHref} />;
  const compactProfiles = compactWorkspace ? <ElsMatrixProfileSwitch compact profile={matrixProfile} onChange={setMatrixProfile}
    allowed={[ELS_MATRIX_PROFILE.CLASSIC, ELS_MATRIX_PROFILE.RESEARCH]} /> : null;
  const recordDetails = savedRecord.row ? <section className="els29-saved-record" aria-label="פרטי הצופן השמור">
      <h2>{savedRecord.row.title || savedRecord.row.search_term}</h2>
      {savedRecord.row.description ? <p>{savedRecord.row.description}</p> : null}
      {!hasExactSavedMatrix(presentationMatrix) ? <>
        <p role="status">צופן ותיק: המיקום המקורי לא נשמר במלואו. המטריצה מחפשת מחדש לפי המונח והדילוג; היא אינה שחזור מדויק של התמונה הישנה.</p>
        {savedRecord.row.image_url ? <details><summary>התמונה המקורית שנשמרה</summary><img src={savedRecord.row.image_url} alt="התמונה המקורית של הצופן השמור" /></details> : null}
      </> : null}
    </section> : null;

  const publicationDetailHref = savedRecord.row?.slug && savedRecord.row.visibility === "public"
    && (savedRecord.row.status === "published" || savedRecord.row.self_published)
    ? `/codes/${encodeURIComponent(savedRecord.row.slug)}` : null;
  const engineSurface = <section
    className={`sod29-section els29-engine-surface${matrixFirst || unifiedWorkspace ? " els29-matrix-first-surface" : ""}`}
    aria-label={guidedProfile ? "תוצאות הגילוי המודרך" : "סביבת המחקר של הצופן"}
    data-els-classic-2029="native-v1"
  >
    {/* Native Classic consumes only governed state emitted by the one canonical Tzofen engine.
        The same iframe instance remains mounted as an engine-only bridge and can be revealed
        as the parity fallback for capabilities that have not yet been ported to 2029. */}
    <ElsNativeWithRaziel razielSession={razielSession} researchContext={context} projection={replayProjection} layers={replayLayers} planSummary={automaticSummary} replayReady={replayMatched && layeredReady}
      initialSeed={discoveryId || savedRecord.row || legacyMatrix || sharedMatrix.present || location.state?.elsReadingReturnTurnId || location.state?.elsResearchReturnTaskId ? "" : classicSeed} matrix={presentationMatrix || legacyMatrix}
      active={!library && (!guidedProfile || researchLoad?.guidedDiscovery === true || directSavedOpen)}
      advancedSearchRequestKey={location.state?.elsResearchReturnTaskId && location.state.elsResearchReturnTaskId === research.elsResearchOperation?.task?.id ? location.key : null}
      researchProfile={researchProfile} guidedProfile={guidedProfile} researchLoad={researchLoad || (savedRecord.row || loadsDismissed ? null : sharedMatrix.loadItem || findingJourneyLoad)} researchProbe={researchProbe} onResearchProbeResult={receiveExactSkip} onResearchLoadError={() => setExactStatus("failed")}
      publicClassic={publicClassic} discoveryId={discoveryId} matrixFirst={matrixFirst} meetingPreview={matrixFirst && !compactWorkspace && params.get("intro") === "meeting"}
      compactWorkspace={compactWorkspace} compactProfiles={compactProfiles} unifiedWorkspace={unifiedWorkspace}
      matrixOpenKey={!publication && unifiedWorkspace && savedRecord.row ? `${savedRecord.row.id}:${openRevision}` : null}
      publicationEntry={fromPublication && savedRecord.row?.id === recordId && savedRecord.row.visibility === "public"} publicationPoster={publicPoster}
      onResearchProfileChange={value => setMatrixProfile(value ? ELS_MATRIX_PROFILE.RESEARCH : ELS_MATRIX_PROFILE.CLASSIC)}
      researchContinuation={unifiedWorkspace && exactPublicPage && CipherAnchors2029 ? captureReturn => <React.Suspense fallback={<p role="status">טוען את העוגנים…</p>}>
        <CipherAnchors2029 row={presentationMatrix} unifiedReview captureReturn={captureReturn} />
      </React.Suspense> : null}
      unifiedReturn={unifiedWorkspace && location.state?.sodEntryArrival === "exact_return" ? research.context?.dimensions : null}
      advancedSearch={!isAdmin && registeredAdvanced ? <ElsRegisteredAdvanced2029 key={user.id}
        onLoad={item => { pendingProbeRef.current = null; setResearchProbe(null); setExactStatus("idle"); setResearchLoad(item); }} /> : !isAdmin ? null : <ElsAdvancedSearch2029
        researchOrigin={replayMatched && layeredReady ? { ...context?.selection, corpusId: replayProjection?.corpusId } : null}
        exactStatus={exactStatus} onExactSkip={requestExactSkip} deriveCanonicalForms={deriveCanonicalForms} onPlanSummary={setAutomaticSummary}
        onLoad={item => { pendingProbeRef.current = null; setResearchProbe(null); setExactStatus("idle"); setResearchLoad(item); }} />}
      formsPreviewRequest={formsPreviewRequest} onFormsPreviewResult={receiveFormsPreview}
      onResearchRestore={item => { pendingProbeRef.current = null; setResearchProbe(null); setExactStatus("idle");
        setResearchLoad({ ...item, researchNonce: crypto.randomUUID() }); }}
      onSearchStart={beginSearch} onSaved={row => {
        setSavedRevision(value => value + 1);
        if (row?.id) setSavedRecord(current => current.row?.id === row.id ? { ...current, row } : current);
      }} />
  </section>;

  if (publication) return savedRecord.loading ? loadingSavedMatrix
    : savedRecord.error ? <FrameState kind="error" title="המטריצה אינה זמינה כרגע"><p>אפשר לחזור לפרטי הצופן ולנסות שוב.</p></FrameState>
    : engineSurface;

  return <Sod2029Shell
    introVariant={library || (matrixFirst && !unifiedWorkspace) ? "none" : "compact"}
    wide
    help="els"
    surface="els"
    symbol="✦"
    eyebrow={unifiedWorkspace ? undefined : "הצופן התנ״כי · חיפוש ומחקר"}
    title={unifiedWorkspace ? "הצופן התנ״כי" : "ELS"}
    description={unifiedWorkspace ? undefined : ELS_DESCRIPTION}
  >
    <RoyalGaugeSlot2029 screen="els" />
    <div style={{display:"contents"}} onClickCapture={event=>captureElsUi(event,{mode:workspaceMode,isAdmin})} onChangeCapture={event=>captureElsUi(event,{mode:workspaceMode,isAdmin})}>
    {library ? <ElsSavedLibrary2029 view={library === "mine" ? "mine" : "public"}
      onView={showLibrary} onClose={closeLibrary} onOpen={openCipher} workspaceMode={workspaceMode} /> : null}
    {unifiedWorkspace ? <div className="els29-unified-opening">{recentCiphers}</div> : null}
    {!matrixFirst && !unifiedWorkspace ? workspaceTools : null}
    {workspaceVisited && (!library || !savedRecord.error) ? savedRecord.loading ? loadingSavedMatrix
      : savedRecord.error ? <FrameState kind="error" title="הצופן אינו זמין">ייתכן שהקישור אינו נכון או שנדרשת התחברות לחשבון ששמר אותו. <button data-action-id="els.mine" type="button" className="sod29-action" onClick={() => showLibrary("mine")}>הצפנים שלי</button></FrameState>
      : <div hidden={!!library} className={compactWorkspace ? "els29-compact-workspace" : undefined}>
    {findingNotice ? <p role="status">{findingNotice}</p> : null}
    {sharedMatrix.present ? <p role="status">{sharedMatrix.loadItem ? "מטריצה משותפת: המופע והסימונים נבדקים מחדש במנוע לפני הצגתם." : "קישור המטריצה אינו תקין או גדול מדי. בקשו קישור חדש."}</p> : null}
    {!matrixFirst ? <>{unifiedWorkspace ? null : recentCiphers}{recordDetails}</> : null}
    {compactWorkspace && !unifiedWorkspace ? recentCiphers : null}
    <div className="els29-guided-workspace" data-els-guided-workspace="separate-v1" data-run-state={guidedRunActive ? "active" : "entry"}
      data-els-guided-tools="single-window-v1" hidden={!guidedProfile || directSavedOpen}>
      <ElsGuidedDiscovery2029 onPlanSummary={setAutomaticSummary}
        onPlan={({ story, scope }) => razielSession?.submitElsGuidedPlan
          ? razielSession.submitElsGuidedPlan({ story, scope })
          : Promise.resolve({ ok: false, error: "raziel_session_unavailable" })}
        onReset={() => setResearchLoad(current => current?.guidedDiscovery === true ? null : current)}
        onLoad={item => { pendingProbeRef.current = null; setResearchProbe(null); setExactStatus("idle"); setResearchLoad(item); }} />
      <aside className="els29-guided-promise" aria-label="מה יחזור מהגילוי" hidden={guidedRunActive}>
        <article><span>א</span><div><strong>ציר מדויק</strong><small>מופעים שאומתו — לא השערה.</small></div></article>
        <article><span>ב</span><div><strong>חיבורים חזקים</strong><small>קרבה, הקבלה וחזרה לפני רעש.</small></div></article>
        <article><span>ג</span><div><strong>מקור ופסוקים</strong><small>פתיחה וחזרה לאותו ממצא בדיוק.</small></div></article>
      </aside>
    </div>
    <section className={`sod29-focus-stage${guidedProfile ? " els29-guided-result-stage" : ""}`} data-els-2029-surface="v1"
      hidden={guidedProfile && !directSavedOpen && researchLoad?.guidedDiscovery !== true}
      {...(researchProfile ? { "data-els-research-composition": "v1" } : {})}
      {...(guidedProfile ? { "data-els-guided-composition": "v1" } : {})}>
      {!matrixFirst && !unifiedWorkspace ? <div className="sod29-section-head">
        <div>
          <div className="sod29-kicker">{guidedProfile ? "גילוי מודרך" : advancedResearchProfile ? "סביבת המחקר" : "כלי המחקר הקלאסי"}</div>
          <h2>{researchProfile
            ? guidedProfile ? "חבילת הגילוי" : (subject?.label ? "מחקר ELS סביב " + subject.label : "מחקר דילוגי אותיות")
            : "הצופן הקלאסי"}</h2>
          <div className="sod29-muted">
            {guidedProfile
              ? "הציר, המופעים והחיבורים המאומתים נאספים כאן. המטריצה נשארת כלי בדיקה שנפתח רק לפי בקשה."
              : advancedResearchProfile ? (subject
                ? "חפשו מונח או הצלבה, עיינו במקור ושמרו את הממצאים להמשך."
                : "התחילו בחיפוש. המטריצה, הצבעים והבחירות נשמרים במעבר בין מחקר לקלאסי.")
              : "חיפוש ישיר וסימוני צבע על טקסט התורה. הממצאים נשמרים להמשך עבודה."}
          </div>
        </div>
        <ElsActiveContext research={research} context={context} />
      </div> : null}

      {unifiedWorkspace && publicationDetailHref ? <div className="els29-publication-return r29">
        <Link data-action-id="els.publication" className="r29-btn is-quiet" to={publicationDetailHref}><NavigationIcon2029 name="back" />חזרה לפרטי הצופן</Link>
      </div> : null}
      {engineSurface}



      <details className="sod29-els-research-details" hidden={!advancedResearchProfile || publicClassic}>
        <summary>פרטי מחקר מתקדמים · חלק מהפעולות עדיין לא פעילות</summary>
      {advancedResearchProfile ? <div className="sod29-els-architecture">
        <div className="sod29-els-matrix-stage">
          <div style={{ width: "100%" }}>
            <div className="sod29-kicker">SEMANTIC LOCUS</div>
            <h3 style={{ marginTop: 6 }}>{elsSelection ? "מופע ELS נבחר" : "טרם נבחר מופע ELS"}</h3>
            <p className="sod29-muted">
              {elsSelection
                ? "הבחירה היא projection על occurrence קיים. המשטח שומר זהות, provenance ו־return context; renderer עתידי יכול להשתנות בלי לשנות את הממצא."
                : "המנוע וה־renderer מופרדים. כשיגיע Result Bundle קנוני, אותו occurrence יוכל להופיע ב־DOM, Matrix, שכבות או 3D בלי חישוב אמת נוסף."}
            </p>

            <div className="sod29-actions" style={{ justifyContent: "center", flexWrap: "wrap" }}>
              <span className="sod29-chip">Character Identity</span>
              <span className="sod29-chip">Textual Occurrence</span>
              <span className="sod29-chip">Glyph Representation</span>
              <span className="sod29-chip">Rendering Instance</span>
            </div>

            <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
              <StateRow label="Subject / Anchor" value={subject?.label || "נדרש הקשר מחקר"} state={subject ? "ready" : "building"} />
              <StateRow label="Occurrence locator" value={locator || "ממתין לבחירת locus"} state={locator ? "ready" : "building"} />
              <StateRow
                label="Exact replay request"
                value={
                  !exactReplayReady ? "נדרש term + corpus + start + skip + direction"
                    : replay.loading ? "מאמת occurrence מול המנוע הקנוני…"
                    : replayMatched ? "MATCH · occurrence אומת בשרת"
                    : replay.state === "CONTEXT_REQUIRED" ? "מוכן לאימות כשיגיע locus מלא"
                    : replay.state + (replay.error ? " · " + replay.error : "")
                }
                state={replayMatched ? "ready" : "building"}
              />
              <StateRow
                label={researchProfile ? "2D / 2.5D projection feed" : "Classic 2D projection"}
                value={layeredReady ? (researchProfile ? "canonical replay → projection → layers → renderer" : "אותו replay מאומת · תצוגה ישירה ללא הרחבת מחקר") : "אין occurrence מאומת להקרנה"}
                state={layeredReady ? "ready" : "building"}
              />
              <StateRow
                label="Journey continuity"
                value={journey?.id ? "פעיל · " + (clean(journey.kind) || "journey") : "אותו Research Context מוכן למסלול"}
                state={journey?.id ? "ready" : "building"}
              />
            </div>

            <Els2029Representation layers={replayLayers} profile={matrixProfile} />
          </div>
        </div>

        {advancedResearchProfile ?         <aside className="sod29-inspector">
          <div className="sod29-kicker">FOUNDATION → PROJECTION</div>
          <h3 style={{ marginTop: 5 }}>מה המשטח רשאי לעשות</h3>
          <div className="sod29-divider" />
          <div className="sod29-muted">Truth</div><b>לצרוך occurrence קנוני · לא לחשב אותו מחדש</b>
          <div className="sod29-divider" />
          <div className="sod29-muted">Context</div><b>לשמור Anchor · selection · Journey · exact return</b>
          <div className="sod29-divider" />
          <div className="sod29-muted">Spatial</div><b>Matrix / layers / 3D הם representation בלבד</b>
          <div className="sod29-divider" />
          <div className="sod29-muted">Evidence</div><b>קרבה חזותית אינה מעלה Truth או Independence</b>
        </aside> : null}
      </div> : null}


      {advancedResearchProfile ?       <section className="sod29-section" aria-label="ELS adaptive action slots" style={{ marginTop: 18 }}>
        <div className="sod29-section-head">
          <div>
            <div className="sod29-kicker">ADAPTIVE ACTION SLOTS</div>
            <h2>אותו ממצא · עומקים שונים</h2>
          </div>
          <span className="sod29-chip">NO EXPENSIVE I/O</span>
        </div>
        <div className="sod29-actions" style={{ flexWrap: "wrap" }}>
          <ElsRazielEntry
            researchContext={context}
            projection={replayProjection}
            layers={replayLayers}
            planSummary={automaticSummary}
            ready={replayMatched && layeredReady}
          />
          <span className="sod29-chip">Neighborhood · BUILDING</span>
          <span className="sod29-chip">Axis Continuation · BUILDING</span>
          <span className="sod29-chip">Spatial · BUILDING</span>
          <span className="sod29-chip">Deep Research · BUILDING</span>
        </div>
        <p className="sod29-muted" style={{ marginTop: 12 }}>
          Neighborhood / Axis Continuation נשמרים כאן כנקודות הרחבה בלבד. חוקי האינטליגנציה שלהם ייקבעו מאוחר יותר מתוך דוגמאות מחקר אמיתיות, בלי לחסום את G3.
        </p>
      </section> : null}
      </details>
    </section>
    {matrixFirst || unifiedWorkspace ? <div className="els29-matrix-first-followup">
      {matrixFirst && recordDetails ? <details><summary>פרטי הצופן</summary>{recordDetails}</details> : null}
      <details><summary>ספרייה ומצבי מחקר</summary>{workspaceTools}{compactWorkspace || unifiedWorkspace ? null : recentCiphers}
        <ElsActiveContext research={research} context={context} />
      </details>
      <a data-action-id="els.layout" className="sod29-action" href={location.pathname + "?" + normalLayoutParams + location.hash}>השוואה לתצוגה הרגילה</a>
    </div> : null}
    </div> : null}
    </div>
    <RoyalGaugeSlot2029 screen="els" drawing={WallLine337} source="cipher" />
    <RoyalGaugeSlot2029 screen="ciphers" />
  </Sod2029Shell>;
}
