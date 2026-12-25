import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { SpatialPreviewContext } from "../experience2029/SpatialPreviewContext2029.js";
import { discoveryModels, spatialSurfaceHref, readSpatialAddress, updateSpatialAddress } from "../../lib/research/worldSpatialAddress2029.js";
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import CanonicalMediaFigure2029 from "../experience2029/CanonicalMediaFigure2029.jsx";
import { CipherCardDate2029, CipherCardImage2029, CipherCardTitle2029 } from "../experience2029/CipherCardDetails2029.jsx";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";
import ManagerNote2029 from "./ManagerNote2029.jsx";
import { WorldExactReturn2029 } from "./WorldExactReturn2029.jsx";
import { fetchPublicLibrary2029 } from "../../lib/research/publicLibraryContinuity2029.js";
import { fetchCurationCatalog2029 } from "../../lib/research/curationProjection2029.js";
import { fetchPublicWorldMediaPage } from "../../lib/research/entityHubProjection.js";
import { fetchExplorerFacetPage } from "../../lib/research/explorerFacets.js";
import { WORLD_KNOWLEDGE_KIND } from "../../lib/research/worldLandingNavigation.js";
import { savedMatrixWorkspaceHref } from "../../lib/elsSavedMatrix.js";
import { buildPublicCipherContentProjection, buildPublicLanguageContentProjection, buildPublicMediaContentProjection } from "../../lib/research/worldKnowledgeContentProjection.js";
import { fetchWorldLanguageTriageProjection } from "../../lib/research/worldLanguageTriageProjection.js";
import { fetchWorldPublicBookContent } from "../../lib/research/worldBookContentProjection.js";
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { ResearchText2029 } from "./ResearchNumbers2029.jsx";

export const WORLD_KNOWLEDGE_OPTIONS = Object.freeze([
  { key: WORLD_KNOWLEDGE_KIND.NUMBERS, label: "מספרים ומילים", description: "מספרים, מילים וביטויים" },
  { key: WORLD_KNOWLEDGE_KIND.LANGUAGES, label: "שפות וגשרים", description: "עברית, מילים לועזיות וקשרים מאושרים" },
  { key: WORLD_KNOWLEDGE_KIND.CIPHERS, label: "צפנים", description: "צפני ELS שפורסמו" },
  { key: WORLD_KNOWLEDGE_KIND.MEDIA, label: "תמונות ומדיה", description: "חומר חזותי ציבורי ומקורו" },
  { key: WORLD_KNOWLEDGE_KIND.TIME, label: "אירועים וזמן", description: "אירועים ושנים כצמתי ידע" },
  { key: WORLD_KNOWLEDGE_KIND.BOOKS, label: "ספרים ומקורות", description: "זהויות ספר ומקורות פעילים" },
  { key: WORLD_KNOWLEDGE_KIND.SPATIAL, label: "מבנים מרחביים", description: "גימטריה, מבנה וצורה — בשכבות נפרדות" },
]);

const FACETS = Object.freeze({
  [WORLD_KNOWLEDGE_KIND.NUMBERS]: [
    {
      key: "number",
      label: "נוספו לאחרונה",
      description: "המספרים הפעילים החדשים ביותר בעולם, לפי מועד הוספתם.",
    },
    { key: "word", label: "מילים" },
    { key: "phrase", label: "ביטויים" },
  ],
  [WORLD_KNOWLEDGE_KIND.LANGUAGES]: [
    { key: "language_bridge", label: "גשרי שפה" },
    { key: "foreign_word", label: "מילים לועזיות" },
  ],
  [WORLD_KNOWLEDGE_KIND.TIME]: [
    { key: "event", label: "אירועים" },
    { key: "year", label: "שנים" },
  ],
  [WORLD_KNOWLEDGE_KIND.BOOKS]: [{ key: "book", label: "ספרים" }],
});
const KIND_REQUEST_CACHE = new Map();

function publicationStateLabel(value) {
  if (value === "approved") return "מאושר";
  if (value === "candidate") return "מועמד";
  if (value === "published") return "פורסם";
  return value || "אין נתון";
}

