import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext.jsx";
import { track, getVisitorId } from "../lib/tracking.js";
import { saveMatrix, saveMatrixAnon, getSavedMatrices, getMatrixById, moderateMatrix } from "../lib/elsMatrices.js";
import { elsMatrixLoadKey, savedMatrixToItem, savedMatrixMatchesAxis, elsAxisReadingMatches } from "../lib/elsSavedMatrix.js";
import { addContribution } from "../lib/contributions.js";
import { supabase } from "../lib/supabase.js";
import { thumb } from "../lib/img.js";
import { newInteractionId, safeInteractionId } from "../lib/research/interactionCorrelation.js";
import SubscribeGate from "./SubscribeGate.jsx";
import { useUniversalWorkspace } from "../lib/research/useUniversalWorkspace.js";
import { elsStateToUniversalFindings } from "../lib/research/universalFinding.js";
import { matrixImageReceipt } from "../lib/elsMatrixImage.js";
import { makeJourneySnapshot } from "../lib/elsJourney.js";

// 🔠 הצופן התנ״כי — כלי דילוגי-האותיות (ELS) העצמאי, מוטמע כ-iframe מ-public/tzofen.html.
// דפוס זהה ל-heichal.html. מקור-יחיד: אותו כלי ב-/code (מלא) ובהיכל (/research?tool=els).
//
// 🔐 שער-הרשמה (החלטת צוריאל): לא-רשום → עד 5 חיפושים רגילים · חיפוש-מוצלב = לרשומים בלבד.
//    רשום/אדמין → ללא הגבלה. הכלי (iframe) אוכף את הספירה ופולט postMessage; העוטף כאן:
//    (1) מעדכן את דרגת-המשתמש לכלי, (2) רושם כל חיפוש דרך track הקיים (events/visitor_events —
//    בלי טבלה מקבילה), (3) מציג את SubscribeGate בהטמעה הישנה בלבד. חוויית 2029 מטפלת בחשבון באתר.
// 🧬 GAP-5 reproducibility envelope (Pass 3, els_pass3_engine_detail_population) — תוספתי-בלבד,
//    אף פעם לא מחליף/דורס את שדות-הזהות הקנוניים (corpus_id/term_norm/scope/direction/skip_distance/
//    start_index, נגזרים בשרת). בונה מ-lastStateRef.current (elsState() האחרון, כבר-נעקב מ-Pass 1)
//    + מהודעת-השמירה עצמה (d). form=null: לא ניתן-לגזירה כרגע במעבר מלוח-FORMS לחיפוש-רגיל (פער מתועד).
const ENGINE_PROFILE_VERSION = "els-tzofen-2026-08-24-pass2";
function buildEngineDetail(d, s) {
  if (!s || s.status !== "ok") return null;
  return {
    engineVersion: ENGINE_PROFILE_VERSION,
    corpus: (d.scope || s.scope) === "tanakh" ? "tanakh_letters" : "torah_stream",
    geometry: s.geometry ? { ...s.geometry, ctxR: s.ui?.ctxR ?? null } : null,
    occurrence: s.occurrence || null,
    searchParams: { cap: 4000 },
    form: null,
    ranking: s.provenance?.quality ? { quality: s.provenance.quality } : null,
    sampling: { policy: "scopeRange-dispersal-v1", capped: !!s.occurrence?.capped },
  };
}

// ממפה שורת els_records לפריט שהכלי מבין (loadMatrix)
// 🧭 direction identity (GAP-5 restore fix): m.direction משתמש באותה מילון "fwd"/"back" שהמנוע כותב
//    (els-code.template.html performSaveToGallery, אחרי התיקון). שורות ישנות שנשמרו לפני התיקון
//    (direction="down" תמיד, מ-h.skip<0 שהיה ענף-מת) לא מתורגמות ל-dir מומצא — dir נשאר null ו-
//    loadMatrix() נופל ל-fallback הקיים שלו (item.skip בלבד, ללא שינוי-התנהגות לנתונים-ישנים-ודו-משמעיים).
function rowToItem(m) {
  if (!m) return null;
  return { ...savedMatrixToItem(m), image: thumb(m.image_url, 200) || "" };
}

