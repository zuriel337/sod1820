import WorldResearchActions2029 from "../components/research/WorldResearchActions2029.jsx";
import { findingTarget } from "../lib/research/worldReaderActions2029.js";
import { useFeatureState, useLiveLocks } from "../lib/featureState.js";
import { OWNER_REVIEW } from "../lib/publicLaunch2029.js";
import { verseIdentity } from "../lib/research/tanakhVerseIdentity.js";
import { numberWorldHref } from "../lib/research/numberWorldMaterial2029.js";
import { worldExactSourceHref } from "../lib/research/worldExactSource2029.js";
import { worldReadableSource, resolveWorldItem, worldNodeLocation, worldActionLabel, worldItemTarget, worldStudyHref } from "../lib/research/worldLandingNavigation.js";
import StoryTreeSequence2029, { storyTreeReturnSelection2029 } from '../components/research/StoryTreeSequence2029.jsx';
import { GemExpression2029, GemValue2029 } from "../components/experience2029/GemOperand2029.jsx";
import SourceRepeatInfo2029 from '../components/research/SourceRepeatInfo2029.jsx';
import CanonicalMediaFigure2029 from "../components/experience2029/CanonicalMediaFigure2029.jsx";
import WorldFilterGroup2029 from "../components/research/WorldFilterGroup2029.jsx";
import WorldReadingSelection2029 from "../components/research/WorldReadingSelection2029.jsx";
import { NumberLink2029, NumbersInPlace2029, ResearchText2029 } from "../components/research/ResearchNumbers2029.jsx";
import { WorldExactReturn2029 } from "../components/research/WorldExactReturn2029.jsx";
import ContextReturnAction2029 from "../components/experience2029/ContextReturnAction2029.jsx";
import { PUBLIC_READING_RELEASE, publicReadingActionsLocked } from "../lib/publicReadingRelease2029.js";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { useEntryOpen, useRememberedOpen, useReturnPlace } from "../lib/returnPlace2029.js";
import { holdPlace, returnDecision, wasReturnedEntry, worldReturnLinkState } from "../lib/historyEntryMemory2029.js";
import Sod2029Shell, { FrameState, use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import { use2029Palette } from "../lib/palette2029.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { EXPERIENCE_SURFACE, resolveExperienceContext } from "../lib/experienceContext.js";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { fetchEntityHubProjection, fetchGallerySourceContext, fetchResearchSourceOccurrences, fetchTopicSourceContext } from "../lib/research/entityHubProjection.js";
import { REVIEWED_SOURCE_WITNESSES, discoveryHref, witnessSource } from "../lib/research/worldSourceConnections.js";
import { INDIA_CAPTAIN_SOURCE, isExactGalleryFindingReturn2029 } from "../lib/research/topicSourceContext.js";
import {
  fetchExplorerFacetDetail,
  fetchExplorerFacetPage,
  explorerCardSelection,
} from "../lib/research/explorerFacets.js";
import {
  buildWorldContextualProminence,
  classifyWorldPresentationDensity,
  explainWorldRelation,
  filterWorldRelations,
  orderWorldRelations,
  worldRelationCounterpart,
  worldRelationFacets,
  worldHasAnyMaterial,
  buildWorldSourceStory,
  worldSourceStoryContext,
  WORLD_SOURCE_STORY_ANCHOR,
} from "../lib/research/world2029Presentation.js";
import {
  fetchGoldenWorldJourney878,
  GOLDEN_WORLD_JOURNEY_878,
} from "../lib/research/worldJourneyProjection.js";
import { fetchTopicCreatorOptions } from "../lib/research/topicConvergence.js";
import { fetchWorldDiscoveryStream, watchWorldDiscoveryStream } from "../lib/research/worldDiscoveryStream.js";
import {
  WORLD_RESEARCH_ATTENTION,
  WORLD_RESEARCH_FILTER_DEFAULTS,
  buildWorldResearchControl,
  filterWorldResearchFindings,
} from "../lib/research/worldResearchControl.js";
import { RESEARCH_OPERATION_LABELS_HE, methodComponentStateLabelHe, sourceMethodStateLabelHe } from "../lib/research/researchFacetProjection.js";
import { researchSourceOccurrenceKey } from "../lib/research/sourceBundleProjection.js";
import { canonicalMediaPublicLabel, canonicalMethodPublicLabel, canonicalResearchPublicLabel, formatTanakhRef, formatVerseGematriaSuffix } from "../lib/presentation/canonicalPresentation.js";
import { worldFindingPublicShare, worldFindingFollowTarget } from "../lib/research/worldFindingShare.js";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import BellGlyph from "../components/BellGlyph.jsx";
import PersonalSaveButton2029 from "../components/userCenter/PersonalSaveButton2029.jsx";
import { openBarShare } from "../lib/share/barShare2029.js";
import { makeEntity } from "../lib/research/entity.js";
import { useResearchAdd2029 } from "../lib/research/personalSaveIndicator.js";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import WaitingLine from "../components/WaitingLine.jsx";
import { personalActionsLocked } from "../lib/publicLaunch2029.js";
import "../components/experience2029/postReadingActions2029.css";
import WatchButton from "../components/WatchButton.jsx";
import { numberExpressionFocusHref } from "../lib/research/numberExpressionFocus.js";
import { humanContentTitle } from "../lib/presentation/contentTitle.js";
import { applySeo } from "../lib/seo.js";
import "./world2029-human.css";
import "./worldComposition2029.css";
import { levelNumbers } from "../lib/ratings2029.js";
import ConvergenceRatings2029 from "../components/experience2029/ConvergenceRatings2029.jsx";
import { fullContentCardDateLabel as bilingualDateLabel } from "../lib/research/contentCardDate2029.js";
import ContentCardDate2029 from "../components/research/ContentCardDate2029.jsx";
import ResearchOrbit2029 from "../components/research/ResearchOrbit2029.jsx";
import WorldOrbitFindings2029 from "../components/research/WorldOrbitFindings2029.jsx";
import WorldWeeklyConnection2029 from "../components/research/WorldWeeklyConnection2029.jsx";
import WorldScroll2029 from "../components/research/WorldScroll2029.jsx";
import { gateTitle2029 } from "../components/royalRoom2029/gateTitle2029.js";
import { RoyalNumber2029 } from "../components/royalRoom2029/RoyalRoom2029.jsx";
import WorldHeichalHandoff2029 from "../components/research/WorldHeichalHandoff2029.jsx";
import {
  WORLD_KNOWLEDGE_KIND,
  WORLD_LANDING_VIEW,
  resolveWorldFindingId,
  resolveWorldLandingView,
  resolveWorldKnowledgeKind,
  worldLandingViewLocation,
} from "../lib/research/worldLandingNavigation.js";
import { NUMBER_PAGE_BASE } from "../lib/research/numberPageAddress.js";

const MapTimeline = import.meta.env.VITE_MAP_READING_RELEASE === "true" ? React.lazy(() => import("../components/research/MapUnitTimeline2029.jsx")) : null;
const WorldAllResearchTable = React.lazy(() => import("../components/research/WorldAllResearchTable.jsx"));
const WorldTzviConvergenceDrafts2029 = import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true"
  ? React.lazy(() => import("../components/research/WorldTzviConvergenceDrafts2029.jsx")) : null;
const WorldStructuredFinding2029 = React.lazy(() => import("../components/research/WorldStructuredFinding2029.jsx"));
// Use the Hall's live registry. A wing with no admitted room has no link.
const WorldRoomLinks = React.lazy(async () => {
  const { openWings, portalHref } = await import("../components/heichal/royal20/destinations.js");
  return { default: props => <AdmittedRoomLinks {...props} openWings={openWings} portalHref={portalHref} /> };
});

function AdmittedRoomLinks({ kind, openWings, portalHref }) {
  const flags = useLiveLocks();
  const hall = useFeatureState("lock_heichal", { requireFlag: true, readPublic: true });
  const { isAdmin, loading } = useAuth();
  const wings = isAdmin && !loading && !hall.loading && !hall.blocked ? openWings(flags) : [];
  const languages = kind === WORLD_KNOWLEDGE_KIND.LANGUAGES;
  if (!languages && !wings.length) return null;
  return <nav className="r29-btn-group" aria-label="המשך קריאה ומחקר">
    {languages ? <Link className="r29-btn is-quiet" to="/languages">מאמרי שבילי שפה</Link> : null}
    {wings.map(wing => <Link key={wing.id} className="r29-btn is-quiet" to={portalHref(wing, "/heichal", flags)}>
      {wing.title}</Link>)}
  </nav>;
}

const WorldKnowledgeTypes2029 = React.lazy(() => import("../components/research/WorldKnowledgeTypes2029.jsx"));
const WorldNavigationInventory2029 = React.lazy(() => import("../components/research/WorldNavigationInventory2029.jsx"));
const WorldPublicFindingList = React.lazy(() => import("../components/research/WorldZviApprovedFindings2029.jsx"));
const WorldCorpusReview2029 = React.lazy(() => import("../components/research/WorldCorpusReview2029.jsx"));
const WorldPeopleSources2029 = React.lazy(() => import("../components/research/WorldPeopleSources2029.jsx"));
const ZviGroupTimeline2029 = React.lazy(() => import("../components/research/ZviGroupTimeline2029.jsx"));
const WorldExactSources2029 = React.lazy(() => import("../components/research/WorldExactSources2029.jsx"));
const evidenceReader = () => import("../components/research/WorldEvidence2029.jsx");
const AnchorEvidence = React.lazy(() => evidenceReader().then(m => ({ default: m.AnchorEvidence })));
const RegularEvidence = React.lazy(() => evidenceReader().then(m => ({ default: m.RegularEvidence })));
const WorldAccess2029 = React.lazy(() => import("../components/research/WorldAccess2029.jsx"));
const catalogLink = <Link className="sod29-action" to="/world?view=access">כל הידע בעולם</Link>;

const WorldNumberMaterial2029 = React.lazy(() => import("../components/research/NumberWorldMaterial2029.jsx"));
const WorldFlightStory2029 = React.lazy(() => import("../components/research/WorldFlightStory2029.jsx"));
const WorldRealm2029 = React.lazy(() => import("../components/research/WorldRealm2029.jsx"));
const WorldPublicUpdates2029 = React.lazy(() => import("../components/research/WorldPublicUpdates2029.jsx"));
const TopicConvergenceContent = React.lazy(() => import("../components/research/TopicConvergenceContent.jsx"));
// Shown only in the Sources view; it also carries the elections seed bundle and its result-bundle engine.
const WorldPublicSourceSubjects2029 = React.lazy(() => import("../components/research/WorldPublicSourceSubjects2029.jsx"));
// This reader (including its spatial calculation stage) is used only by an
// explicit source-discovery address, not by ordinary World entry.
const WorldConnectedDiscovery = React.lazy(() => import("../components/research/WorldSourceStory.jsx"));
const WorldSourceConnections = React.lazy(() => import("../components/research/WorldSourceConnections.jsx"));

const WORLD_EXPERIENCE = resolveExperienceContext({
  surface: EXPERIENCE_SURFACE.WORLD,
  locale: "he",
});
const CONVERGENCE_LABEL = canonicalResearchPublicLabel("convergence");
const CONVERGENCES_LABEL = canonicalResearchPublicLabel("convergence", { plural: true });
const ALL_CONVERGENCES_PAGE_SIZE = 24;
const WORLD_878_JOURNEY_LOCKED = GOLDEN_WORLD_JOURNEY_878.locked === true;
const renderFlightPublicationDate = (value) => <ContentCardDate2029 label="פורסם באתר" value={value} />;

function useWorldSectionActivation(enabled) {
  const ref = useRef(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (!enabled || entered || !ref.current) return;
    if (typeof IntersectionObserver === "undefined") { setEntered(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); setEntered(true); }
    }, { rootMargin: "700px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [enabled, entered]);
  return [ref, entered];
}

function WorldFlightStorySlot({ research, shell, requested = false }) {
  const slot = useRef(null);
  const [near, setNear] = useState(false);
  const ready = requested || near;
  useEffect(() => {
    if (ready) return;
    if (typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); setNear(true); }
    }, { rootMargin: "400px" });
    if (slot.current) observer.observe(slot.current);
    return () => observer.disconnect();
  }, [ready]);
  const fallback = <section id="world-plane-story" className="sod29-section sod29-world-reading-target">
    <h2>סיפור המטוס</h2>
  </section>;
  return <div ref={slot} data-world-story-entry>{ready ? <React.Suspense fallback={fallback}>
    <WorldFlightStory2029 research={research} shell={shell} renderPublicationDate={renderFlightPublicationDate} />
  </React.Suspense> : fallback}</div>;
}

const WORLD_LANDING_ENTRIES = Object.freeze([
  { view: WORLD_LANDING_VIEW.CONNECTIONS, label: "נושאים וחיבורים" },
  { view: WORLD_LANDING_VIEW.SOURCES, label: "חוקרים ומקורות" },
  { view: WORLD_LANDING_VIEW.EXPLORE, kind: WORLD_KNOWLEDGE_KIND.NUMBERS, label: "מספרים ומילים" },
  { view: WORLD_LANDING_VIEW.FINDINGS, label: "ממצאים" },
  { view: WORLD_LANDING_VIEW.EXPLORE, kind: WORLD_KNOWLEDGE_KIND.MEDIA, label: "מדיה" },
  { view: WORLD_LANDING_VIEW.LIVE, label: "חדש בעולם" },
]);
const WORLD_MORE_ENTRIES = Object.freeze([
  [WORLD_KNOWLEDGE_KIND.LANGUAGES, "שפות וגשרים"],
  [WORLD_KNOWLEDGE_KIND.CIPHERS, "צפנים"],
  [WORLD_KNOWLEDGE_KIND.TIME, "אירועים וזמן"],
  [WORLD_KNOWLEDGE_KIND.BOOKS, "ספרים ומקורות"],
  [WORLD_KNOWLEDGE_KIND.SPATIAL, "מבנים מרחביים"],
]);

const FACET_LABELS = {
  topic: CONVERGENCE_LABEL,
  number: "מספר",
  book: "ספר",
  event: "אירוע",
  phrase: "ביטוי",
  entity: "ישות",
  image: "מדיה",
  media: "מדיה",
  convergence: CONVERGENCE_LABEL,
  post: "פוסט",
  year: "שנה",
  word: "מילה",
  foreign_word: "מילה לועזית",
  language_bridge: "גשר שפה",
};

const FACET_FILTER_LABELS = {
  number: "מספרים",
  phrase: "ביטויים",
  word: "מילים",
  book: "ספרים",
  event: "אירועים",
  image: "מדיה",
  media: "מדיה",
  convergence: CONVERGENCES_LABEL,
  entity: "ישויות",
  post: "פוסטים",
};

const VERIFICATION_LABELS = {
  match: "אומת מול החישוב",
  mismatch: "נמצאה אי־התאמה",
  method_unknown: "השיטה אינה זמינה לבדיקה",
  not_tested: "טרם נבדק",
};

const RELATION_LABELS = Object.freeze({
  equals: "שוויון",
  cross: "הצטלבות",
  related: "קשר",
  contains: "מכיל",
  mentions: "אזכור",
  converges_on: "נפגש כאן",
  cipher_link: "קשר לצופן",
  demand_signal: "אות ביקוש",
  scale_x10: "קשר של ×10",
  zero_scale: "קשר של שינוי קנה־מידה",
});

const SORT_LABELS = Object.freeze({
  recommended: "מומלץ כאן",
  newest: "חדש קודם",
  relation: "לפי סוג קשר",
  number_asc: "מספר עולה",
  number_desc: "מספר יורד",
});


const RESEARCH_KIND_LABELS_HE = Object.freeze({
  fact: "ממצא מסוג עובדה",
  relation: "קשר מחקרי",
  observation: "תצפית",
  hypothesis: "השערה",
  question: "שאלת מחקר",
});

const RESEARCH_ACCESS_LABELS_HE = Object.freeze({
  private: "פרטי",
  public_candidate: "מועמד לציבור",
  public: "ציבורי",
  shared: "משותף",
});

const RESEARCH_GOVERNANCE_LABELS_HE = Object.freeze({
  candidate: "מועמד",
  approved: "מאושר",
  canonical: "קנוני",
  published: "פורסם",
  rejected: "נדחה",
  draft: "טיוטה",
});

const RESEARCH_VERIFICATION_LABELS_HE = Object.freeze({
  match: "אומת",
  mismatch: "נמצאה אי־התאמה",
  not_tested: "טרם נבדק",
  method_unknown: "השיטה אינה זמינה לבדיקה",
  partial: "בדיקה חלקית",
  partial_match_with_mismatches: "בדיקה חלקית עם אי־התאמות",
  partial_needs_review: "בדיקה חלקית — דורש סקירה",
});

const axisLabel = (map, value, fallback) => map[String(value || "").trim()] || fallback;

const WORLD_LANES = Object.freeze([
  { key: "overview", label: "כללי" },
  { key: "media", label: "תמונות" },
  { key: "calculations", label: "גימטריה" },
  { key: "sources", label: "מקורות" },
  { key: "relations", label: "קשרים" },
  { key: "research", label: "מחקר" },
  { key: "timeline", label: "זמן" },
]);

function subjectKey(subject) {
  if (!subject?.id || !subject?.type) return null;
  return `${subject.type}:${subject.id}`;
}

// The scroll keeps the usual height of a section until its answer lands. An answer that failed or is shorter than usual gives the rest of the place back.
const shortAnswer = (asked, loading, error, rows, usual) => (asked && !loading && (error || (rows?.length || 0) < usual) ? "" : undefined);

// "×10" is said only when the two numbers really are ten times apart: the stored scale links also join numbers that are ×100 and ×1000 apart.
function relationLabel(relationType, from, to) {
  if (relationType === "scale_x10") {
    const small = Math.min(Number(from), Number(to)), times = Math.max(Number(from), Number(to)) / small;
    return small > 0 && [10, 100, 1000, 10000].includes(times) ? `קשר של ×${times}` : RELATION_LABELS.zero_scale;
  }
  return RELATION_LABELS[relationType] || "קשר נוסף";
}

function looksLikeFilename(value) {
  return /\.(?:jpe?g|png|webp|gif|svg|avif)$/i.test(String(value || "").trim());
}

function publicCounterpartLabel(counterpart) {
  if (!counterpart) return "קשר";
  const label = String(counterpart.label || "").trim();
  if (["image", "media"].includes(counterpart.type) && looksLikeFilename(label)) return "פריט מדיה";
  if (counterpart.type !== "foreign_word" && looksTechnicalResearchTitle(label)) {
    return FACET_LABELS[counterpart.type] || "חיבור";
  }
  return label || FACET_LABELS[counterpart.type] || "קשר";
}

function humanFacetLabel(type) {
  return FACET_FILTER_LABELS[type] || FACET_LABELS[type] || "אחר";
}

function humanRelationReason(reason) {
  const match = /^קשר ישיר מסוג (.+) לעוגן הנוכחי$/.exec(String(reason || ""));
  return match ? `קשר ישיר: ${relationLabel(match[1])}` : reason;
}

function looksTechnicalSource(value) {
  const text = String(value || "").trim();
  return !text
    || /^(?:chat|channel_updates|wa_bot_log|work_log|gallery(?:_images)?|posts?|book):/i.test(text)
    || /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(text)
    || /^\+?\d{8,}$/.test(text);
}

function humanSourceLabel(source) {
  const label = String(source?.label || "").trim();
  const ref = String(source?.ref || "").trim();
  if (source?.type === "verse") {
    const verseRef = formatTanakhRef(ref);
    const verseText = String(source?.text || "").trim();
    const suffix = formatVerseGematriaSuffix(source?.value);
    return [verseRef, verseText].filter(Boolean).join(" — ") + suffix;
  }
  if (label && label !== ref && !looksTechnicalSource(label)) return label;
  if (/^https?:\/\//i.test(label || ref)) {
    try { return new URL(label || ref).hostname.replace(/^www\./, ""); } catch (_) { return "מקור חיצוני"; }
  }
  if (/^book:/i.test(ref || label)) return "ספר / מקור";
  if (/^posts?:/i.test(ref || label)) return "פוסט / מקור";
  return "מקור מחקר";
}

function looksTechnicalResearchTitle(value) {
  const text = String(value || "").trim();
  return /\b(?:DOSSIER|CHAIN|ENGINE|PROCEDURE|FAMILY|SYNTHESIS|UUID|CANONICAL)\b/i.test(text)
    || /[0-9a-f]{8}-[0-9a-f-]{27,}/i.test(text)
    || /\w+_\w+/.test(text);
}

function researchSourceOccurrenceForFinding(finding, occurrences = {}) {
  const ref = researchSourceOccurrenceKey(finding?.source?.sourceRef || finding?.provenance?.inputRef);
  return ref ? occurrences?.[ref] || null : null;
}

function buildSourceMethodOccurrenceSummary(occurrences = {}) {
  const counts = {};
  for (const occurrence of Object.values(occurrences || {})) {
    const seen = new Set();
    for (const method of Array.isArray(occurrence?.methodMentions) ? occurrence.methodMentions : []) {
      const label = String(method?.displayLabel || method?.token || "").trim();
      if (!label || seen.has(label)) continue;
      seen.add(label);
      counts[label] = (counts[label] || 0) + 1;
    }
  }
  return counts;
}