function cardHref(card) {
  return card.facet === "number" ? `${NUMBER_PAGE_BASE}/${encodeURIComponent(card.refId)}` : card.href;
}

function selectedNumberCard(item) {
  return {
    id: item.id,
    facet: "number",
    label: item.label,
    sub: item.reason,
    refId: item.value ?? item.label,
    kicker: item.kind === "crown_anchor" ? "עוגן כתר" : "עוגן זהב",
  };
}

function languageStateLabel(row) {
  if (row.state === "verified_with_source") return "מאומת עם מקור";
  if (row.state === "verified_missing_source") return "אומת · מקור חסר";
  return "ממתין לבדיקה";
}

async function fetchKind(kind) {
  if (kind === WORLD_KNOWLEDGE_KIND.SPATIAL) {
    const { fetchZviSpatialWorldProjection } = await import("../../lib/research/zviSpatialWorldProjection.js");
    const spatial = await fetchZviSpatialWorldProjection();
    return { sections: [], ciphers: [], media: [], spatial, contentProjection: spatial.contentProjection, hasMore: false };
  }
  if (kind === WORLD_KNOWLEDGE_KIND.CIPHERS) {
    const page = await fetchPublicLibrary2029({ kind: "codes", limit: 12, sort: "date" });
    const ciphers = page.items;
    return { sections: [], ciphers, media: [], contentProjection: buildPublicCipherContentProjection(ciphers), hasMore: Boolean(page.more) };
  }
  if (kind === WORLD_KNOWLEDGE_KIND.MEDIA) {
    const page = await fetchPublicWorldMediaPage({ limit: 12 });
    const media = page.items || [];
    return { sections: [], ciphers: [], media, contentProjection: buildPublicMediaContentProjection(media), hasMore: Boolean(page.hasMore), access: page.access };
  }
  if (kind === WORLD_KNOWLEDGE_KIND.BOOKS) {
    const books = await fetchWorldPublicBookContent({ limit: 12 });
    return {
      sections: [{ key: "book", label: "ספרים ומקורות", description: "הספרים שהעולם נשען עליהם.", note: "ספר נשאר זהות בעץ; רק מקור מתועד נספר כמקור.", cards: books.cards, hasMore: false }],
      ciphers: [], media: [], contentProjection: books.contentProjection, hasMore: false,
    };
  }
  const specs = FACETS[kind] || FACETS[WORLD_KNOWLEDGE_KIND.NUMBERS];
  const [pages, curationCatalog, multiValue, language] = await Promise.all([
    Promise.all(specs.map(async (spec) => ({
      ...spec,
      page: await fetchExplorerFacetPage(spec.key, { limit: 8 }),
    }))),
    kind === WORLD_KNOWLEDGE_KIND.NUMBERS ? fetchCurationCatalog2029() : Promise.resolve(null),
    kind === WORLD_KNOWLEDGE_KIND.NUMBERS
      ? import("../../lib/research/zviMultiValueWorldProjection.js").then(({ fetchZviMultiValueWorldProjection }) => fetchZviMultiValueWorldProjection())
      : Promise.resolve(null),
    kind === WORLD_KNOWLEDGE_KIND.LANGUAGES ? fetchWorldLanguageTriageProjection() : Promise.resolve(null),
  ]);
  const sections = pages.map(({ key, label, description, page }) => ({
    key,
    label,
    description: description || null,
    cards: page?.cards || [],
    hasMore: Boolean(page?.hasMore),
  }));
  if (kind === WORLD_KNOWLEDGE_KIND.NUMBERS) {
    sections.unshift({
      key: "selected-numbers",
      label: "מספרים נבחרים",
      description: "מספרים שנבחרו מתוך האתר.", note: "עוגני כתר וזהב פעילים שנבחרו בשער האנושי. הבחירה היא אוצרות, לא ציון אמת.",
      cards: (curationCatalog?.anchors || []).slice(0, 8).map(selectedNumberCard),
      hasMore: (curationCatalog?.anchors || []).length > 8,
    });
  }
  return {
    sections,
    ciphers: [],
    media: [],
    language,
    contentProjection: language ? buildPublicLanguageContentProjection(language.rows) : null,
    multiValue,
    hasMore: pages.some(({ page }) => page?.hasMore),
  };
}

