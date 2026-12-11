import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { WorldSpatialOperationEvidence2029 } from "./WorldStructuredFinding2029.jsx";
import SpatialConvergenceStage from "../gematria2029/SpatialConvergenceStage2029.jsx";
import { SPATIAL_MODELS } from "../../lib/spatialModels.js";
import { deriveConvergencePaths, drawableSpec, structureSpecFor } from "../../lib/spatialRenderModel.js";
import { readPublicSpatialFindingEvidence } from "../../lib/research/spatialFindingEvidence.js";
import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { spatialOperationAnchor, updateSpatialAddress } from "../../lib/research/worldSpatialAddress2029.js";

function forStage(card) {
  const model = SPATIAL_MODELS.find((item) => item.slug === card.slug);
  if (!model) return null;
  const spatial = model.spatial;
  return {
    ...card, quantities: spatial.structuralProperties || [], assignments: spatial.assignments || [],
    structure: { shapeIdentity: spatial.shapeIdentity, regions: spatial.regions, cubeFaceWord: model.cube?.faceWord },
    cubeLayout: model.cube,
  };
}

export default function WorldSpatialJourney2029({ card, state, publicClient }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [evidenceState, setEvidence] = useState(null);
  useEffect(() => {
    let active = true;
    readPublicSpatialFindingEvidence(card.slug, publicClient).then(
      (value) => { if (active) setEvidence({ slug: card.slug, value }); },
      () => { if (active) setEvidence({ slug: card.slug, value: null }); },
    );
    return () => { active = false; };
  }, [card.slug, publicClient]);
  const evidence = evidenceState?.slug === card.slug ? evidenceState.value : null;
  const stageCard = forStage(card);
  const spec = stageCard ? drawableSpec(structureSpecFor({
    ...stageCard.structure, structuralProperties: stageCard.quantities, gematria: card.gematria,
    assignments: stageCard.assignments, cubeLayout: stageCard.cubeLayout,
  }), deriveConvergencePaths(stageCard)) : null;

  const setAddress = (change) => navigate(updateSpatialAddress(window.location, card.slug, change), {
    replace: true, state: location.state, preventScrollReset: true,
  });
  const readPath = (index) => {
    navigate(updateSpatialAddress(window.location, card.slug, { path: index, hash: spatialOperationAnchor(card.slug, index) }),
      { state: location.state, preventScrollReset: true });
  };

  return <section aria-label={`מסע מחקר במבנה ${card.value}`} data-world-spatial-journey={card.slug}>
    {evidence?.backedCount != null
      ? <p data-spatial-evidence-counts>{evidence.backedCount} מסלולים מגובים · {evidence.pendingCount} פתוחים לאימות. עצמאות הראיות טרם נקבעה.</p> : null}
    {card.value === 1254 ? <p>בבראשית כ״ז יש חמש הופעות ״מטעמים״ ואחת ״המטעמים״. ההמחשה מציגה שש פאות זהות לפי הפרשנות של צבי.</p> : null}
    {card.value === 612 ? <p>שש הפאות משמשות כאן להמחשת ששת הכיוונים שתיאר צבי. ״ברית״=612 הוא שוויון נפרד.</p> : null}
    {spec ? <SpatialConvergenceStage traceClient={publicClient} card={stageCard} evidence={evidence}
      initialPath={state.path} restore3D={state.threeDimensional} initialExplode={state.exploded}
      onPathChange={(path) => setAddress({ path })}
      onDepthChange={(threeDimensional) => setAddress({ threeDimensional })}
      onExplodeChange={(exploded) => setAddress({ exploded })}
      onReadPath={readPath} /> : <>
      <p>{card.value === 910 ? "הקובייה היא המחשה סמלית. נוסחת השוויון אינה נגזרת מן הפאות."
        : "מסלול התצוגה מבוסס על הכיוונים שהחוקר תיאר במקור."}</p>
      <button type="button" className="sod29-action" onClick={() => readPath(0)}>לממצא ולמקור</button>
    </>}
    {evidenceState ? <WorldSpatialOperationEvidence2029 slug={card.slug} model={evidence} /> : <span hidden data-world-return-pending />}
  </section>;
}