function humanFindingPresentation(finding, anchorLabel) {
  const presentation = finding?.view?.rendererHints?.presentation || {};
  const projectedTitle = presentation.title || finding?.subject?.label || null;
  const fallbackMode = presentation.fallbackMode || finding?.projection?.dimensions?.presentation?.fallbackMode || null;
  const hideRawTechnical = fallbackMode === "raw_statement"
    && (looksTechnicalResearchTitle(projectedTitle) || /[A-Za-z]{3}/.test(String(projectedTitle || "")));
  return {
    title: hideRawTechnical ? `מחקר נוסף סביב ${anchorLabel || "הנקודה"}` : (projectedTitle || "נקודת מחקר"),
    sourceText: hideRawTechnical ? null : (presentation.displayText || null),
    summary: hideRawTechnical ? null : (presentation.summary || null),
    sourceLabel: presentation.sourceLabel || null,
    fallbackMode,
  };
}

function prominenceTypeLabel(item) {
  if (item?.explainWhy?.uncertainty) return "דורש בירור";
  if (item?.familyKey === "verse-source" || item?.type === "verse") return "פסוק";
  if (item?.kind === "research") return "מחקר";
  if (item?.kind === "topic" || item?.type === "convergence") return CONVERGENCE_LABEL;
  if (item?.kind === "source") return "מקור";
  return FACET_LABELS[item?.type] || "חיבור";
}

function humanProminenceLabel(item, anchorLabel) {
  const label = humanContentTitle(item?.label, { max: 96 });
  if (item?.kind === "research" && (looksTechnicalResearchTitle(label) || /[A-Za-z]{3}/.test(label))) {
    return `מחקר נוסף סביב ${anchorLabel || "הנקודה"}`;
  }
  if (item?.kind === "source") {
    return humanSourceLabel({ label, ref: item?.sourceRef, type: item?.type });
  }
  if (["image", "media"].includes(item?.type) && looksLikeFilename(label)) return "פריט מדיה";
  if (item?.type !== "foreign_word" && looksTechnicalResearchTitle(label)) return prominenceTypeLabel(item);
  return label || prominenceTypeLabel(item);
}

function prominenceWhyLines(item) {
  const why = item?.explainWhy || {};
  const lines = [];
  if (why.uncertainty) lines.push("יש כאן אי־התאמה או שאלה שיכולה לשנות את ההבנה.");
  if (String(why.directness || "").includes("direct")) lines.push("הקשר ישיר לעוגן הנוכחי.");
  if (why.researchStrengthSignals?.includes("engine_match")) lines.push("קיימת בדיקת חישוב תואמת.");
  if (why.researchStrengthSignals?.includes("provenance_present")) lines.push("יש תיעוד מקור מתועד.");
  if (why.researchStrengthSignals?.includes("dependency_grouped_before_rank")) lines.push("פריטים תלויים קובצו לפני בחירת העיקר.");
  if (why.humanCuration?.tier === "gold") lines.push("סומן באוצרות האנושי ברמת זהב; זהו אות אוצרות, לא דירוג אמת.");
  else if (why.humanCuration?.tier === "silver") lines.push("סומן באוצרות האנושי ברמת כסף; זהו שובר שוויון בלבד.");
  if (why.informationGain === "adds_a_new_evidence_or_content_family_to_the_attention_bundle") lines.push("הפריט מוסיף סוג מידע נוסף לתמונה.");
  if (why.temporalRelevance?.occurredAt) lines.push(`זמן אירוע מתועד: ${new Date(why.temporalRelevance.occurredAt).toLocaleDateString("he-IL")}.`); // date-rule-exempt: event date, not a record time
  return lines.length ? lines : ["הפריט נבחר בגלל הרלוונטיות שלו לנקודה הזאת."];
}