// לציבור: הטענה עצמה כפי שנרשמה, בלי הערת הסינון שלפניה והערת הבדיקה שאחריה. הנוסח המלא נשאר למי שמנהל ובמקור.
const claimOnly = (text) => String(text || "").replace(/^סינון אוטומטי[^:]*:\s*/u, "").split(/\.(?:\s|$)/u)[0].replace(/\s*✓/gu, "");

function ZviMultiValueShelf({ projection }) {
  if (projection?.access?.available === false) {
    return <section className="sod29-world-kind-section" aria-label="ממצאי צבי רב ערכיים">
      <header><div><h3>{projection.title}</h3><p>{projection.description}</p></div></header>
      <p role="status">האשכולות הציבוריים אינם זמינים כרגע. זה אינו אומר שאין כאלה.</p>
    </section>;
  }
  return <section className="sod29-world-kind-section sod29-world-multi-value-shelf" aria-label="ממצאי צבי רב ערכיים">
    <ManagerNote2029 instead={<header><div><h3>ממצאים של צבי עם כמה מספרים</h3><p>כל מספר נפתח בפני עצמו, והמקור נפתח מכל ממצא.</p></div></header>}>
    <header><div><h3>{projection.title}</h3><p>{projection.description}</p></div>
      <span>{projection.counts.findings} ממצאים · {projection.counts.exactSourceOccurrences} הופעות מקור</span></header>
    <p className="sod29-world-spatial-rule">הופעה היא מיקום מדויק בקורפוס, לא מקור עצמאי נוסף. הרשומות נשארות חזקות, אך מסומנות לבדיקה עד לפיצול או ליצירת יעד מבוסס.</p>
    </ManagerNote2029>
    <div className="sod29-world-kind-card-grid">{projection.cards.map((card) => <article key={card.id} className="sod29-world-kind-card sod29-world-multi-value-card">
      <ManagerNote2029 instead={<strong>{card.values.map((value, i) => <React.Fragment key={value}>{i > 0 && " · "}<GemValue2029 value={value} /></React.Fragment>)}</strong>}>
        <small>מיקום בדוח #{card.rank} · חוזק: {card.review.connectionStrength} · {card.review.recommendation}</small>
        <strong><ResearchText2029 text={card.title} numbers={card.values} /></strong>
      </ManagerNote2029>
      <p><ManagerNote2029 instead={<ResearchText2029 text={claimOnly(card.statement)} numbers={card.values} />}><ResearchText2029 text={card.statement} numbers={card.values} /></ManagerNote2029></p>
      <ManagerNote2029 instead={card.review.publicationState === "approved" ? null : <small>הממצא עוד נבדק</small>}>
      <div className="sod29-world-spatial-status" aria-label="מצב הממצא">
        <span>ראיות: {card.review.evidenceQuality}</span>
        <span>סטטוס רשומה: {publicationStateLabel(card.review.publicationState)}</span>
        <span>גישה: ציבורי</span>
        <span>מקורות עצמאיים: אין נתון</span>
      </div>
      <p><b>למה עדיין לא חובר:</b> {card.review.reason}</p>
      </ManagerNote2029>
      <div className="sod29-actions">
        {card.targets.map((target) => <Link key={target.value} className="sod29-action" to={target.href}>לערך {target.value}</Link>)}
        {card.values.filter((value) => !card.targets.some((target) => target.value === value)).map((value) => <span key={value} className="sod29-action" aria-disabled="true"><GemValue2029 value={value} /><ManagerNote2029> · יעד חסר</ManagerNote2029></span>)}
        <Link className="sod29-action primary" to={card.source.href}>להופעת המקור בספריית צבי</Link>
      </div>
      <ManagerNote2029><details><summary>מזהה ומיקום מדויק</summary><p><code dir="ltr">{card.id}</code></p><p><code dir="ltr">{card.source.ref}</code></p></details></ManagerNote2029>
    </article>)}</div>
  </section>;
}