// Curated route locators for the reviewed cases. The public readers own source and finding admission.
const REVIEW_CASES = [
  { slug: "isha-cube-306", title: "קוביית אשה", formula: "18×17=306", state: "calculation", note: "המקור הטקסטואלי מאמת את זהות השוויון. הפריסה של 3 חזרות לכל פאה היא תיאור באיור נוסף, ויש לשמור אותו כהופעה נפרדת.", number: 306,
    sources: ["9e5ec3ce-3da7-46a4-b3a2-dfb9845da3ed", "bc118d90-6e0e-46f3-b58a-e81e45ce1774"],
    finding: { id: "3930b1b4-7371-4b68-961f-a401a6018d92", sourceRef: "channel_updates:bc118d90-6e0e-46f3-b58a-e81e45ce1774" } },
  { slug: "chai-cube-1080", title: "קוביית ח״י", formula: "6×10×18=1080", state: "pending", note: "שתי ההודעות מציינות עשר חזרות בכל פאה. הן חזרה על אותו מחקר; לא נספרו כראיות עצמאיות.", number: 1080,
    sources: ["29ba7ea6-96b8-4143-97b0-b3882a999cef", "bf535fbb-5422-4d77-b3b2-1b6a5a149711"] },
  { slug: "tzitzit-cube-600", title: "קוביית ציצית", formula: "6×100=600", state: "pending", note: "״דוד עבדי״=100 נבדק כממצא קיים. הכפל נשמר במקור וברשומה שהדגל שלה שלילי. הפסוק שמות יט, ד הוא מובאה של החוקר.", number: 600,
    sources: ["6528a9a7-217f-4a6d-90c1-022e65b61717"] },
  { slug: "na-kippur-cube-306", title: "קוביית כפור", formula: "6×51=306", state: "calculation", note: "הממצא המאומת הוא השוויון ״כפור״. רשומת ההצבה בפאות נפרדת; ״אשה״ הוא מודל אחר.", number: 306,
    sources: ["3aa20146-133d-4183-9e24-540c0ce0dd28", "432ed0eb-d367-4383-9ce8-03c7020af9aa"],
    finding: { id: "643ded0f-9f54-4586-997e-348d8c6a9a15", sourceRef: "channel_updates:432ed0eb-d367-4383-9ce8-03c7020af9aa" } },
  { slug: "arbaat-haminim-cube-828", title: "קוביית ארבעת המינים", formula: "6×138=828", state: "calculation", note: "״צמח״ הוא האיבר בחישוב. אפיון פאות, כיוונים וספירות הוא פרשנות המקור.", number: 828,
    sources: ["9f67e21f-cfea-4ee7-a113-e43548772afc", "e68735d7-71a4-417e-8ea7-33db737b793f"],
    finding: { id: "f74c5283-194f-4e20-8c0b-8b84a8ff3599", sourceRef: "channel_updates:e68735d7-71a4-417e-8ea7-33db737b793f" } },
  { slug: "ledavid-hashem-cube-420", title: "קוביית לדוד ה׳", formula: "6×70=420", state: "scripture", note: "בפסוק א׳ של שישה מזמורי תהלים יש ״לדוד יהוה״ כחלק מהטקסט. ספירת הטקסט והצבתו בקובייה נשמרות בנפרד.", number: 420,
    sources: ["639d261d-5b61-47b2-9704-14fba7d7f536"],
    verses: ["תהלים 15:1", "תהלים 23:1", "תהלים 27:1", "תהלים 131:1", "תהלים 141:1", "תהלים 143:1"] },
  { slug: "zot-cube-408", title: "קוביית זאת", formula: "6×68=408", state: "calculation", note: "6×חיים ו־4×אמונה הם שוויונות נבדלים. מדף המודל מציג את מסלול החיים בלבד.", number: 408,
    sources: ["3d964695-e6de-41b4-b58d-952f6146d90d", "edced1e8-8ca3-4e0c-9852-6dc63c1ae9a0"],
    finding: { id: "61143d52-eb4a-4f77-9f82-00da8d45aea0", sourceRef: "channel_updates:edced1e8-8ca3-4e0c-9852-6dc63c1ae9a0" } },
  { slug: "mitriya-cube-264", title: "קוביית מטריה", formula: "6×44=264", state: "conflict", note: "המקור כותב ״אוהבי״. ״אוהבי יהוה״=50, ו״אהבי יהוה״=44. תיקון הכתיב הוא הצעה לבירור ולא תיקון לשון המקור.", number: 264,
    sources: ["a9eaf1e6-6e90-4a01-9662-1ed4f64c0c79"] },
  { slug: "anava-786-shape", title: "ענוה · כדור באיור", formula: "6×131=786", state: "calculation", note: "החישוב המדויק כבר קנוני. הכדור באיור נפרד מכמות החזרות; ״לא אעזבך״ הוא שוויון נוסף באותה הודעה.", number: 786,
    sources: ["29b3e549-9152-4022-aa8e-47c4460e4bce"],
    finding: { id: "de58d1ca-b62d-40c6-8b83-058d3352dc91", sourceRef: "channel_updates:29b3e549-9152-4022-aa8e-47c4460e4bce" } },
  { slug: "likratenu-face-787", title: "לקראתנו · פאה", formula: "לקראתנו=787", state: "scripture", note: "שש הופעות מדויקות כמילה עצמאית. המאוחרת שבהן במלכים ב׳ א, ו. לא חושב סכום לפאות.", number: 787,
    sources: ["3ead3207-5c23-41e6-ac28-89ae16bce6b5", "9fd28f82-5619-4161-9840-c957842d99fd"],
    verses: ["בראשית 24:65", "דברים 2:32", "דברים 3:1", "דברים 29:6", "יהושע 8:5", "מלכים ב 1:6"] },
  { slug: "octahedron-743", title: "אוקטהדרון", formula: "72+671=743", state: "calculation", note: "סכום שני המבטים מופיע בממצא הקנוני. באיור נפרד הכותרת מתנגשת עם תוצאת החישוב. נוסח 714 נשמר לבירור.", number: 743,
    sources: ["b143e47d-e4cb-4c62-98be-cb55c7dd9ad5"],
    finding: { id: "dc149874-171c-431e-bb7c-16c5deba04e5", sourceRef: "channel_updates:b143e47d-e4cb-4c62-98be-cb55c7dd9ad5" } },
  { slug: "chai-star-1080", title: "כוכב בן 60 פאות", formula: "60×18=1080", state: "pending", note: "60 פאות נמסרו כנתון מקור. בדיקת אוילר מתיישבת עם 32 קודקודים ו־90 מקצועות; התאמה זו אינה זיהוי חד־משמעי של הגוף או חיבור לקוביית 1080.", number: 1080,
    sources: ["175ef8a6-b683-41e0-aac2-c50bcd3f72a3"] },
  { slug: "zot-compound-408", title: "מתומן סביב מחומש", formula: "200+208=408", state: "calculation", note: "הכמויות והאזורים בכתבי המקור נשמרו. המשפט החותם של אחת ההודעות משתמש ב״רחמים״ גם למחומש, בעוד השנייה כותבת ״דין״.", number: 408,
    sources: ["21efe320-1035-4321-a690-212c867da536", "4a9649ed-cca8-4938-b83b-fc0e3f935da7"],
    finding: { id: "87ae334b-ebce-4a3f-af3b-72f14ea5592b", sourceRef: "channel_updates:4a9649ed-cca8-4938-b83b-fc0e3f935da7" } },
  { slug: "winds-908", title: "ארבע רוחות", formula: "4×227=908", state: "calculation", note: "ארבע ברכות בחשבון. ארבעת הכיוונים הם הצבת החוקר. אין כיוון מועדף מוכח.", number: 908,
    sources: ["c18a93f5-3094-4449-9da2-ea2242de89fd"],
    finding: { id: "73c6e64a-2b07-4b03-b4e1-682aca65e612", sourceRef: "channel_updates:c18a93f5-3094-4449-9da2-ea2242de89fd" } },
  { slug: "hearts-96", title: "שלושה לבבות", formula: "32+32+32=96", state: "pending", note: "התרשים והסכום כתובים בהודעה הציבורית. חסר ממצא מזוהה באותה הופעת מקור לייצוג השלם.", number: 96,
    sources: ["608d25a7-e5fa-4fb8-9683-2cf5d351673f"] },
  { slug: "rosh-hashanah-triangle", title: "משולש ראש השנה", formula: "3×227=681", state: "conflict", note: "״ראש השנה״=861. אין להפוך שוויון שגוי לקישור מספר מוכח. יש להשאיר את שני המספרים והראיה המקורית.", number: null,
    sources: ["07432406-3b24-4c44-8ed8-ca980dced60b"] },
];