// 🛰️ onState — מקבל-המצב של Work Area. ה-iframe הוא **מקור-העובדות**; ה-host רק מקבל אותן.
//    ⛔ אין כאן לוגיקת ELS, אין adapter למנוע אחר, ואין TzofenLabEmbed — אותו iframe בדיוק.
// 🌉 hiddenBridge — סמן-כוונה מפורש (לא הסקה מ-CSS off-screen) לגשר-נסתר/פרוגרמטי (כגון Surface v2
//    ב-/lab/els) שמפעיל את המנוע ברקע בלי אינטראקציה חזותית של המשתמש. משפיע רק על שני דברים:
//    (1) loading="eager" במקום "lazy" (אחרת iframe מוזז-מחוץ-למסך לעולם לא נטען בדפדפן אמיתי);
//    (2) פרמטר ?bridge=hidden ב-src, שהמנוע קורא כדי לדלג *רק* על חלון-ההדרכה החד-פעמית לריצה הזו
//    (בלי לשמור tzofen_onboarded_v1, בלי להשפיע על הטמעות-גלויות). ⛔ אינו נוגע בשער
//    tier/auth/quota/הרשמה (SubscribeGate) — אלה נשארים בדיוק כפי-שהם, לרשומים/אנונימי כרגיל.
// experience2029 is a stable product scope, independent of which projection is visible. The engine
// omits legacy local search trials in this scope; actual auth tier and the canonical Edge bridge remain unchanged.
// onOperation receives request-scoped progress from that same engine (never inferred from a generic state tick).
// 📜 lensRequest/onLens — חוזה on-demand ל-Verse/Context Lens (וכל עדשה עתידית דומה): לא חלק מ-state.
//    lensRequest={lens,target} משודר לכלי כ-{type:"request-lens",...}; התשובה חוזרת דרך onLens (הודעת
//    {type:"lens",...} מהכלי) — קריאה בלבד, לא נוגעת ב-Finding/search/ranking. ⛔ אין Lens בכל state-tick.
// 🧭 journeyLoad/onLoadError — שחזור-מדויק (Pass 2, elsJourney.js): journeyLoad הוא ה-loadItem שמייצר
//    buildJourneyPromotion/buildJourneyRestore ({term,skip,start,dir,hitId,words,scope}) — נשלח לכלי
//    דרך *אותו* מסלול "load-matrix" הקיים (לא מסלול-טעינה שני), כי הכלי כבר יודע לקרוא את השדות האלה.
//    onLoadError נקרא כש-loadMatrix בכלי לא מצא את המונח/העוגן המדויק (postMessage type="load-error").
export default function TzofenEmbed({ seed = "", full = false, matrix = null, fromTopic = null, onQuality = null, onState = null, hiddenBridge = false, engineOnly = false, experience2029 = false, progressiveOpen = false, showResearchBusWhenHiddenBridge = false, onGate = null, onOnboardingRequired = null, onOperation = null, lensRequest = null, matrixWindowRequest = null, onLens = null, controlRequest = null, searchRequest = null, cancelRequest = null, findingsRequest = null, findingControlRequest = null, actionRequest = null, saveRequest = null, onSaveResult = null, workspaceRequest = null, onWorkspaceAdded = null, contextRequest = null, journeyLoad = null, onLoadError = null, exactSkipProbe = null, onExactSkipProbeResult = null, formsPreviewRequest = null, onFormsPreviewResult = null, onEngineReady = null }) {
  const { isAdmin, verified, user, profile } = useAuth();
  const navigate = useNavigate();
  const tier = isAdmin ? "admin" : verified ? "registered" : "anon";
  const iframeRef = useRef(null);
  const readyDocumentRef = useRef(null);
  const exactProbeRef = useRef(null);
  const searchDelivery = useRef(null);
  const sendSearch = useCallback((request) => {
    if (!request?.kind || !readyDocumentRef.current || readyDocumentRef.current !== iframeRef.current?.contentDocument) return;
    if (searchDelivery.current === request) return;
    searchDelivery.current = request;
    iframeRef.current?.contentWindow?.postMessage(
      { source: "sod-host", type: "native-search", request, requestId: request.seq }, window.location.origin);
  }, []);
  const engineRequestsRef = useRef(new Map());
  useEffect(() => () => { for (const controller of engineRequestsRef.current.values()) controller.abort(); engineRequestsRef.current.clear(); }, []);
  const lastKeyRef = useRef(null);   // זהות-הצופן שנטענה לאחרונה — מונע טעינה-חוזרת מיותרת (סרט חוזר) על שינויי-שדה
  const journeyKeyRef = useRef(null);
  const pendingLoadRef = useRef(null);
  const findingsRef = useRef({ id: null, sig: null });   // 🎯 חתימת-הממצאים — לשליחת update-findings בלי טעינה-מלאה
  const [gate, setGate] = useState(null); // { reason: 'limit' | 'cross' }
  const gateDialogRef = useRef(null);
  useEffect(() => {
    if (experience2029 || !engineOnly || !gate || verified) return;
    const dialog = gateDialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    const focusable = () => [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href], select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')];
    (focusable()[0] || dialog).focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setGate(null);
      } else if (event.key === "Tab") {
        const controls = focusable();
        const first = controls[0] || dialog, last = controls.at(-1) || dialog;
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
      }
    };
    dialog.addEventListener("keydown", onKeyDown);
    return () => {
      dialog.removeEventListener("keydown", onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [experience2029, engineOnly, gate, verified]);

  // 🔗 Research Bus — מסלול-Finding יחיד (research_bus_reconciliation, Pass 1): ה-iframe פולט elsState()
  //    בכל render (onMsg d.type==="state", למעלה); כאן רק נשמר ה-tick האחרון (ref, לא state — אין re-render
  //    על כל תו) לשימוש-בלחיצה בלבד. logHistory (ResearchProvider) ממשיך להיות גשר-היסטוריה/state נפרד —
  //    הכפתור כאן הוא ה-Finding-route היחיד (ELS-native → universalFinding adapter → addToResearch/cart).
  const lastStateRef = useRef(null);
  const [hasAxisFinding, setHasAxisFinding] = useState(false);
  const [addedToast, setAddedToast] = useState(false);
  const workspace = useUniversalWorkspace();
  const addAxisFinding = useCallback(() => {
    const d = lastStateRef.current;
    if (!d) return;
    const findings = elsStateToUniversalFindings(d, { inputRef: d?.axis?.hitId || null });
    const axisFinding = findings.find(f => f.view?.rendererHints?.role === "axis") || findings[0];
    if (!axisFinding) return;
    // 🧭 Research Journey (Pass 2): מצמיד snapshot מדויק-לשחזור (elsJourney.js makeJourneySnapshot)
    //    ל-projection של ה-Finding עצמו — לא store נפרד, לא טבלה נפרדת. הצילום עובר עם ה-Finding
    //    לתוך cart/research_items הקיים (Pass 1), ומאפשר בעתיד "פתח מחדש" מדויק דרך journeyLoad.
    const snap = makeJourneySnapshot(d, {});
    if (snap) axisFinding.projection = { ...axisFinding.projection, journeySnapshot: snap };
    // The same occurrence is one finding (its id is the engine's occurrence_id): saving it again in another spelling
    // (התשפז / התשפ״ז) keeps the spelling it was first saved with for display.
    const existing = [...workspace.findings, ...workspace.savedFindings, ...workspace.pinnedFindings].find(f => f?.id === axisFinding.id);
    if (existing?.subject) axisFinding.subject = existing.subject;
    workspace.upsertFinding(axisFinding);
    setAddedToast(true);
    onWorkspaceAdded?.();
  }, [workspace, onWorkspaceAdded]);
  useEffect(() => { if (!addedToast) return; const t = setTimeout(() => setAddedToast(false), 3200); return () => clearTimeout(t); }, [addedToast]);

  const src =
    "/tzofen.html?embed=1" + (seed ? "&q=" + encodeURIComponent(seed) : "") + (hiddenBridge ? "&bridge=hidden" : "") + (experience2029 ? "&experience=2029" : "");

  const postTier = useCallback(() => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { source: "sod-host", type: "tier", tier },
        window.location.origin
      );
    } catch { /* noop */ }
  }, [tier]);

  // עדכון דרגת-המשתמש לכלי בכל שינוי אימות (הרשמה מבטלת מיד את השער)
  useEffect(() => {
    postTier();
    if (verified) setGate(null);
  }, [postTier, verified]);

  // 📏 מסך-מלא: מכוונים את גובה ה-iframe בדיוק לחלל שמתחת לסרגל — כך הדף עצמו לא נגלל,
  //    ורק הכלי (iframe) נגלל בפנים → פס-גלילה אחד במקום שניים.
  useEffect(() => {
    if (!full) return;
    const el = iframeRef.current;
    const fit = () => {
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      el.style.height = Math.max(560, Math.round(window.innerHeight - top)) + "px";
    };
    fit();
    const timers = [setTimeout(fit, 150), setTimeout(fit, 500)];
    window.addEventListener("resize", fit);
    return () => { window.removeEventListener("resize", fit); timers.forEach(clearTimeout); };
  }, [full]);

  // תשובה לכלי (iframe) — למשל תוצאת שמירה-לענן
  const postToTool = useCallback((msg) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { source: "sod-host", ...msg }, window.location.origin);
    } catch { /* noop */ }
  }, []);

  // Queue explicit probes until this iframe document has registered its listener.
  // A retry uses a new requestId. Repeat ready pings are not new user actions.
  const sendExactSkipProbe = useCallback((request) => {
    if (!request) return;
    const document = iframeRef.current?.contentDocument;
    if (!document || readyDocumentRef.current !== document) return;
    const key = JSON.stringify(request), previous = exactProbeRef.current;
    if (previous?.key === key && (previous.completed || previous.document === document)) return;
    exactProbeRef.current = { key, document, requestId: request.requestId, completed: false };
    postToTool({ type: "probe-exact-skip", request });
  }, [postToTool]);

  // 🖼️ שולף את מטריצות-הענן המאושרות (els_records published) ומזרים אותן לכלי לגלריה
  const pushSavedMatrices = useCallback(async () => {
    try {
      const rows = await getSavedMatrices(60);
      const items = (rows || []).map(rowToItem).filter(Boolean);
      postToTool({ type: "saved-matrices", items });
    } catch { /* noop */ }
  }, [postToTool]);

  // 🎴 מעלה את כרטיס-הצופן (dataURL מהכלי) ל-Storage (bucket gallery, קריאה-ציבורית) → מחזיר URL קבוע.
  //    תמונת הפתיחה נשמרת ב-shapeUrl וגרסת השיתוף נשמרת ב-image_url.
  const uploadCipherCard = useCallback(async (dataUrl) => {
    try {
      const blob = await (await fetch(dataUrl)).blob();
      if (blob.type !== "image/png") return null;
      // Match the existing insert-only gallery policy. An identical rendition
      // (including author and title) has one stable address across save retries.
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
      const key = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
      const name = `sod1820/ciphers/c-${key.slice(0, 16)}-${key.slice(16, 28)}.png`;
      const { error } = await supabase.storage.from("gallery").upload(name, blob, { contentType: "image/png", upsert: false });
      const url = supabase.storage.from("gallery").getPublicUrl(name).data?.publicUrl;
      if (!url) return null;
      if (error) {
        if (!["Duplicate", "ResourceAlreadyExists"].includes(error.error || error.code)) return null;
        // A truncated key alone cannot establish identity in an insert-only gallery.
        const existing = await fetch(url, { credentials: "omit", redirect: "error", signal: AbortSignal.timeout(5000) });
        if (!existing.ok || existing.headers.get("content-type")?.split(";")[0] !== blob.type) return null;
        const bytes = await existing.arrayBuffer();
        if (bytes.byteLength !== blob.size) return null;
        const other = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        if (!other.every((byte, index) => byte === digest[index])) return null;
      }
      return url;
    } catch { return null; }
  }, []);

  // 💾 שמירת-מטריצה לענן (els_records) — קלאוד בלבד, בלי שמירה-למכשיר.
  //    אדמין → מתפרסם מיד · משתמש רשום → ממתין לאישור · אנונימי → נשמר עם visitor_id, ממתין לאישור.
  //    (החלטת צוריאל: גם לא-רשום יכול לשמור — הצופן נכנס לתור-האישור באדמין, לא מתפרסם מיד.)
  const [dossierPrompt, setDossierPrompt] = useState(false);   // 🎉 הצעת הכנת-תיק אחרי שמירה ראשונה (כניסה 1)
  const [savedToast, setSavedToast] = useState(null);          // 💾 אישור-שמירה חוזר עם קישור לדף-המחקר (כל שמירה)
  // 🔔 טוסט-השמירה נעלם לבד אחרי 7ש' (המשתמש עדיין יכול ללחוץ «לדף המחקר»)
  useEffect(() => { if (!savedToast) return; const t = setTimeout(() => setSavedToast(null), 7000); return () => clearTimeout(t); }, [savedToast]);
  const nativeSavedRowRef = useRef(null);
  useEffect(() => { nativeSavedRowRef.current = null; }, [matrix?.id]);
  const saveToCloud = useCallback(async (d) => {
    const native = d.nativeRequestId != null;
    const savedState = lastStateRef.current;
    if (native && (!experience2029 || d.nativeRequestId !== saveRequest?.seq)) return;
    const completeNative = (result) => onSaveResult?.({ requestId: d.nativeRequestId, ...result });
    if (native && (!user || savedState?.axis?.hitId !== saveRequest.axisHitId)) {
      completeNative({ ok: false, error: user ? "selection_changed" : "auth_required" }); return;
    }
    // G3 one-engine: a governed save needs the tool's last state to carry a canonical MATCH (defense in depth;
    // the tool already refuses to post `save` for an unverified occurrence).
    if (savedState?.verification?.state !== "MATCH") { postToTool({ type: "saved", ok: false }); if (native) completeNative({ ok: false, error: "verification_required" }); return; }
    try {
      let contextMatrix = nativeSavedRowRef.current || matrix;
      // Classic edit ids and route props are not proof of current access/visibility.
      // Resolve the saved row before rendering data can reach public Storage.
      const classicContexts = [];
      if (!native) {
        for (const id of new Set([matrix?.id, nativeSavedRowRef.current?.id].filter(Boolean))) {
          const row = await getMatrixById(id);
          if (!row?.visibility) throw new Error("save_context_unavailable");
          classicContexts.push(row);
          if (id === contextMatrix?.id) contextMatrix = row;
        }
      }
      const nrm = (s) => String(s || "").replace(/\s+/g, "").trim();
      const isReSave = native ? savedMatrixMatchesAxis(contextMatrix, savedState) : !!(contextMatrix?.id
        && nrm(d.term) === nrm(contextMatrix.search_term)
        && Math.abs(d.skip || 0) === (contextMatrix.skip_distance || 0)
        && (d.scope || "torah") === (contextMatrix.scope || "torah"));
      // An explicitly opened, owned private record must update its exact id. The
      // native draft upsert remains for a newly created record that has no route id.
      const nativeOpenedEditId = native && matrix?.id && savedMatrixMatchesAxis(matrix, savedState)
        && matrix.owner_user_id === user?.id && matrix.visibility === "private"
        && !matrix.self_published && matrix.status !== "published" ? matrix.id : null;
      const editId = native ? nativeOpenedEditId : (d.editId || (isReSave ? contextMatrix.id : null));
      let editMatrix = null;
      if (editId) {
        editMatrix = editId === contextMatrix?.id ? contextMatrix : await getMatrixById(editId);
        if (!editMatrix?.visibility) throw new Error("save_target_unavailable");
      }
      // The Classic bridge and cached page-only forms cannot opt into the library.
      const libraryConsent = native && saveRequest.isPublic === true && saveRequest.libraryConsent === "central_library_v1"
        && saveRequest.consentOwner === user?.id;
      if (native && saveRequest.isPublic === true && !libraryConsent) throw new Error("library_consent_required");
      const privateNative = native && saveRequest.isPublic !== true;
      // Switching to Classic is not consent to publish private research. Include
      // newly saved native rows, explicit edit targets and non-public contexts.
      const privateClassic = !native && [...classicContexts, editMatrix].some(row => row && row.visibility !== "public");
      const privateSave = privateNative || privateClassic;
      if (privateSave && !user) throw new Error("auth_required");
      if (editMatrix && classicContexts.some(row => row.id !== editMatrix.id
        && row.visibility !== "public" && !row.self_published && row.status !== "published")) {
        throw new Error("private_context_changed");
      }
      if (editMatrix && !isAdmin && editMatrix.owner_user_id !== user?.id && (privateSave || d.editId)) throw new Error("not_authorized");
      if (messageContextRef.current.user?.id !== user?.id
        || lastStateRef.current?.axis?.hitId !== savedState.axis?.hitId
        || lastStateRef.current?.scope !== savedState.scope) throw new Error("save_context_changed");
      const canUpdateNative = privateNative && contextMatrix?.owner_user_id === user?.id
        && contextMatrix?.visibility === "private" && !contextMatrix?.self_published
        && contextMatrix?.status !== "published" && savedMatrixMatchesAxis(contextMatrix, savedState);
      const priorMedia = editMatrix || (canUpdateNative ? contextMatrix : null);
      const title = (native ? saveRequest.title : null) || d.postTitle || d.term;
      const accountCredit = user ? profile?.display_name || profile?.username : d.author;
      let media;
      try {
        const { createElsPublicationMedia } = await import("./experience2029/elsMatrixCard2029.js");
        media = await createElsPublicationMedia({
          ...savedState, displayTitle: editId ? editMatrix.title || editMatrix.search_term : title,
          authorName: priorMedia?.author_name || accountCredit,
          axisReading: native ? saveRequest.axisReading : null,
        }, { privateSave, shelves: native });
      } catch { /* A missing canvas cannot block saving a verified finding. */ }
      if (messageContextRef.current.user?.id !== user?.id) throw new Error("save_context_changed");
      const [shapeUrl, shareUrl, miniUrl, libraryUrl] = privateSave ? [] : await Promise.all(
        [media?.shape, media?.image, media?.mini, media?.library].map(asset => asset ? uploadCipherCard(asset) : null),
      );
      if (messageContextRef.current.user?.id !== user?.id) throw new Error("save_context_changed");
      const imageUrl = shareUrl || (priorMedia?.image_url ? null : shapeUrl) || null;
      const positions = { ...(canUpdateNative ? (editMatrix || contextMatrix).positions : privateClassic ? editMatrix?.positions : {}), findings: d.findings || [], postUrl: d.postUrl || "", postTitle: d.postTitle || "",
        quality: d.quality || null, shapeUrl: shapeUrl || null,
        hideMain: !!d.hideMain, searchWindow: d.searchWindow || null, view: d.view || null };
      delete positions.mediaVariants;
      if (!privateSave && (miniUrl || libraryUrl)) {
        positions.mediaVariants = {
          ...(miniUrl ? { mini: miniUrl } : {}), ...(libraryUrl ? { library: libraryUrl } : {}) };
      }
      if (native && typeof saveRequest.axisReading === "string" && saveRequest.axisReading.length <= 200
        && elsAxisReadingMatches(savedState, saveRequest.axisReading)) positions.axisReading = saveRequest.axisReading;
      const engineDetail = buildEngineDetail(d, savedState);
      // Respect the existing 200k transport ceiling and keep image bytes out of findings.
      delete positions.matrixImage;
      const budget = 190000 - JSON.stringify([positions, engineDetail, title, d.desc]).length;
      positions.matrixImage = matrixImageReceipt(media, shapeUrl, {
        pageOnly: !native && !privateSave && !editId && !!user, budget,
      });
      // Native private saves retain the existing exact-identity upsert. Classic
      // updates retain server ownership/publication checks and never downgrade
      // a failed private update into a new public submission.
      if (editId) {
        const { error } = await supabase.rpc("update_els_matrix", {
          p_id: editId, p_positions: positions,
          p_image_url: imageUrl || null, p_description: d.desc || null,
          p_engine_detail: engineDetail,
        });
        if (!error) {
          postToTool({ type: "saved", ok: true, status: "updated" });
          if (native) {
            let row = null;
            try { row = await getMatrixById(editId); } catch { /* the update committed; use the verified target */ }
            if (row) nativeSavedRowRef.current = row;
            completeNative({ ok: true, id: editId, row: row || editMatrix, status: "updated" });
          }
          if (user) setSavedToast({ status: "updated" });   // 💾 קישור חוזר לדף-המחקר
          pushSavedMatrices();   // הצופן הקיים עודכן במקום → מרעננים את הגלריה בכלי
          return;
        }
        // עדכון נכשל: אם המשתמש התכוון *במפורש* לעדכן (editId מהכלי) — לא יוצרים כפילות שקטה, מדווחים כשל.
        if (d.editId || privateSave) { postToTool({ type: "saved", ok: false }); if (native) completeNative({ ok: false, error: "update_failed" }); return; }
        // אחרת (re-save היוריסטי לפי מונח/דילוג) → ממשיך לשמירה-חדשה/גרסה למטה
      }

      const common = {
        term: d.term, scope: d.scope || "torah",
        skip: d.skip != null ? Math.abs(d.skip) : null, direction: d.direction || null,
        // גרסה על צופן קיים (לא-אדמין) → מקושרת למקור כדי שהאדמין יראה «גרסה» ולא כפילות אקראית.
        positions: isReSave && !canUpdateNative ? { ...positions, variantOf: contextMatrix.id, variantOfSlug: contextMatrix.slug || null } : positions,
        // 📝 «מה רואים בצופן» — חובה שנאכפת בכלי; נשמר כ-description (p_note→description ב-RPC).
        title, note: d.desc || null, imageUrl,
        // 🆔 עוגן-הממצא 0-based (occ().start מהמנוע). `!= null` כי start=0 חוקי. corpus_id/term_norm נגזרים בשרת.
        startIndex: d.start != null ? d.start : null,
        engineDetail,
      };
      if (user) {
        const id = await saveMatrix({ ...common, isPublic: native ? saveRequest.isPublic === true : !privateSave,
          ...(libraryConsent ? { libraryConsent: saveRequest.libraryConsent } : {}), fromTopic: privateSave ? null : fromTopic || null });
        if (native) {
          let row = { id, search_term: d.term, title: common.title, scope: common.scope, skip_distance: common.skip,
            direction: common.direction, start_index: common.startIndex, corpus_id: savedState?.verification?.corpus_id,
            positions: common.positions, owner_user_id: user.id, visibility: privateNative ? "private" : null,
            status: privateNative ? "draft" : null, description: common.note };
          try { row = await getMatrixById(id) || row; } catch { /* retain the committed id if readback is temporarily unavailable */ }
          nativeSavedRowRef.current = row;
          postToTool({ type: "saved", ok: true, status: row.status || "saved" });
          completeNative({ ok: true, id, row, status: row.status || "saved" }); return;
        }
        const receipt = privateSave ? null : await getMatrixById(id).catch(() => null);
        const st = privateSave ? "draft" : receipt?.status === "pending" && isReSave ? "variant" : receipt?.status || "saved";
        postToTool({ type: "saved", ok: true, status: st });
        // 🎉 כניסה 1: אחרי השמירה הראשונה — מודל-חגיגה להכנת-תיק. אחרת: טוסט-שמירה חוזר עם קישור לדף-המחקר.
        let firstTime = false;
        try { firstTime = !localStorage.getItem("sod_dossier_prompted_v1"); if (firstTime) localStorage.setItem("sod_dossier_prompted_v1", "1"); } catch { /* noop */ }
        if (firstTime && !privateSave) setDossierPrompt(true); else setSavedToast({ status: st });
        if (st === "published") pushSavedMatrices();
      } else {
        // 👤 לא-רשום: שמירה עם visitor_id → «ממתין לאישור» (לא מתפרסם מיד)
        await saveMatrixAnon({ ...common, visitorId: getVisitorId(), authorName: d.author || null });
        postToTool({ type: "saved", ok: true, status: isReSave ? "variant" : "pending" });
      }
    } catch {
      postToTool({ type: "saved", ok: false });
      if (native) completeNative({ ok: false, error: "save_failed" });
    }
  }, [user, isAdmin, postToTool, pushSavedMatrices, fromTopic, uploadCipherCard, profile, matrix, experience2029, saveRequest, onSaveResult]);

  // Keep the listener registered through synchronous Research Bus renders during dispatch.
  // Read current props/callbacks without removing a listener before it receives that same event.
  const messageContextRef = useRef(null);
  messageContextRef.current = { onEngineReady, verified, experience2029, postTier, saveToCloud, user, pushSavedMatrices, matrix, postToTool, navigate, isAdmin, onQuality, onState, onGate, onOnboardingRequired, onOperation, onLens, lensRequest, matrixWindowRequest, searchRequest, findingsRequest, onLoadError, journeyLoad, progressiveOpen, saveRequest, onSaveResult, exactSkipProbe, onExactSkipProbeResult, formsPreviewRequest, onFormsPreviewResult };

  // האזנה להודעות הכלי: לחיצת-יד (ready→שולח דרגה) + רישום חיפושים + בקשת-שער + שמירה
  useEffect(() => {
    async function onMsg(e) {
      const { verified, experience2029, postTier, saveToCloud, user, pushSavedMatrices, matrix, postToTool, navigate, isAdmin, onQuality, onState, onGate, onOnboardingRequired, onOperation, onLens, lensRequest, matrixWindowRequest, searchRequest, findingsRequest, onLoadError, journeyLoad, progressiveOpen, saveRequest, onSaveResult, exactSkipProbe, onExactSkipProbeResult, formsPreviewRequest, onFormsPreviewResult } = messageContextRef.current;
      if (e.origin !== window.location.origin) return;
      // G3: origin alone is not enough — any same-origin window (other tab/iframe/script) could spoof the tool.
      // Accept only messages whose source is this component's own iframe window.
      const toolWin = iframeRef.current?.contentWindow;
      if (!toolWin || e.source !== toolWin) return;
      const d = e.data;
      if (!d || d.source !== "tzofen") return;
      if (d.type === "forms-preview-result") { onFormsPreviewResult?.(d); return; }
      if (d.type === "exact-skip-probe-result") {
        const probe = exactProbeRef.current;
        if (!exactSkipProbe || !probe || probe.completed || probe.document !== toolWin.document
          || probe.key !== JSON.stringify(exactSkipProbe) || d.requestId !== probe.requestId) return;
        probe.completed = true;
        onExactSkipProbeResult?.(d);
        return;
      }
      if (d.type === "engine-cancel") {
        for (const id of Array.isArray(d.requestIds) ? d.requestIds : []) engineRequestsRef.current.get(id)?.abort();
        return;
      }
      if (d.type === "engine-request") {
        const requestId = typeof d.requestId === "string" ? d.requestId.slice(0, 120) : "";
        const op = d.op === "page" || d.op === "verify" || d.op === "verify_batch" ? d.op : null;
        if (!requestId || !op) {
          if (requestId) postToTool({ type: "engine-result", requestId, ok: false, error: "invalid_request" });
          return;
        }
        if (engineRequestsRef.current.has(requestId)) return;
        const controller = new AbortController();
        engineRequestsRef.current.set(requestId, controller);
        try {
          const payload = d.payload && typeof d.payload === "object" ? d.payload : {};
          const { data, error } = await supabase.functions.invoke("els-search-bridge", {
            body: { ...payload, op, interaction_id: safeInteractionId(d.interactionId) || newInteractionId() },
            signal: controller.signal,
          });
          if (controller.signal.aborted) return;
          if (error) {
            const response = error.context;
            const status = response?.status;
            const failure = await response?.json?.().catch(() => null);
            const reason = status === 429 ? "rate_limited" : failure?.error === "backend_timeout" ? "backend_timeout"
              : status >= 500 ? "backend_error" : status === 403 ? "auth_required" : status ? "invalid_request" : "network_error";
            if (!controller.signal.aborted) postToTool({ type: "engine-result", requestId, ok: false, error: reason });
            return;
          }
          postToTool({
            type: "engine-result",
            requestId,
            ok: true,
            result: data?.result ?? null,
            trace_id: data?.trace_id ?? null,
            rate: data?.rate ?? null,
          });
        } catch {
          if (!controller.signal.aborted) postToTool({ type: "engine-result", requestId, ok: false, error: "network_error" });
        } finally {
          if (engineRequestsRef.current.get(requestId) === controller) engineRequestsRef.current.delete(requestId);
        }
        return;
      }
      if (d.type === "ready") {
        messageContextRef.current.onEngineReady?.();   // Operation Visibility Law: the opening meter ends when the engine says it is ready
        postTier();   // 🤝 הכלי מוכן — עונים לו בדרגת-המשתמש (סוגר את מרוץ-הטעינה: מנהל לא נחסם)
        // The tool retries ready until tier arrives. Replaying one-shot commands
        // on every ping can cancel the verification they just started. A real
        // iframe reload has a new Document even though its WindowProxy is stable.
        if (readyDocumentRef.current === toolWin.document) return;
        readyDocumentRef.current = toolWin.document;
        pushSavedMatrices();   // 🖼️ מזרים את מטריצות-הענן לגלריה בכלי
        // 🧭 Research Journey exact-reopen (ELS continuity gap-close): journeyLoad is a one-shot
        //    action, but if it was already set BEFORE the iframe finished loading (e.g. a page
        //    mounted straight into "?finding=<id>"), the effect below fired before the tool
        //    registered its message listener and the postMessage was silently dropped — same
        //    load race already handled for lensRequest just below. Resend it here too.
        if (journeyLoad || matrix) {
          const loadKey = elsMatrixLoadKey(matrix, journeyLoad);
          lastKeyRef.current = elsMatrixLoadKey(matrix);
          journeyKeyRef.current = journeyLoad ? loadKey : null;
          pendingLoadRef.current = loadKey;
          postToTool({ type: "load-matrix", item: journeyLoad || rowToItem(matrix), loadKey, progressiveOpen, interactionId: newInteractionId() });
        }
        sendExactSkipProbe(exactSkipProbe);
        if (formsPreviewRequest) postToTool({ type: "preview-forms-batch", requestId: formsPreviewRequest.requestId, expressions: formsPreviewRequest.expressions });
        // 📜 בקשת-Lens פעילה (למשל Verse) שנוצרה לפני שה-iframe סיים לטעון — נשלחת שוב עכשיו,
        //    אחרת ה-postMessage הראשון היה עלול לרדת לפני שהמנוע רשם את המאזין שלו (אותו מרוץ-טעינה).
        if (matrixWindowRequest) postToTool({ type: "request-lens", lens: "matrix-window", target: matrixWindowRequest });
        if (lensRequest) postToTool({ type: "request-lens", lens: lensRequest.lens, target: lensRequest.target || {} });
        sendSearch(searchRequest);
        if (Array.isArray(findingsRequest?.findings)) postToTool({ type: "update-findings", findings: findingsRequest.findings, requestId: findingsRequest.seq, foldSearch: findingsRequest.foldSearch, interactionId: findingsRequest.interactionId });
        return;
      }
      if (d.type === "state") {
        // 🛰️ תמונת-מצב מהמנוע (סריאליזציה בלבד — ראה elsState() ב-els-code.template.html).
        //    מועברת כמות-שהיא לצרכן. React לא מחשב ELS ולא נוגע בנתון.
        onState?.(d);
        // 🔗 Research Bus: שומרים את ה-tick האחרון לשימוש בכפתור «הוסף למחקר» (ref בלבד — בלי re-render).
        lastStateRef.current = d;
        setHasAxisFinding(d?.status === "ok" && d?.verification?.state === "MATCH" && !!d?.axis?.hitId);
        return;
      }
      if (d.type === "lens") {
        // 📜 תשובת-Lens on-demand (למשל verse-context) — קריאה בלבד, לא נוגעת ב-state/Finding.
        onLens?.(d);
        return;
      }
      if (d.type === "operation") {
        // Only engine acknowledgements drive search progress; React does not infer completion from state ticks.
        if (d.kind === "load" && d.requestId !== pendingLoadRef.current) return;
        onOperation?.(d);
        return;
      }
      if (d.type === "search") {
        try {
          track("els", (d.term || "").slice(0, 80),
            d.kind === "cross" ? "cross_search" : "search",
            { kind: d.kind, skip: d.skip || 0, scope: d.scope || "torah", uid: user?.id || null });
        } catch { /* noop */ }
      } else if (d.type === "save") {
        saveToCloud(d);
      } else if (d.type === "native-save-result" && d.requestId === saveRequest?.seq) {
        onSaveResult?.(d);
      } else if (d.type === "contribute" && d.slug) {
        // ➕ 1ב — שיתוף ממצא מתוך הכלי כתגובת-מחקר על הצופן הנוכחי (עץ אחד: לא צופן חדש, תרומה על הקיים).
        const words = Array.isArray(d.words) ? d.words.filter(Boolean) : [];
        if (!words.length) { postToTool({ type: "contributed", ok: false }); return; }
        const body = `🔭 מצאתי על קו-הצופן «${d.axis || ""}»: ${words.join(" · ")}`;
        addContribution({ intent: "חידוש", origin: "els", body, targetType: "els", targetId: d.slug, authorName: null })
          .then(() => postToTool({ type: "contributed", ok: true }))
          .catch(() => postToTool({ type: "contributed", ok: false }));
      } else if (d.type === "delete" && d.id) {
        // 🗑 מחיקת-צופן מהגלריה (אדמין בלבד) — הסתרה הפיכה (status=hidden) דרך moderate_els_matrix,
        //    ואז ריענון מיידי של מטריצות-הענן בכלי כך שהכרטיס נעלם.
        if (!isAdmin) { postToTool({ type: "deleted", ok: false }); return; }
        moderateMatrix(d.id, "hidden")
          .then(() => { postToTool({ type: "deleted", ok: true }); pushSavedMatrices(); })
          .catch(() => postToTool({ type: "deleted", ok: false }));
      } else if (d.type === "navigate" && typeof d.to === "string") {
        navigate(d.to);   // 📚 «כל הצפנים →» מהכלי → ניווט האתר לספריית /codes
      } else if (d.type === "quality" && d.quality && matrix?.id && isAdmin) {
        // 🏆 המשתמש חישב מונטה-קרלו על צופן שמור → צורבים את המד חזרה לרשומה (בלי כפילות),
        //    ומעדכנים מיד את ה-m של העמוד (onQuality) כך ש«רמת מחקר» וה-AI רואים את ה-MC בלי רענון-דף.
        try {
          // ⚠️ rpc מחזיר {error} (לא זורק) — בלי בדיקה onQuality היה נקרא גם כשהצריבה נכשלה,
          //    וה-MC "נראה שמור" עד רענון-דף שמגלה שנעלם. מעדכנים את ה-m רק על צריבה אמיתית.
          supabase.rpc("set_els_quality", { p_id: matrix.id, p_quality: d.quality })
            .then(({ error }) => { if (!error && onQuality) onQuality(d.quality); })
            .catch(() => { /* noop */ });
        } catch { /* noop */ }
      } else if (d.type === "gate") {
        if (!verified) {
          if (!experience2029) setGate({ reason: d.reason || "limit" });
          onGate?.(d);
        }
      } else if (d.type === "onboarding-required") {
        onOnboardingRequired?.(d);
      } else if (d.type === "load-error") {
        // 🧭 Research Journey (Pass 2): loadMatrix בכלי לא מצא את המונח/העוגן-המדויק (hitId/start+dir).
        if (!d.requestId || d.requestId === pendingLoadRef.current) onLoadError?.(d);
      }
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const workspaceSeqRef = useRef(null);
  useEffect(() => {
    if (!workspaceRequest || workspaceSeqRef.current === workspaceRequest.seq) return;
    workspaceSeqRef.current = workspaceRequest.seq;
    addAxisFinding();
  }, [workspaceRequest, addAxisFinding]);
  useEffect(() => {
    if (findingControlRequest) postToTool({ ...findingControlRequest, type: "native-finding-control" });
  }, [findingControlRequest, postToTool]);
  useEffect(() => {
    if (actionRequest) postToTool({ type: "native-action", action: actionRequest.action });
  }, [actionRequest, postToTool]);
  useEffect(() => {
    if (contextRequest) postToTool({ type: "native-context", delta: contextRequest.delta });
  }, [contextRequest, postToTool]);
  useEffect(() => {
    if (cancelRequest) postToTool({ type: "native-cancel", kind: cancelRequest.kind, requestId: cancelRequest.requestId, keepPartial: cancelRequest.keepPartial === true });
  }, [cancelRequest, postToTool]);

  // 📜 בקשת-Lens (Verse/Context וכל עדשה עתידית) — נשלחת בכל שינוי אמיתי של lensRequest (הפעלה/כיבוי,
  //    Finding-פעיל אחר). אין תדירות של state-tick — רק כשה-caller יוזם בקשה חדשה במפורש.
  useEffect(() => {
    if (!lensRequest) return;
    postToTool({ type: "request-lens", lens: lensRequest.lens, target: lensRequest.target || {} });
  }, [lensRequest, postToTool]);

  // A scan can cancel when the viewport moves. Send the layout on its own channel, so the cancel cannot replace it.
  useEffect(() => {
    if (matrixWindowRequest) postToTool({ type: "request-lens", lens: "matrix-window", target: matrixWindowRequest });
  }, [matrixWindowRequest, postToTool]);

  // 🎛️ Native Classic one-shot controls — presentation-only allowlist בתוך ה-Tzofen הקנוני.
  useEffect(() => {
    if (!controlRequest?.action) return;
    postToTool({ type: "native-control", action: controlRequest.action, value: controlRequest.value });
  }, [controlRequest, postToTool]);

  // 🔎 Native Classic search requests stay separate from presentation controls.
  // The iframe remains the only search executor and reuses its canonical auth/gate/ranking paths.
  useEffect(() => {
    sendSearch(searchRequest);
  }, [searchRequest, sendSearch]);

  // 🎯 Native findings edits reuse the existing update-findings path.
  // The tool normalizes, bounds, recomputes, recolors and emits the resulting governed state.
  useEffect(() => {
    if (!Array.isArray(findingsRequest?.findings)) return;
    postToTool({ type: "update-findings", findings: findingsRequest.findings, requestId: findingsRequest.seq, foldSearch: findingsRequest.foldSearch, interactionId: findingsRequest.interactionId });
  }, [findingsRequest, postToTool]);

  // A native save is sent once for its explicit user action.
  const saveSeqRef = useRef(null);
  useEffect(() => {
    if (!saveRequest || saveSeqRef.current === saveRequest.seq) return;
    saveSeqRef.current = saveRequest.seq;
    postToTool({ ...saveRequest, type: "native-save", requestId: saveRequest.seq });
  }, [saveRequest, postToTool]);

  // Saved record loading still uses the same mounted canonical engine.
  //    ⚠️ רק כשזהות-הצופן מתחלפת (id/מונח/דילוג/היקף) — לא על כל שינוי-שדה (סטטוס וכו'),
  //    אחרת שינוי-סטטוס היה מריץ מחדש את כל הצופן + סרט-הצופן ללא צורך.
  useEffect(() => {
    const savedKey = elsMatrixLoadKey(matrix), journeyKey = elsMatrixLoadKey(null, journeyLoad);
    const savedChanged = lastKeyRef.current !== savedKey, journeyChanged = journeyKeyRef.current !== journeyKey;
    lastKeyRef.current = savedKey;
    journeyKeyRef.current = journeyKey;
    const loadKey = journeyKey ? (journeyChanged && journeyKey) : (savedChanged && savedKey);
    if (!loadKey || !readyDocumentRef.current) return;
    pendingLoadRef.current = loadKey;
    postToTool({ type: "load-matrix", item: journeyLoad || rowToItem(matrix), loadKey, progressiveOpen, interactionId: newInteractionId() });
  }, [matrix, journeyLoad, progressiveOpen, postToTool]);

  useEffect(() => {
    if (!exactSkipProbe) { exactProbeRef.current = null; return; }
    sendExactSkipProbe(exactSkipProbe);
  }, [exactSkipProbe, sendExactSkipProbe]);

  useEffect(() => {
    if (!formsPreviewRequest) return;
    postToTool({ type: "preview-forms-batch", requestId: formsPreviewRequest.requestId, expressions: formsPreviewRequest.expressions });
  }, [formsPreviewRequest, postToTool]);

  // 🎯 ממצאים עודכנו בפאנל-הניהול (הוסר/נוסף ממצא) — מרעננים את הצביעה בכלי בלי לטעון-מחדש 2.2MB.
  //    דילוג על הטעינה-הראשונה של כל צופן (load-matrix כבר צובע); שולחים רק כשהחתימה משתנה על אותו id.
  useEffect(() => {
    if (!matrix) { findingsRef.current = { id: null, sig: null }; return; }
    const sig = JSON.stringify((matrix.positions?.findings || []).map(f => [f.t, f.color]));
    if (findingsRef.current.id !== matrix.id) { findingsRef.current = { id: matrix.id, sig }; return; }
    if (findingsRef.current.sig === sig) return;
    findingsRef.current.sig = sig;
    postToTool({ type: "update-findings", findings: matrix.positions?.findings || [] });
  }, [matrix, postToTool]);

  const gateTitle =
    gate?.reason === "cross" ? "🔀 החיפוש המוצלב פתוח לרשומים"
      : gate?.reason === "tanakh" ? "חיפוש בכל התנ״ך פתוח לרשומים"
      : gate?.reason === "save" ? "שמירה לתיק המחקר פתוחה לרשומים"
      : "סיימת את חיפושי-הטעימה החינמיים";
  const gateSub =
    gate?.reason === "cross"
      ? "חיפוש-מוצלב — שתי מילים קצרות שנפגשות באותו ציר — הוא «החיפוש המוצלח», הצורה החזקה של העדות, ושמור לחוקרים רשומים. הרשמה חינם פותחת אותו + כל התנ״ך + שמירה."
      : gate?.reason === "tanakh"
      ? "חיפוש דילוגים בכל 24 ספרי התנ״ך (מעבר לתורה) שמור לחוקרים רשומים. הרשמה חינם פותחת אותו — וגם את החיפוש המוצלב והשמירה."
      : gate?.reason === "save"
      ? "שמירת מטריצות לתיק המחקר שלך — כדי לחזור אליהן ולשתף — שמורה לחוקרים רשומים. הרשמה חינם פותחת שמירה, חיפוש-מוצלב וכל התנ״ך."
      : "טעמת שהכלי עובד — עכשיו רישום חד-פעמי עם אימות במייל פותח את החיפוש המוצלב, כל התנ״ך, שמירות ושיתוף.";
  const gateOverlay = !experience2029 && gate && !verified ? (
    <div
      ref={gateDialogRef}
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={gateTitle}
      tabIndex={-1}
      data-els-access-gate={engineOnly ? "native" : "classic"}
      style={{
        position: engineOnly ? "fixed" : "absolute", inset: 0, zIndex: engineOnly ? 10000 : 20,
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "18px", overflow: "auto",
        background: "rgba(6,5,13,0.82)", backdropFilter: "blur(3px)",
      }}
    >
      <div style={{ maxWidth: 520, width: "100%", maxHeight: "calc(100dvh - 36px)", overflow: "auto" }}>
        <div style={{ textAlign: "center", marginBottom: 4, color: "#f4c84a", fontSize: 34 }}>
          {gate.reason === "cross" ? "🔀" : gate.reason === "tanakh" ? "📜" : "🔓"}
        </div>
        <div style={{ textAlign: "center", color: "#f4c84a", fontFamily: "Rubik, Noto Sans Hebrew, sans-serif", fontSize: 21, fontWeight: 800, marginBottom: 6 }}>
          {gateTitle}
        </div>
        <p style={{ textAlign: "center", color: "#c3ac7d", fontSize: 14.5, lineHeight: 1.8, margin: "0 auto 6px", maxWidth: 440 }}>
          {gateSub}
        </p>
        <SubscribeGate source="code" onUnlock={() => setGate(null)} />
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <button
            onClick={() => setGate(null)}
            style={{
              background: "transparent", border: "none", color: "#8a7850",
              fontFamily: "inherit", fontSize: 12.5, cursor: "pointer", textDecoration: "underline",
            }}
          >
            {gate.reason === "cross" ? "חזרה לחיפוש רגיל" : "סגירה"}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div
      dir="rtl"
      aria-hidden={engineOnly ? true : undefined}
      data-tzofen-projection={engineOnly ? "engine-only" : "classic-visible"}
      style={engineOnly
        ? {
            position: "fixed",
            insetInlineStart: 0,
            top: 0,
            width: "min(1280px, calc(100vw - 24px))",
            height: 720,
            overflow: "hidden",
            opacity: 0,
            pointerEvents: "none",
            clipPath: "inset(50%)",
            zIndex: -1,
          }
        : { position: "relative", width: "100%" }}
    >
      <iframe
        ref={iframeRef}
        onLoad={postTier}
        // Native records load into the same canonical engine. Remounting would replay stale search requests.
        // Legacy pages keep their established record/seed keyed lifecycle.
        key={experience2029 ? "els-native-engine" : matrix?.id ? "els-" + matrix.id : (seed || "els")}
        src={src}
        title="הצופן התנ״כי — דילוגי אותיות (ELS)"
        loading={hiddenBridge || engineOnly ? "eager" : "lazy"}
        tabIndex={engineOnly ? -1 : undefined}
        allow="clipboard-write; clipboard-read; web-share; fullscreen"
        allowFullScreen
        style={{
          width: "100%",
          height: engineOnly ? 720 : (full ? "calc(100dvh - 58px)" : "calc(100dvh - 130px)"),
          minHeight: engineOnly ? 720 : 620,
          border: "none",
          display: "block",
          borderRadius: full ? 0 : 14,
          background: "transparent",
        }}
      />

      {/* 🔗 Research Bus — מסלול-Finding יחיד: המופע המדויק המוצג עכשיו → adapter → תיק-המחקר (cart).
          לא state-tick פסיבי — פעולת-משתמש מפורשת בלבד (research_bus_reconciliation, Pass 1). */}
      {(!hiddenBridge || (showResearchBusWhenHiddenBridge && !engineOnly)) && hasAxisFinding && !gate && (
        <button
          type="button"
          onClick={addAxisFinding}
          title="הוסף את המופע המדויק המוצג כרגע לתיק המחקר שלך"
          style={{
            position: "absolute", top: 10, insetInlineStart: 10, zIndex: 15,
            background: "rgba(15,24,48,0.88)", color: "#f4c84a", border: "1px solid rgba(244,200,74,0.5)",
            borderRadius: 999, padding: "7px 12px", fontFamily: "Rubik, Noto Sans Hebrew, sans-serif",
            fontSize: 13, fontWeight: 800, cursor: "pointer", minHeight: 36,
          }}
        >
          📌 הוסף למחקר
        </button>
      )}
      {addedToast && (
        <div style={{ position: "absolute", top: 10, insetInlineStart: 10, zIndex: 16, background: "#0f1830", color: "#fff", border: "1px solid #2f6df6", borderRadius: 999, padding: "7px 12px", fontSize: 12.5, fontWeight: 700, boxShadow: "0 8px 22px rgba(0,0,0,0.4)" }}>
          נוסף לתיק המחקר שלך ✓
        </div>
      )}

      {gateOverlay && (engineOnly ? createPortal(gateOverlay, document.body) : gateOverlay)}

      {/* 🎉 כניסה 1 — הצעת הכנת-תיק אחרי השמירה הראשונה */}
      {dossierPrompt && (
        <div style={{ position: "absolute", inset: 0, zIndex: 25, display: "flex", alignItems: "center", justifyContent: "center", padding: 18, background: "rgba(6,5,13,0.82)", backdropFilter: "blur(3px)" }}>
          <div style={{ maxWidth: 400, width: "100%", background: "#fff", borderRadius: 18, padding: "26px 24px", textAlign: "center", boxShadow: "0 24px 60px rgba(0,0,0,0.4)" }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🎉</div>
            <div style={{ color: "#1c4bbf", fontFamily: "Rubik, Noto Sans Hebrew, sans-serif", fontSize: 21, fontWeight: 800, marginBottom: 8 }}>שמרת את הגילוי הראשון שלך!</div>
            <div style={{ color: "#5b6472", fontSize: 14.5, lineHeight: 1.7, marginBottom: 20 }}>
              בוא נכין את <b>תיק המחקר שלך</b> — הבית שיציג את הגילויים, הקשרים והיומן שלך לעולם.
            </div>
            <button onClick={() => { setDossierPrompt(false); navigate("/community/researcher/me"); }}
              style={{ width: "100%", background: "linear-gradient(135deg,#2f6df6,#4f86ff)", color: "#fff", border: "none", borderRadius: 12, padding: "13px", fontFamily: "inherit", fontSize: 15, fontWeight: 800, cursor: "pointer" }}>
              📁 בוא נכין את התיק שלי →
            </button>
            <button onClick={() => setDossierPrompt(false)}
              style={{ background: "none", border: "none", color: "#8a93a3", fontFamily: "inherit", fontSize: 13, cursor: "pointer", marginTop: 12, textDecoration: "underline" }}>
              אחר כך
            </button>
          </div>
        </div>
      )}

      {/* 💾 אישור-שמירה חוזר (כל שמירה, לא רק הראשונה) — קישור ישיר לדף-המחקר. «רואים לאן זה נשמר». */}
      {savedToast && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 16, zIndex: 26, display: "flex", justifyContent: "center", padding: "0 14px", pointerEvents: "none" }}>
          <div style={{ pointerEvents: "auto", maxWidth: 460, width: "100%", background: "#0f1830", color: "#fff", border: "1px solid #2f6df6", borderRadius: 14, padding: "11px 12px 11px 14px", display: "flex", alignItems: "center", gap: 11, boxShadow: "0 14px 36px rgba(0,0,0,0.5)" }}>
            <span style={{ fontSize: 20, flex: "none" }}>{savedToast.status === "published" ? "✓" : "💾"}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: "Rubik, Noto Sans Hebrew, sans-serif", fontWeight: 800, fontSize: 14.5, lineHeight: 1.3 }}>
                {savedToast.status === "updated" ? "עודכן בתיק המחקר שלך"
                  : savedToast.status === "draft" ? "נשמר אצלך באופן פרטי — לא נשלח לפרסום"
                  : savedToast.status === "published" ? "הצופן פורסם בספריית הצפנים"
                  : savedToast.status === "variant" ? "נשמר כגרסה — ממתין לאישור"
                  : savedToast.status === "pending" ? "הצופן נשמר וממתין לאישור" : "הצופן נשמר בחשבון שלך"}
              </div>
              <div style={{ color: "#9fb2e6", fontSize: 11.5, marginTop: 1 }}>הצופן שמור בדף החוקר שלך.</div>
            </div>
            <button onClick={() => { setSavedToast(null); navigate("/community/researcher/me"); }}
              style={{ flex: "none", background: "linear-gradient(135deg,#2f6df6,#4f86ff)", color: "#fff", border: "none", borderRadius: 999, padding: "8px 14px", fontFamily: "inherit", fontSize: 12.5, fontWeight: 800, cursor: "pointer", minHeight: 36 }}>
              לדף המחקר →
            </button>
            <button onClick={() => setSavedToast(null)} aria-label="סגור"
              style={{ flex: "none", background: "none", border: "none", color: "#8a93a3", fontSize: 16, cursor: "pointer", padding: "0 2px" }}>✕</button>
          </div>
        </div>
      )}
    </div>
  );
}