const SpatialOperationEvidence = React.lazy(() => import("./WorldStructuredFinding2029.jsx")
  .then((module) => ({ default: module.WorldSpatialOperationEvidence2029 })));

const WorldSpatialJourney = React.lazy(() => import("./WorldSpatialJourney2029.jsx"));
const WorldSpatialReviewShelf = React.lazy(() => import("./WorldSpatialJourney2029.jsx")
  .then(({ WorldSpatialReviewShelf2029 }) => ({ default: WorldSpatialReviewShelf2029 })));

function SpatialShelf({ projection }) {
  const spatialPreview = React.useContext(SpatialPreviewContext);
  const location = useLocation();
  const navigate = useNavigate();
  const reviewOpen = location.hash === "#spatial-review" || location.hash.startsWith("#spatial-review-");
  const toggleReview = () => navigate(updateSpatialAddress(location, "", {
    close: true, hash: reviewOpen ? "#world-spatial-research" : "#spatial-review",
  }), { replace: true, state: location.state, preventScrollReset: true });
  return <section className="sod29-world-kind-section sod29-world-spatial-shelf" aria-label="הגימטריה המרחבית של צבי">
    <ManagerNote2029 instead={<header><div><h3>{projection.title}</h3><p>מבנים מרחביים מתוך חומרי צבי. מכל מבנה נפתחים החישוב והמקור.</p></div></header>}>
    <header><div><h3>{projection.title}</h3><p>{projection.description}</p></div><span>{projection.counts.models} מבנים מאוצרים · {projection.counts.sourceOccurrences} הופעות מקור · לא מקורות עצמאיים</span></header>
    {projection.coverage?.completeCorpus === false ? <p className="sod29-world-spatial-rule"><b>{projection.coverage.label}.</b> מקרים שטרם עברו הפרדת חישוב, צורה, המחשה ופרשנות אינם מוצגים כאן כאילו אושרו.</p> : null}
    <p className="sod29-world-spatial-rule">כל קישור פותח את ההופעה המדויקת בתוך ספריית צבי הציבורית בעולם — לא דף פרטי. כמה הופעות של אותו חומר אינן נספרות כמקורות עצמאיים. חוזק החיבור, איכות הראיות ומצב הפרסום מוצגים בנפרד.</p>
    </ManagerNote2029>
    <WorldExactReturn2029 href={location.state?.returnTo} />
    <div className="sod29-world-spatial-grid">{projection.cards.map((card) => {
      const journey = readSpatialAddress(location, card.slug, card.operations.length);
      return <article key={card.id} id={`spatial-${card.slug}`} className="sod29-world-spatial-card">
      {card.image ? <img src={card.image} width="640" height="360" loading="lazy"
        alt={card.imageProvenance === "public_source_occurrence" ? `תמונת הופעת המקור: ${card.title}` : `תרשים: ${card.title}`} /> : <div className="sod29-world-spatial-placeholder" aria-hidden="true"><span>{card.value}</span><small>{card.form}</small></div>}
      <div className="sod29-world-spatial-body">
        <header><small>{card.form} · {card.pathCount} {card.pathCount === 1 ? "מסלול חישוב" : "מסלולי חישוב"}</small><h4>{card.title}</h4>{card.subtitle ? <p>{card.subtitle}</p> : null}</header>
        <ManagerNote2029><div className="sod29-world-spatial-status" aria-label="מצב המודל">
          <span>חוזק: {card.review.connectionStrength || projection.rules.missingStrengthLabel}</span>
          <span>ראיות: {card.review.evidenceQuality}</span>
          <span>פרסום: {card.review.publicationState}</span>
          <span>עצמאות מקורות: אין נתון</span>
        </div></ManagerNote2029>
        <ol className="sod29-world-spatial-layers">
          <li><strong>מקור</strong><span>{card.text?.ref || "ממצא צבי"}</span></li>
          <li><strong>גימטריה</strong><span>{card.gematria.map(([label, value], at) => <React.Fragment key={at}>{at ? " · " : null}<GemExpression2029 phrase={label} value={value}>{label}</GemExpression2029> = <GemValue2029 value={value} phrase={label} /></React.Fragment>)}</span></li>
          <li><strong>מבנה</strong><span>{card.operations.map((operation) => operation.expression).join(" · ")}</span></li>
          <li><strong>צורה</strong><span>{card.form}{card.dimension ? ` · ${card.dimension}` : ""}</span></li>
        </ol>
        <div className="sod29-actions">
          {spatialPreview && discoveryModels.includes(card.slug) && <Link className="sod29-action"
              to={spatialSurfaceHref(location, card.slug)} state={location.state}>למרחב הגילוי</Link>}
          <button type="button" className="sod29-action primary" data-spatial-open={card.slug}
            aria-expanded={Boolean(journey)} onClick={() => navigate(updateSpatialAddress(location, card.slug, { close: Boolean(journey) }),
              { replace: true, state: location.state, preventScrollReset: true })}>
            {journey ? "סגור מסע מחקר" : "פתח מסע מחקר"}
          </button>
        </div>
        {journey ? <React.Suspense fallback={<p role="status" data-world-return-pending>טוען את מסע המחקר…</p>}>
          <WorldSpatialJourney card={card} state={journey} />
        </React.Suspense> : <React.Suspense fallback={<span hidden data-world-return-pending />}>
          <SpatialOperationEvidence slug={card.slug} />
        </React.Suspense>}
        {card.interpretation ? <details><summary>הפרשנות של המקור</summary><p>{card.interpretation}</p></details> : null}
        <details><summary>הופעות מקור מדויקות · {card.source.occurrenceCount}</summary><ul>{card.source.locators.map((item) => <li key={item.ref}><Link to={item.href} state={worldReturnLinkState(`${location.pathname}${location.search}#spatial-${card.slug}`)}>{item.exact ? "פתח את ההופעה בספריית צבי" : "פתח את ספריית צבי"}</Link> · <code dir="ltr">{item.ref}</code></li>)}</ul></details>
        <div className="sod29-actions"><Link className="sod29-action primary" to={`${NUMBER_PAGE_BASE}/${card.value}`} state={worldReturnLinkState(`${location.pathname}${location.search}#spatial-${card.slug}`)}>לערך {card.value}</Link><Link className="sod29-action" to={card.source.href}>לספריית צבי בעולם</Link></div>
      </div>
    </article>;
    })}</div>
    {projection.access?.sourceMedia === "unavailable" ? <p role="status" className="sod29-muted">תמונות המקור אינן זמינות כרגע; המבנים וקישורי ההופעות נשארים פתוחים.</p> : null}
    <div className="sod29-actions" id="world-spatial-research">
      <ManagerNote2029><button type="button" className="sod29-action" aria-expanded={reviewOpen} onClick={toggleReview}>
        {reviewOpen ? "סגור את בדיקת המבנים" : "מבנים בבדיקת קליטה"}
      </button></ManagerNote2029>
    </div>
    {reviewOpen ? <React.Suspense fallback={<p role="status" data-world-return-pending>טוען את מדף הראיות…</p>}>
      <WorldSpatialReviewShelf />
    </React.Suspense> : null}
    <p className="sod29-muted">אפשר לקרוא את מסלולי המחקר גם בלי תלת־ממד.</p>
  </section>;
}