const reviewId = (slug) => `spatial-review-${slug}`;
const sourceRef = (id) => `channel_updates:${id}`;
const reviewStatus = {
  calculation: "חישוב וממצא · המבנה בבדיקה",
  pending: "אימות פעולה פתוח",
  scripture: "ראיית מקרא",
  conflict: "סתירה פתוחה",
};

function SpatialReviewFinding({ reviewed, returnTo }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    import("../../lib/research/worldPublicFindingReader.js")
      .then(({ fetchWorldPublicFindingById }) => fetchWorldPublicFindingById(reviewed.id))
      .then((finding) => {
        const location = finding?.exactSourceHref || finding?.sourceHref;
        const href = location?.startsWith("/world?")
          ? new URL(location, window.location.origin).searchParams.get("sourceRef")
          : null;
        const admitted = finding?.sourceId === reviewed.id && href === reviewed.sourceRef
          && !finding.sourceLocatorMissing && finding.canonicalFindingHref;
        if (active) setResult({ href: admitted || null });
      }, () => { if (active) setResult({ href: null }); });
    return () => { active = false; };
  }, [reviewed]);
  if (!result) return <span className="sod29-muted" role="status">טוען את הממצא…</span>;
  return result.href ? <Link className="sod29-action" to={result.href} state={worldReturnLinkState(returnTo)}>לממצא המדויק</Link>
    : <p className="sod29-muted">הממצא המדויק אינו זמין. הופעת המקור נשארת לקריאה.</p>;
}

