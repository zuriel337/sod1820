import { publicPostHref } from "../lib/publicPostUrls.js";
import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { recordTimeLabel } from "../lib/relativeTime2029.js";
import { use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import { GemEquation2029, GemExpression2029, GemValue2029 } from "../components/experience2029/GemOperand2029.jsx";
import HomeFrame2029 from "../components/experience2029/HomeFrame2029.jsx";
import CurationMark2029 from "../components/experience2029/CurationMark2029.jsx";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import { useHomeSurfaceMap2029 } from "../components/experience2029/useHomeSurfaceMap2029.js";
import { applySeo, PUBLIC_HOME_SEO, SITE_NAME } from "../lib/seo.js";
import { NUMBER_PAGE_BASE } from "../lib/research/numberPageAddress.js";
import WaitingLine from "../components/WaitingLine.jsx";
const WorldFlightStory2029 = lazy(() => import("../components/research/WorldFlightStory2029.jsx"));
import "./home-world-story2029.css";
// Below the opening screen (ZURIEL 17.11.2026, Speed Law): the reality stream, its arrivals list, the mini calculator's methods and the free
// search's entry resolver load on their own, after the Home's top (construction note, pinned lead, short "עכשיו") has what it needs.
const SourceArrivalList2029 = lazy(() => import("../components/research/SourceArrivalList2029.jsx"));
const HomeRealityRiver2029 = lazy(() => import("../components/research/RealityRiver2029.jsx"));
const RealityRiver2029 = lazy(() => import("../components/research/RealityRiver2029.jsx").then(module => ({ default: module.RealityRiver2029 })));
const RealityStreamFollow2029 = lazy(() => import("../components/research/RealityStreamFollow2029.jsx"));
import HomeComposition2029 from "../components/experience2029/HomeComposition2029.jsx";
// This precomputed display shares the existing Home route chunk. Its effects only mount on approach.
import ElsRotatingMatrixCard2029 from "../components/experience2029/ElsRotatingMatrixCard2029.jsx";
import { useFeatureState } from "../components/MaintenanceLock.jsx";
import { useHomePictureReturn2029 } from "../lib/homePictureReturn2029.js";
import { CORE_PUBLIC_LAUNCH_2029 } from "../lib/publicLaunch2029.js";
import { homeLivingRequested } from "../lib/homeLivingGate2029.js";
function TemporalTreasures({ item }) {
  const treasures = item?.treasures || [];
  if (!treasures.length) return null;

  return <section className="sod29-home-now-treasures" aria-label="אוצרות שמאירים את העת">
    <div className="sod29-home-now-treasures-head">
      <div>
        <small>✦ אוצרות שמאירים את העת</small>
        <strong>שורשים שנשמרו לאורך הדרך</strong>
      </div>
      <span>{treasures.length}</span>
    </div>

    <div className="sod29-home-now-treasure-list">
      {treasures.map((treasure) => <div className="sod29-home-now-treasure" key={treasure.id}>
        <div>
          <strong><GemExpression2029 phrase={treasure.expression} value={treasure.value} method={treasure.methodKey ?? null} />{treasure.methodLabel ? <> = <GemValue2029 value={treasure.value} phrase={treasure.expression} method={treasure.methodKey ?? null} /></> : null}</strong>
          <small>
            {treasure.methodLabel
              ? treasure.methodLabel + " · " + (treasure.curation?.label || treasure.value)
              : "מחובר לעוגן " + (treasure.curation?.label || treasure.value)}
          </small>
        </div>
        {treasure.curation ? <CurationMark2029
          item={treasure.curation}
          related={[]}
          witnessCount={0}
          catalog={item.treasureCatalog}
          compact
        /> : null}
      </div>)}
    </div>

    <p>האוצרות נבחרים מתוך שכבת ה־Curation הקיימת לפי ההקשר — לא מתוך גלריה קבועה.</p>
  </section>;
}

function TemporalNowCard({ item, onOpen }) {
  if (!item) return null;
  return <article className="sod29-home-now-card">
    <div className="sod29-home-now-head">
      <div>
        <div className="sod29-kicker">{item.publicLabel}</div>
        <h3>{item.yearLabel} · {item.value}</h3>
      </div>
      <span className="sod29-home-now-live">חי עכשיו</span>
    </div>

    <p className="sod29-home-now-lead">אותו מספר חוזר השנה בכמה מקומות שונים — והחיבורים מתחילים להצטבר לתמונה אחת.</p>

    <div className="sod29-home-now-findings">
      {item.findings.slice(0, 3).map((finding) => <div className="sod29-home-now-finding" key={finding.id}>
        <strong><GemEquation2029 phrase={finding.expression} value={finding.value} method={finding.methodKey ?? finding.method ?? null} /></strong>
        <small>{finding.attribution}{finding.sourceType === "post_update" ? " · מתוך פוסט חי" : " · תרומה"}</small>
      </div>)}
    </div>

    <TemporalTreasures item={item} />

    <div className="sod29-home-now-foot">
      <div>
        <strong>{item.sourceCount} מקורות · אותו מספר · אותה עת</strong>
        <small>{item.whyNow}</small>
      </div>
      <button className="sod29-action primary" type="button" onClick={onOpen}>פתח את החיבור בעולם ←</button>
    </div>
  </article>;
}

function ConnectedGoldenStory({ onOpenPost, razielLocked }) {
  return <article className="sod29-connected-golden-story" aria-label="המשך מהעת אל המקור">
    <div>
      <div className="sod29-kicker">מקור חי</div>
      <h3>רמזי הגאולה, הבינה המלאכותית וסוד השיר — תשפ״ז</h3>
      <p>החיבור של 787 לא נשאר ככרטיס בבית: הוא ממשיך אל המקור, אל העולם ואל המספר{razielLocked ? " — עם חזרה מדויקת לאותה נקודה. רזיאל ייפתח בהמשך." : " ואל רזיאל — עם חזרה מדויקת לאותה נקודה."}</p>
    </div>
    <div className="sod29-actions">
      <button className="sod29-action primary" type="button" onClick={onOpenPost}>פתח את הפוסט ←</button>
    </div>
  </article>;
}

function formatPulseNumber(value) {
  return Number.isFinite(Number(value)) ? Number(value).toLocaleString("he-IL") : null;
}

function formatPulseDate(value) {
  return recordTimeLabel(value, "relative") || null;
}

function formatWorldArrival(value) {
  return recordTimeLabel(value, "relative", "זמן לא צוין");
}

function HomeSystemPulse({ pulse, loading }) {
  if (loading) {
    return <section
      className="sod29-home-system-pulse is-loading"
      data-experience-capability="home-system-pulse"
      aria-label="דופק המערכת"
    >
      <div className="sod29-home-system-pulse-head">
        <div>
          <div className="sod29-kicker">דופק המערכת</div>
          <WaitingLine as="strong">בודק מה באמת זז עכשיו…</WaitingLine>
        </div>
      </div>
    </section>;
  }

  if (!pulse) return null;

  const metrics = [];
  const corpusTotal = formatPulseNumber(pulse.corpusTotal);
  if (corpusTotal) metrics.push({ key: "corpus", value: corpusTotal, label: "ביטויים במאגר" });

  if (Number(pulse.corpusAdded7d) > 0) {
    metrics.push({ key: "corpus-week", value: "+" + formatPulseNumber(pulse.corpusAdded7d), label: "נוספו השבוע" });
  } else {
    const latestDate = formatPulseDate(pulse.corpusLatestAt);
    if (latestDate) metrics.push({ key: "corpus-last", value: latestDate, label: "עדכון אחרון למאגר" });
  }

  if (Number(pulse.contributions7d) > 0) {
    metrics.push({ key: "contributions", value: formatPulseNumber(pulse.contributions7d), label: "תרומות השבוע" });
  }

  if (Number(pulse.writers7d) > 0) {
    metrics.push({ key: "writers", value: formatPulseNumber(pulse.writers7d), label: "כותבים פעילים" });
  }

  if (Number(pulse.journeysToday) > 0) {
    metrics.push({ key: "journeys", value: formatPulseNumber(pulse.journeysToday), label: "יצאו למסע היום" });
  }

  if (!metrics.length) return null;
  const latestWord = pulse.latestWords?.[0] || null;

  return <section
    className="sod29-home-system-pulse"
    data-experience-capability="home-system-pulse"
    aria-label="דופק המערכת"
  >
    <div className="sod29-home-system-pulse-head">
      <div>
        <div className="sod29-kicker">דופק המערכת</div>
        <strong>מה זז עכשיו</strong>
      </div>
      {latestWord ? <small>
        האחרון שנוסף · <b><GemEquation2029 phrase={latestWord.phrase} value={latestWord.value} method={latestWord.methodKey ?? latestWord.method ?? null} /></b>
      </small> : null}
    </div>
    <div className="sod29-home-system-pulse-grid">
      {metrics.map((metric) => <div className="sod29-home-system-pulse-metric" key={metric.key}>
        <strong>{metric.value}</strong>
        <span>{metric.label}</span>
      </div>)}
    </div>
  </section>;
}

function HomeMiniGematria({ onOpenCalculator }) {
  const [expression, setExpression] = useState("");
  const [buildPreview, setBuildPreview] = useState(null);
  // The methods load after the Home's own top is readable, or at once when someone starts typing here.
  const loadPreview = () => import("../lib/research/calculator2029FastPreview.js").then(module => setBuildPreview(() => module.buildCalculator2029FastPreview)).catch(() => {});
  useEffect(() => { if (expression && !buildPreview) void loadPreview(); }, [expression, buildPreview]);
  const preview = useMemo(() => buildPreview ? buildPreview(expression) : null, [buildPreview, expression]);
  const methods = preview?.methods || [];
  const hasExpression = expression.trim().length > 0;

  return <section
    className="sod29-home-mini-gematria"
    data-experience-capability="home-gematria-fast-core"
    aria-label="מחשבון גימטריה מהיר"
  >
    <div className="sod29-home-mini-gematria-copy">
      <div className="sod29-kicker">גימטריה · חישוב מיידי</div>
      <h2>כתוב משהו. תשע שיטות נדלקות מיד.</h2>
      <p>התוצאות מופיעות מיד מיד תוך כדי הקלדה. האימות הסופי נעשה בדף המספר.</p>
      <div className="sod29-home-mini-gematria-input">
        <input
          value={expression}
          onChange={(event) => setExpression(event.target.value)}
          placeholder="למשל: משיח"
          aria-label="ביטוי לחישוב גימטריה מהיר"
          dir="rtl"
          autoComplete="off"
          spellCheck="false"
        />
        <button
          type="button"
          className="sod29-action primary"
          onClick={() => onOpenCalculator(expression)}
        >
          פתח במחשבון ←
        </button>
      </div>
      <small>{hasExpression ? "מיידי · טרם אומת" : "הקלד כדי לראות ערכים מיידיים"}</small>
    </div>
    <div className="sod29-home-mini-gematria-grid" aria-label="תשע שיטות Core">
      {methods.map((method) => <div
        className="sod29-home-mini-gematria-method"
        key={method.methodKey}
        data-preview-state="preview"
      >
        <span>{method.displayLabel}</span>
        <strong>{method.computedValue ?? "—"}</strong>
      </div>)}
    </div>
  </section>;
}

function HomeWorldPreview({ preview, loading, onOpenItem, onOpenResearcher, onOpenWorld }) {
  if (loading) {
    return <section className="sod29-home-world-preview is-loading" aria-label="העולם חי">
      <div className="sod29-kicker">העולם חי</div>
      <h2>מחבר את המחקר הציבורי…</h2>
    </section>;
  }
  if (!preview) return null;

  const items = Array.isArray(preview.items) ? preview.items : [];
  const people = Array.isArray(preview.people) ? preview.people : [];

  return <section
    className="sod29-home-world-preview"
    data-experience-capability="home-world-discovery"
    aria-label="העולם חי"
  >
    <div className="sod29-home-world-preview-head">
      <div>
        <div className="sod29-kicker">העולם חי</div>
        <h2>רמזים מן המקור. חיבורים מתגלים.</h2>
        <p>הודעות מקור, כתבים והתכנסויות ציבוריות — חלון קטן אל מה שמגיע לעולם.</p>
      </div>
      <button type="button" className="sod29-action" onClick={onOpenWorld}>פתח את העולם ←</button>
    </div>

    <div className="sod29-home-world-preview-grid">
      <div className="sod29-home-world-research-lane">
        <div className="sod29-home-world-lane-head">
          <strong>מה חדש בעולם</strong>
          <small>דברי מקור והתכנסויות ציבוריות</small>
        </div>
        <div className="sod29-home-world-research-list">
          {preview.groupArrivals?.state !== "connected" && preview.groupArrivals?.message
            ? <p role="status" className="sod29-home-world-source-status">{preview.groupArrivals.message}</p> : null}
          {!items.length ? <p className="sod29-home-world-source-status">אין כרגע רמזים חדשים להצגה.</p> : null}
          {items.slice(0, 5).map((item) => <button
            type="button"
            className="sod29-home-world-research-item"
            key={item.id}
            onClick={() => onOpenItem(item)}
          >
            <span>{item.kind === "convergence" && item.value != null ? item.value : "✦"}</span>
            <div>
              <small>{item.kind === "source" ? (item.stateLabel || item.sourceLabel || "מהמקור") : "התכנסות במחקר"}</small>
              <strong>{item.label}</strong>
              <small>{item.creator} · {formatWorldArrival(item.arrivalAt || item.at)}{item.sourceLabel && item.stateLabel ? " · " + item.sourceLabel : ""}</small>
            </div>
          </button>)}
        </div>
      </div>

      <div className="sod29-home-world-people-lane" data-experience-capability="home-researchers">
        <div className="sod29-home-world-lane-head">
          <strong>חוקרים וכותבים</strong>
          <small>זהויות ציבוריות שכבר אושרו במערכת</small>
        </div>
        <div className="sod29-home-world-people-list">
          {people.slice(0, 4).map((person) => <button
            type="button"
            className="sod29-home-world-person"
            key={person.id}
            onClick={() => onOpenResearcher(person.slug)}
          >
            <span className="sod29-home-world-person-mark" aria-hidden="true">
              {(person.displayName || "?").trim().slice(0, 1)}
            </span>
            <div>
              <strong>{person.displayName}</strong>
              <small>{person.role || "חוקר בסוד 1820"}</small>
              {person.meetingCount > 0 ? <em>{person.meetingCount} התכנסויות ציבוריות</em> : null}
            </div>
          </button>)}
        </div>
      </div>
    </div>
  </section>;
}

const CONTEXT_TYPE_LABEL = Object.freeze({ post: "פוסט", number: "מספר", topic: "נושא", world: "עולם", phrase: "ביטוי", researcher: "כותב", book: "ספר" });
// Release the adopted Home independently of preview-only tools and disabled telemetry.
const HOME_COMPOSED = import.meta.env.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101" || CORE_PUBLIC_LAUNCH_2029 || import.meta.env.DEV || import.meta.env.VITE_INTEGRATED_PREVIEW === "true" || import.meta.env.VITE_HOME_2029_ENABLED === "true";

function HomeBody({ primaryReader = null } = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const living = HOME_COMPOSED && homeLivingRequested({ search: location.search, build: import.meta.env.VITE_HOME_LIVING_2029 === "true", dev: Boolean(import.meta.env.DEV) });
  const targetImageId = /^#reality-image-([a-f0-9-]{36})$/i.exec(location.hash)?.[1] || null;
  useHomePictureReturn2029(targetImageId);
  const research = useResearch();
  const shell = use2029Shell();
  // "כאן" and the left panel on the Home (ZURIEL 4.12.2026): the map is built from the sections the Home renders; administrator only, the public sees "כאן" locked.
  const { isAdmin: homeAdmin } = useAuth();
  useHomeSurfaceMap2029({ research, enabled: homeAdmin === true, href: location.pathname + location.search });
  const journeyFeature = useFeatureState("lock_life_journey", { requireFlag: true });
  const razielFeature = useFeatureState("lock_raziel_site", { requireFlag: true });
  const worldFeature = useFeatureState("lock_world");
  const journeyLocked = journeyFeature.loading || journeyFeature.blocked;
  const razielLocked = razielFeature.loading || razielFeature.blocked;
  const worldOpen = !worldFeature.loading && worldFeature.allowed;
  const [query, setQuery] = useState("");
  const [homeState, setHomeState] = useState({ loading: true, projection: null });
  const [worldRequested, setWorldRequested] = useState(false);
  const [summaryRequested, setSummaryRequested] = useState(false);
  const [homeWorldState, setHomeWorldState] = useState({ loading: true, projection: null });
  const context = research.context || null;

  useEffect(() => {
    if (HOME_COMPOSED && !summaryRequested) return undefined;
    let live = true;
    const controller = new AbortController();
    // These readers are already admitted by their own section. Their calendar
    // and World dependencies must not gate the primary Home component either.
    import("../lib/research/home2029Projection.js")
      .then(({ fetchHome2029Projection }) => live && !controller.signal.aborted
        ? fetchHome2029Projection({ signal: controller.signal, includePulse: true, includeWorld: !CORE_PUBLIC_LAUNCH_2029 && !HOME_COMPOSED, includeTemporal: !CORE_PUBLIC_LAUNCH_2029 }) : null)
      .then((projection) => { if (live) setHomeState({ loading: false, projection }); })
      .catch(() => { if (live) setHomeState({ loading: false, projection: null }); });
    return () => { live = false; controller.abort(); };
  }, [summaryRequested]);

  useEffect(() => {
    if (!HOME_COMPOSED || CORE_PUBLIC_LAUNCH_2029 || !worldOpen || !worldRequested) return undefined;
    let live = true;
    import("../lib/research/home2029Projection.js")
      .then(({ fetchHomeWorldPreview2029 }) => live ? fetchHomeWorldPreview2029() : null)
      .then(projection => { if (live) setHomeWorldState({ loading: false, projection }); })
      .catch(() => { if (live) setHomeWorldState({ loading: false, projection: null }); });
    return () => { live = false; };
  }, [worldRequested, worldOpen]);

  const [starting, setStarting] = useState(false);
  const start = async (e) => {
    e?.preventDefault?.();
    const raw = query.trim();
    if (!raw) return;

    setStarting(true);
    let buildUnifiedResearchEntry;
    try { ({ buildUnifiedResearchEntry } = await import("../lib/research/unifiedResearchEntry.js")); }
    catch { setStarting(false); return; }
    setStarting(false);
    const entry = buildUnifiedResearchEntry({ input: { text: raw } });
    const primary = entry.identity_resolution?.primary || null;
    const id = primary?.type === "number"
      ? String(primary.value ?? primary.label ?? raw)
      : String(primary?.label || raw);
    const type = primary?.type === "number" ? "number" : "phrase";
    const href = type === "number" ? `${NUMBER_PAGE_BASE}/${encodeURIComponent(id)}` : "/world";

    research.setResearchContext?.({
      subject: { id, type, label: id, href },
      selection: { entityId: id, entityType: type },
      lens: "world",
      locale: "he",
      dimensions: {
        unifiedEntryVersion: entry.version,
        inputKind: entry.input_kind,
      },
    });
    navigate("/world?focus=context");
  };

  const openTemporalNow = () => {
    const item = homeState.projection?.temporalNow;
    if (!item) return;
    const id = String(item.value);
    research.setResearchContext?.({
      subject: { id, type: "number", label: id, href: `${NUMBER_PAGE_BASE}/${id}` },
      selection: { entityId: id, entityType: "number" },
      lens: item.worldLens || "time",
      locale: "he",
      dimensions: {
        temporal: item.worldDimension || "now",
        hebrewYear: item.yearLabel,
        currentYearValue: item.value,
      },
      returnTo: {
        href: "/2029",
        label: "דף הבית",
        subject: null,
        selection: null,
        lens: "home",
        dimensions: {},
        journey: null,
      },
    });
    navigate("/world?focus=context");
  };

  const temporalNow = homeState.projection?.temporalNow || null;
  const worldPreview = HOME_COMPOSED ? homeWorldState.projection : homeState.projection?.worldPreview || null;

  const openCalculator = (expression) => {
    const phrase = String(expression || "").trim();
    navigate(phrase ? `/2029/gematria?q=${encodeURIComponent(phrase)}` : "/2029/gematria");
  };

  const openWorldItem = (item) => {
    if (!item) return;
    const isGroupSource = item.kind === "source" && item.sourceKind === "group_message"
      && /^\/world#group-source-[a-zA-Z0-9-]+$/.test(item.href || "");
    const isPostSource = item.kind === "source" && item.sourceKind === "post"
      && /^\/post\/[^/?#]+$/.test(item.href || "");
    const isTopic = item.kind === "convergence" && item.slug;
    const href = isGroupSource || isPostSource ? item.href
      : isTopic ? `/topic/${encodeURIComponent(item.slug)}` : "/world";
    research.setResearchContext?.({
      subject: isGroupSource || (!isPostSource && !isTopic) ? null : {
        id: item.sourceRef || item.id,
        type: isPostSource ? "post" : isTopic ? "topic" : "world",
        label: item.label,
        href,
      },
      selection: item.sourceRef ? { entityId: item.sourceRef, entityType: item.kind, sourceRef: item.sourceRef } : null,
      lens: "world",
      journey: context?.journey || null,
      returnTo: {
        href: "/2029", label: "דף הבית",
        subject: context?.subject || null,
        selection: context?.selection || null,
        lens: context?.lens || "home",
        dimensions: context?.dimensions || {},
        journey: context?.journey || null,
      },
    });
    navigate(href);
  };

  const openResearcher = (slug) => {
    if (!slug) return;
    navigate(`/researcher/${encodeURIComponent(slug)}`);
  };

  // The short Home brings the reader back from one line inside "עדכונים אחרונים" (HomeSince.jsx, ZURIEL 29.12.2026), not from a card of its own.
  const continuity = import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === 'true' && document.documentElement.dataset.home337==='short' ? null : (
    <section className="sod29-home-continuity" aria-label="רציפות אישית">
      <article className="sod29-home-lane">
        <div className="sod29-kicker">המשך</div>
        <h2>להמשיך מהמקום האחרון</h2>
        {context?.subject ? <>
          <div className="sod29-muted">{context.subject.label || context.subject.id} · {CONTEXT_TYPE_LABEL[context.subject.type] || context.subject.type}</div>
          <div className="sod29-actions">
            <button className="sod29-action primary" type="button" onClick={() => navigate(context.subject.href || "/world")}>המשך</button>
            <button className="sod29-action" type="button" onClick={() => shell.openRaziel()} disabled={razielLocked}>{razielLocked ? "רזיאל · נעול" : "המשך עם רזיאל"}</button>
          </div>
        </> : <>
          <div className="sod29-muted">כשתתחיל לגלות משהו, הבית יידע להחזיר אותך בדיוק לשם.</div>
          <div className="sod29-actions"><button className="sod29-action" type="button" onClick={() => shell.openWorkspace()}>האזור שלי</button></div>
        </>}
      </article>

      <article className="sod29-home-lane">
        <div className="sod29-kicker">בשבילי</div>
        <h2>מה השתנה בשבילי</h2>
        <div className="sod29-muted">כאן יופיע רק שינוי שבאמת נוגע למה ששמרת או פתחת. עד שאין שינוי מוכח — לא ממציאים התראה.</div>
        <div className="sod29-actions"><button className="sod29-action" type="button" onClick={() => shell.openWorkspace()}>פתח תשומת־לב אישית</button></div>
      </article>
    </section>
  );

  const selectPost = (post) => {
    research.setResearchContext?.({
      subject: { id: String(post.slug), type: "post", label: post.title, href: publicPostHref(post) },
      selection: null,
      lens: "home",
      journey: context?.journey || null,
      dimensions: { surfaceContextHref: location.pathname + location.search },
      returnTo: { href: location.pathname + location.search + location.hash, label: "דף הבית", subject: context?.subject || null, selection: context?.selection || null, lens: context?.lens || "home", dimensions: context?.dimensions || {}, journey: context?.journey || null },
    });
  };

  // Approved composition (reference fa0e26f) on the same public readers and the single Frame.
  // Include/Publish is unchanged; production keeps its current body until release.
  if (HOME_COMPOSED) return <HomeComposition2029
    living={living}
    primaryReader={primaryReader}
    projection={{ ...homeState.projection, worldPreview }}
    onWorldApproach={setWorldRequested}
    targetImageId={targetImageId}
    onOpenNow={() => shell.openAttention?.()}
    onSummaryApproach={setSummaryRequested}
    onNavigate={() => research.updateResearchContext?.({ returnTo: {
      href: location.pathname + location.search + location.hash, label: "דף הבית",
      subject: context?.subject || null, selection: context?.selection || null,
      lens: context?.lens || "home", dimensions: context?.dimensions || {}, journey: context?.journey || null,
    } })}
    loading={homeState.loading}
    corePublic={CORE_PUBLIC_LAUNCH_2029}
    onOpenWorkspace={shell.openWorkspace}
    worldOpen={worldOpen}
    nowHero={!homeState.loading && temporalNow ? <TemporalNowCard item={temporalNow} onOpen={openTemporalNow} /> : null}
    story={CORE_PUBLIC_LAUNCH_2029 ? null : <Suspense fallback={<section id="home-plane" className="sod29-flight-story is-home is-loading" aria-label="סיפור המטוס נטען"><WaitingLine>פותח את סיפור המטוס…</WaitingLine></section>}><WorldFlightStory2029 surface="home" research={research} shell={shell} /></Suspense>}
    elsEntry={<ElsRotatingMatrixCard2029 />}
    arrivals={!worldOpen ? null : <div className="h29-stream">
      <Suspense fallback={<WaitingLine className="h29-note h29-stream-pending">טוען את זרם המציאות…</WaitingLine>}>
        {worldRequested ? <HomeRealityRiver2029 targetImageId={targetImageId} navigationKey={location.key} />
          : <RealityRiver2029 loading follow={<RealityStreamFollow2029 source="home_reality_stream_2029" />} />}
        {!CORE_PUBLIC_LAUNCH_2029 ? <SourceArrivalList2029 surface="home" loading={homeWorldState.loading} limit={4} showNew
          items={worldPreview?.arrivals || worldPreview?.items || []}
          availability={worldPreview?.groupArrivals} onOpen={openWorldItem} /> : null}
      </Suspense>
      <Link className="h29-btn h29-stream-more" to="/world#world-sources">כניסה לזרם המלא בעולם ←</Link>
    </div>}
    calculator={<HomeMiniGematria onOpenCalculator={openCalculator} />}
    entry={CORE_PUBLIC_LAUNCH_2029 ? null :
    <section className="sod29-home-review-entry" aria-label="התחלה משלך">
        <div className="sod29-kicker">ומה מסקרן אותך?</div><h2>גם מילה אחת יכולה לפתוח דרך.</h2>
        <form className="sod29-command-bar" onSubmit={start}>
          <input className="sod29-input" value={query} onChange={e => setQuery(e.target.value)} placeholder="מספר, ביטוי או נושא" aria-label="חיפוש או התחלת גילוי" />
          <button className="sod29-action primary" type="submit" disabled={starting} aria-busy={starting}>{starting ? "פותח את החיפוש…" : "לגלות בעולם"}</button>
        </form>
        {context?.journey ? <div className="sod29-actions"><button className="sod29-action" onClick={() => shell.go(context.subject?.href || '/world')}>להמשך המסע האישי</button></div> : null}
      </section>
    }
    continuity={CORE_PUBLIC_LAUNCH_2029 ? null : continuity}
    journeyLocked={journeyLocked}
    selectedSlug={context?.subject?.type === "post" ? context.subject.id : null}
    onSelectPost={selectPost}
  />;

  return <>
    <section className="sod29-global-now-stage sod29-home-now-first" id="global-now">
      <div className="sod29-section-head">
        <div>
          <div className="sod29-kicker">עכשיו באתר {SITE_NAME}</div>
          <h2>מה מתגלה עכשיו</h2>
          <div className="sod29-muted">לא כל דבר חדש הופך לפוסט. כאן עולים רק חיבורים שהפכו משמעותיים עכשיו.</div>
        </div>
        <span className="sod29-chip">{homeState.loading ? "בודק…" : temporalNow ? "חיבור חי" : "שקט עכשיו"}</span>
      </div>

      {homeState.loading ? <WaitingLine as="div" className="sod29-home-now-empty">בודק מה באמת התחבר לעת הזאת…</WaitingLine> : null}
      {!homeState.loading && temporalNow ? <TemporalNowCard item={temporalNow} onOpen={openTemporalNow} /> : null}
      <ConnectedGoldenStory
        razielLocked={razielLocked}
        onOpenPost={() => shell.go("/post/remzei-geula-ai-sod-hashir")}
      />
      {!homeState.loading && !temporalNow ? <div className="sod29-home-now-empty">אין כרגע חיבור מספיק חזק להבלטה. הבית נשאר שקט במקום להמציא עדכון.</div> : null}
    </section>

    <HomeSystemPulse
      pulse={homeState.projection?.systemPulse || null}
      loading={homeState.loading}
    />

    <section className="sod29-focus-stage" id="universal-entry">
      <div className="sod29-command-shell">
        <div className="sod29-command-copy">
          <div className="sod29-kicker">גלה משהו משלך</div>
          <h2>פתח מספר, ביטוי או נושא.<br />משם העולם נפתח.</h2>
          <div className="sod29-muted">החיפוש שומר את ההקשר וממשיך איתך לעולם ולמקורות בלי להתחיל מחדש.</div>
          <form className="sod29-command-bar" onSubmit={start}>
            <input className="sod29-input" value={query} onChange={e => setQuery(e.target.value)} placeholder="למשל 358 · משיח · 1820" aria-label="חיפוש או התחלת גילוי" />
            <button className="sod29-action primary" type="submit">פתח בעולם ←</button>
          </form>
          <div className="sod29-actions">
            <button className="sod29-action" type="button" onClick={() => navigate("/2029/journey")} disabled={journeyLocked}>{journeyLocked ? "מסע החיים שלי · נעול" : "מסע החיים שלי"}</button>
            <span className="sod29-muted">מידע אישי נכנס רק מתוך המסע — החיפוש הכללי לא מנחש מי הוא אדם.</span>
          </div>
        </div>
        <div className="sod29-orbit-map" aria-label="הקשר אחד שממשיך איתך">
          <div className="sod29-orbit-center">עולם<br />אחד</div>
          <span className="sod29-orbit-node n1">מוקד</span>
          <span className="sod29-orbit-node n2">מקורות</span>
          <span className="sod29-orbit-node n3">מסע</span>
          <span className="sod29-orbit-node n4">רזיאל</span>
        </div>
      </div>
    </section>

    <HomeMiniGematria onOpenCalculator={openCalculator} />

    <HomeWorldPreview
      preview={worldPreview}
      loading={homeState.loading}
      onOpenItem={openWorldItem}
      onOpenResearcher={openResearcher}
      onOpenWorld={() => navigate("/world")}
    />

    {continuity}
  </>;
}

export default function Home2029Page({ primaryReader = null, insideFrame = false } = {}) {
  useEffect(() => {
    applySeo((import.meta.env.VITE_PUBLIC_FOUNDATION_PREVIEW === "true" || import.meta.env.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101") ? PUBLIC_HOME_SEO : CORE_PUBLIC_LAUNCH_2029
      ? { title: "פוסטים, צפנים, גימטריה וצ׳אט", description: `פוסטים, חיפוש ELS, מחשבון גימטריה ושיחות הקהילה באתר ${SITE_NAME}.`, path: (import.meta.env.VITE_PUBLIC_FOUNDATION_PREVIEW === "true" || import.meta.env.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101") ? "/" : "/2029" }
      : { title: "בית", description: `מה מתגלה עכשיו באתר ${SITE_NAME} — שער לעולם אחד של רמזים, מקורות וחיבורים.`, path: (import.meta.env.VITE_PUBLIC_FOUNDATION_PREVIEW === "true" || import.meta.env.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101") ? "/" : "/2029" });
  }, []);
  const body = <HomeBody primaryReader={primaryReader} />;
  return insideFrame ? body : <HomeFrame2029 composed={HOME_COMPOSED}>{body}</HomeFrame2029>;
}