function loadKind(kind) {
  const prior = KIND_REQUEST_CACHE.get(kind);
  if (prior && Date.now() - prior.at < 60000) return prior.request;
  const entry = { at: Date.now(), request: null };
  entry.request = fetchKind(kind).catch((error) => {
    if (KIND_REQUEST_CACHE.get(kind) === entry) KIND_REQUEST_CACHE.delete(kind);
    throw error;
  });
  KIND_REQUEST_CACHE.set(kind, entry);
  return entry.request;
}

function EntitySection({ section }) {
  return <section className="sod29-world-kind-section" aria-label={section.label}>
    <header><div><h3>{section.label}</h3>{section.description ? <p>{section.description}</p> : null}{section.note ? <ManagerNote2029><p>{section.note}</p></ManagerNote2029> : null}</div><ManagerNote2029><span>{section.cards.length} מוצגים{section.hasMore ? " · יש עוד" : ""}</span></ManagerNote2029></header>
    {section.cards.length ? <div className="sod29-world-kind-card-grid">{section.cards.map((card) => <Link
      key={`${section.key}:${card.id}`} className="sod29-world-kind-card" to={cardHref(card)}
      id={card.facet === "number" ? `world-index-number-${section.key}-${card.refId}` : undefined}
      data-world-reader-term={card.facet === "number" ? card.refId : undefined}>
      <small>{card.kicker || section.label}</small><strong>{card.label}</strong>{card.sub ? <p>{card.sub}</p> : null}<span>לפתוח בעולם ←</span>
      {card.createdAt ? <ContentCardDate2029 label="נוסף לעץ" value={card.createdAt} /> : <ManagerNote2029><ContentCardDate2029 label="תאריך התיעוד" /></ManagerNote2029>}
    </Link>)}</div> : <p className="sod29-muted">אין כרגע פריטים ציבוריים בסוג הזה.</p>}
  </section>;
}