export function WorldSpatialReviewShelf2029() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sources, setSources] = useState(null);
  useEffect(() => {
    let active = true;
    const refs = [...new Set(REVIEW_CASES.flatMap((row) => row.sources.map(sourceRef)))];
    import("../../lib/research/worldExactSourceReader2029.js")
      .then(({ readWorldExactSources }) => readWorldExactSources(refs))
      .then((value) => { if (active) setSources(value); },
        () => { if (active) setSources(new Map()); });
    return () => { active = false; };
  }, []);

  const base = updateSpatialAddress(location, "", { close: true, hash: "#spatial-review" });
  const rows = sources ? REVIEW_CASES.map((row) => ({
    ...row,
    available: row.sources.map(sourceRef).filter((ref) => sources.get(ref)?.state === "ready"),
  })).filter((row) => row.available.length > 0) : [];
  return <section id="spatial-review" className="sod29-world-kind-section" aria-label="מבנים בבדיקת קליטה" data-world-return-pending={sources ? undefined : ""}>
    <header><div><h3>מבנים בבדיקת קליטה</h3><p>חישובים, נוסחי מקור וסתירות פתוחות מהקורפוס הציבורי.</p></div>
      {sources ? <span>{rows.length} מבנים לקריאה</span> : null}
    </header>
    {!sources ? <p role="status">טוען את המקורות המדויקים…</p> : rows.length === 0
      ? <p role="status">לא התקבלו כרגע מקורות ציבוריים לבדיקת המבנים.</p> : null}
    <div className="sod29-world-kind-card-grid">{rows.map((row) => {
      const id = reviewId(row.slug);
      const hash = "#" + id;
      const expanded = location.hash === hash;
      const returnTo = base.replace(/#.*$/, hash);
      return <article id={id} className="sod29-world-kind-card" key={id} data-world-return-anchor>
        <small>{reviewStatus[row.state]}</small>
        <h4>{row.title}</h4>
        <p><bdi>{row.formula}</bdi></p>
        <button type="button" className="sod29-action" aria-expanded={expanded} aria-controls={`${id}-links`}
          onClick={() => navigate(expanded ? base : returnTo, { replace: true, state: location.state, preventScrollReset: true })}>
          {expanded ? "סגור ראיות" : "ראיות לחיבור"}
        </button>
        <div id={`${id}-links`} hidden={!expanded}>
          {expanded ? <>
            <p>{row.note}</p>
            {row.verses?.length ? <p>מראי מקום <bdi>{row.verses.join(" · ")}</bdi></p> : null}
            <div className="sod29-actions">
              {row.number != null ? <Link className="sod29-action" to={`${NUMBER_PAGE_BASE}/${row.number}`} state={worldReturnLinkState(returnTo)}>לערך {row.number}</Link> : null}
              {row.available.map((ref, index) => <Link key={ref} className="sod29-action"
                to={worldChannelOccurrenceHref(ref, { via: "zvi" })} state={worldReturnLinkState(returnTo)}>
                {row.available.length === 1 ? "להודעת המקור" : `הודעת מקור ${index + 1}`}
              </Link>)}
              {row.finding && row.available.includes(row.finding.sourceRef)
                ? <SpatialReviewFinding reviewed={row.finding} returnTo={returnTo} /> : null}
            </div>
          </> : null}
        </div>
      </article>;
    })}</div>
  </section>;
}