function worldGematriaRows(data) {
  const out = [];
  const seen = new Set();
  const lookupFindings = data?.lenses?.numberResearch?.universal_findings || [];
  for (const finding of lookupFindings) {
    if (finding?.view?.rendererHints?.role !== "number-lookup-row") continue;
    const phrase = String(finding?.subject?.label || "").trim();
    const method = String(finding?.source?.method || "").trim();
    const value = finding?.subject?.value;
    if (!phrase || !method || value == null) continue;
    const key = `${method}:${phrase}:${value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const lookup = finding?.projection?.dimensions?.numberLookup || {};
    out.push({
      id: finding.id || key,
      phrase,
      method,
      value,
      verificationState: finding?.verification?.verification_state || null,
      methodGoverned: lookup.methodGoverned ?? null,
      atomicOrComposite: lookup.atomicOrComposite || null,
      mathematicalFamily: lookup.mathematicalFamily || null,
      methodEvidenceClass: lookup.methodEvidenceClass || null,
    });
  }
  if (out.length) return out;

  for (const result of data?.methodBridge?.results || []) {
    const phrase = String(data?.identity?.label || "").trim();
    if (!phrase || result?.engineValue == null) continue;
    out.push({
      id: result?.finding?.id || `${result.methodKey}:${result.engineValue}`,
      phrase,
      method: result.displayLabel || result.methodKey || result.dbColumn || "שיטה",
      value: result.engineValue,
      verificationState: result.verificationState || null,
      methodGoverned: result.governed ?? null,
      atomicOrComposite: null,
      mathematicalFamily: null,
      methodEvidenceClass: null,
    });
  }
  return out;
}

function researchObjectIdFromFinding(finding) {
  return String(finding?.identity?.sourceIdentity?.researchObjectId || "");
}

function topicSlugFromFinding(finding) {
  return String(finding?.projection?.dimensions?.graph?.slug || "");
}

function contributionDisplay(row) {
  const claim = row?.gematria_claim || {};
  return {
    title: String(row?.title || claim.claim || row?.body || "תרומת מחקר").trim(),
    method: String(claim.method || "").trim() || null,
    value: Number.isFinite(Number(claim.value)) ? Number(claim.value) : null,
    status: row?.status || null,
    convergenceSlug: row?.convergence_slug || null,
  };
}

function researchAddedDate(value) {
  return bilingualDateLabel(value, "זמן הוספה לא ידוע");
}

function humanTimelineLabel(item) {
  const label = String(item?.label || "").trim();
  if (/\.(?:jpe?g|png|webp|gif|svg|avif)(?:\s|—|$)/i.test(label)) return "פריט מדיה נוסף למחקר";
  if (looksTechnicalSource(label)) return "מקור מחקר נוסף";
  if (looksTechnicalResearchTitle(label)) return "חיבור מחקרי נוסף";
  const withoutTechnicalRelation = label.replace(/\s+—\s+[A-Za-z_]+\s+→\s+.+$/u, "").trim();
  return withoutTechnicalRelation || label || "נקודת מחקר";
}

function WorldCard({ card, onOpen }) {
  return (
    <button data-action-id="world.topiccard" type="button" className="sod29-card sod29-card-button" onClick={() => onOpen(card)}>
      <div className="sod29-kicker">{FACET_LABELS[card.facet] || card.facet}</div>
      <h3>{card.label}</h3>
      {card.sub ? <p>{card.sub}</p> : null}
      <div className="sod29-actions"><span className="sod29-chip">פתח בעולם ←</span></div>
    </button>
  );
}

function NativeStateSection({ children }) {
  return <section className="sod29-section sod29-world-state-section">{children}</section>;
}

// Invitations into the existing source readings, not new Topics or public saved Paths.
// Read four exact reviewed locators through the same public media envelope as the reader.
function WorldDiscoveryDoors() {
  const entries = [
    { id: "india-health", reading: "rails", title: "הודו · 14 ו־45", lead: "מהתיעוד בהודו אל דוד, גאולה ורכבת המים." },
    { id: "see-my-back", reading: "wall", title: "1237 · וראית את אחרי", lead: "מביטוי מצולם אל התגלות וסיפור המועמדות." },
    { id: "wall-clock", reading: "wall", title: "424 · מהכותל אל טראמפ", lead: "השעה, השם וההקשרים שכתב המחבר." },
    { id: "wisdom-methods", reading: "wisdom-set", title: "73 · לפתוח את החכמה", lead: "מאותה מילה אל המילויים והמקורות המחוברים." },
  ];
  const [state, setState] = useState({ loading: true, sources: {} });
  useEffect(() => {
    let alive = true;
    const specs = entries.map(({ id }) => REVIEWED_SOURCE_WITNESSES.find((s) => s.id === id));
    fetchGallerySourceContext({ imageIds: specs.map((s) => s.galleryImageId) })
      .then((gallery) => {
        const sources = Object.fromEntries(specs.map((spec) => [spec.id, witnessSource(spec, { gallery })]));
        if (alive) setState({ loading: false, sources });
      })
      .catch(() => { if (alive) setState({ loading: false, sources: {} }); });
    return () => { alive = false; };
  }, []); // The four reviewed locators are fixed; no corpus scan.
  return <section className="sod29-world-discovery-doors" id="world-connections" aria-label="תמונות שפותחות חיבורים">
    <header><div className="sod29-kicker">מה מתחבר</div><h2>תמונה אחת יכולה לפתוח דרך.</h2>
      <p>תיעוד מהגלריות, הסבר של המחבר וקריאה שאפשר להמשיך ממנה למקור ולמספר.</p></header>
    <div className="sod29-world-discovery-door-grid">{entries.map((entry) => {
      const source = state.sources[entry.id];
      return <article key={entry.id} data-world-discovery-door={entry.id}>
        {source ? <CanonicalMediaFigure2029 item={source.item} thumbnail alt={`הגדלת המקור: ${entry.title}`} contextNote={entry.lead} />
          : <div className="sod29-world-discovery-door-missing" role="status">{state.loading ? <WaitingLine as="span" role={undefined}>פותח את תמונת המקור…</WaitingLine> : "תמונת המקור אינה זמינה כרגע"}</div>}
        <div className="sod29-world-discovery-door-copy"><h3>{entry.title}</h3><p>{entry.lead}</p>
          {source ? <Link className="sod29-action" to={discoveryHref(entry.reading, entry.id)}>לפתוח את החיבור ←</Link> : null}
        </div>
      </article>;
    })}</div>
    <p className="sod29-muted">אלו קריאות מחוברות בחומר קיים. בכל תחנה נשמרים המקור, הכיתוב והדרך לגלריה; אפשר לפתוח את החישוב ולהמשיך למסע אישי.</p>
  </section>;
}

function WorldSourceStory({ research, shell, compact = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, story: null });
  const [attempt, setAttempt] = useState(0);
  const expanded = location.hash === `#${WORLD_SOURCE_STORY_ANCHOR}`;
  useEffect(() => {
    let alive = true;
    setState({ loading: true, story: null });
    fetchTopicSourceContext({ topicSlug: INDIA_CAPTAIN_SOURCE.topicSlug })
      .then((projection) => { if (alive) setState({ loading: false, story: buildWorldSourceStory(projection), projection }); })
      .catch(() => { if (alive) setState({ loading: false, story: null }); });
    return () => { alive = false; };
  }, [attempt]);
  const story = state.story;
  useEffect(() => {
    if (!expanded || !story || wasReturnedEntry()) return;
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(WORLD_SOURCE_STORY_ANCHOR);
      element?.scrollIntoView({ block: "start", behavior: "instant" });
      element?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [expanded, story]);
  const rememberSource = () => research.updateResearchContext?.(worldSourceStoryContext(story));
  const leaveStory = (href) => {
    const patch = worldSourceStoryContext(story);
    const subject = href === story.item.reopen.topicHref
      ? { id: story.topicSlug, type: "topic", label: story.topicLabel, href }
      : { id: story.item.postPlacement.postSlug, type: "post", label: story.title, href };
    // Supply the destination identity before mounting it: its first-entry setup
    // may otherwise replace a subject-less Context and discard the return target.
    research.updateResearchContext?.({ ...patch, subject, returnTo: {
      href: story.returnHref, label: "המטוס והקשר להודו", subject: null,
      ...patch, journey: research.context?.journey || null,
    } });
    shell.go(href, { preserve: false });
  };
  if (compact && !expanded && !/^#world-(direction|source)-/.test(location.hash)) return null;
  return <section className="sod29-world-source-story" aria-label="מהמטוס אל הודו">
    {state.loading ? <WaitingLine>טוען את הסיפור והמקור…</WaitingLine> : !story ? <div role="status">
      <p>המקור לסיפור המטוס אינו זמין כרגע.</p>
      <button data-action-id="world.storyretry" className="sod29-action" onClick={() => setAttempt((value) => value + 1)}>נסה שוב</button>
    </div> : <>
      <div className="sod29-world-story-intro" id={compact ? undefined : "world-plane-story"} hidden={compact}>
        <div className="sod29-kicker">רמזי גאולה · מתוך פוסט באתר</div>
        <h2>{humanContentTitle(story.title)}</h2>
        <p>מסיפור הטיסה אל הקפטן שהוזכר בפוסט, ומשם אל התיעוד של הודו.</p>
        <div className="sod29-actions">
          <button data-action-id="world.storyexpand" className="sod29-action primary" aria-expanded={expanded} aria-controls={WORLD_SOURCE_STORY_ANCHOR}
            onClick={() => navigate(expanded ? "/world#world-plane-story" : story.returnHref)}>
            {expanded ? "סגור את הקשר להודו" : "מה מחבר את המטוס להודו?"}
          </button>
          <button data-action-id="world.airplanepost" className="sod29-action" onClick={() => leaveStory(story.item.reopen.postHref)}>לקריאת פוסט המטוס</button>
        </div>
      </div>
      {expanded ? <div id={WORLD_SOURCE_STORY_ANCHOR} tabIndex={-1} className="sod29-world-story-source"
        data-world-source-identity={story.item.sourceIdentity.ref}>
        <figure>
          <CanonicalMediaFigure2029 item={story.item} alt="פתח את תמונת המקור של הקפטן" contextNote={story.reason} onOpen={rememberSource} />
          <figcaption>תמונת המקור מן הפוסט · לחצו להגדלה</figcaption>
        </figure>
        <div className="sod29-world-story-context">
          <div className="sod29-kicker">החיבור שמופיע במקור</div>
          <h3>{story.topicLabel}</h3>
          <p>{story.reason}</p>
          <details>
            <summary>הכיתוב והקרדיט המקוריים</summary>
            <p data-world-original-caption>{story.item.postPlacement.originalCaption}</p>
            {story.item.postPlacement.originalCredit?.author ? <p>קרדיט שמור: {story.item.postPlacement.originalCredit.author}</p> : null}
          </details>
          <div className="sod29-actions">
            <button data-action-id="world.indiantopic" className="sod29-action primary" onClick={() => leaveStory(story.item.reopen.topicHref)}>המשך לציר ההודי — באותה תמונה</button>
          </div>
          <p className="sod29-world-story-note">בציר ההודי אפשר לפגוש גם תיעוד היסטורי מן הגלריות, עם ההסבר והמקור של כל חיבור.</p>
        </div>
      </div> : null}
      <React.Suspense fallback={<FrameState kind="loading" title="פותח את חיבורי המקור">טוען את החיבורים והחישובים.</FrameState>}>
        <WorldSourceConnections india={state.projection} research={research} shell={shell} showDirectionChoices={!compact} />
      </React.Suspense>
    </>}
  </section>;
}

export function PublicWorldFindingFocus({ finding, context, shell }) {
  const location = useLocation();
  const auth = useAuth();
  const research = useResearch();
  const [actionNote, setActionNote] = useState("");
  const readingEntry = `finding:${finding.sourceId}`;
  const [followOpen, setFollowOpen] = useEntryOpen(`${readingEntry}:follow`);
  const [evidenceOpen, onEvidenceToggle] = useRememberedOpen(`${readingEntry}:evidence`);
  const [topicsOpen, onTopicsToggle] = useRememberedOpen(`${readingEntry}:topics`);
  const [sourceOpen, onSourceToggle] = useRememberedOpen(`${readingEntry}:source`);
  const sourceRefs = [...new Set([
    finding.sourceRef,
    ...(finding.sourceRefs || []),
    ...(finding.occurrences || []).flatMap((occurrence) => [occurrence.sourceRef, ...(occurrence.sourceRefs || [])]),
  ].filter(Boolean))];
  const occurrenceCount = finding.occurrenceCount || finding.occurrences?.length;
  const contributor = [...new Set(finding.contributors?.length ? finding.contributors : [finding.contributor])]
    .filter(Boolean).join(" · ");
  const attribution = finding.attributionLabel || contributor;
  const sourceContributor = finding.sourceContributor;
  const sourceCreditMatches = sourceContributor && contributor === sourceContributor.label
    && finding.recordedCalculation?.attachment && finding.presentation?.attributionState !== "resolved";
  const sharedAttribution = sourceCreditMatches || (sourceContributor
    && (!attribution || attribution.includes(sourceContributor.label)) && !attribution.includes("טרם אומתה"));
  const topics = [...new Map([
    finding.linkedTopicRating, ...(finding.linkedTopicRatings || []),
  ].filter(Boolean).map((topic) => [topic.topicId || topic.href || topic.title, topic])).values()];
  const [linkedTopic, ...otherTopics] = topics;
  const publicShare = worldFindingPublicShare(finding);
  const linkedFollow = publicReadingActionsLocked(auth.isAdmin) ? null : worldFindingFollowTarget(finding);
  const returnHref = String(context?.returnTo?.href || "");
  const canReturnToBeitMidrash = /^\/beit-midrash(?:[/?#]|$)/.test(returnHref);
  const canReturnToGallery = isExactGalleryFindingReturn2029(returnHref, sourceRefs);
  const findingAnchor = `finding-${encodeURIComponent(String(finding.sourceId))}`;
  const calculation = finding.recordedCalculation;
  const statement = finding.statement || "ממצא מחקר";
  const summary = finding.secondary?.trim();
  const repeatsCalculation = calculation && /^נטען כי הערך הגימטרי של הביטוי .+ הוא -?\d+\.?$/.test(summary || "");
  const numberHref = finding.href?.startsWith("/") ? finding.href : null;
  const extraNumbers = [...new Set(finding.documentedNumbers || [])].filter((value) => numberHref !== `/number/${value}`);
  const verification = axisLabel(RESEARCH_VERIFICATION_LABELS_HE, finding.verification, null);
  const verificationNotice = ["mismatch", "partial_match_with_mismatches", "partial_needs_review"].includes(finding.verification)
    ? verification : null;
  const evidenceLabel = finding.evidenceQuality?.label;
  const hasSourceCount = Number.isInteger(finding.independentSourceCount);
  const hasEvidenceLabel = Boolean(evidenceLabel && evidenceLabel !== "אין נתון" && evidenceLabel !== verification);
  const hasEvidence = calculation || verification || hasEvidenceLabel || hasSourceCount;
  const sourceHref = finding.exactSourceHref || finding.sourceHref;
  const moreSourceLinks = [...new Set((finding.occurrences || []).map((occurrence) => occurrence.sourceHref)
    .filter((href) => href && href !== sourceHref))];
  const sourceAction = finding.sourceLocatorMissing ? "פתיחת הפוסט" : "פתיחת המקור";
  const entity = publicShare && makeEntity({ type: "research_object", ref: finding.sourceId, title: statement,
    link: finding.canonicalFindingHref, metadata: { sourceRef: finding.sourceRef, value: calculation?.value, method: calculation?.method } });
  const canSave = entity && !auth.loading && (!personalActionsLocked(auth) || shell.openWorkspace) && research.saveItem;
  const canResearch = entity && research.researchWorkspaceActive && research.addToResearch
    && (research.researchActionsAvailable && auth.user?.id || shell.openWorkspace);
  const adding = useResearchAdd2029({ research, entity, owner: auth.user?.id });
  const inResearch = adding.inResearch && !adding.failed;
  const retryLabel = adding.failed ? "ניסיון נוסף להוספה למחקר" : null;
  const share = () => setActionNote(openBarShare({ ...publicShare, type: "finding",
    entityId: publicShare.sourceId, sourceSurface: "world", label: "הממצא", channels: ["native", "copy"] }) ? "" : "חלונית השיתוף אינה זמינה כרגע.");
  const add = () => {
    if (!research.researchActionsAvailable || personalActionsLocked(auth) || !auth.user?.id) {
      shell.openWorkspace?.();
      return;
    }
    setActionNote("");
    adding.add();
  };
  const topicLink = (topic) => <>
    <span>{topic.connectionState === "documented_attachment" ? "שיוך מתועד" : "נושא לבחינה"} · </span>
    {topic.href ? <Link to={topic.href}>{topic.title}</Link> : <b>{topic.title}</b>}
  </>;

  return <section className="sod29-section sod29-world-public-finding" aria-labelledby={`${findingAnchor}-title`}>
    <article className="sod29-world-public-finding-article" id={findingAnchor} tabIndex={-1}
      data-world-return-anchor data-world-public-finding={finding.sourceId} data-world-reader-finding={finding.sourceId}
      data-world-reader-source={finding.sourceRef || ""} data-world-reader-href={sourceHref}
      data-world-reader-topic={linkedFollow?.topic}>
      <header className="sod29-world-public-finding-lead">
        <h2 id={`${findingAnchor}-title`}>{statement}</h2>
        {calculation ? <p className="sod29-world-public-finding-equation" data-finding-calculation>
          <bdi className="sod29-world-public-finding-expression">{calculation.expression}</bdi>
          {numberHref ? <Link to={numberHref} data-world-reader-term={calculation.value}><bdi>{calculation.value}</bdi></Link>
            : <bdi>{calculation.value}</bdi>}
          <small>{canonicalMethodPublicLabel(calculation.method)}</small>
        </p> : null}
        {summary && !repeatsCalculation && summary !== statement ? <p className="sod29-world-public-finding-summary" data-long={summary.length > 125 || undefined}>{summary}</p> : null}

        <div className="sod29-world-public-finding-byline">
          {sharedAttribution ? <Link to={sourceContributor.href}>{sourceContributor.label}</Link>
            : attribution ? <span>{attribution}</span> : null}
          {sourceContributor && !sharedAttribution ? <Link to={sourceContributor.href}>מקור אצל {sourceContributor.label}</Link> : null}
          {finding.statusLabel ? <span data-public-research-status={finding.status}>
            {finding.publicationRecorded ? "פורסם" : finding.status === "approved" ? "מאושר במחקר" : finding.statusLabel}
          </span> : null}
          <ContentCardDate2029 label="נוסף למחקר" value={finding.createdAt} />
        </div>

        {linkedTopic || calculation?.attachment || (numberHref && !calculation) || extraNumbers.length ? <div className="sod29-world-public-finding-tree" aria-label="הקשרים בעץ">
          {linkedTopic ? <div>{topicLink(linkedTopic)}</div> : null}
          {calculation?.attachment ? <span>חיבור בעץ לפי החישוב המתועד</span> : null}
          {numberHref && !calculation ? <Link to={numberHref} data-world-reader-term={finding.value}>דף המספר {finding.value}</Link> : null}
          {extraNumbers.map((value) => <Link key={value} to={`/number/${value}#number-world-public`}
            data-world-reader-term={value}>דף המספר {value}</Link>)}
        </div> : null}

        {sourceHref?.startsWith("/") ? <Link className="sod29-action primary sod29-world-public-finding-source"
          to={sourceHref} state={worldReturnLinkState(`${location.pathname}${location.search}${location.hash}`)}>{sourceAction}</Link>
          : sourceHref ? <a className="sod29-action primary sod29-world-public-finding-source"
            href={sourceHref} target="_blank" rel="noreferrer">{sourceAction}</a> : null}
      </header>

      {verificationNotice ? <p className="sod29-world-public-finding-conflict" role="note">{verificationNotice}</p> : null}
      {finding.structuredEvidence ? <React.Suspense fallback={<WaitingLine data-world-return-pending="structure">פותח את הראיות והחישובים</WaitingLine>}>
        <WorldStructuredFinding2029 key={finding.sourceId} finding={finding} anchor={findingAnchor} />
      </React.Suspense> : null}
      {hasEvidence ? <details className="sod29-world-public-finding-evidence" open={evidenceOpen} onToggle={onEvidenceToggle}>
        <summary>מה נבדק</summary>
        <ul>
          {calculation ? <li>החישוב המוצג אומת במנוע.</li> : null}
          {verification && (!calculation || finding.verification !== "match") ? <li>מצב בדיקת הממצא · {verification}</li> : null}
          {hasEvidenceLabel ? <li>איכות הראיות · {evidenceLabel}</li> : null}
          {hasSourceCount ? <li>מקורות עצמאיים שתועדו · {finding.independentSourceCount}</li> : null}
        </ul>
      </details> : null}

      {otherTopics.length ? <details className="sod29-world-public-finding-details" open={topicsOpen} onToggle={onTopicsToggle}>
        <summary>נושאים נוספים · {otherTopics.length}</summary>
        <ul>{otherTopics.map((topic) => <li key={topic.topicId || topic.href || topic.title}>{topicLink(topic)}</li>)}</ul>
      </details> : null}

      {!sourceHref ? <p className="sod29-world-public-finding-note">אין כרגע קישור ציבורי למקור.</p> : null}
      {finding.sourceLocatorMissing && sourceHref
        ? <p className="sod29-world-public-finding-note">אפשר לקרוא את הפוסט. המיקום המדויק בתוכו עדיין לא זוהה.</p> : null}
      <details className="sod29-world-public-finding-details" data-world-finding-source-details open={sourceOpen} onToggle={onSourceToggle}>
        <summary>פרטי המקור{occurrenceCount > 1 ? ` · ${occurrenceCount} הופעות` : ""}</summary>
        {occurrenceCount > 1 ? <p>הופעות חוזרות של הממצא נשמרו עם מזהי המקור שלהן.</p> : null}
        {moreSourceLinks.length ? <ul>{moreSourceLinks.map((href, index) => <li key={href}>
          <a href={href} target="_blank" rel="noreferrer">פתיחת מקור נוסף {index + 1}</a>
        </li>)}</ul> : null}
        {finding.sourceLabel ? <p>{finding.sourceLabel}</p> : null}
        <small>מזהה הממצא</small> <code dir="ltr">{finding.sourceId}</code>
        {sourceRefs.length ? <ul>{sourceRefs.map((ref) => <li key={ref}><code dir="ltr">{ref}</code></li>)}</ul> : null}
      </details>

      {canSave || publicShare || linkedFollow || canResearch ? <div className="r29 post-reading-actions" role="group" aria-label="פעולות לממצא">
        <div className="post-reading-action-row sod29-world-public-finding-actions">
          {canSave ? <PersonalSaveButton2029 entity={entity} royal /> : null}
          {publicShare ? <button data-action-id="world.findingshare" type="button" className="r29-btn is-quiet" aria-label="שיתוף" title="שיתוף" aria-haspopup="dialog" onClick={share}>
            <NavigationIcon2029 name="share" size={18} /><span>שיתוף</span>
          </button> : null}
          {linkedFollow ? <button data-action-id="world.findingfollow" type="button" className="r29-btn is-quiet" aria-label="מעקב" title="מעקב בנושא"
            aria-expanded={followOpen} aria-controls={`${findingAnchor}-follow`} onClick={() => setFollowOpen(!followOpen)}>
            <BellGlyph size={18} /><span>מעקב</span>
          </button> : null}
          <WorldResearchActions2029 stationOnly className="r29-btn is-quiet" target={findingTarget(finding)} />
          {canResearch ? <button data-action-id="world.findingadd" type="button" className="r29-btn is-quiet" aria-label={retryLabel || (inResearch ? "במחקר" : "הוסף למחקר")}
            title={retryLabel || (inResearch ? "במחקר" : "הוסף למחקר")} aria-pressed={adding.inResearch} disabled={inResearch} onClick={add}>
            <NavigationIcon2029 name="research" size={18} /><span>{retryLabel || (inResearch ? "במחקר" : "הוסף למחקר")}</span>
          </button> : null}
        </div>
        {linkedFollow ? <div id={`${findingAnchor}-follow`} hidden={!followOpen} className="sod29-world-public-finding-follow">
          {followOpen ? <WatchButton topic={linkedFollow.topic} source="world:linked_topic" label="מעקב" followLabel="במעקב"
            explainer={`שמירת הנושא ״${linkedFollow.title}״ במרכז המעקבים. משלוח התראות תלוי בערוץ עדכונים מאומת.`}
            variant="2029" noPush compact /> : null}
        </div> : null}
        {canResearch && adding.notice ? <p role="status" data-research-add={adding.phase}>{adding.notice}</p> : null}
        {actionNote ? <p role="status">{actionNote}</p> : null}
      </div> : null}
      <div className="sod29-actions sod29-world-public-finding-actions">
        <WorldHeichalHandoff2029 id={finding.sourceId} type="research_object"
          label={statement} sourceRef={finding.sourceRef || sourceRefs[0]} />
        <WorldExactReturn2029 href={new URLSearchParams(location.search).get("returnTo") || location.state?.returnTo} />
        {canReturnToBeitMidrash || canReturnToGallery ? <button data-action-id="world.findingreturn" className="sod29-action" type="button" onClick={() => shell.returnExact()}>
          {canReturnToGallery ? "חזרה לתמונה בגלריה" : `חזרה מדויקת אל ${context.returnTo.label || "בית המדרש"}`}
        </button> : null}
      </div>
    </article>
  </section>;
}

function LiveWorldLanding({ research, shell, context }) {
  const location = useLocation();
  const navigate = useNavigate();
  const palette = use2029Palette();
  const { isAdmin, loading: authLoading } = useAuth();
  const [filterTarget, setFilterTarget] = useState(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [activeView, setActiveView] = useState(() => resolveWorldLandingView(location));
  const [knowledgeKind, setKnowledgeKind] = useState(() => resolveWorldKnowledgeKind(location.search));
  const [orbitMenuOpen, setOrbitMenuOpen] = useState(false);
  // The next treasury selection depends on the visitor's previous read and a new draw.
  // Keep the search orbit in the shared opening. Show the selection once in this browser.
  const [orbitReady, setOrbitReady] = useState(false);
  useEffect(() => { setOrbitReady(true); }, []);
  const orbitMenuRef = useRef(null);
  const onRealityMap = activeView === WORLD_LANDING_VIEW.REALITY_MAP && Boolean(MapTimeline);
  const onStart = activeView === WORLD_LANDING_VIEW.START || (activeView === WORLD_LANDING_VIEW.REALITY_MAP && !MapTimeline);
  const [topicsSection, topicsEntered] = useWorldSectionActivation(onStart);
  const [updatesSection, updatesEntered] = useWorldSectionActivation(onStart);
  const wantsStartTopics = onStart && topicsEntered;
  const wantsUpdates = activeView === WORLD_LANDING_VIEW.LIVE || (onStart && (updatesEntered || location.hash === "#world-public-updates"));
  const focusedPublicFindingId = useMemo(
    () => resolveWorldFindingId(location),
    [location.hash, location.search],
  );
  const [publicFinding, setPublicFinding] = useState({
    id: null, loading: false, finding: null, error: null,
  });
  const [landing, setLanding] = useState({
    contributorLoading: false,
    discoveryLoading: false,
    journeyLoading: false,
    contributors: null,
    discovery: null,
    journey: null,
    contributorError: null,
    discoveryError: null,
    journeyError: null,
  });
  const landingRequests = useRef({ contributors: null, discovery: null, journey: null });
  const publicFindingRequest = useRef(0);
  const openAnchoredContext = (nextContext) => {
    research.setResearchContext?.(nextContext);
    navigate("/world?focus=context", { replace: true });
  };
  const openLandingView = (view, { kind, jump = false } = {}) => {
    setOrbitMenuOpen(false);
    setActiveView(view);
    if (kind) setKnowledgeKind(kind);
    const target = worldLandingViewLocation(view, view === WORLD_LANDING_VIEW.SOURCES ? "" : location.search, { kind });
    if (jump) navigate(`${target}#world-reading`, { state: { worldReadingJump: true } });
    else {
      navigate(target);
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    }
  };
  useEffect(() => {
    if (!orbitMenuOpen) return undefined;
    const frame = window.requestAnimationFrame(() => orbitMenuRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [orbitMenuOpen]);
  useEffect(() => {
    if (wasReturnedEntry() || !location.state?.worldReadingJump || !["#world-reading", "#world-orbit"].includes(location.hash)) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(location.hash.slice(1));
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.key, location.state?.worldReadingJump]);
  const landingParams = new URLSearchParams(location.search);
  const findingQuery = (landingParams.get("findingQuery") || "").slice(0, 160);
  const findingTier = landingParams.get("findingTier") === "candidate" ? "candidate" : "";
  const [catalogExpanded, setCatalogExpanded] = useState(false);
  const allQuery = landingParams.get("topicQuery") || "";
  const allCreator = landingParams.get("topicCreator") || "all";
  const changeTopicFilter = (key, value) => {
    const next = new URLSearchParams(location.search);
    if (value) next.set(key, value); else next.delete(key);
    navigate({ search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true });
  };
  const [allCreatorOptions, setAllCreatorOptions] = useState([]);
  const [allConvergences, setAllConvergences] = useState({
    loading: true, loadingMore: false, cards: [], hasMore: false, total: null, error: null,
  });
  const [topicDetail, setTopicDetail] = useState({ loading: false, card: null, finding: null, error: null });
  const focusedContributorSourceRef = useMemo(
    () => new URLSearchParams(location.search).get("sourceRef"),
    [location.search],
  );

  useEffect(() => {
    setActiveView(resolveWorldLandingView(location));
    setKnowledgeKind(resolveWorldKnowledgeKind(location.search));
  }, [location.hash, location.search]);

  useEffect(() => {
    let alive = true;
    const requestId = ++publicFindingRequest.current;
    if (activeView !== WORLD_LANDING_VIEW.FINDING) {
      setPublicFinding({ id: null, loading: false, finding: null, error: null });
      return () => { alive = false; };
    }
    if (!focusedPublicFindingId) {
      setPublicFinding({ id: null, loading: false, finding: null, error: null });
      return () => { alive = false; };
    }

    setPublicFinding({ id: focusedPublicFindingId, loading: true, finding: null, error: null });
    // The reader (with the approved-findings projection it carries) is needed only by the finding view.
    import("../lib/research/worldPublicFindingReader.js")
      .then(({ fetchWorldPublicFindingById }) => fetchWorldPublicFindingById(focusedPublicFindingId))
      .then((finding) => {
        if (!alive || requestId !== publicFindingRequest.current) return;
        setPublicFinding({
          id: focusedPublicFindingId,
          loading: false,
          finding,
          error: null,
        });
      })
      .catch((error) => {
        if (alive && requestId === publicFindingRequest.current) {
          setPublicFinding({ id: focusedPublicFindingId, loading: false, finding: null, error });
        }
      });
    return () => { alive = false; };
  }, [activeView, focusedPublicFindingId]);

  const findingView = activeView === WORLD_LANDING_VIEW.FINDING && Boolean(focusedPublicFindingId);
  useReturnPlace({
    entryKey: location.key,
    ready: findingView
      ? publicFinding.id === focusedPublicFindingId && !publicFinding.loading
      : !wantsUpdates || Boolean(landing.discovery || landing.discoveryError),
  });

  useEffect(() => {
    if (wasReturnedEntry() || !publicFinding.finding || activeView !== WORLD_LANDING_VIEW.FINDING) return undefined;
    const suffix = encodeURIComponent(String(publicFinding.finding.sourceId));
    const anchor = `finding-${suffix}`;
    if (publicFinding.finding.structuredEvidence && location.hash.startsWith(`#${anchor}-structured`)) return undefined;
    const handoff = `world-heichal-${suffix}`;
    const frame = window.requestAnimationFrame(() => {
      const action = location.hash === `#${handoff}` ? document.getElementById(handoff) : null;
      if (action) action.focus({ preventScroll: true });
      (action || document.getElementById(anchor))?.scrollIntoView({ block: action ? "center" : "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeView, publicFinding.finding, location.hash, location.key]);

  const contributorPromise = () => {
    if (!landingRequests.current.contributors) {
      landingRequests.current.contributors = import("../lib/research/worldPublicPeopleIndex.js").then(m => m.readWorldPublicPeopleIndex());
    }
    return landingRequests.current.contributors;
  };

  useEffect(() => {
    if (!inventoryOpen && !wantsStartTopics && !wantsUpdates && ![WORLD_LANDING_VIEW.SOURCES, WORLD_LANDING_VIEW.CONNECTIONS].includes(activeView)) return;
    let alive = true;
    setLanding((prev) => prev.contributors || prev.contributorLoading
      ? prev : { ...prev, contributorLoading: true, contributorError: null });
    contributorPromise()
      .then((contributors) => { if (alive) setLanding((prev) => ({ ...prev, contributorLoading: false, contributors, contributorError: null })); })
      .catch((contributorError) => {
        landingRequests.current.contributors = null;
        if (alive) setLanding((prev) => ({ ...prev, contributorLoading: false, contributors: null, contributorError }));
      });
    return () => { alive = false; };
  }, [activeView, inventoryOpen, wantsStartTopics, wantsUpdates]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!wantsUpdates) return;
    let alive = true;
    setLanding((prev) => prev.discovery || prev.discoveryLoading
      ? prev : { ...prev, discoveryLoading: true, discoveryError: null });
    if (!landingRequests.current.discovery) {
      landingRequests.current.discovery = contributorPromise().then((projection) => fetchWorldDiscoveryStream({
        limit: 24,
        publicPeople: projection?.people || [],
        includeResearch: true,
      }));
    }
    landingRequests.current.discovery
      .then((discovery) => { if (alive) setLanding((prev) => ({ ...prev, discoveryLoading: false, discovery, discoveryError: null })); })
      .catch((discoveryError) => {
        landingRequests.current.discovery = null;
        if (alive) setLanding((prev) => ({ ...prev, discoveryLoading: false, discovery: null, discoveryError }));
      });
    return () => { alive = false; };
  }, [wantsUpdates]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (wasReturnedEntry() || location.hash !== "#world-public-updates" || !wantsUpdates) return;
    document.getElementById("world-public-updates")?.scrollIntoView({ block: "start" });
  }, [location.hash, wantsUpdates, landing.discoveryLoading]);

  useEffect(() => {
    if (activeView !== WORLD_LANDING_VIEW.JOURNEY) return;
    let alive = true;
    setLanding((prev) => prev.journey || prev.journeyLoading
      ? prev : { ...prev, journeyLoading: true, journeyError: null });
    if (!landingRequests.current.journey) landingRequests.current.journey = fetchGoldenWorldJourney878();
    landingRequests.current.journey
      .then((journey) => { if (alive) setLanding((prev) => ({ ...prev, journeyLoading: false, journey, journeyError: null })); })
      .catch((journeyError) => {
        landingRequests.current.journey = null;
        if (alive) setLanding((prev) => ({ ...prev, journeyLoading: false, journey: null, journeyError }));
      });
    return () => { alive = false; };
  }, [activeView]);

  useEffect(() => {
    if (landing.discoveryLoading || !landing.discovery || !wantsUpdates) return;
    return watchWorldDiscoveryStream({
      limit: 24, publicPeople: landing.contributors?.people || [], includeResearch: true, immediate: false,
      onResult: (discovery) => {
        landingRequests.current.discovery = Promise.resolve(discovery);
        setLanding((prev) => ({ ...prev, discovery, discoveryError: null }));
      },
      onError: (discoveryError) => setLanding((prev) => ({ ...prev, discoveryError })),
    });
  }, [wantsUpdates, landing.discoveryLoading, Boolean(landing.discovery), landing.contributors]); // keep the timer across refreshes

  useEffect(() => {
    let alive = true;
    if (activeView !== WORLD_LANDING_VIEW.CONNECTIONS) return () => { alive = false; };
    fetchTopicCreatorOptions()
      .then((rows) => { if (alive) setAllCreatorOptions(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (alive) setAllCreatorOptions([]); });
    return () => { alive = false; };
  }, [activeView]);

  useEffect(() => {
    let alive = true;
    if (!wantsStartTopics && activeView !== WORLD_LANDING_VIEW.CONNECTIONS) return () => { alive = false; };
    const timer = setTimeout(async () => {
      setAllConvergences((prev) => ({ ...prev, loading: true, loadingMore: false, cards: [], error: null }));
      try {
        const result = await fetchExplorerFacetPage("topic", {
          q: allQuery.trim() || null,
          creator: allCreator === "all" ? null : allCreator,
          includeTotal: activeView !== WORLD_LANDING_VIEW.START,
          limit: activeView === WORLD_LANDING_VIEW.START ? 4 : ALL_CONVERGENCES_PAGE_SIZE,
          offset: 0,
        });
        if (!alive) return;
        setAllConvergences({
          loading: false,
          loadingMore: false,
          cards: result?.cards || [],
          hasMore: Boolean(result?.hasMore),
          total: result?.total != null && Number.isFinite(Number(result.total)) ? Number(result.total) : null,
          error: null,
        });
      } catch (error) {
        if (alive) setAllConvergences({ loading: false, loadingMore: false, cards: [], hasMore: false, total: null, error });
      }
    }, allQuery ? 260 : 0);
    return () => { alive = false; clearTimeout(timer); };
  }, [activeView, allQuery, allCreator, wantsStartTopics]);

  const CatalogLabel = allConvergences.loadingMore ? WaitingLine : "span";
  const loadMoreConvergences = async () => {
    if (allConvergences.loading || allConvergences.loadingMore || !allConvergences.hasMore) return;
    setAllConvergences((prev) => ({ ...prev, loadingMore: true, error: null }));
    try {
      const result = await fetchExplorerFacetPage("topic", {
        q: allQuery.trim() || null,
        creator: allCreator === "all" ? null : allCreator,
        includeTotal: true,
        limit: ALL_CONVERGENCES_PAGE_SIZE,
        offset: allConvergences.cards.length,
      });
      setAllConvergences((prev) => ({
        ...prev,
        loadingMore: false,
        cards: [...prev.cards, ...(result?.cards || [])],
        hasMore: Boolean(result?.hasMore),
        total: result?.total != null && Number.isFinite(Number(result.total)) ? Number(result.total) : prev.total,
      }));
    } catch (error) {
      setAllConvergences((prev) => ({ ...prev, loadingMore: false, error }));
    }
  };

  const openCard = async (card) => {
    if (!card) return;
    if (card.facet === "topic") {
      setTopicDetail({ loading: true, card, finding: null, error: null });
      try {
        const finding = await fetchExplorerFacetDetail("topic", card);
        setTopicDetail({ loading: false, card, finding, error: null });
      } catch (error) {
        setTopicDetail({ loading: false, card, finding: null, error });
      }
      return;
    }

    if (card.facet === "book") {
      shell.go(`/books/${encodeURIComponent(card.refId)}`);
      return;
    }

    const selection = explorerCardSelection(card);
    openAnchoredContext({
      subject: {
        id: String(card.refId),
        type: card.facet,
        label: card.label,
        href: "/world",
      },
      selection: selection || { entityId: String(card.refId), entityType: card.facet },
      lens: "world",
      returnTo: context?.returnTo || null,
    });
  };

  const startJourney = (journey) => {
    if (WORLD_878_JOURNEY_LOCKED) return;
    const root = Number(journey?.rootValue);
    if (!Number.isSafeInteger(root)) return;
    research.addJourney?.({
      root,
      path: [{ type: "number", value: root }],
      world: "world",
      msg: journey.id,
    });
    openAnchoredContext({
      subject: { id: String(root), type: "number", label: String(root), href: "/world" },
      selection: { entityId: String(root), entityType: "number" },
      lens: "world",
      journey: { id: journey.id, kind: journey.kind || "golden", position: 0 },
      dimensions: {
        journeySource: "world-landing",
        journeySemanticId: journey.id,
        journeyRoot: root,
        journeyVisitedValues: [root],
        journeyMeetingSlugs: [],
      },
      returnTo: { href: "/world", label: "העולם" },
    });
  };

  const resumeJourney = (savedJourney) => {
    if (WORLD_878_JOURNEY_LOCKED) return;
    const root = Number(savedJourney?.root);
    if (root !== GOLDEN_WORLD_JOURNEY_878.rootValue) return;
    const pathValues = (Array.isArray(savedJourney.path) ? savedJourney.path : [])
      .map((step) => Number(step?.value ?? step))
      .filter(Number.isSafeInteger);
    const visited = [...new Set([root, ...pathValues])];
    const current = visited[visited.length - 1] || root;
    openAnchoredContext({
      subject: { id: String(current), type: "number", label: String(current), href: "/world" },
      selection: { entityId: String(current), entityType: "number" },
      lens: "world",
      journey: {
        id: GOLDEN_WORLD_JOURNEY_878.id,
        kind: GOLDEN_WORLD_JOURNEY_878.kind,
        position: Math.max(0, visited.length - 1),
      },
      dimensions: {
        journeySource: "saved-research",
        journeySemanticId: GOLDEN_WORLD_JOURNEY_878.id,
        journeyRoot: root,
        journeyVisitedValues: visited,
        journeyMeetingSlugs: [],
      },
      returnTo: { href: "/world", label: "העולם" },
    });
  };

  const topicNumbers = useMemo(() => (
    (topicDetail.finding?.projection?.anchors || [])
      .filter((anchor) => anchor?.type === "number" && Number.isFinite(Number(anchor.value)))
      .map((anchor) => Number(anchor.value))
  ), [topicDetail.finding]);

  const openTopicNumber = (value, returnTo = { href: "/world", label: topicDetail.card?.label || "העולם" }) => {
    openAnchoredContext({
      subject: { id: String(value), type: "number", label: String(value), href: "/world" },
      selection: { entityId: String(value), entityType: "number" },
      lens: "world",
      returnTo,
    });
  };
  const searchFromOrbit = (event) => {
    event.preventDefault();
    const term = String(new FormData(event.currentTarget).get("q") || "").trim();
    if (!term) return;
    setOrbitMenuOpen(false);
    if (/^\d+$/.test(term) && Number.isSafeInteger(Number(term))) {
      openTopicNumber(Number(term), { href: "/world#world-orbit", label: "עיגול העולם" });
      return;
    }
    const params = new URLSearchParams({ view: WORLD_LANDING_VIEW.FINDINGS, findingQuery: term });
    setActiveView(WORLD_LANDING_VIEW.FINDINGS);
    navigate(`/world?${params}#world-reading`, { state: { worldReadingJump: true } });
  };

  const lastJourney = Array.isArray(research.journeys)
    ? research.journeys.find((journey) => Number(journey?.root) === GOLDEN_WORLD_JOURNEY_878.rootValue) || null
    : null;
  const publicCreator = (creator) => landing.contributors?.people?.find((person) =>
    person.slug === creator || person.displayName === creatorLabel(creator));
  // כל נושא הוא שער: המספר שלו במדליון, השם, ומי שמצא. הדירוג והמועדים נשארים מתחתיו.
  const renderCatalogCards = (cards) => <div className="r29 rr29 tr29"><div className="rr29-gates">{cards.map((card, cardIndex) => {
    const [first, ...also] = card.numbers?.length ? levelNumbers(card.numbers, card.highlightNumbers, 5) : [];
    const creator = publicCreator(card.creator)?.displayName;
    return <div className="rr29-gate" key={card.id}>
      <Link to={card.href} data-world-topic={card.refId}>
        {first ? <RoyalNumber2029 value={first.n} /> : <i className="r29-medal" aria-hidden="true"><NavigationIcon2029 name="graph" size={26} /></i>}
        <strong><ResearchText2029 text={gateTitle2029(card.label || "", first?.n)} numbers={card.numbers} /></strong>
        {creator ? <small>{creator}</small> : null}
        {card.sub ? <p><ResearchText2029 text={card.sub} numbers={card.numbers} /></p> : null}
      </Link>
      {also.length ? <div className="rr29-also" aria-label="עוד מספרים בנושא, הבולטים קודם">{also.map(({ n, level }) => <GemValue2029 key={n} value={n} className={`k29-num is-l${level}`} />)}</div> : null}
      <ContentCardDate2029 label="אושר לפרסום" value={card.approvedAt} />
      {!card.approvedAt && card.createdAt ? <ContentCardDate2029 label="נוסף לקטלוג" value={card.createdAt} /> : null}
      {card.occurredAt ? <ContentCardDate2029 label="מועד האירוע" value={card.occurredAt} /> : null}
      <ConvergenceRatings2029 quality={card.quality} meterScore={card.meterScore} highlightNumbers={card.highlightNumbers} numbers={card.numbers} autoTiers={cardIndex < 8} popover />
    </div>;
  })}</div></div>;

  const discoveryItems = Array.isArray(landing.discovery?.items) ? landing.discovery.items : [];
  useEffect(() => {
    if (wasReturnedEntry() || !location.hash.startsWith("#group-source-")) return;
    const element = document.getElementById(location.hash.slice(1));
    const card = element?.closest(".sod29-world-group-source");
    if (card) {
      card.open = true;
      card.scrollIntoView({ block: "nearest" });
    }
  }, [location.hash, discoveryItems, landing.discovery?.arrivals, activeView]);

  const openDiscoveryItem = (item, options = {}) => {
    if (!item) return;
    const publicUpdatesReturnHref = `${location.pathname}${location.search}#world-public-updates`;
    if (item.sourceKind === "group_message") {
      research.updateResearchContext?.({ subject: null, selection: { entityId: item.sourceRef, entityType: 'source', sourceRef: item.sourceRef }, lens: 'world' });
      if (!options.inline) shell.go(item.href, { preserve: false });
      return;
    }
    if (item.kind === "source" && item.sourceKind === "post" && item.href) {
      research.updateResearchContext?.({
        subject: { id: item.sourceRef, type: "post", label: item.label, href: item.href },
        selection: { entityId: item.sourceRef, entityType: "post", sourceRef: item.sourceRef },
        lens: "reading",
        returnTo: { href: publicUpdatesReturnHref, label: "העדכונים בעולם",
          subject: context?.subject || null, selection: context?.selection || null,
          lens: "world", dimensions: context?.dimensions || {}, journey: context?.journey || null },
      });
      shell.go(item.href, { preserve: false });
      return;
    }
    if (item.kind === "convergence" && item.slug) {
      openCard({ id: item.id, facet: "topic", label: item.label, sub: item.summary, refId: item.slug });
      return;
    }
    if (item.kind === "finding") {
      const id = item.id?.match(/^research:([a-f0-9-]{36})$/i)?.[1];
      const source = worldExactSourceHref(item.sourceRef);
      const study = !authLoading && isAdmin && item.sourceRef?.startsWith("channel_updates:") && worldStudyHref(id);
      const href = id ? (study || "/world?finding=" + id) : source || (Number.isFinite(item.value)
        && Number.isSafeInteger(item.value) && item.value >= 0
        ? numberWorldHref({ value: item.value, kind: "findings", returnTo: publicUpdatesReturnHref }) : null);
      if (href) navigate(href, { state: {
        ...worldReturnLinkState(publicUpdatesReturnHref), entrySource: "world-discovery-finding",
      } });
      return;
    }
    if (item.kind === "writer" && item.href) {
      shell.go(`${item.href}?${new URLSearchParams({ returnTo: publicUpdatesReturnHref })}`, { preserve: false });
    }
  };
  const creatorLabel = (value) => {
    if (!value) return "מקור לא צוין";
    if (value === "ai") return "AI";
    if (value === "agent:sod1820") return "SOD1820 · סוכן אוטומטי";
    return value;
  };

  // Preserve the Golden 878 invitation inside the single composed public World.
  const goldenJourneySection = WORLD_878_JOURNEY_LOCKED
    ? <section className="sod29-section sod29-world-journey-section is-locked" aria-label="מסע 878 נעול" data-world-journey-locked="878">
        <div className="sod29-section-head"><div><div className="sod29-kicker">מסע · שמור לעריכה</div><h2>מסע 878 · נעול</h2>
          <p className="sod29-muted">המסע אינו פתוח לכניסה כרגע. המספר, המקורות, התמונות והגימטריות נשארים ציבוריים.</p>
        </div></div>
      </section>
    : (!landing.journeyLoading && (landing.journey || lastJourney || landing.journeyError) ? <section className="sod29-section sod29-world-journey-section" aria-label="מסעות בעולם">
      <div className="sod29-section-head">
        <div>
          <div className="sod29-kicker">המסע הראשון של 2029</div>
          <h2>מסע 878</h2>
          <div className="sod29-muted">מסע הוא תנועה בתוך העולם: עוגן, התכנסות, שביל ותחנה. הוא לא קובע מסקנה; הוא שומר את סדר התחנות ומציג מסלולי המשך.</div>
        </div>
        {lastJourney ? <button data-action-id="world.journeyresume" className="sod29-action" type="button" onClick={() => resumeJourney(lastJourney)}>המשך את מסע 878</button> : null}
      </div>
      {landing.journeyError ? <FrameState kind="unavailable" title="מסע 878 לא זמין כרגע">אפשר להמשיך דרך חיפוש, חוקר או התכנסות בלי להמציא מסלול חלופי.</FrameState> : null}
      {landing.journey ? <div className="sod29-world-journey-invitation">
        <div className="sod29-world-journey-number" aria-hidden="true">{landing.journey.rootValue}</div>
        <div className="sod29-world-journey-copy">
          <span className="sod29-kicker">מסע · פתוח בבנייה</span>
          <h3>המסע מתחיל ב־{landing.journey.rootValue}</h3>
          <p>{landing.journey.subtitle}</p>
          <div className="sod29-world-journey-paths" aria-label="שבילים ממסע 878">
            {landing.journey.paths.map((path) => <div className="sod29-world-journey-path-preview" key={path.id}>
              <span>878</span><b aria-hidden="true">←</b><strong>{path.targetValue}</strong>
              <small>{path.meetingTitle}</small>
            </div>)}
          </div>
          <div className="sod29-muted sod29-world-journey-truth-note">{landing.journey.truthNote}</div>
        </div>
        <button data-action-id="world.journeystart" className="sod29-action primary" type="button" onClick={() => startJourney(landing.journey)}>פתח 878 והתחל מסע</button>
      </div> : null}
    </section> : null);

  const sourceParams = new URLSearchParams(location.search);
  const compactCorpus = activeView === WORLD_LANDING_VIEW.SOURCES
    && sourceParams.get("source") === "tzvi-opoc" && !focusedContributorSourceRef;
  const searchSourcesFirst = !focusedContributorSourceRef && Boolean(sourceParams.get("q")?.trim());
  const orbitChoices = WORLD_LANDING_ENTRIES.map((entry) => ({
    ...entry, current: activeView === entry.view && (!entry.kind || entry.kind === knowledgeKind),
  }));
  const publicSourceSubjects = <React.Suspense key="source-matches" fallback={<WaitingLine>טוען נושאים ומקורות ציבוריים…</WaitingLine>}>
    <WorldPublicSourceSubjects2029 peopleIndex={landing.contributors} filterTarget={filterTarget} />
  </React.Suspense>;
  return <>
    {onStart ? <React.Suspense fallback={<div className="sod29-world-realm-hold"><CanonicalProgress compact title="פותח את חדרי העולם" /></div>}><WorldRealm2029 onSearch={searchFromOrbit} /></React.Suspense> : onRealityMap ? catalogLink : null}
    <nav className="sod29-section sod29-world-main-nav sod29-world-reading-target" id="world-orbit" tabIndex={-1} aria-label="עיון בעולם" data-inner={(!onStart && !onRealityMap) || undefined}>
      <WorldOrbitFindings2029 showFindings={orbitReady && (onStart || onRealityMap)}
        searchOpen={orbitMenuOpen} onSearch={() => setOrbitMenuOpen((open) => !open)}>
        <ResearchOrbit2029 home={{ label: "חיפוש ואינדקס בעולם", displayLabel: "חיפוש ואינדקס", expanded: orbitMenuOpen, controls: "world-orbit-menu" }}
          items={orbitChoices}
          onSelect={({ view, kind }) => view ? openLandingView(view, { kind, jump: true }) : setOrbitMenuOpen((open) => !open)} />
      </WorldOrbitFindings2029>
      <div className="sod29-world-orbit-menu" id="world-orbit-menu" tabIndex={-1} ref={orbitMenuRef} hidden={!orbitMenuOpen}>
        <form className="sod29-world-catalog-controls" onSubmit={searchFromOrbit}>
          <label className="sod29-world-catalog-search"><span>חיפוש בעולם</span>
            <input name="q" type="search" maxLength={160} placeholder="מספר או ביטוי" required />
          </label>
          <button data-action-id="world.search" className="sod29-action primary" type="submit">חפש</button>
        </form>
        <div className="sod29-actions">
          {MapTimeline ? <Link className="sod29-action" to={worldLandingViewLocation(WORLD_LANDING_VIEW.REALITY_MAP, location.search)}
            onClick={() => setOrbitMenuOpen(false)}>מפת המציאות</Link> : null}
          <Link className="sod29-action" to="/world#world-plane-story" onClick={() => setOrbitMenuOpen(false)}>סיפור המטוס</Link>
          <button data-action-id="world.command" className="sod29-action" type="button" onClick={shell.openCommand}>גימטריה</button>
          {WorldTzviConvergenceDrafts2029 ? <Link className="sod29-action" to="/world?view=connections#world-convergence-drafts"
            onClick={() => setOrbitMenuOpen(false)}>מחקרים לעיון</Link> : null}
        </div>
        <details className="sod29-world-filter-drawer" onToggle={(event) => setInventoryOpen(event.currentTarget.open)}
          onClickCapture={(event) => {
            const link = event.target.closest("a[href]");
            if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.currentTarget.open = false;
            setOrbitMenuOpen(false);
            const destination = new URL(link.href);
            const view = resolveWorldLandingView(destination);
            if (destination.origin !== window.location.origin || destination.pathname !== "/world"
              || destination.hash || view === WORLD_LANDING_VIEW.START) return;
            event.preventDefault();
            setActiveView(view);
            navigate(`${destination.pathname}${destination.search}#world-reading`, { state: { worldReadingJump: true } });
          }}>
          <summary>אינדקס הידע</summary>
          {inventoryOpen ? <React.Suspense fallback={<WaitingLine>פותח את האינדקס…</WaitingLine>}>
            <WorldNavigationInventory2029 index={landing.contributors} mapAvailable={Boolean(MapTimeline)} />
          </React.Suspense> : null}
        </details>
        <details className="sod29-world-filter-drawer">
          <summary>עוד דרכי עיון</summary>
          {onStart || onRealityMap ? <div className="sod29-actions">
            {WORLD_LANDING_ENTRIES.map(({ view, kind, label }) => <button data-action-id="world.entry" key={kind || view} className="sod29-action" type="button"
              onClick={() => openLandingView(view, { kind, jump: true })}>{label}</button>)}
          </div> : null}
          <WorldFilterGroup2029 label="סוג ידע">
            <div className="sod29-actions">
              {WORLD_MORE_ENTRIES.map(([kind, label]) => <button data-action-id="world.extra" key={kind} className="sod29-action" type="button"
                aria-pressed={activeView === WORLD_LANDING_VIEW.EXPLORE && knowledgeKind === kind}
                onClick={() => openLandingView(WORLD_LANDING_VIEW.EXPLORE, { kind, jump: true })}>{label}</button>)}
              <Link className="sod29-action" to="/world?view=gallery">חיפוש בגלריות</Link>
            </div>
          </WorldFilterGroup2029>
          <WorldFilterGroup2029 label="דרכי עיון נוספות">
            <div className="sod29-actions">
              <button data-action-id="world.journeys" className="sod29-action" type="button" onClick={() => openLandingView(WORLD_LANDING_VIEW.JOURNEY, { jump: true })}>מסעות</button>
              <Link className="sod29-action" to="/findings">ממצאים שפורסמו</Link>
              {isAdmin ? <button data-action-id="world.admin" className="sod29-action" type="button" onClick={() => openLandingView(WORLD_LANDING_VIEW.ADMIN, { jump: true })}>בקרת ממצאים</button> : null}
            </div>
          </WorldFilterGroup2029>
        </details>
      </div>
    </nav>
    {!onStart ? <div id="world-reading" tabIndex={-1} className="sod29-world-reading-target">
      {/* בחדר פנימי שמות החדרים עומדים מיד מעל החומר, ואין צורך בדרך חזרה אליהם. */}
      {onRealityMap ? <div className="sod29-world-reading-tools">
        <Link className="sod29-action" to={{ pathname: location.pathname, search: location.search, hash: "#world-orbit" }}
          state={{ worldReadingJump: true }}>חזרה לעיגול</Link>
      </div> : <div className="sod29-world-reading-tools">{catalogLink}</div>}
      {[WORLD_LANDING_VIEW.CONNECTIONS, WORLD_LANDING_VIEW.FINDINGS, WORLD_LANDING_VIEW.SOURCES].includes(activeView)
        ? <details className="sod29-world-filter-drawer"><summary>מסננים בתצוגה זו</summary><div ref={setFilterTarget} /></details> : null}
    </div> : null}
    {onRealityMap ? <React.Suspense fallback={<WaitingLine>טוען את המפה…</WaitingLine>}><MapTimeline /></React.Suspense> : null}
    {compactCorpus ? <React.Suspense fallback={<WaitingLine>טוען את העיון הציבורי…</WaitingLine>}>
      <WorldCorpusReview2029 index={landing.contributors} filterTarget={filterTarget} />
    </React.Suspense> : null}

    {activeView === WORLD_LANDING_VIEW.FINDINGS ? <section className="sod29-section" aria-label="חיפוש ממצאים">
      <WorldFilterGroup2029 target={filterTarget} label="חיפוש ממצאים">
      <form className="sod29-world-catalog-controls" key={findingQuery + findingTier} onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const term = String(form.get("q") || "").trim();
        const params = new URLSearchParams({ view: "findings" });
        if (term) params.set("findingQuery", term);
        if (form.get("tier") === "candidate") params.set("findingTier", "candidate");
        navigate(`/world?${params}`);
      }}>
        <label className="sod29-world-catalog-search"><span>חיפוש בטקסט הממצאים או לפי מספר</span>
          <input name="q" type="search" defaultValue={findingQuery} maxLength={160} /></label>
        <label>מצב בדיקה <select name="tier" defaultValue={findingTier}>
          <option value="">כל הממצאים הציבוריים</option>
          <option value="candidate">טרם אומתו</option>
        </select></label>
        <button data-action-id="world.findingsearch" className="sod29-action" type="submit">חיפוש ממצאים</button>
      </form>
      </WorldFilterGroup2029>
      <React.Suspense fallback={<WaitingLine>טוען ממצאים…</WaitingLine>}>
        <WorldPublicFindingList key={findingQuery + ":" + findingTier} scope="all" query={findingQuery} tier={findingTier} autoOpen />
      </React.Suspense>
    </section> : null}

    {activeView === WORLD_LANDING_VIEW.FINDING ? <>
      {publicFinding.loading ? <NativeStateSection><FrameState kind="loading" title="פותח את הממצא">
        טוען את הממצא מן הקורא הציבורי.
      </FrameState></NativeStateSection> : null}
      {publicFinding.error ? <NativeStateSection><FrameState kind="unavailable" title="הממצא אינו זמין כרגע">
        לא יוצג ממצא חלופי במקום המזהה שצוין בקישור.
      </FrameState></NativeStateSection> : null}
      {!publicFinding.loading && !publicFinding.error && !publicFinding.finding
        ? <NativeStateSection><FrameState kind="unavailable" title="הממצא המבוקש אינו זמין לציבור">
          ייתכן שהמזהה אינו קיים, אינו מפורסם או שאינו נגיש. לא הוחלף בממצא אחר.
        </FrameState></NativeStateSection>
        : null}
      {!authLoading && isAdmin && worldStudyHref(publicFinding.finding?.sourceId) &&
        <Link className="sod29-action" to={worldStudyHref(publicFinding.finding.sourceId)}>לפתיחת המחקר המלא בהרשאת מנהל</Link>}
      {publicFinding.finding ? <PublicWorldFindingFocus finding={publicFinding.finding} context={context} shell={shell} /> : null}
    </> : null}

    {onStart ? <>
      <WorldWeeklyConnection2029 />
      <section ref={topicsSection} className="sod29-section sod29-world-featured-connections sod29-world-deferred" aria-label="נושאים ותוצרים"
        data-short={shortAnswer(wantsStartTopics, allConvergences.loading, allConvergences.error, allConvergences.cards, 4)}>
        <div className="sod29-section-head"><h2>נושאים ותוצרים</h2></div>
        {wantsStartTopics ? (allConvergences.loading ? <WaitingLine>טוען נושאים…</WaitingLine> : renderCatalogCards(allConvergences.cards.slice(0, 4))) : null}
        {allConvergences.error ? <p role="status">הנושאים אינם זמינים כרגע.</p> : null}
        {wantsStartTopics ? <React.Suspense fallback={null}>
          <WorldPublicFindingList scope="all" autoOpen compact />
        </React.Suspense> : null}
      </section>
      <div ref={updatesSection} data-short={shortAnswer(wantsUpdates, landing.discoveryLoading || !(landing.discovery || landing.discoveryError), landing.discoveryError, discoveryItems, 8)}><React.Suspense fallback={<WaitingLine>טוען עדכונים…</WaitingLine>}>{wantsUpdates ? <WorldPublicUpdates2029 loading={landing.discoveryLoading} error={landing.discoveryError}
        items={discoveryItems} arrivals={landing.discovery?.arrivals || []}
        people={landing.contributors?.people || []} availability={landing.discovery?.groupArrivals}
        selectedSourceHash={location.hash} initialLimit={8} onOpen={openDiscoveryItem} />
        : <section id="world-public-updates" className="sod29-world-public-updates sod29-world-deferred"><h2>חדש בעולם</h2></section>}</React.Suspense></div>
      <WorldFlightStorySlot research={research} shell={shell} requested={location.hash === "#world-plane-story"} />
    </> : null}

    {activeView === WORLD_LANDING_VIEW.LIVE ? <>
      <React.Suspense fallback={<WaitingLine>טוען עדכונים…</WaitingLine>}><WorldPublicUpdates2029 loading={landing.discoveryLoading} error={landing.discoveryError}
        items={discoveryItems} arrivals={landing.discovery?.arrivals || []}
        people={landing.contributors?.people || []} availability={landing.discovery?.groupArrivals}
        selectedSourceHash={location.hash} initialLimit={12} onOpen={openDiscoveryItem} /></React.Suspense>
      <React.Suspense fallback={null}><ZviGroupTimeline2029 recentItems={landing.discovery?.items || []} /></React.Suspense>
    </> : null}

    {activeView === WORLD_LANDING_VIEW.SOURCES && !compactCorpus ? <>
      {searchSourcesFirst ? publicSourceSubjects : null}
      <React.Suspense key="people" fallback={<WaitingLine data-world-return-pending>פותח אנשים ומקורות…</WaitingLine>}>
        <WorldPeopleSources2029 index={landing.contributors} loading={landing.contributorLoading}
          error={landing.contributorError} recentCounts={landing.discovery?.recentCounts || {}}
          focusedSourceRef={focusedContributorSourceRef} filterTarget={filterTarget} />
      </React.Suspense>
      {searchSourcesFirst ? null : publicSourceSubjects}
    </> : null}

    {activeView === WORLD_LANDING_VIEW.CONNECTIONS ? <>
      {/^#world-(?:direction|source)-/.test(location.hash) ? <WorldSourceStory research={research} shell={shell} compact /> : null}
      {location.hash.startsWith("#world-discovery-") ? <React.Suspense fallback={<FrameState kind="loading" title="פותח את המקור">טוען את הקריאה והחישובים של המקור.</FrameState>}>
        <WorldConnectedDiscovery research={research} shell={shell} />
      </React.Suspense> : null}
      <section className="sod29-section sod29-world-all-convergences" id="world-all-convergences" aria-label="עיון לפי נושאים וחיבורים" data-hold={(!allConvergences.cards.length && !allConvergences.error && allConvergences.total !== 0) || undefined}>
        <div className="sod29-section-head"><h2>נושאים וחיבורים</h2>{allConvergences.total != null ? <span>{allConvergences.total} כרטיסים ציבוריים</span> : null}</div>
        {WorldTzviConvergenceDrafts2029 ? <React.Suspense fallback={null}>
          <WorldTzviConvergenceDrafts2029 />
        </React.Suspense> : null}
        <WorldFilterGroup2029 target={filterTarget} label="נושאים וחיבורים">
          <div className="sod29-world-catalog-controls">
            <label className="sod29-world-catalog-search"><span>חיפוש בנושאים ובחיבורים</span>
              <input value={allQuery} onChange={(e) => changeTopicFilter("topicQuery", e.target.value)} placeholder="מספר, שם או נושא…" /></label>
            <label><span>יוצר הנושא</span>
              <select value={allCreator} onChange={(event) => changeTopicFilter("topicCreator", event.target.value === "all" ? "" : event.target.value)}>
                <option value="all">כל היוצרים</option>
                {allCreatorOptions.filter(publicCreator).map((creator) => <option key={creator} value={creator}>{creatorLabel(creator)}</option>)}
              </select>
            </label>
          </div>
        </WorldFilterGroup2029>
        {allConvergences.loading ? <WaitingLine>פותח את הנושאים…</WaitingLine> : null}
        {allConvergences.error ? <p role="status">חלק מהנושאים לא נטענו כרגע. מה שכבר נפתח נשאר זמין.</p> : null}
        {!allConvergences.loading && !allConvergences.error && !allConvergences.cards.length ? <p role="status">לא נמצאו נושאים במסנן הזה.</p> : null}
        {renderCatalogCards(allConvergences.cards.slice(0, catalogExpanded ? undefined : 8))}
        <div className="sod29-actions">
          {allConvergences.cards.length > 8 ? <button data-action-id="world.catalogtoggle" className="sod29-action" aria-expanded={catalogExpanded}
            onClick={() => setCatalogExpanded(!catalogExpanded)}>{catalogExpanded ? "הצג פחות" : "עוד נושאים וחיבורים"}</button> : null}
          {catalogExpanded && allConvergences.hasMore ? <button data-action-id="world.catalogmore" className="sod29-action" disabled={allConvergences.loadingMore}
            onClick={loadMoreConvergences}><CatalogLabel as={allConvergences.loadingMore ? "span" : undefined}>{allConvergences.loadingMore ? "טוען עוד…" : "טען עוד"}</CatalogLabel></button> : null}
        </div>
        <details hidden={!allConvergences.cards.length}><summary>על הנושאים והחיבורים</summary>
          <p className="sod29-muted">נושא הוא תחום רחב. התכנסות מציינת כמה מסלולים שנפגשים באותה נקודה. דירוג התצוגה מופיע בפרטי הכרטיס.</p>
        </details>
      </section>
      <WorldDiscoveryDoors />
      {/^#world-(?:plane|direction|source)-/.test(location.hash)
        ? <WorldFlightStorySlot research={research} shell={shell} requested />
        : <Link className="sod29-action" to="/world#world-plane-story">סיפור המטוס</Link>}
    </> : null}

    {activeView === WORLD_LANDING_VIEW.EXPLORE ? <React.Suspense fallback={<NativeStateSection><FrameState kind="loading" title="פותח את סוגי הידע">סוג הידע נטען.</FrameState></NativeStateSection>}>
      {PUBLIC_READING_RELEASE ? <WorldRoomLinks kind={knowledgeKind} /> : null}
      <WorldKnowledgeTypes2029 kind={knowledgeKind} />
    </React.Suspense> : null}

    {activeView === WORLD_LANDING_VIEW.JOURNEY ? <>
      {landing.journeyLoading ? <NativeStateSection><FrameState kind="loading" title="פותח את המסע">טוען את דרך המחקר השמורה.</FrameState></NativeStateSection> : null}
      {goldenJourneySection}
      <section className="sod29-home-review-entry sod29-world-journey-doors" id="world-journey-entry" aria-label="להמשיך למסע">
        <h2>מסעות מחקר</h2>
        <div className="sod29-actions"><NumberLink2029 className="sod29-action primary"
          value={878} phrase="משיח" method="מילוי">878 · לתוך המילוי של משיח</NumberLink2029></div>
        <details><summary>אפשרויות המסע</summary>
          <p>אפשר לשמור נקודות ורצף ביניהן. אפשר לבחור מספר או ביטוי אחר דרך ״חיפוש בעולם״. המסע הערוך של 878 עדיין בבנייה. מסע החיים הוא מרחב אישי ופרטי.</p>
        </details>
      </section>
    </> : null}

    {activeView === WORLD_LANDING_VIEW.ADMIN ? (isAdmin ? <React.Suspense fallback={<NativeStateSection><FrameState kind="loading" title="פותח את הממצאים">טוען את כלי הסקירה בעולם.</FrameState></NativeStateSection>}>
      <WorldAllResearchTable state={{ enabled: !authLoading && isAdmin }} Handoff={WorldHeichalHandoff2029} />
    </React.Suspense> : <NativeStateSection><FrameState kind="unavailable" title="בקרת הממצאים זמינה למנהל מורשה">החומר הציבורי נשאר זמין דרך הכניסות האחרות לעולם.</FrameState></NativeStateSection>) : null}

    {topicDetail.loading ? <NativeStateSection><FrameState kind="loading" title="פותח את ההתכנסות">טוען את מה שנמצא סביב ההתכנסות.</FrameState></NativeStateSection> : null}
    {topicDetail.error ? <NativeStateSection><FrameState kind="error" title="ההתכנסות לא נטענה כרגע">לא יוצג חומר חלופי במקום ההתכנסות שצוינה בקישור.</FrameState></NativeStateSection> : null}
    {topicDetail.finding ? <section className="sod29-section">
      <div className="sod29-section-head"><div><div className="sod29-kicker">מה נפגש כאן</div>
        <h2>{topicDetail.finding.subject?.label || topicDetail.card?.label}</h2></div>
        <button data-action-id="world.topicclose" className="sod29-action" type="button" onClick={() => setTopicDetail({ loading: false, card: null, finding: null, error: null })}>סגור</button></div>
      {topicNumbers.length ? <div className="sod29-actions" style={{ marginBottom: 16 }}>
        {topicNumbers.map((value) => <button data-action-id="world.topicnumber" key={value} className="sod29-action primary" type="button" onClick={() => openTopicNumber(value)}>פתח את {value} בעולם</button>)}</div> : null}
      <React.Suspense fallback={<WaitingLine>פותח את פרטי ההתכנסות…</WaitingLine>}>
        <TopicConvergenceContent finding={topicDetail.finding} palette={palette} />
      </React.Suspense>
    </section> : null}
  </>;

}

function AnchoredWorld({ research, shell, subject, context, nodeId }) {
  const navigate = useNavigate();
  const memory = useMemo(() => {
    try { return window.history.state?.usr?.worldPlace || {}; } catch { return {}; }
  }, []);
  const [pages, setPages] = useState(memory.pages || 1);
  const [detail, setDetail] = useState(null);
  const pending = useRef(0);
  useEffect(() => () => { pending.current++; }, []);
  useEffect(() => { if (detail) document.getElementById("world-inspected-record")?.focus(); }, [detail]);
  const location = useLocation();
  const { isAdmin } = useAuth();
  const [state, setState] = useState({ loading: true, data: null, prominenceInputs: null, prominenceError: null, error: null });
  const [deepening, setDeepening] = useState({ id: null, error: false });
  const [relationFilter, setRelationFilter] = useState(memory.relationFilter ?? ("all"));
  const [relationSort, setRelationSort] = useState(memory.relationSort ?? ("recommended"));
  const [whyOpen, setWhyOpen] = useState(memory.whyOpen ?? (null));
  const [adminMode, setAdminMode] = useState(isAdmin && memory.adminMode === true);
  const [adminView, setAdminView] = useState(memory.adminView ?? ("research"));
  const [researchFilters, setResearchFilters] = useState(memory.researchFilters ?? (() => ({ ...WORLD_RESEARCH_FILTER_DEFAULTS })));
  const sourceReturn = location.hash.startsWith("#world-source-occurrence-");
  const [activeLane, setActiveLane] = useState(memory.activeLane ?? (sourceReturn ? "sources" : "overview"));
  const laneContentRef = useRef(null);
  const [contributorFilter, setContributorFilter] = useState(memory.contributorFilter ?? ("all"));
  const [contributorLensState, setContributorLensState] = useState({ loading: false, data: null, error: null });
  const [researchSourceState, setResearchSourceState] = useState({ loading: false, occurrences: {}, access: { available: true, reason: null }, error: null });
  const [gematriaMethodFilter, setGematriaMethodFilter] = useState(memory.gematriaMethodFilter ?? ("all"));
  const [gematriaTypeFilter, setGematriaTypeFilter] = useState(memory.gematriaTypeFilter ?? ("all"));
  const [gematriaQuery, setGematriaQuery] = useState(memory.gematriaQuery ?? (""));
  const [journeyState, setJourneyState] = useState({ loading: false, data: null, error: null });
  const key = subjectKey(subject);
  const expressionFocusExplicit = !nodeId && context?.dimensions?.expressionFocusExplicit === true;
  const focusedExpression = expressionFocusExplicit ? String(context?.selection?.expression || "").trim() : "";
  const focusedMethod = expressionFocusExplicit ? String(context?.selection?.method || "").trim() : "";
  const focusedCrossing = expressionFocusExplicit ? String(context?.selection?.crossingPartner || "").trim() : "";
  const focusedNumberHref = subject?.type === "number"
    ? numberExpressionFocusHref(subject.id, {
      expression: focusedExpression || null,
      method: focusedMethod || null,
      crossingPartner: focusedCrossing || null,
    })
    : null;

  useEffect(() => {
    let alive = true;
    setState(current => ({ ...current, loading: true, error: null }));
    setDeepening({ id: null, error: false });
    const controller = new AbortController();
    fetchEntityHubProjection({ nodeId, type: subject.type, key: subject.id, worldPages: pages, publicWorld: !isAdmin, signal: controller.signal,
      allowUnstoredNumber: subject.type === "number", parallelNumberReads: subject.type === "number", includeZeroScale: false })
      .then((projection) => {
        if (!alive) return;
        // A number can have documented material before it has a graph node.
        // The placeholder identity alone cannot make an unknown number available.
        const hasMaterial = projection?.identity?.nodeId || worldHasAnyMaterial(projection)
          || projection?.gematria?.families?.length || projection?.topics?.findings?.length
          || projection?.media?.items?.length || projection?.anchorProfile?.finding;
        setState({ loading: false, data: hasMaterial ? projection : null, prominenceInputs: null, prominenceError: null, error: null });
      })
      .catch((error) => alive && setState({ loading: false, data: null, prominenceInputs: null, prominenceError: null, error }));
    return () => { alive = false; controller.abort(); };
  }, [key, subject.id, subject.type, nodeId, pages, isAdmin]);

  useEffect(() => {
    if (!isAdmin) setAdminMode(false);
    if (!isAdmin) setContributorFilter("all");
    if (!isAdmin) setResearchSourceState({ loading: false, occurrences: {}, access: { available: true, reason: null }, error: null });
  }, [isAdmin]);

  const goldenJourneyRelevant = !WORLD_878_JOURNEY_LOCKED && (
    (subject.type === "number" && Number(subject.id) === GOLDEN_WORLD_JOURNEY_878.rootValue)
    || context?.journey?.id === GOLDEN_WORLD_JOURNEY_878.id
  );

  useEffect(() => {
    if (!goldenJourneyRelevant) {
      setJourneyState({ loading: false, data: null, error: null });
      return undefined;
    }
    let alive = true;
    setJourneyState({ loading: true, data: null, error: null });
    fetchGoldenWorldJourney878()
      .then((journey) => {
        if (alive) setJourneyState({ loading: false, data: journey, error: null });
      })
      .catch((error) => {
        if (alive) setJourneyState({ loading: false, data: null, error });
      });
    return () => { alive = false; };
  }, [goldenJourneyRelevant, subject.id]);

  const data = state.data;
  useReturnPlace({ entryKey: location.key, ready: !state.loading && (activeLane !== "overview" || Boolean(state.prominenceInputs || state.prominenceError)) });
  useEffect(() => {
    // Only view choices, no privileged text, evidence or results in history.
    const prior = window.history.state;
    if (!prior || (prior.key && prior.key !== location.key)) return;
    const worldPlace = { subject: { id: subject.id, type: subject.type, label: subject.label, href: "/world" }, pages, relationFilter, relationSort, whyOpen, activeLane, gematriaMethodFilter, gematriaTypeFilter, gematriaQuery,
      ...(isAdmin ? { adminMode, adminView, researchFilters, contributorFilter } : {}) };
    window.history.replaceState({ ...prior, usr: { ...prior.usr, worldPlace } }, "");
  }, [location.key, pages, relationFilter, relationSort, whyOpen, activeLane, gematriaMethodFilter, gematriaTypeFilter, gematriaQuery, isAdmin, adminMode, adminView, researchFilters, contributorFilter]);


  useEffect(() => {
    if (!data || activeLane !== "overview" || state.prominenceInputs || state.prominenceError) return;
    let active = true;
    import("../lib/research/worldProminenceInputs.js").then(m => active && m.fetchWorldProminenceInputs(data, { publicWorld: !isAdmin })).then((prominenceInputs) => {
      if (active) setState((previous) => previous.data === data ? { ...previous, prominenceInputs } : previous);
    }).catch((prominenceError) => {
      if (active) setState((previous) => previous.data === data ? { ...previous, prominenceError } : previous);
    });
    return () => { active = false; };
  }, [activeLane, data, state.prominenceInputs, state.prominenceError, isAdmin]);

  useEffect(() => {
    if (!adminMode || !isAdmin || !data?.identity) return undefined;
    let alive = true;
    setContributorLensState({ loading: true, data: null, error: null });
    import("../lib/research/worldContributorLens.js").then(m => alive && m.fetchWorldContributorLens({
      anchorType: data.identity.type,
      anchorLabel: data.identity.label,
      researchRows: data.research?.rows || [],
      topicRows: data.topics?.rows || [],
    })).then((lens) => {
      if (alive) setContributorLensState({ loading: false, data: lens, error: null });
    }).catch((error) => {
      if (alive) setContributorLensState({ loading: false, data: null, error });
    });
    return () => { alive = false; };
  }, [adminMode, isAdmin, data?.identity?.nodeId, data?.research?.rows]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!adminMode || !isAdmin || !data?.research?.rows?.length) {
      setResearchSourceState({ loading: false, occurrences: {}, access: { available: true, reason: null }, error: null });
      return undefined;
    }
    let alive = true;
    setResearchSourceState((current) => ({ ...current, loading: true, error: null }));
    fetchResearchSourceOccurrences(data.research.rows, { allLoaded: true })
      .then((result) => {
        if (!alive) return;
        setResearchSourceState({
          loading: false,
          occurrences: result?.occurrences || {},
          access: result?.access || { available: true, reason: null },
          error: null,
        });
      })
      .catch((error) => {
        if (!alive) return;
        setResearchSourceState({
          loading: false,
          occurrences: {},
          access: { available: false, reason: "research_source_occurrence_read_failed" },
          error,
        });
      });
    return () => { alive = false; };
  }, [adminMode, isAdmin, data?.identity?.nodeId, data?.research?.rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const density = useMemo(() => classifyWorldPresentationDensity(data), [data]);
  const currentNodeId = data?.identity?.nodeId || null;
  const graphRelations = data?.graph?.relations || [];
  const relationFacets = useMemo(() => worldRelationFacets(graphRelations, currentNodeId), [graphRelations, currentNodeId]);
  const visibleRelations = useMemo(() => orderWorldRelations(
    filterWorldRelations(graphRelations, { currentNodeId, filter: relationFilter }),
    { currentNodeId, sort: relationSort }
  ), [graphRelations, currentNodeId, relationFilter, relationSort]);

  const researchFindings = data?.research?.findings || [];
  const contributorLens = contributorLensState.data;
  const selectedContributor = contributorFilter === "all" ? null : contributorLens?.bySlug?.[contributorFilter] || null;
  const selectedResearchIds = useMemo(() => new Set(selectedContributor?.researchObjectIds || []), [selectedContributor]);
  const visibleResearchFindings = useMemo(() => selectedContributor
    ? researchFindings.filter((finding) => selectedResearchIds.has(researchObjectIdFromFinding(finding)))
    : researchFindings,
  [researchFindings, selectedContributor, selectedResearchIds]);
  const researchControl = useMemo(() => buildWorldResearchControl(visibleResearchFindings), [visibleResearchFindings]);
  const filteredResearchFindings = useMemo(
    () => filterWorldResearchFindings(visibleResearchFindings, researchFilters),
    [visibleResearchFindings, researchFilters],
  );
  const topicFindings = data?.topics?.findings || [];
  const selectedTopicSlugs = useMemo(() => new Set(selectedContributor?.topicSlugs || []), [selectedContributor]);
  const visibleTopicFindings = useMemo(() => selectedContributor
    ? topicFindings.filter((finding) => selectedTopicSlugs.has(topicSlugFromFinding(finding)))
    : topicFindings,
  [topicFindings, selectedContributor, selectedTopicSlugs]);
  const contributorConvergences = useMemo(() => {
    if (!contributorLens) return [];
    if (selectedContributor) return selectedContributor.convergences || [];
    return contributorLens.contributors.flatMap((row) => contributorLens.bySlug?.[row.slug]?.convergences || []);
  }, [contributorLens, selectedContributor]);
  const contributorContributions = useMemo(() => {
    if (!contributorLens) return [];
    if (selectedContributor) return selectedContributor.relevantContributions || [];
    return contributorLens.contributors.flatMap((row) => (contributorLens.bySlug?.[row.slug]?.relevantContributions || []).map((item) => ({ ...item, _contributorSlug: row.slug, _contributorName: row.displayName })));
  }, [contributorLens, selectedContributor]);
  const prominence = useMemo(() => data
    ? buildWorldContextualProminence(data, state.prominenceInputs || {}, { allLoaded: true, timeAware: data.identity?.type === "event" })
    : null, [data, state.prominenceInputs]);
  const prominenceItems = prominence?.items || [];
  const [evidence, setEvidence] = useState(null);
  const [sourceAttempt, retrySources] = useState(0);
  useEffect(() => {
    if (!prominence?.items?.length) return;
    let alive = true;
    const refs = [...new Set(prominence.items.map(item => item.sourceRef?.split("#")[0]).filter(worldReadableSource))];
    if (refs.length) import("../lib/research/worldExactSourceReader2029.js").then(m => m.readWorldExactSources(refs)).then(rows => {
      if (alive) setEvidence({ prominence, rows });
    }).catch(() => { if (alive) setEvidence({ prominence, rows: new Map(refs.map(ref => [ref, { state:"read_failed" }])) }); });
    return () => { alive = false; };
  }, [prominence, sourceAttempt]);
  const gematriaRows = useMemo(() => worldGematriaRows(data), [data]);
  const gematriaMethods = useMemo(() => [...new Set(gematriaRows.map((row) => row.method).filter(Boolean))], [gematriaRows]);
  const visibleGematriaRows = useMemo(() => {
    const q = gematriaQuery.trim().toLocaleLowerCase("he");
    return gematriaRows.filter((row) => {
      if (gematriaMethodFilter !== "all" && row.method !== gematriaMethodFilter) return false;
      if (gematriaTypeFilter !== "all" && row.atomicOrComposite !== gematriaTypeFilter) return false;
      if (q && !`${row.phrase} ${row.method} ${row.value}`.toLocaleLowerCase("he").includes(q)) return false;
      return true;
    });
  }, [gematriaRows, gematriaMethodFilter, gematriaTypeFilter, gematriaQuery]);
  const gematriaBounds = data?.lenses?.numberResearch?.bounds?.number_lookup || null;
  const sourceRows = data?.sources || [];
  const mediaItems = data?.media?.items || [];
  const anchorProfile = data?.anchorProfile?.finding?.projection?.dimensions?.legacyNumberAnchor || null;
  const goldenJourney = journeyState.data;
  // Research Path resume owns journey.id with its durable path UUID. The semantic
  // journey identity survives separately in dimensions so the World can restore
  // the same Golden experience without conflating persistence identity with meaning.
  const journeySemanticId = context?.dimensions?.journeySemanticId
    || (context?.journey?.kind === GOLDEN_WORLD_JOURNEY_878.kind ? context?.journey?.id : null);
  const journeyIsActive = !WORLD_878_JOURNEY_LOCKED && journeySemanticId === GOLDEN_WORLD_JOURNEY_878.id;
  const currentJourneyValue = subject.type === "number" && Number.isSafeInteger(Number(subject.id)) ? Number(subject.id) : null;
  const savedGoldenJourney = useMemo(() => (
    Array.isArray(research.journeys)
      ? research.journeys.find((journey) => Number(journey?.root) === GOLDEN_WORLD_JOURNEY_878.rootValue) || null
      : null
  ), [research.journeys]);
  const journeyVisitedValues = useMemo(() => {
    const contextRaw = Array.isArray(context?.dimensions?.journeyVisitedValues) ? context.dimensions.journeyVisitedValues : [];
    const contextValues = contextRaw.map(Number).filter(Number.isSafeInteger);
    const savedValues = (Array.isArray(savedGoldenJourney?.path) ? savedGoldenJourney.path : [])
      .map((step) => Number(step?.value ?? step))
      .filter(Number.isSafeInteger);
    const values = savedValues.length > contextValues.length ? savedValues : contextValues;
    return [...new Set(values.length ? values : (journeyIsActive ? [GOLDEN_WORLD_JOURNEY_878.rootValue] : []))];
  }, [context?.dimensions?.journeyVisitedValues, journeyIsActive, savedGoldenJourney]);
  const journeyMeetingSlugs = useMemo(() => {
    const raw = Array.isArray(context?.dimensions?.journeyMeetingSlugs) ? context.dimensions.journeyMeetingSlugs : [];
    return [...new Set(raw.map((value) => String(value || "").trim()).filter(Boolean))];
  }, [context?.dimensions?.journeyMeetingSlugs]);
  const laneCounts = {
    overview: prominenceItems.length,
    media: mediaItems.length,
    calculations: visibleGematriaRows.length,
    sources: sourceRows.length,
    relations: graphRelations.length,
    research: (adminMode ? filteredResearchFindings.length : visibleResearchFindings.length) + visibleTopicFindings.length + contributorConvergences.length + contributorContributions.length + (data?.numberWorlds?.length || 0),
    timeline: data?.timeline?.length || 0,
  };
  const adminSummary = researchControl;
  const researchFacetSummary = adminSummary.facets || {
    byMethod: {}, byOperation: {}, byFactor: {}, byFamily: {}, spatial3d: 0, hasStructuredFacets: false,
  };
  const sourceMethodOccurrenceSummary = useMemo(
    () => buildSourceMethodOccurrenceSummary(researchSourceState.occurrences),
    [researchSourceState.occurrences],
  );
  const updateResearchFilter = (key, value) => setResearchFilters((current) => ({ ...current, [key]: value }));
  const resetResearchFilters = () => setResearchFilters({ ...WORLD_RESEARCH_FILTER_DEFAULTS });

  const backToWorld = () => {
    research.clearResearchContext?.();
    research.updateResearchContext?.({ lens: "world" });
    shell.go("/world#world-orbit", { preserve: false, state: { worldReadingJump: true } });
  };
  const openLane = (key) => {
    setActiveLane(key);
    window.requestAnimationFrame(() => {
      laneContentRef.current?.focus({ preventScroll: true });
      laneContentRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  };

  const openNumberPage = () => {
    if (data?.identity?.type !== "number") return;
    shell.go(focusedNumberHref || `${NUMBER_PAGE_BASE}/${encodeURIComponent(data.identity.label)}`);
  };

  const clearExpressionFocus = () => {
    if (!subject?.id || !subject?.type) return;
    research.updateResearchContext?.({
      selection: { entityId: String(subject.id), entityType: subject.type },
      dimensions: { ...(context?.dimensions || {}), expressionFocusExplicit: false },
      lens: "world",
    });
  };

  const activateGoldenJourney = () => {
    if (WORLD_878_JOURNEY_LOCKED || !goldenJourney) return;
    const root = GOLDEN_WORLD_JOURNEY_878.rootValue;
    research.addJourney?.({
      root,
      path: [{ type: "number", value: root }],
      world: "world",
      msg: GOLDEN_WORLD_JOURNEY_878.id,
    });
    research.setResearchContext?.({
      subject: { id: String(root), type: "number", label: String(root), href: "/world" },
      selection: { entityId: String(root), entityType: "number" },
      lens: "world",
      journey: { id: GOLDEN_WORLD_JOURNEY_878.id, kind: GOLDEN_WORLD_JOURNEY_878.kind, position: 0 },
      dimensions: {
        ...(context?.dimensions || {}),
        journeySource: "world-golden-878",
        journeySemanticId: GOLDEN_WORLD_JOURNEY_878.id,
        journeyRoot: root,
        journeyVisitedValues: [root],
        journeyMeetingSlugs: [],
      },
      returnTo: context?.subject ? {
        href: "/world",
        label: subject.label || subject.id,
        subject: context.subject,
        selection: context.selection || null,
        lens: context.lens || "world",
        dimensions: context.dimensions || {},
        journey: context.journey || null,
      } : { href: "/world", label: "העולם" },
    });
  };

  const followGoldenJourneyPath = (path) => {
    if (WORLD_878_JOURNEY_LOCKED || !goldenJourney || !path?.targetValue) return;
    const root = GOLDEN_WORLD_JOURNEY_878.rootValue;
    const target = Number(path.targetValue);
    if (!Number.isSafeInteger(target)) return;
    const baseVisited = journeyIsActive && journeyVisitedValues.length ? journeyVisitedValues : [root];
    const visited = [...new Set([...baseVisited, target])];
    const meetingSlugs = [...new Set([
      ...(journeyIsActive ? journeyMeetingSlugs : []),
      ...(path.meetingSlug ? [path.meetingSlug] : []),
    ])];

    research.addJourney?.({
      root,
      path: visited.map((value) => ({ type: "number", value })),
      world: "world",
      msg: GOLDEN_WORLD_JOURNEY_878.id,
    });
    research.setResearchContext?.({
      subject: { id: String(target), type: "number", label: String(target), href: "/world" },
      selection: { entityId: String(target), entityType: "number" },
      lens: "world",
      journey: {
        id: GOLDEN_WORLD_JOURNEY_878.id,
        kind: GOLDEN_WORLD_JOURNEY_878.kind,
        position: Math.max(0, visited.length - 1),
        findingId: path.meetingSlug || null,
      },
      dimensions: {
        ...(context?.dimensions || {}),
        journeySource: "world-golden-878",
        journeyRoot: root,
        journeyVisitedValues: visited,
        journeyMeetingSlugs: meetingSlugs,
      },
      returnTo: {
        href: "/world",
        label: subject.label || subject.id,
        subject: context?.subject || subject,
        selection: context?.selection || null,
        lens: context?.lens || "world",
        dimensions: context?.dimensions || {},
        journey: context?.journey || null,
      },
    });
  };

  const inspect = async (item) => {
    const token = ++pending.current;
    const target = worldItemTarget(item, data);
    const trigger = document.activeElement;
    const originY = window.scrollY;
    setDeepening({ id: item.id, error: false });
    try {
      const chapter = target?.verse && (await evidenceReader()).chapterForSource(target.verse);
      const result = chapter ? { href: chapter } : await resolveWorldItem(item, data, { admin: isAdmin });
      if (token !== pending.current) return;
      if (!result) throw new Error("missing_target");
      if (result.href) {
        navigate(result.href, { state: worldReturnLinkState(location.pathname + location.search + location.hash) });
      } else {
        setDetail({ ...result, trigger, originY });
        requestAnimationFrame(() => document.getElementById("world-inspected-record")?.focus());
      }
    } catch {
      if (token === pending.current) setDetail({ trigger, originY, text: "היעד המדויק לא זמין בהרשאה הנוכחית או שקריאתו נכשלה." });
    } finally {
      if (token === pending.current) setDeepening({ id: null, error: false });
    }
  };
  const inspectProminenceItem = inspect;
  const inspectFinding = inspect;
  const inspectMedia = (item) => {
    shell.openInspect({
      id: String(item?.nodeId || item?.galleryImageId || "media"),
      type: "image",
      label: item?.presentation?.label || canonicalMediaPublicLabel(item, { fallback: "תמונה" }),
      href: "/world",
    });
  };

  const deepenRelation = async (finding) => {
    const relation = finding?.projection?.relations?.[0];
    const fromNodeId = relation?.fromNodeId ? String(relation.fromNodeId) : null;
    const toNodeId = relation?.toNodeId ? String(relation.toNodeId) : null;
    const targetNodeId = fromNodeId === String(currentNodeId || "") ? toNodeId : fromNodeId;
    if (!targetNodeId) return;

    const token = ++pending.current;
    setDeepening({ id: finding?.id || targetNodeId, error: false });
    try {
      const target = await fetchEntityHubProjection({ nodeId: targetNodeId, publicWorld: !isAdmin, relationLimit: 1, researchLimit: 1, topicLimit: 1 });
      if (token !== pending.current) return;
      if (!target?.identity) throw new Error("target unavailable");
      const next = {
        subject: {
          id: String(target.identity.label),
          type: target.identity.type,
          label: target.identity.label,
          href: "/world?focus=context",
        },
        selection: { entityId: String(target.identity.nodeId), entityType: target.identity.type },
        lens: "world",
        dimensions: context?.dimensions || {},
        journey: context?.journey || null,
        returnTo: {
          href: location.pathname + location.search + location.hash,
          label: data.identity.label,
          subject: context?.subject || subject,
          selection: context?.selection || null,
          lens: context?.lens || "world",
          dimensions: context?.dimensions || {},
          journey: context?.journey || null,
        },
      };
      if (research.setResearchContext?.(next) === false) throw new Error("context unavailable");
      if (nodeId || location.state?.worldPlace) navigate(next.subject.href);
    } catch (_) {
      if (token !== pending.current) return;
      setDeepening({ id: null, error: true });
      return;
    }
    setDeepening({ id: null, error: false });
  };

  return <>
    <div className="sod29-actions">{catalogLink}
      {data?.more?.length ? <button data-action-id="world.loadmore" className="sod29-action" type="button" disabled={state.loading} onClick={() => setPages(p => p + 1)}>טעינת המשך לכל השכבות</button> : null}
    </div>
    {detail ? <section id="world-inspected-record" className="sod29-section" tabIndex={-1} autoFocus>
      <h2>{detail.title || "פתיחת הרשומה"}</h2>
      {detail.media ? <CanonicalMediaFigure2029 item={detail.media} primary /> : <p>{detail.text}</p>}
      <small>{detail.note}</small>
      <button data-action-id="world.detailclose" className="sod29-action" onClick={() => { setDetail(null); requestAnimationFrame(() => { detail.trigger?.focus({ preventScroll: true }); window.scrollTo({ top: detail.originY, behavior: "instant" }); }); }}>חזרה לפריט</button>
    </section> : null}
    {focusedExpression ? <section className="sod29-world-focus-ribbon" data-expression-focus="true" aria-label="מיקוד הביטוי בעולם">
      <div>
        <span>התצוגה הנוכחית</span>
        <strong>{subject.label || subject.id} · דרך {focusedCrossing ? `${focusedExpression} ↔ ${focusedCrossing}` : focusedExpression}</strong>
        <small>{focusedMethod ? `שיטה · ${focusedMethod}` : "מיקוד ביטוי"} · העולם מרחיב הקשר, Number נשאר בית החישוב</small>
      </div>
      <div className="sod29-actions">
        {focusedNumberHref ? <ContextReturnAction2029
          returnTo={context?.returnTo}
          onReturn={() => shell.returnExact()}
          returnLabel={/^(\/2029)?\/number\//.test(context?.returnTo?.href || "") ? "חזרה לחישוב" : "חזרה למקום הקריאה"}
          to={focusedNumberHref}
          openLabel="פתח את החישוב"
          icon="number"
          className="sod29-action primary"
        /> : null}
        <button data-action-id="world.clearfocus" className="sod29-action" type="button" onClick={clearExpressionFocus}>הצג את העולם בלי מיקוד</button>
      </div>
    </section> : null}

    <section className="sod29-section sod29-world-anchor-intro">
      <div className="sod29-section-head">
        <div>
          <div className="sod29-kicker">{WORLD_EXPERIENCE.experience.question}</div>
          <h2>{data?.identity?.label || (nodeId ? "פתיחת רשומה" : subject.label || subject.id)}</h2>
          <div className="sod29-muted">החומר סביב העוגן מסודר לפי שכבות: תמונות, גימטריה, מקורות, קשרים, מחקר וזמן.</div>
        </div>
        <div className="sod29-actions">
          {data?.identity ? <span className="sod29-chip">{FACET_LABELS[data.identity.type] || data.identity.type}</span> : null}
          <button data-action-id="world.back" className="sod29-action" type="button" onClick={backToWorld}>לעיגול העולם</button>
          {!focusedExpression ? <ContextReturnAction2029 returnTo={context?.returnTo}
            onReturn={shell.returnExact} returnLabel="חזרה למקום הקריאה" /> : null}
        </div>
      </div>
    </section>

    {state.loading && !data ? <NativeStateSection><FrameState kind="loading" title="אוסף את מה שמתחבר לכאן">הנקודה נשמרת בזמן שהחומר נטען.</FrameState></NativeStateSection> : null}
    {state.error ? <NativeStateSection><FrameState kind="error" title="לא הצלחנו לפתוח את הנקודה כרגע">לא מוצג חומר חלופי במקום המידע שלא נטען.</FrameState></NativeStateSection> : null}
    {!state.loading && !state.error && !data ? <NativeStateSection><FrameState kind="unavailable" title="אין חומר זמין לנקודה הזאת">המקום נשאר שמור ואפשר לחזור, לחפש או לבחור נקודה אחרת.</FrameState></NativeStateSection> : null}
    {deepening.error ? <NativeStateSection><FrameState kind="unavailable" title="החיבור קיים אך היעד לא נפתח כרגע">אפשר להמשיך לעיין כאן או לנסות שוב.</FrameState></NativeStateSection> : null}

    {journeyState.loading ? <NativeStateSection><FrameState kind="loading" title="פותח את מסע 878">מחבר את העוגן להתכנסויות הציבוריות שלו.</FrameState></NativeStateSection> : null}
    {journeyState.error ? <NativeStateSection><FrameState kind="unavailable" title="מסע 878 לא זמין כרגע">העולם עצמו נשאר פתוח. לא נוצר מסלול חלופי ללא מקור.</FrameState></NativeStateSection> : null}
    {goldenJourney ? <section className="sod29-section sod29-world-journey-rail" aria-label="מסע 878">
      <div className="sod29-world-journey-rail-head">
        <div>
          <div className="sod29-kicker">מסע · 878</div>
          <h2>{journeyIsActive ? "מסע 878 פעיל" : "מסע 878"}</h2>
          <p>878 הוא העוגן. כל שביל למטה מגיע מהתכנסות ציבורית קיימת שמכילה את 878 ומצביעה גם למספר נוסף.</p>
        </div>
        {!journeyIsActive
          ? <button data-action-id="world.golden" className="sod29-action primary" type="button" onClick={activateGoldenJourney}>התחל ב־878</button>
          : <span className="sod29-chip">תחנה {Math.max(1, Number(context?.journey?.position || 0) + 1)}</span>}
      </div>

      <div className="sod29-world-journey-track" aria-label="התחנות במסע">
        {(journeyVisitedValues.length ? journeyVisitedValues : [GOLDEN_WORLD_JOURNEY_878.rootValue]).map((value, index) => <React.Fragment key={value}>
          {index > 0 ? <span className="sod29-world-journey-track-line" aria-hidden="true" /> : null}
          <button data-action-id="world.station"
            type="button"
            className={`sod29-world-journey-track-stop${currentJourneyValue === value ? " is-current" : ""}`}
            onClick={() => {
              if (value === GOLDEN_WORLD_JOURNEY_878.rootValue) activateGoldenJourney();
              else followGoldenJourneyPath(goldenJourney.paths.find((path) => path.targetValue === value) || { targetValue: value });
            }}
          >
            <strong>{value}</strong>
            <small>{index === 0 ? "עוגן" : "תחנה"}</small>
          </button>
        </React.Fragment>)}
      </div>

      <div className="sod29-world-journey-path-grid">
        {goldenJourney.paths.map((path) => {
          const visited = journeyVisitedValues.includes(path.targetValue);
          const current = currentJourneyValue === path.targetValue;
          return <button data-action-id="world.path"
            type="button"
            className={`sod29-world-journey-path-card${current ? " is-current" : ""}${visited ? " is-visited" : ""}`}
            key={path.id}
            onClick={() => followGoldenJourneyPath(path)}
          >
            <span className="sod29-kicker">{visited ? "תחנה שנפתחה" : "שביל"}</span>
            <div className="sod29-world-journey-path-values"><b>878</b><span aria-hidden="true">←</span><strong>{path.targetValue}</strong></div>
            <h3>{path.meetingTitle}</h3>
            {path.meetingSubtitle ? <p>{path.meetingSubtitle}</p> : null}
            <small>המסלול מוצע לפי התכנסות קיימת; סדר ההצגה אינו דירוג אמת.</small>
          </button>;
        })}
      </div>
    </section> : null}

    {data ? <div
      className="sod29-world-native-projection"
      data-world-reader-private={adminMode || undefined}
      data-world-density={density}
      data-experience-surface={WORLD_EXPERIENCE.surface}
      data-experience-question={WORLD_EXPERIENCE.experience.question}
      data-truth-safe={String(WORLD_EXPERIENCE.experience.truthSafe)}
    >
      <section className="sod29-section sod29-world-orientation" id="world-anchor-orbit" aria-label={`עיון סביב ${subject.label || subject.id}`}>
        <ResearchOrbit2029
          home={subject.type === "number"
            ? { key: "number-page", label: `פתח את דף המספר ${subject.id}`, displayLabel: subject.id, numeric: true }
            : { key: "overview", label: "כללי", displayLabel: "כללי", current: activeLane === "overview" }}
          items={WORLD_LANES.slice(1).map((lane) => ({
            ...lane, current: activeLane === lane.key, count: laneCounts[lane.key], available: laneCounts[lane.key] > 0,
          }))}
          onSelect={({ key }) => key === "number-page" ? openNumberPage() : openLane(key)} />
        {subject.type === "number" && activeLane !== "overview" ? <div className="sod29-actions">
          <button data-action-id="world.overview" className="sod29-action" type="button" onClick={() => openLane("overview")}>תמונת המצב של {subject.id}</button>
        </div> : null}
      </section>
      <StoryTreeSequence2029 anchorNodeId={data.identity.nodeId} anchorLabel={data.identity.label} research={research} />
      {anchorProfile ? <section className="sod29-section sod29-world-anchor-profile" aria-label={`פרופיל עוגן ${data.identity.label}`}>
        <div className="sod29-section-head">
          <div>
            <div className="sod29-kicker">פרופיל עוגן · אוצרות מחקרית מתפתחת</div>
            <h2>מה חשוב לדעת על {data.identity.label}</h2>
          </div>
          <button data-action-id="world.numberpage" className="sod29-action" type="button" onClick={openNumberPage}>לדף המספר ←</button>
        </div>
        <div className="sod29-world-anchor-profile-grid">
          <div className="sod29-world-anchor-profile-main">
            {anchorProfile.category ? <span className="sod29-chip">{anchorProfile.category}</span> : null}
            {anchorProfile.fact ? <strong>{anchorProfile.fact}</strong> : <strong>עוגן מחקרי ל־{data.identity.label}</strong>}
            {anchorProfile.hint ? <p>{anchorProfile.hint}</p> : null}
          </div>
          <aside className="sod29-world-anchor-profile-note">
            <b>איך לקרוא את זה?</b>
            <p>זהו תיאור אוצרות מחקרי שמתעדכן עם העבודה. חישובי המנוע, המקורות והאימותים מוצגים בנפרד. דף המספר נשאר הבית הייעודי לחישוב ולביטוי; העולם מציג את ההקשר סביב המספר.</p>
          </aside>
        </div>
      </section> : null}

      <div id="world-anchor-lane-content" ref={laneContentRef} className="sod29-world-reading-target sod29-world-reading-tools" tabIndex={-1}>
        <a className="sod29-action" href="#world-anchor-orbit" onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          const wheel = document.getElementById("world-anchor-orbit");
          wheel?.querySelector("button[aria-pressed='true']")?.focus({ preventScroll: true });
          wheel?.scrollIntoView({ block: "center", behavior: "instant" });
        }}>חזרה לעיגול</a>
      </div>
      {!laneCounts[activeLane] && !["overview", "media"].includes(activeLane)
        ? <p className="sod29-muted">{WORLD_LANES.find(({ key }) => key === activeLane)?.label} · אין פריטים בתצוגה זו.</p> : null}

      {adminMode ? <section className="sod29-section sod29-world-research-control" aria-label="מצב מחקר וממשל">
        <div className="sod29-section-head">
          <div>
            <div className="sod29-kicker">בקרת מחקר בעולם</div>
            <h2>{adminView === "research" ? "מצב מחקר" : "מצב ממשל"}</h2>
            <p className="sod29-muted">אותו עולם, אותה מציאות. המצב הזה חושף רק צירים שבעלי הסמכות החיים כבר מחזיקים; הוא לא ממציא מצב עיבוד או מצב פרסום.</p>
          </div>
          <div className="sod29-actions" role="group" aria-label="מצב עבודה בעולם">
            <button data-action-id="world.research" className={`sod29-action${adminView === "research" ? " primary" : ""}`} type="button" aria-pressed={adminView === "research"} onClick={() => setAdminView("research")}>מחקר</button>
            <button data-action-id="world.govern" className={`sod29-action${adminView === "govern" ? " primary" : ""}`} type="button" aria-pressed={adminView === "govern"} onClick={() => setAdminView("govern")}>ממשל</button>
          </div>
        </div>

        <FrameState title="הרשאות נשארות בשרת">מצב הניהול של העולם נפתח רק כשמנהל בוחר בו. הוא אינו עוקף הרשאות נתונים: העולם מציג רק חומר שהחשבון הנוכחי מורשה לקרוא. גישה, ממשל, אימות וסוג נשארים צירים נפרדים; מצב מחקר אינו עוקף את מדיניות הגישה בשרת ואינו מפרסם דבר.</FrameState>

        {adminView === "research" ? <>
          <div className="sod29-world-research-inbox">
            <div>
              <div className="sod29-kicker">תיבת מחקר</div>
              <h3>מה דורש תשומת לב סביב {data.identity.label}</h3>
            </div>
            <div className="sod29-world-attention-buttons" role="group" aria-label="סינון לפי תשומת לב מחקרית">
              {Object.entries(WORLD_RESEARCH_ATTENTION).map(([key, item]) => <button data-action-id="world.attention"
                key={key}
                type="button"
                className={`sod29-action${researchFilters.attention === key ? " primary" : ""}`}
                aria-pressed={researchFilters.attention === key}
                onClick={() => updateResearchFilter("attention", key)}
              >{item.label}<small>{adminSummary.attention[key] || 0}</small></button>)}
            </div>
          </div>

          <div className="sod29-world-research-filters">
            <label><span>סוג חומר</span><select value={researchFilters.kind} onChange={(event) => updateResearchFilter("kind", event.target.value)}>
              <option value="all">כל הסוגים · {adminSummary.total}</option>
              {Object.entries(adminSummary.byKind).map(([value, count]) => <option key={value} value={value}>{axisLabel(RESEARCH_KIND_LABELS_HE, value, "סוג מחקר נוסף")} · {count}</option>)}
            </select></label>
            <label><span>גישה</span><select value={researchFilters.access} onChange={(event) => updateResearchFilter("access", event.target.value)}>
              <option value="all">כל רמות הגישה</option>
              {Object.entries(adminSummary.byAccess).map(([value, count]) => <option key={value} value={value}>{axisLabel(RESEARCH_ACCESS_LABELS_HE, value, "רמת גישה נוספת")} · {count}</option>)}
            </select></label>
            <label><span>ממשל</span><select value={researchFilters.governance} onChange={(event) => updateResearchFilter("governance", event.target.value)}>
              <option value="all">כל מצבי הממשל</option>
              {Object.entries(adminSummary.byGovernance).map(([value, count]) => <option key={value} value={value}>{axisLabel(RESEARCH_GOVERNANCE_LABELS_HE, value, "מצב ממשל נוסף")} · {count}</option>)}
            </select></label>
            <label><span>אימות</span><select value={researchFilters.verification} onChange={(event) => updateResearchFilter("verification", event.target.value)}>
              <option value="all">כל מצבי האימות</option>
              {Object.entries(adminSummary.byVerification).map(([value, count]) => <option key={value} value={value}>{axisLabel(RESEARCH_VERIFICATION_LABELS_HE, value, "מצב אימות נוסף")} · {count}</option>)}
            </select></label>
            {Object.keys(researchFacetSummary.byMethod).length ? <label><span>שיטת גימטריה</span><select value={researchFilters.method} onChange={(event) => updateResearchFilter("method", event.target.value)}>
              <option value="all">כל השיטות</option>
              {Object.entries(researchFacetSummary.byMethod).map(([method, count]) => <option key={method} value={method}>{method} · {count}</option>)}
            </select></label> : null}
            {Object.keys(researchFacetSummary.byOperation).length ? <label><span>סוג פעולה</span><select value={researchFilters.operation} onChange={(event) => updateResearchFilter("operation", event.target.value)}>
              <option value="all">כל הפעולות</option>
              {Object.entries(researchFacetSummary.byOperation).map(([operation, count]) => <option key={operation} value={operation}>{RESEARCH_OPERATION_LABELS_HE[operation] || "פעולה מחקרית"} · {count}</option>)}
            </select></label> : null}
            {Object.keys(researchFacetSummary.byFactor).length ? <label><span>מכפיל</span><select value={researchFilters.factor} onChange={(event) => updateResearchFilter("factor", event.target.value)}>
              <option value="all">כל המכפילים</option>
              {Object.entries(researchFacetSummary.byFactor).sort((a, b) => Number(a[0]) - Number(b[0])).map(([factor, count]) => <option key={factor} value={factor}>×{factor} · {count}</option>)}
            </select></label> : null}
            {researchFacetSummary.spatial3d ? <label><span>מבנה מחקרי</span><select value={researchFilters.spatial} onChange={(event) => updateResearchFilter("spatial", event.target.value)}>
              <option value="all">כל המבנים</option>
              <option value="3d">תלת־ממד · {researchFacetSummary.spatial3d}</option>
            </select></label> : null}
            {Object.keys(researchFacetSummary.byFamily).length ? <label><span>סט מחקרי</span><select value={researchFilters.family} onChange={(event) => updateResearchFilter("family", event.target.value)}>
              <option value="all">כל הסטים</option>
              {Object.entries(researchFacetSummary.byFamily).map(([key, family]) => <option key={key} value={key}>{family.label} · {family.count}</option>)}
            </select></label> : null}
            <button data-action-id="world.clearfilter" className="sod29-action" type="button" onClick={resetResearchFilters}>אפס סינון</button>
          </div>
          {Object.keys(sourceMethodOccurrenceSummary).length ? <div className="sod29-muted sod29-world-research-result-count">
            שיטות שנאמרו במקור בלבד (לא פילטר חישובי עד קישור/אימות): {Object.entries(sourceMethodOccurrenceSummary).map(([method, count]) => `${method} · ${count} מקורות`).join(" · ")}
          </div> : null}
          {researchSourceState.loading ? <WaitingLine className="sod29-muted sod29-world-research-result-count">טוען דברי מקור מורשים…</WaitingLine> : null}
          {researchSourceState.access?.available === false ? <div className="sod29-muted sod29-world-research-result-count">דברי המקור המלאים אינם זמינים לחשבון זה.</div> : null}
          <div className="sod29-muted sod29-world-research-result-count">מוצגים {filteredResearchFindings.length} מתוך {visibleResearchFindings.length} ממצאי מחקר מורשים.</div>
        </> : <>
          <div className="sod29-book-grid sod29-world-govern-grid">
            <div className="sod29-card"><div className="sod29-kicker">גישה</div><h3>{Object.entries(adminSummary.byAccess).map(([name, count]) => `${axisLabel(RESEARCH_ACCESS_LABELS_HE, name, "רמת גישה")}: ${count}`).join(" · ") || "אין ממצאי מחקר"}</h3><p>מי רשאי לקרוא את החומר. זה אינו מצב פרסום.</p></div>
            <div className="sod29-card"><div className="sod29-kicker">ממשל</div><h3>{Object.entries(adminSummary.byGovernance).map(([name, count]) => `${axisLabel(RESEARCH_GOVERNANCE_LABELS_HE, name, "מצב ממשל")}: ${count}`).join(" · ") || "אין מצב ממשל להצגה"}</h3><p>מועמד / מאושר / קנוני נשארים נפרדים מאימות ומנראות.</p></div>
            <div className="sod29-card"><div className="sod29-kicker">אימות</div><h3>{Object.entries(adminSummary.byVerification).map(([name, count]) => `${axisLabel(RESEARCH_VERIFICATION_LABELS_HE, name, "מצב אימות")}: ${count}`).join(" · ") || "אין מצב אימות להצגה"}</h3><p>תוצאת בדיקה אינה אישור פרסום ואינה קנוניזציה.</p></div>
          </div>
          <div className="sod29-world-govern-boundaries">
            <FrameState kind={researchSourceState.loading ? "loading" : researchSourceState.access?.available === false ? "unavailable" : "empty"} title="מקור גולמי / תיעוד מקור">{researchSourceState.loading ? "טוען את מופעי המקור דרך גבול Research Intake הקיים." : researchSourceState.access?.available === false ? "המקור הגולמי אינו מורשה לחשבון זה; העולם לא יעקוף את גבול הגישה." : Object.keys(researchSourceState.occurrences || {}).length ? "מופעי המקור המורשים מחוברים דרך channel_updates. דברי המקור נשמרים בנפרד מחילוץ המערכת." : adminSummary.capabilities.rawSource ? "קיימים מזהי מקור, אך לא נמצא כרגע מופע מקור מלא לקריאה." : "בתצוגה הנוכחית אין מזהה מקור שמאפשר לפתוח את המקור הגולמי; העולם לא ימציא מקור."}</FrameState>
            <FrameState kind="unavailable" title="מצב עיבוד עדיין לא מחובר">מקור גולמי → חילוץ → עיבוד חייב להגיע מחוזה קליטת המחקר. אין שדה כזה ברשומות המחקר ולכן הוא לא מוצג כאילו קיים.</FrameState>
            <FrameState kind="unavailable" title="מצב פרסום עדיין לא מחובר">מועמד לציבור אינו פרסום. פרסום יישאר החלטה נפרדת של השער האנושי כאשר בעל הסמכות של הפרסום יחובר לעולם.</FrameState>
          </div>
        </>}

        <div className="sod29-world-contributor-filter">
          <div>
            <div className="sod29-kicker">חוקר / כותב</div>
            <h3>סנן חומר מיוחס</h3>
            <p className="sod29-muted">העולם מציג את קבוצת החוקרים והכותבים שאושרה בעבר ובנוסף זהויות חיות שמסומנות כמהימנות במאגר הקנוני. ברירת המחדל היא הכול. הסינון משתמש רק בייחוס קיים; חומר בלי שיוך מוכח אינו מיוחס לאדם.</p>
          </div>
          {contributorLensState.loading ? <FrameState kind="loading" title="טוען שיוך חוקרים">קורא ייחוס והרשאות מנהל.</FrameState> : null}
          {contributorLensState.error ? <FrameState kind="unavailable" title="סינון החוקרים לא זמין כרגע">שאר העולם ממשיך לפעול ללא ניחוש ייחוס.</FrameState> : null}
          {contributorLens?.contributors?.length ? <div className="sod29-world-contributor-buttons" role="group" aria-label="סינון לפי חוקר או כותב">
            <button data-action-id="world.allwriters" className={`sod29-action${contributorFilter === "all" ? " primary" : ""}`} type="button" aria-pressed={contributorFilter === "all"} onClick={() => setContributorFilter("all")}>הכול</button>
            {contributorLens.contributors.map((person) => {
              const count = person.counts.research + person.counts.contributions + person.counts.topicConvergences + person.counts.convergenceRows;
              return <button data-action-id="world.writer" key={person.slug} className={`sod29-action${contributorFilter === person.slug ? " primary" : ""}`} type="button" aria-pressed={contributorFilter === person.slug} onClick={() => setContributorFilter(person.slug)}>
                {person.displayName}<small>{count}</small>
              </button>;
            })}
          </div> : null}
          {selectedContributor ? <div className="sod29-muted">מסנן כעת: <b>{selectedContributor.displayName}</b> · מחקר {selectedContributor.researchObjectIds.length} · תרומות רלוונטיות {selectedContributor.relevantContributions.length} · התכנסויות {selectedContributor.convergences.length + selectedContributor.topicSlugs.length}</div> : null}
        </div>
      </section> : null}

      {density === "sparse" ? <NativeStateSection><FrameState kind="empty" title="הנקודה קיימת, אבל סביבה מעט חומר כרגע">זהו מצב תקין. העולם נשאר שקט במקום להמציא קשרים, מקורות או דברים שלא נמצאו.</FrameState></NativeStateSection> : null}
      {data.research?.access?.available === false && adminMode ? <NativeStateSection><FrameState kind="unavailable" title="גישה למחקר הפנימי אינה זמינה">המקורות והמדיה הציבוריים אינם תלויים בשכבת המחקר הפנימית.</FrameState></NativeStateSection> : null}

      {activeLane === "overview" && state.prominenceError ? <NativeStateSection><FrameState kind="unavailable" title="העיקר עדיין לא זמין">שאר שכבות העולם ממשיכות להופיע. לא נבחר תחליף מלאכותי.</FrameState></NativeStateSection> : null}

      {activeLane === "overview" && prominenceItems.length ? <section className="sod29-section sod29-world-primary-section" aria-label={`הידע סביב ${data.identity.label}`}>
        <div className="sod29-world-primary-head">
          <div>
            <div className="sod29-kicker">קשרים ומקורות</div>
            <h2>הידע סביב {data.identity.label}</h2>
            <p>כל הפריטים שנטענו בהקשר הזה. אפשר לפתוח כל רשומה ולבדוק את מקורה.</p>
          </div>
          <span className="sod29-world-primary-count">{prominenceItems.length}</span>
        </div>
        <div className="sod29-world-primary-grid" data-world-return-pending={evidence?.prominence !== prominence && prominenceItems.some(item => worldReadableSource(item.sourceRef?.split("#")[0])) ? "sources" : undefined}>
          {prominenceItems.map((item, index) => {
            const whyLines = prominenceWhyLines(item);
            const target = worldItemTarget(item, data);
            const record = evidence?.prominence === prominence ? evidence?.rows.get(item.sourceRef?.split("#")[0]) : null;
            const uncertainty = Boolean(item.explainWhy?.uncertainty);
            const tier = item.explainWhy?.humanCuration?.tier || null;
            const linkedMedia = target?.media || (item.mediaNodeId
              ? mediaItems.find((media) => String(media.nodeId || "") === String(item.mediaNodeId)) || null
              : null);
            return <article className={`sod29-world-primary-item${index === 0 ? " is-lead" : ""}${uncertainty ? " is-question" : ""}${linkedMedia ? " has-media" : ""}`} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", overflowWrap:"anywhere" }} key={item.id} id={"world-item-" + encodeURIComponent(item.id)}>
              <div className="sod29-world-primary-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</div>
              {linkedMedia ? <div className="sod29-world-primary-media" style={{gridColumn:1,gridRow:"auto"}} data-world-primary-media={linkedMedia.galleryImageId}>
                <CanonicalMediaFigure2029 item={linkedMedia} primary alt={linkedMedia.presentation?.label || "תמונת מקור"} contextNote={relationLabel(linkedMedia.relationType)} />
              </div> : null}
              <div style={{gridColumn:1,minWidth:0}} className={target?.verse ? "sod29-world-verse-copy" : "sod29-world-primary-copy"}>
                <div className="sod29-world-primary-meta">
                  <span>{prominenceTypeLabel(item)}</span>
                  {tier ? <span>אוצרות · {tier === "gold" ? "זהב" : "כסף"}</span> : null}
                </div>
                <React.Suspense fallback={<WaitingLine data-world-return-pending="evidence">טוען את הראיות…</WaitingLine>}><AnchorEvidence item={item} data={data} label={humanProminenceLabel(item, data.identity.label)}
                  relationName={relationLabel} source={record?.state === "ready" ? record.source : null} /></React.Suspense>
                {record?.state === "read_failed" && <button data-action-id="world.sourceretry" type="button" className="sod29-action"
                  onClick={() => retrySources(n => n + 1)}>המקור לא נטען · ניסיון חוזר</button>}
                {whyOpen === `primary:${item.id}` ? <div className="sod29-world-why">
                  {whyLines.map((line) => <div key={line}>• {line}</div>)}
                  <div><b>סדר התצוגה כאן אינו דירוג אמת, אימות או קנוניות.</b></div>
                </div> : null}
              </div>
              <div className="sod29-actions sod29-world-primary-actions" style={{gridColumn:1,gridRow:"auto",flexWrap:"wrap"}}>
                {target ? <button data-action-id="world.primary" className="sod29-action" type="button" data-inspect={item.id} data-world-return-control={item.id} disabled={deepening.id === item.id}
                  onClick={() => inspectProminenceItem(item)}>{deepening.id === item.id ? <WaitingLine as="span">פותח את הממצא</WaitingLine> : worldActionLabel(target)}</button> : <small>אין יעד נפרד במקור הנוכחי</small>}
                {!target?.verse && <button data-action-id="world.primarywhy" className="sod29-action" type="button" aria-expanded={whyOpen === `primary:${item.id}`}
                  onClick={() => setWhyOpen(value => value === `primary:${item.id}` ? null : `primary:${item.id}`)}>פרטי הקשר</button>}
              </div>
            </article>;
          })}
        </div>
      </section> : null}

      {activeLane === "calculations" && gematriaRows.length ? <section className="sod29-section sod29-world-human-section">
        <div className="sod29-section-head">
          <div>
            <div className="sod29-kicker">גימטריות וביטויים</div>
            <h2>כל רשימת הגימטריות של {data.identity.label}</h2>
            <div className="sod29-muted">{gematriaBounds?.source_exhaustive === false ? `מוצגות ${gematriaRows.length} מתוך ${gematriaBounds.total_count || "?"} רשומות במקור הקנוני.` : `${gematriaRows.length} רשומות · מקור קנוני מלא לפי סדר fn_number_lookup.`} הסדר כאן אינו דירוג אמת.</div>
          </div>
          <span className="sod29-chip">{visibleGematriaRows.length} מוצגות</span>
        </div>
        <div className="sod29-world-gematria-controls">
          <label>
            <span>חיפוש</span>
            <input value={gematriaQuery} onChange={(event) => setGematriaQuery(event.target.value)} placeholder="מילה, ביטוי או מספר" />
          </label>
          <label>
            <span>שיטת גימטריה</span>
            <select aria-label="סינון גימטריה לפי שיטה" value={gematriaMethodFilter} onChange={(event) => setGematriaMethodFilter(event.target.value)}>
              <option value="all">כל השיטות · {gematriaRows.length}</option>
              {gematriaMethods.map((method) => <option key={method} value={method}>{method} · {gematriaRows.filter((row) => row.method === method).length}</option>)}
            </select>
          </label>
          <label>
            <span>סוג רשומה</span>
            <select aria-label="סינון גימטריה לפי סוג" value={gematriaTypeFilter} onChange={(event) => setGematriaTypeFilter(event.target.value)}>
              <option value="all">הכול</option>
              <option value="atomic">אטומי</option>
              <option value="composite">מורכב</option>
            </select>
          </label>
        </div>
        {!visibleGematriaRows.length ? <FrameState kind="empty" title="אין גימטריות במסנן הזה">שנה שיטה, סוג או חיפוש. הרשימה המקורית לא משתנה.</FrameState> : null}
        <div className="sod29-world-gematria-list">
          {visibleGematriaRows.map((row) => <div className="sod29-world-gematria-row" key={row.id}>
            <div className="sod29-world-gematria-expression">{["רגיל","רגילה","גימטריה רגילה","ragil"].includes(row.method)
              ? <React.Suspense fallback={<WaitingLine data-world-return-pending="calculation">מחשב את ״{row.phrase}״</WaitingLine>}><RegularEvidence text={row.phrase} recorded={row.value}/></React.Suspense>
              : <strong><GemExpression2029 phrase={row.phrase} value={row.value} method={row.methodKey ?? null} /></strong>}<small>{row.method}{row.atomicOrComposite ? ` · ${row.atomicOrComposite === "composite" ? "מורכב" : "אטומי"}` : ""}{row.methodGoverned === false ? " · שיטה היסטורית" : ""}</small></div>
            <div className="sod29-world-gematria-value" aria-label={`${row.phrase} בשיטת ${row.method} שווה ${row.value}`}><span>=</span><b><GemValue2029 value={row.value} phrase={row.phrase} method={row.methodKey ?? null} /></b></div>
            <span className="sod29-world-verification">{row.verificationState === "not_tested" ? "חישוב מנוע · אין טענה נפרדת לבדיקה" : (VERIFICATION_LABELS[row.verificationState] || "מצב אימות לא צוין")}</span>
          </div>)}
        </div>
      </section> : null}

      {activeLane === "sources" && sourceRows.length ? <section className="sod29-section sod29-world-human-section">
        <div className="sod29-section-head">
          <div><div className="sod29-kicker">פסוקים ומקורות</div><h2>מאיפה החומר מגיע</h2></div>
          <button data-action-id="world.books" className="sod29-action" type="button" onClick={() => shell.go("/books")}>ספרים ומקורות</button>
        </div>
        <React.Suspense fallback={<WaitingLine>קורא את המקורות…</WaitingLine>}>
          <WorldExactSources2029 rows={sourceRows} labelForRow={humanSourceLabel} backHref={location.pathname + location.search} />
        </React.Suspense>
      </section> : null}

      {activeLane === "media" ? <section className="sod29-section sod29-world-media-section">
        <div className="sod29-section-head">
          <div>
            <div className="sod29-kicker">תמונות ומדיה</div>
            <h2>החומר החזותי שמחובר ל־{data.identity.label}</h2>
          </div>
          {data?.media?.totalEligible > mediaItems.length ? <span className="sod29-chip">מוצגות {mediaItems.length} מתוך {data.media.totalEligible}</span> : null}
        </div>
        {data?.media?.access?.available === false ? <FrameState kind="unavailable" title="המדיה אינה זמינה בהרשאה הנוכחית">שאר שכבות העולם נשארות זמינות.</FrameState> : null}
        {data?.media?.access?.available !== false && !mediaItems.length ? <FrameState kind="empty" title="אין כרגע תמונות מחוברות לנקודה הזאת">לא מוצגת תמונה חלופית אם אין ייצוג חזותי מחובר וגלוי.</FrameState> : null}
        {mediaItems.length ? <div className="sod29-world-media-grid">
          {mediaItems.map((item) => {
            const label = item?.presentation?.label || canonicalMediaPublicLabel(item, { fallback: "תמונה" });
            return <article className="sod29-world-media-card" key={item.galleryImageId}>
              <div className="sod29-world-media-frame">
                <CanonicalMediaFigure2029 item={item} thumbnail alt={label} contextNote={relationLabel(item.relationType)} />
              </div>
              <div className="sod29-world-media-copy">
                <div className="sod29-world-primary-meta">
                  <span>{relationLabel(item.relationType)}</span>
                </div>
                <h3>{label}</h3>
                <ContentCardDate2029 label={item.occurredAt ? "מועד האירוע" : "נוסף לגלריה"} value={item.occurredAt || item.createdAt} />
                <div className="sod29-muted">מוצג כאן בגלל קשר ישיר בגרף אל הנקודה הזאת; התמונה עצמה אינה הוכחה או דירוג אמת.</div>
                <div className="sod29-actions">
                  <button data-action-id="world.gallery" className="sod29-action" type="button" onClick={() => inspect(item)}>לתמונה בגלריה</button>
                  <button data-action-id="world.mediainspect" className="sod29-action" type="button" onClick={() => inspectMedia(item)}>בדיקה ושיתוף</button>
                </div>
              </div>
            </article>;
          })}
        </div> : null}
      </section> : null}

      {activeLane === "relations" && graphRelations.length ? <section className="sod29-section">
        <div className="sod29-section-head">
          <div><div className="sod29-kicker">קשרים</div><h2>מה מחובר לכאן</h2></div>
          <label className="sod29-chip">מיון&nbsp;
            <select aria-label="מיון קשרים" value={relationSort} onChange={(event) => setRelationSort(event.target.value)}>
              {Object.entries(SORT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        <div className="sod29-actions" role="group" aria-label="סינון קשרים" style={{ marginBottom: 16 }}>
          <button data-action-id="world.allrelations" className={`sod29-action${relationFilter === "all" ? " primary" : ""}`} type="button" aria-pressed={relationFilter === "all"} onClick={() => setRelationFilter("all")}>הכול · {graphRelations.length}</button>
          {relationFacets.map(({ type, count }) => <button data-action-id="world.facet" key={type} className={`sod29-action${relationFilter === type ? " primary" : ""}`} type="button" aria-pressed={relationFilter === type} onClick={() => setRelationFilter(type)}>{humanFacetLabel(type)} · {count}</button>)}
        </div>
        {!visibleRelations.length ? <FrameState kind="empty" title="אין קשרים במסנן הזה">הסינון משנה את התצוגה בלבד. אפשר לבחור סוג אחר או לחזור ל״הכול״.</FrameState> : null}
        <div className="sod29-list">{visibleRelations.map((finding, index) => {
          const relation = finding.projection?.relations?.[0];
          const counterpart = worldRelationCounterpart(finding, currentNodeId);
          const explanation = explainWorldRelation(finding, currentNodeId);
          const rowId = finding.id || relation?.id || String(index);
          const busy = deepening.id === rowId;
          const RelationLabel = busy ? WaitingLine : "span";
          const label = publicCounterpartLabel(counterpart);
          const exactAdminLabel = adminMode && counterpart?.label && label !== counterpart.label ? counterpart.label : null;
          return <div className="sod29-row" key={rowId} id={"world-edge-" + rowId} style={{ display:"grid",gridTemplateColumns:"minmax(0,1fr)",overflowWrap:"anywhere" }}>
            <div>
              <strong>{label}</strong>
              <small>{relationLabel(relation?.relationType, data.identity.label, counterpart?.label)} · {humanFacetLabel(counterpart?.type)}</small>
              {exactAdminLabel ? <small>שם מקור למנהל: {exactAdminLabel}</small> : null}
              {adminMode && counterpart?.space && counterpart.space !== "core" ? <small>גישה בגרף: {counterpart.space}</small> : null}
              <small>{data.identity.label} · {relation?.relationType === "demand_signal" ? "ביקוש במערכת" : relationLabel(relation?.relationType, data.identity.label, counterpart?.label)} · {label}</small>
              {whyOpen === rowId ? <div className="sod29-muted" style={{ marginTop: 8 }}>
                {explanation.reasons.map((reason) => <div key={reason}>• {humanRelationReason(reason)}</div>)}
                <div><b>{explanation.disclaimer}</b></div>
              </div> : null}
            </div>
            <div className="sod29-actions">
              <button data-action-id="world.relationwhy" className="sod29-action" type="button" aria-expanded={whyOpen === rowId} onClick={() => setWhyOpen((value) => value === rowId ? null : rowId)}>פרטי הקשר</button>
              <button data-action-id="world.edge" className="sod29-action" type="button" data-open-edge={rowId} data-world-return-control={rowId} disabled={busy} onClick={() => inspect(finding)}><RelationLabel as={busy ? "span" : undefined}>{busy ? "פותח…" : worldActionLabel(worldItemTarget(finding, data))}</RelationLabel></button>
              <button data-action-id="world.deepen" className="sod29-action" type="button" disabled={busy} onClick={() => deepenRelation(finding)}><RelationLabel as={busy ? "span" : undefined}>{busy ? "פותח…" : "העמק"}</RelationLabel></button>
            </div>
          </div>;
        })}</div>
      </section> : null}

      {activeLane === "research" && adminMode && contributorConvergences.length ? <section className="sod29-section sod29-world-human-section">
        <div className="sod29-section-head">
          <div><div className="sod29-kicker">התכנסויות לפי חוקר</div><h2>{selectedContributor ? `${CONVERGENCES_LABEL} של ${selectedContributor.displayName}` : "התכנסויות מיוחסות לארבעת החוקרים"}</h2></div>
          <span className="sod29-chip">{contributorConvergences.length}</span>
        </div>
        <div className="sod29-list">{contributorConvergences.map((item) => <div className="sod29-row" key={item.id}>
          <div>
            <strong>{item.value != null ? `${item.value} · ` : ""}{item.author || "חוקר"}</strong>
            <small>{item.method || "שיטה לא צוינה"} · {item.kind || CONVERGENCE_LABEL} · {item.group_size || item.author_phrases?.length || 0} ביטויים</small>
            {item.note ? <p className="sod29-world-row-summary">{item.note}</p> : null}
          </div>
          {item.value != null ? <button data-action-id="world.itemnumber" className="sod29-action" type="button" onClick={() => research.setResearchContext?.({ subject: { id: String(item.value), type: "number", label: String(item.value), href: "/world" }, selection: { entityId: String(item.value), entityType: "number" }, lens: "world", returnTo: { href: "/world", label: data.identity.label } })}>פתח {item.value}</button> : null}
        </div>)}</div>
      </section> : null}

      {activeLane === "research" && adminMode && contributorContributions.length ? <section className="sod29-section sod29-world-human-section">
        <div className="sod29-section-head">
          <div><div className="sod29-kicker">תרומות מיוחסות</div><h2>{selectedContributor ? `חומר של ${selectedContributor.displayName} סביב ${data.identity.label}` : "חומר מארבעת החוקרים סביב הנקודה"}</h2></div>
          <span className="sod29-chip">{contributorContributions.length}</span>
        </div>
        <div className="sod29-list">{contributorContributions.map((row) => {
          const view = contributionDisplay(row);
          const contributorName = selectedContributor?.displayName || row._contributorName || "חוקר";
          return <div className="sod29-row" key={row.id}>
            <div>
              <strong>{view.title}</strong>
              <small>{contributorName}{view.method ? ` · ${view.method}` : ""}{view.status ? ` · ${view.status}` : ""}</small>
            </div>
            {view.value != null ? <button data-action-id="world.viewnumber" className="sod29-action" type="button" onClick={() => research.setResearchContext?.({ subject: { id: String(view.value), type: "number", label: String(view.value), href: "/world" }, selection: { entityId: String(view.value), entityType: "number" }, lens: "world", returnTo: { href: "/world", label: data.identity.label } })}>פתח {view.value}</button> : null}
          </div>;
        })}</div>
      </section> : null}

      {activeLane === "research" && visibleTopicFindings.length ? <section className="sod29-section">
        <div className="sod29-section-head"><div><div className="sod29-kicker">{CONVERGENCES_LABEL}</div><h2>{selectedContributor ? `${CONVERGENCES_LABEL} של ${selectedContributor.displayName}` : `${CONVERGENCES_LABEL} סביב הנקודה`}</h2></div><span className="sod29-chip">{visibleTopicFindings.length}</span></div>
        <div className="sod29-list">{visibleTopicFindings.map((finding, index) => <div className="sod29-row" key={finding.id || index}><div><strong>{finding.subject?.label || CONVERGENCE_LABEL}</strong><small>{CONVERGENCE_LABEL} שקשורה לנקודה הזאת</small></div><button data-action-id="world.topicfinding" className="sod29-action" type="button" onClick={() => inspectFinding(finding)}>לכרטיס הנושא</button></div>)}</div>
      </section> : null}

      {activeLane === "research" && data.numberWorlds?.length ? <section className="sod29-section">
        <div className="sod29-section-head"><div><div className="sod29-kicker">משפחות תוכן</div><h2>עוד הקשרים סביב המספר</h2></div></div>
        <div className="sod29-book-grid">{data.numberWorlds.map((group) => <div className="sod29-card" key={group.world}><div className="sod29-kicker">{group.count} פריטים</div><h3>{group.world}</h3></div>)}</div>
      </section> : null}

      {activeLane === "research" && (adminMode ? filteredResearchFindings.length : visibleResearchFindings.length) ? <section className="sod29-section sod29-world-human-section">
        <div className="sod29-section-head"><div><div className="sod29-kicker">עוד מחקר</div><h2>{adminMode ? "ממצאי המחקר לפי הסינון הנוכחי" : "דברים שנמצאו סביב הנקודה הזאת"}</h2></div>{adminMode ? <span className="sod29-chip">{filteredResearchFindings.length} / {visibleResearchFindings.length}</span> : null}</div>
        <div className="sod29-list">{(adminMode ? filteredResearchFindings : visibleResearchFindings).map((finding, index) => {
          const verificationState = finding.verification?.verification_state || null;
          const verification = VERIFICATION_LABELS[verificationState] || "מצב אימות לא צוין";
          const presentation = humanFindingPresentation(finding, data.identity.label);
          const sourceOccurrence = adminMode
            ? researchSourceOccurrenceForFinding(finding, researchSourceState.occurrences)
            : null;
          const exactSourceText = sourceOccurrence?.displayTextNormalized || null;
          const extractionText = presentation.sourceText || null;
          return <div className="sod29-row sod29-world-research-row" key={finding.id || index}>
            <div>
              <strong>{presentation.title}</strong>
              {exactSourceText ? <p className="sod29-world-source-wording"><b>דברי המקור</b><br />{exactSourceText}</p> : null}
              {extractionText && extractionText !== exactSourceText ? <p className="sod29-world-source-wording"><b>חילוץ המחקר</b><br />{extractionText}</p> : null}
              {presentation.summary ? <p className="sod29-world-row-summary">{presentation.summary}</p> : null}
              <small>{verification}{presentation.sourceLabel ? ` · ${presentation.sourceLabel}` : ""}</small>
              {adminMode ? <div className="sod29-actions" style={{ marginTop: 6 }}>
                <span className="sod29-chip">גישה · {finding.access?.tier || "לא צוין"}</span>
                <span className="sod29-chip">ממשל · {finding.status || "לא צוין"}</span>
                <span className="sod29-chip">אימות · {verificationState || "לא צוין"}</span>
                {(finding?.projection?.dimensions?.researchFacets?.methodComponents || []).map((component, componentIndex) => <span className="sod29-chip" key={`component:${component.methodKey || componentIndex}:${component.expression || componentIndex}`}>{methodComponentStateLabelHe(component)}</span>)}
                {(sourceOccurrence?.methodMentions || []).map((method) => <span className="sod29-chip" key={`${method.token}:${method.state}`}>{sourceMethodStateLabelHe(method)}</span>)}
                {presentation.fallbackMode === "raw_statement" ? <span className="sod29-chip">Raw זמין ב־Trace</span> : null}
              </div> : null}
            </div>
            <button data-action-id="world.evidence" className="sod29-action" type="button" onClick={() => inspectFinding(finding)}>לממצא ולראיות</button>
          </div>;
        })}</div>
      </section> : null}

      {activeLane === "timeline" && data.timeline?.length ? <section className="sod29-section sod29-world-human-section">
        <div className="sod29-section-head"><div><div className="sod29-kicker">זמן מחקר</div><h2>נוסף למחקר</h2></div></div>
        <div className="sod29-muted sod29-world-time-note">התאריכים כאן מציינים מתי החומר או הייצוג נכנסו למערכת. הם אינם מוצגים כזמן היסטורי של האירוע אלא אם מקור זמן ייעודי מציין זאת במפורש.</div>
        <div className="sod29-list">{data.timeline.map((item, index) => {
          const label = humanTimelineLabel(item);
          const rawLabel = String(item?.label || "").trim();
          return <div className="sod29-row" key={`${item.id || index}-${item.at || ""}`}><div><strong>{label}</strong><small>נוסף למחקר · {researchAddedDate(item.at)}</small>{adminMode && rawLabel && label !== rawLabel ? <small>Trace · {rawLabel}</small> : null}</div>
            {item.relation || item.kind !== "graph-entity" ? <button data-action-id="world.inspect" className="sod29-action" onClick={() => inspect(researchFindings.find(f => f.id === item.id) || item)}>{item.relation ? "לקשר המתועד" : "לממצא ולראיות"}</button> : null}</div>;
        })}</div>
      </section> : null}
    </div> : null}
  </>;
}

function WorldBody() {
  const research = useResearch();
  const shell = use2029Shell();
  const context = research.context || null;
  const location = useLocation();
  const nodeId = new URLSearchParams(location.search).get("node");
  const { isAdmin: authorizedAdmin } = useAuth();
  const remembered = location.state?.worldPlace?.subject;
  const subject = worldNodeLocation(nodeId) ? { type: "entity", id: nodeId } : remembered || context?.subject || null;
  useEffect(() => {
    if (remembered && subjectKey(remembered) !== subjectKey(context?.subject)) {
      research.updateResearchContext?.({ subject: remembered, selection: { entityId: remembered.id, entityType: remembered.type }, lens: "world" });
    }
  }, [location.key]);

  useEffect(() => {
    research.updateResearchContext?.({ lens: "world" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Ordinary World navigation is a destination, not an implicit request to replay
  // whichever subject happened to be active on the previous surface. Context is
  // projected into Anchored World only after an explicit "open in World" action.
  const view = new URLSearchParams(location.search).get("view");
  // Same-path chapter links can finish rendering before the outgoing
  // surface settles. Let the canonical history owner hold this exact verse
  // through late layout, yielding immediately on input and on a real Back.
  useEffect(() => {
    if (view !== "access" || returnDecision().returning) return;
    const params = new URLSearchParams(location.search);
    if (params.get("family") !== "verse" || !/^\d+$/.test(params.get("book"))) return;
    const verse = verseIdentity({ bookIdx: Number(params.get("book")),
      chapter: params.get("chapter"), verse: params.get("verse") });
    if (!verse) return;
    const id = "world-access-" + verse.verseIdentity;
    return holdPlace(NaN, {
      anchor: { id, path: [], base: Math.round(window.innerHeight / 4) },
      settled: () => Boolean(document.getElementById(id)),
      quiet: 4200,
    });
  }, [view, location.key, location.search]);
  if (view === "access") return <React.Suspense fallback={<WaitingLine data-world-return-pending="access">טוען…</WaitingLine>}><WorldAccess2029 /></React.Suspense>;
  if (nodeId && !worldNodeLocation(nodeId)) return <p>מזהה הרשומה אינו תקין.</p>;
  if (view === "number-material") return <React.Suspense fallback={<WaitingLine>פותח את המספר בעולם…</WaitingLine>}><WorldNumberMaterial2029 /></React.Suspense>;
  if (view === "source-occurrence") return <React.Suspense fallback={<WaitingLine data-world-return-pending>פותח את המקור…</WaitingLine>}><WorldExactSources2029 exact /></React.Suspense>;
  const explicitContext = view !== WORLD_LANDING_VIEW.REALITY_MAP && new URLSearchParams(location.search).get("focus") === "context";
  // Exact URL return works after reload without depending on a previous Provider subject.
  // The fragment is only a locator: the same canonical/public readers re-admit it.
  const storyReturn = storyTreeReturnSelection2029(location.hash);
  if (storyReturn) return <StoryTreeSequence2029 anchorNodeId={storyReturn.anchorNodeId} research={research} />;
  // Research Context still follows the reader for explicit continuation. A
  // Topic/Post subject can be current when browser Back returns here; it is not
  // an Entity Hub node unless a dedicated adapter says otherwise.
  const foreignSubject = subject?.href && !/^\/world(?:[/?#]|$)/.test(subject.href)
    && subject.type !== "number" && subject.type !== "phrase";
  if (!explicitContext || (/^#world-(source|direction|discovery)-/.test(location.hash) && !location.hash.startsWith("#world-source-occurrence-")) || [`#${WORLD_SOURCE_STORY_ANCHOR}`, "#world-plane-story"].includes(location.hash) || !subject?.id || !subject?.type || foreignSubject) return <LiveWorldLanding research={research} shell={shell} context={context} />;
  return <AnchoredWorld key={location.key + subjectKey(subject) + authorizedAdmin} nodeId={nodeId} research={research} shell={shell} subject={subject} context={context} />;
}

const CipherWorldContinuation2029 = import.meta.env.VITE_ELS_UNIFIED_WORKSPACE === "true"
  ? React.lazy(() => import("../components/experience2029/SavedCipherContinuation2029.jsx").then(module => ({ default: module.CipherWorldContinuation2029 }))) : null;

const ReviewTree = import.meta.env.VITE_ROYAL_HERE_REVIEW === "owner-only" && OWNER_REVIEW
  ? React.lazy(() => import('../components/experience2029/RoyalTree337.jsx')) : null;
export default function World2029Page() {
  const {search}=useLocation();
  if (ReviewTree && new URLSearchParams(search).has('tree')) {
    return <Sod2029Shell surface={WORLD_EXPERIENCE.surface} title="העולם" contentHeading pageOwnsEmblem wide>
      <React.Suspense fallback={<WaitingLine>פותח את העץ…</WaitingLine>}><ReviewTree /></React.Suspense>
    </Sod2029Shell>;
  }
  return <CanonicalWorld />;
}
function CanonicalWorld() {
  const { search } = useLocation();
  useEffect(() => {
    applySeo({
      title: `העולם · ${WORLD_EXPERIENCE.brand.canonicalLatinIdentity}`,
      description: "העולם של סוד 1820 — מפת ידע ציבורית של מספרים, ביטויים, מקורות, אירועים וקשרים מתועדים.",
      path: "/world",
    });
  }, []);

  return (
    <Sod2029Shell
      surface={WORLD_EXPERIENCE.surface}
      symbol="◌"
      eyebrow={`${WORLD_EXPERIENCE.brand.identity} · ${WORLD_EXPERIENCE.experience.question}`}
      title="העולם"
      description={new URLSearchParams(search).get("view") ? undefined : "רמזי גאולה מתוך סיפורים, תמונות ותיעוד, עם קשרים ומקורות מדויקים."}
      status="עולם · גילוי"
    >
      <WorldScroll2029 />
      {CipherWorldContinuation2029 && new URLSearchParams(search).get("focus") === "context" ? <React.Suspense fallback={null}><CipherWorldContinuation2029 /></React.Suspense> : null}
      <WorldBody />
      <WorldReadingSelection2029 />
      <NumbersInPlace2029 />
    </Sod2029Shell>
  );
}