function CipherShelf({ rows, hasMore }) {
  return <section className="sod29-world-kind-section" aria-label="צפנים שפורסמו">
    <header><div><h3>צפנים שפורסמו</h3><p>העולם מציג את הצופן כפריט ידע. החיפוש והבדיקה עצמם נשארים בכלי הצופן.</p></div><span>{rows.length} מוצגים{hasMore ? " · יש עוד" : ""}</span></header>
    <div className="sod29-world-kind-card-grid">{rows.map((row) => <Link key={row.id}
      className="sod29-world-kind-card" to={import.meta.env.VITE_ELS_UNIFIED_WORKSPACE === "true"
        ? savedMatrixWorkspaceHref(row, "classic") : row.href}>
      <CipherCardImage2029 className="sod29-world-cipher-art" width={320}
        row={{ id: row.id, visibility: "public", status: "published", saved_shape: row.matrixImage, deferredImageAt: row.deferredImageAt, saved_mini: row.miniImage, saved_library: row.libraryImage, image_url: row.image }} />
      <small>צופן שפורסם</small><CipherCardTitle2029 as="strong">{row.title}</CipherCardTitle2029>
      <CipherCardDate2029 label="נוסף" value={row.createdAt} />
      <p>{row.skip ? `דילוג ${row.skip}` : "דילוג לא צוין"}{row.scope ? ` · ${row.scope === "tanakh" ? "תנ״ך" : "תורה"}` : ""}</p>
      <span>{row.quality ? `איכות שמורה ${row.quality.stars}/5 · ` : ""}לפתוח צופן ←</span>
    </Link>)}</div>
    <div className="sod29-actions"><Link className="sod29-action" to="/codes">לספריית הצפנים</Link><Link className="sod29-action primary" to="/code">לכלי הצופן</Link></div>
  </section>;
}

const foldLanguage = (value) => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function LanguageShelf({ projection, query }) {
  if (!projection) return null;
  const match = foldLanguage(query);
  const rows = match ? projection.rows.filter((row) => [row.hebrew, row.foreignWord].some((word) => foldLanguage(word).includes(match))) : projection.rows;
  return <section className="sod29-world-kind-section" aria-label="גשרי שפה">
    <header><div><h3>{match ? `גשרי שפה · ${query}` : "גשרי שפה"}</h3><p>מילה בעברית, המילה בשפה האחרת והחישוב של שתיהן.</p></div></header>
    {match ? <div className="sod29-actions"><Link className="sod29-action" to="/world?view=explore&kind=languages">כל גשרי השפה</Link>
      {!rows.length ? <p role="status">לא נמצאו קישורים לביטוי בגשרי השפה הציבוריים שנטענו.</p> : null}</div>
      : <ManagerNote2029><p className="sod29-muted">{projection.counts.verifiedWithSource} עם מקור תרגום · {projection.counts.verifiedMissingSource} אומתו אך חסר מקור · {projection.counts.needsHumanReview} ממתינים לבדיקה.</p></ManagerNote2029>}
    <div className="sod29-world-kind-card-grid">{rows.map((row) => <article key={row.id} className="sod29-world-kind-card">
      <small><ManagerNote2029 instead={row.state === "verified_with_source" ? "מאומת עם מקור" : "עוד נבדק"}>{languageStateLabel(row)}</ManagerNote2029> · {row.language}</small><strong>{row.hebrew} · {row.foreignWord}</strong>
      <p>{row.relationshipType}{row.translationSource ? " · מקור תרגום מתועד" : <ManagerNote2029> · מקור תרגום חסר</ManagerNote2029>}</p>
      {row.gematriaHebrew != null ? <span>ערך שמור: <GemValue2029 value={row.gematriaHebrew} phrase={row.hebrew} method={row.method || null}>{row.gematriaHebrew}</GemValue2029>{row.method ? ` · ${row.method}` : ""}</span> : <ManagerNote2029><span>ערך: אין נתון</span></ManagerNote2029>}
    </article>)}</div>
  </section>;
}

function MediaShelf({ items, hasMore, access }) {
  if (access?.available === false) return <p role="status">המדיה הציבורית אינה זמינה כרגע.</p>;
  return <section className="sod29-world-kind-section" aria-label="תמונות ומדיה ציבורית">
    <header><div><h3>תמונות ומדיה ציבורית</h3><p>מכל תמונה נפתח המקור שלה.</p><ManagerNote2029><p>הופעה כאן אינה הופכת OCR או כיתוב לממצא מאומת. {items.length} מוצגים{hasMore ? " · יש עוד" : ""}</p></ManagerNote2029></div></header>
    {items.length ? <div className="sod29-world-media-shelf">{items.map((item) => <article key={item.mediaId}>
      <CanonicalMediaFigure2029 item={item} thumbnail alt={item.presentation?.label || "פתח תמונת מקור"} contextNote="פריט ציבורי במאגר המדיה" />
      <div><strong>{item.presentation?.label || "פריט מדיה"}</strong><ManagerNote2029><small>{item.sourceRef}</small></ManagerNote2029></div>
      <ContentCardDate2029 label={item.occurredAt ? "מועד האירוע" : "נוסף לגלריה"} value={item.occurredAt || item.createdAt} />
    </article>)}</div> : <p className="sod29-muted">לא נמצאו כרגע פריטי מדיה ציבוריים.</p>}
    <div className="sod29-actions"><Link className="sod29-action" to="/world?view=gallery">למאגר המדיה הציבורי</Link></div>
  </section>;
}

function TimeShelf({ sections }) {
  const count = (sections || []).reduce((sum, section) => sum + (section?.cards?.length || 0), 0);
  return <section className="sod29-world-kind-section" aria-label="אירועים וזמן בעץ המציאות">
    <header><div><h3>אירועים וזמן בעץ</h3><p>האירועים והשנים שהעץ מחבר אליהם מספרים ותיעודים.</p><ManagerNote2029><p>האירועים והשנים כאן הם זהויות קיימות בעץ המציאות — לא מקורות חדשים ולא ממצאים חדשים. {count} מוצגים.</p></ManagerNote2029></div></header>
    <ManagerNote2029><p className="sod29-muted">כאשר לאירוע יש מקור ציבורי מתועד, הוא מוצג דרך הספרייה או דף הכותב במבנה: מקור → הופעה → תאריך. ללא מקור כזה, הוא נשאר צומת זמן בלבד ולא מקבל מספר מקורות מומצא.</p></ManagerNote2029>
    {(sections || []).map((section) => <EntitySection key={section.key} section={section} />)}
    <div className="sod29-actions"><Link className="sod29-action" to="/timeline">לציר הזמן המלא</Link><Link className="sod29-action" to="/world?view=sources#world-source-selection">למקורות ולעדכונים</Link></div>
  </section>;
}

export default function WorldKnowledgeTypes2029({ kind = WORLD_KNOWLEDGE_KIND.NUMBERS, onKindChange }) {
  const location = useLocation();
  const languageQuery = kind === WORLD_KNOWLEDGE_KIND.LANGUAGES ? new URLSearchParams(location.search).get("languageQuery")?.trim().slice(0, 120) : null;
  const [state, setState] = useState({ kind: null, loading: true, data: null, error: null });
  useEffect(() => {
    let alive = true;
    setState({ kind, loading: true, data: null, error: null });
    loadKind(kind)
      .then((data) => { if (alive) setState({ kind, loading: false, data, error: null }); })
      .catch((error) => { if (alive) setState({ kind, loading: false, data: null, error }); });
    return () => { alive = false; };
  }, [kind]);

  const option = WORLD_KNOWLEDGE_OPTIONS.find((item) => item.key === kind) || WORLD_KNOWLEDGE_OPTIONS[0];
  const data = state.kind === kind ? state.data : null;
  const sections = languageQuery ? [] : data?.sections || [];
  const openingSections = kind === WORLD_KNOWLEDGE_KIND.NUMBERS
    ? sections.filter((section) => section.key === "selected-numbers")
    : [];
  const remainingSections = kind === WORLD_KNOWLEDGE_KIND.NUMBERS
    ? sections.filter((section) => section.key !== "selected-numbers")
    : sections;
  return <section className="sod29-section sod29-world-knowledge-types" aria-label="עיון בעולם לפי סוג ידע">
    <div className="sod29-section-head"><h2>{option.label}</h2></div>
    {onKindChange ? <nav className="sod29-world-kind-tabs" aria-label="סוגי הידע בעולם">{WORLD_KNOWLEDGE_OPTIONS.map((item) => <button
      type="button" key={item.key} className={item.key === kind ? "is-active" : ""} aria-pressed={item.key === kind}
      onClick={() => onKindChange?.(item.key)}><strong>{item.label}</strong><small>{item.description}</small></button>)}</nav> : null}
    {state.loading || state.kind !== kind ? <p role="status">פותח את {option.label}…</p> : null}
    {state.error ? <p role="status">הפריטים אינם זמינים כרגע. שום חומר חלופי לא הומצא.</p> : null}
    {openingSections.map((section) => <EntitySection key={section.key} section={section} />)}
    {kind === WORLD_KNOWLEDGE_KIND.NUMBERS && data?.multiValue ? <ZviMultiValueShelf projection={data.multiValue} /> : null}
    {kind === WORLD_KNOWLEDGE_KIND.TIME ? <TimeShelf sections={remainingSections} /> : remainingSections.map((section) => <EntitySection key={section.key} section={section} />)}
    {kind === WORLD_KNOWLEDGE_KIND.CIPHERS && data ? <CipherShelf rows={data.ciphers} hasMore={data.hasMore} /> : null}
    {kind === WORLD_KNOWLEDGE_KIND.LANGUAGES && data ? <LanguageShelf projection={data.language} query={languageQuery} /> : null}
    {kind === WORLD_KNOWLEDGE_KIND.MEDIA && data ? <MediaShelf items={data.media} hasMore={data.hasMore} access={data.access} /> : null}
    {kind === WORLD_KNOWLEDGE_KIND.SPATIAL && data?.spatial ? <SpatialShelf projection={data.spatial} /> : null}
    {kind === WORLD_KNOWLEDGE_KIND.BOOKS && data ? <div className="sod29-actions"><Link className="sod29-action" to="/books">למרחב הספרים והמקורות</Link></div> : null}
    <details><summary>פרטי התצוגה</summary>
      <p>{option.description}</p>
      {data?.contentProjection?.metrics?.corpusSources != null ? <p className="sod29-muted">נטענו {data.contentProjection.metrics.corpusSources} זהויות מקור. כל מקור נספר פעם אחת.</p> : null}
    </details>
  </section>;
}
