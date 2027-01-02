import ResearchActions2029 from "../components/experience2029/ResearchActions2029.jsx";
import { OWNER_HALL } from "../lib/publicLaunch2029.js";
import { actionAccess2029 } from "../lib/actionAccess2029.js";
import { methodLabel } from "../lib/gematria.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { useLiveShare2029 } from "../lib/community/useLiveShare2029.js";
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import Sod2029Shell, { FrameState, use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { useResearchAdd2029 } from "../lib/research/personalSaveIndicator.js";
import { fetchEntityHubProjection } from "../lib/research/entityHubProjection.js";
import { numberExpressionFocusHref, resolveExpressionFocus } from "../lib/research/numberExpressionFocus.js";
import { isRazielNextAction } from "../lib/research/razielActionContract.js";
import { supabase } from "../lib/supabase.js";
import { getVisitorId } from "../lib/visitorId.js";
import { newInteractionId } from "../lib/research/interactionCorrelation.js";
import { publicReadingActionsLocked } from "../lib/publicReadingRelease2029.js";
import { applySeo } from "../lib/seo.js";
import { HALL_SEO_2029 } from "../lib/research/hallSeo2029.js";
import GematriaOpeningProjection from "../components/heichal/GematriaOpeningProjection.jsx";
import { HeichalGraphRelations2029, HeichalSelectedFinding2029, heichalEntityRequest, heichalFindingId } from "../components/heichal/HeichalTreeEvidence2029.jsx";
import { fetchTanachVerseByOrdinal, TANACH_ORDINAL_SCOPE } from "../lib/research/tanachOrdinalSources.js";
import { NUMBER_PAGE_BASE } from "../lib/research/numberPageAddress.js";

const ACTIONS = [
  { id: "calculate", label: "חשב", detail: "Gematria Calculator", to: "/2029/gematria", live: true },
  { id: "sources", label: "חפש במקורות", detail: "Books / Sources", to: "/books", live: true },
  { id: "text", label: "חקור טקסט", detail: "ELS / Biblical Cipher", to: "/els", live: true },
  { id: "world", label: "פתח בעולם", detail: "Research World", to: "/world", live: true },
  { id: "compare", label: "השווה", detail: "Compare research mode", live: false },
  { id: "patterns", label: "חקור דפוס", detail: "Pattern / Sequence workbench", live: false },
  { id: "person", label: "חקור אדם / חיים", detail: "Life Journey / Person", live: false },
];

const SCRIPTURE_BASIS_LABEL = Object.freeze({
  seed_numeric_value_to_verse_ragil_value: "פסוק באותו ערך · רגיל",
  lexical_exact_token: "הופעת מילה בתנ״ך",
  lexical_substring_spaceless: "התאמת טקסט רציף · ללא רווחים",
  same_finding_terms_same_verse: "מונחים מאותו ממצא · באותו פסוק",
  same_finding_terms_proximity: "מונחים מאותו ממצא · קרבה בפסוק",
  notarikon_rashei_tevot: "ראשי תיבות",
  notarikon_sofei_tevot: "סופי תיבות",
});

function scriptureCandidateKey(item, index) {
  return [
    item?.ref || "",
    item?.discoveryBasis || "",
    item?.queryTerm || "",
    Array.isArray(item?.queryTerms) ? item.queryTerms.join("|") : "",
    index,
  ].join(":");
}

function ScriptureDiscoveryPanel({ researchProjection, ordinalProjection, subject }) {
  const numeric = Array.isArray(researchProjection?.scriptureDiscovery?.candidates)
    ? researchProjection.scriptureDiscovery.candidates
    : [];
  const lexical = Array.isArray(researchProjection?.scriptureTermDiscovery?.candidates)
    ? researchProjection.scriptureTermDiscovery.candidates
    : [];
  const ordinal = ordinalProjection?.status === "ready" && ordinalProjection?.verse
    ? [{
        ...ordinalProjection.verse,
        discoveryBasis: "technical_torah_ordinal",
        ordinal: ordinalProjection.ordinal,
        countingScheme: ordinalProjection.countingScheme,
      }]
    : [];

  const candidates = [...numeric, ...lexical, ...ordinal].slice(0, 12);
  if (!candidates.length) return null;

  return (
    <section className="sod29-section" data-experience-capability="heichal-scripture-discovery">
      <div className="sod29-section-head">
        <div>
          <div className="sod29-kicker">SCRIPTURE DISCOVERY · READ ONLY</div>
          <h2>פסוקים ומבנים שנפתחו מהמחקר</h2>
          <div className="sod29-muted">
            אלה מועמדי גילוי שנגזרו מממצאים מובנים או מהמספר הפעיל. התאמה מספרית, הופעת מילה,
            קרבה או נוטריקון אינן הוכחת קשר ואינן הופכות אוטומטית ל־Finding קנוני.
          </div>
        </div>
        <div className="sod29-actions">
          {numeric.length ? <span className="sod29-chip">ערך · {numeric.length}</span> : null}
          {lexical.length ? <span className="sod29-chip">טקסט · {lexical.length}</span> : null}
          {ordinal.length ? <span className="sod29-chip">מיקום · 1</span> : null}
        </div>
      </div>

      <div className="sod29-list">
        {candidates.map((item, index) => {
          const basis = item.discoveryBasis === "technical_torah_ordinal"
            ? `פסוק #${item.ordinal} · סדר קורפוס התורה הנוכחי`
            : (SCRIPTURE_BASIS_LABEL[item.discoveryBasis] || "מועמד גילוי");
          return (
            <div className="sod29-row" key={scriptureCandidateKey(item, index)}>
              <div>
                <strong>{item.ref || "פסוק"}</strong>
                <div className="sod29-muted">{item.text || (Array.isArray(item.words) ? item.words.join(" · ") : basis)}</div>
                <div className="sod29-actions">
                  <span className="sod29-chip">{basis}</span>
                  <span className="sod29-chip">Discovery ≠ Truth</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="sod29-actions" style={{ marginTop: 14 }}>
        <Link
          className="sod29-action"
          to="/verse-gematria"
        >
          פתח חיפוש גימטריית פסוקים
        </Link>
      </div>
    </section>
  );
}

function NoContextEntry() {
  const actionsLocked = !actionAccess2029("heichal.workspace", useAuth()).allowed;
  const research = useResearch();
  const shell = use2029Shell();
  const [query, setQuery] = useState("");

  const start = async (e) => {
    e?.preventDefault?.();
    if (actionsLocked) return;
    const raw = query.trim();
    if (!raw) return;
    const numeric = /^\d+$/.test(raw);
    if (numeric) {
      const id = String(Number(raw));
      research.setResearchContext?.({
        subject: { id, type: "number", label: id, href: `${NUMBER_PAGE_BASE}/${id}` },
        selection: { entityId: id, entityType: "number" },
        lens: "heichal",
        locale: "he",
      });
      return;
    }

    try {
      const focus = await resolveExpressionFocus(raw);
      if (focus?.href) {
        research.setResearchContext?.({
          subject: { id: String(focus.root), type: "number", label: String(focus.root), href: focus.href },
          selection: {
            entityId: String(focus.root),
            entityType: "number",
            expression: focus.expression,
            method: focus.method,
            resultValue: focus.resultValue,
            focusKind: "expression",
          },
          lens: "heichal",
          locale: "he",
          dimensions: { expressionFocusExplicit: true, focusOrigin: "heichal-entry" },
        });
        return;
      }
    } catch { /* honest phrase fallback below */ }

    research.setResearchContext?.({
      subject: { id: raw, type: "phrase", label: raw, href: "/heichal" },
      selection: { entityId: raw, entityType: "phrase" },
      lens: "heichal",
      locale: "he",
    });
  };

  return <>
    <section className="sod29-focus-stage">
      <div className="sod29-command-shell">
        <div className="sod29-command-copy">
          <div className="sod29-kicker">INTENTION FIRST</div>
          <h2>היכל מתחיל משאלה,<br />לא מקיר של כלים.</h2>
          <div className="sod29-muted">קבע עוגן או כוונת מחקר. ה־Context Compiler ירכיב סביבם את היכולות המחוברות בלי לפתוח מערכת נפרדת לכל פעולה.</div>
          <form className="sod29-command-bar" onSubmit={start}>
            <input className="sod29-input" disabled={actionsLocked} value={query} onChange={e => setQuery(e.target.value)} placeholder="מספר, ביטוי או שאלה שממנה נתחיל" aria-label="נושא למחקר בהיכל" />
            <button data-action-id="hall.start" className="sod29-action primary" type="submit" disabled={actionsLocked}>{actionsLocked ? "פתיחת מחקר אינה זמינה בגרסה זו" : "קבע עוגן מחקר"}</button>
          </form>
        </div>
        <div className="sod29-orbit-map" aria-hidden="true">
          <div className="sod29-orbit-center">כוונה<br />אחת</div>
          <span className="sod29-orbit-node n1">חשב</span>
          <span className="sod29-orbit-node n2">מקורות</span>
          <span className="sod29-orbit-node n3">ELS</span>
          <span className="sod29-orbit-node n4">רזיאל</span>
        </div>
      </div>
    </section>

    <section className="sod29-section">
      <div className="sod29-section-head"><div><div className="sod29-kicker">ACTION FAMILIES</div><h2>או התחל מפעולה</h2><div className="sod29-muted">אלה כוונות כניסה, לא אפליקציות נפרדות. ה־Research Context נשאר אותו Context.</div></div></div>
      <div className="sod29-constellation">
        {ACTIONS.map(a => a.live
          ? <Link className="sod29-card sod29-action-card" to={a.to} key={a.id}><h3>{a.label}</h3><p>{a.detail}</p><div className="sod29-actions"><span className="sod29-chip">מחובר</span></div></Link>
          : <div className="sod29-card sod29-action-card sod29-placeholder" key={a.id}><h3>{a.label}</h3><p>{a.detail}</p><div className="sod29-muted">ה־Foundation קיים; adapter/runtime של המצב הזה עדיין לא מחובר להיכל.</div></div>)}
        <button className="sod29-card sod29-action-card sod29-card-button" disabled={actionsLocked || shell.razielLocked} onClick={() => { if (!actionsLocked) shell.openRaziel(); }}><h3>✦ שאל את רזיאל</h3><p>אותו רזיאל ואותו Research Context — לא צ׳אט מקביל של ההיכל.</p></button>
      </div>
    </section>
  </>;
}

function ActiveResearchEnvironment() {
  const auth = useAuth(), { isAdmin } = auth;
  const location = useLocation();
  const research = useResearch();
  const shell = use2029Shell();
  const context = research.context || null;
  useLiveShare2029("hall_run", context?.selection?.expression || null);
  const subject = context?.subject;
  const worldHandoff = isAdmin
    && location.search === "?from=world" && Boolean(context?.selection?.locator?.startsWith("world-heichal-"));
  const worldSource = worldHandoff && subject?.type === "source" && context?.selection?.sourceRef;
  const actionsLocked = !actionAccess2029("heichal.workspace", auth).allowed;
  const [state, setState] = useState({ readKey: null, data: null, error: null });
  const [ordinalState, setOrdinalState] = useState({ loading: false, data: null, error: null });
  const key = subject ? `${subject.type}:${subject.id}` : null;
  const findingId = heichalFindingId(context);
  const readRequest = useMemo(() => heichalEntityRequest({ subject, selection: context?.selection }), [subject, context?.selection]);
  const readKey = !worldSource && readRequest ? `${subject.type}:${readRequest.nodeId || readRequest.key}` : null;

  useEffect(() => {
    research.updateResearchContext?.({ lens: "heichal" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let alive = true;
    if (!readKey) return () => { alive = false; };
    fetchEntityHubProjection({ ...readRequest, relationLimit: 100, researchLimit: 60, topicLimit: 12 })
      .then(data => alive && setState({ readKey, data: data?.identity?.type === subject.type ? data : null, error: null }))
      .catch(error => alive && setState({ readKey, data: null, error }));
    return () => { alive = false; };
  }, [readKey]); // The stable read key owns the projection, independent of selection details.

  useEffect(() => {
    // A new root clears any prior explicit ordinal probe. A bare number is NOT ordinal intent.
    setOrdinalState({ loading: false, data: null, error: null });
  }, [key]);

  const ordinalValue = subject?.type === "number" ? Number(subject.id) : null;
  const canProbeTorahOrdinal = Number.isSafeInteger(ordinalValue) && ordinalValue >= 1 && ordinalValue <= 5846;

  const runOrdinalDiscovery = async () => {
    if (actionsLocked || !canProbeTorahOrdinal || ordinalState.loading) return;
    setOrdinalState({ loading: true, data: null, error: null });
    try {
      const data = await fetchTanachVerseByOrdinal(ordinalValue, { scope: TANACH_ORDINAL_SCOPE.TORAH });
      setOrdinalState({
        loading: false,
        data: { ...data, requestIntent: "explicit_user_action" },
        error: null,
      });
    } catch (error) {
      setOrdinalState({ loading: false, data: null, error });
    }
  };

  const entityPending = Boolean(readKey && state.readKey !== readKey);
  const data = readKey && state.readKey === readKey ? state.data : null;
  const counts = useMemo(() => ({
    findings: data?.research?.findings?.length || 0,
    relations: data?.graph?.relations?.length || 0,
    sources: data?.sources?.length || 0,
  }), [data]);

  const subjectEntity = subject ? {
    id: data?.identity?.nodeId ? `node:${data.identity.nodeId}` : `${subject.type}:${subject.id}`,
    type: subject.type,
    title: subject.label || subject.id,
    label: subject.label || subject.id,
    link: subject.href || "/heichal",
    metadata: { source: "heichal-2029", nodeId: data?.identity?.nodeId || null },
  } : null;
  const savedWord = "במחקר"; // the state, apart from the name of the action the button keeps
  const adding = useResearchAdd2029({ research, entity: subjectEntity, owner: auth.user?.id });
  const inResearch = adding.inResearch && !adding.failed;
  const addSubject = () => {
    if (actionsLocked || !subjectEntity) return;
    adding.add();
  };

  const openRazielFromServerGatedResult = async () => {
    if (actionsLocked) return;
    // The first real Result Bundle consumer is deliberately bounded to the public Number
    // runtime that owns gate + trace + caller-RLS on PR #701. Other subjects keep the
    // existing generic Raziel entry until their own canonical server runtime exists.
    const numericValue = subject?.type === "number" ? Number(subject.id) : null;
    if (!Number.isSafeInteger(numericValue) || numericValue < 0) {
      shell.openRaziel();
      return;
    }

    try {
      let visitorId = null;
      try { visitorId = getVisitorId(); } catch { visitorId = null; }

      const { data: run, error } = await supabase.functions.invoke("research-run", {
        body: {
          number: String(numericValue),
          question: subject.label || String(numericValue),
          visitor_id: visitorId,
          // One non-PII interaction id per material action; the server owns trace_id/root_span_id.
          interaction_id: newInteractionId(),
          requested_capabilities: ["numeric", "numeric_operators"],
          surface: "heichal",
        },
      });

      if (error || run?.status !== "ok" || !run?.bundle) {
        throw error || new Error("research-run unavailable");
      }

      const razielRouteAction = (Array.isArray(run.bundle.next_actions) ? run.bundle.next_actions : [])
        .find((item) => isRazielNextAction(item)) || null;

      // Invalid/missing action fails closed. Never manufacture a local route/message and
      // never bypass the server runtime by falling back to browser-side composition.
      shell.openRaziel(razielRouteAction ? { razielRouteAction } : null);
    } catch {
      // Preserve the existing Research Context and generic Raziel entry on any transport,
      // identity, gate, trace, or runtime failure. No local answer/fallback text.
      shell.openRaziel();
    }
  };

  const selectionText = [
    context?.selection?.entityType && context?.selection?.entityId ? `${context.selection.entityType}:${context.selection.entityId}` : null,
    context?.selection?.expression ? `ביטוי: ${context.selection.expression}` : null,
    context?.selection?.method ? `שיטה: ${context.selection.method}` : null,
    context?.selection?.crossingPartner ? `הצלבה: ${context.selection.crossingPartner}` : null,
    context?.selection?.sourceRef || null,
    context?.selection?.locator || null,
  ].filter(Boolean).join(" · ");

  return <>
    <section className="sod29-section sod29-resume-panel">
      <div className="sod29-section-head">
        <div><div className="sod29-kicker">RESEARCH CONTEXT COMPILED</div><h2>{subject.label || subject.id}</h2><div className="sod29-muted">העוגן נשאר יציב; ה־Canvas והפעולות מתחלפים סביבו. בחירה בכלי אינה פתיחת אפליקציה חדשה.</div></div>
        <div className="sod29-actions"><button className="sod29-action" aria-pressed={inResearch} disabled={actionsLocked || inResearch} onClick={addSubject}>{inResearch ? savedWord : "＋ הוסף למחקר"}</button><button className="sod29-action" disabled={actionsLocked || shell.razielLocked} onClick={openRazielFromServerGatedResult}>✦ רזיאל</button><button className="sod29-action primary" onClick={() => shell.returnExact()}><Arrow back /> {context?.returnTo?.label || "חזרה מדויקת"}</button></div>
        {adding.notice && <div className="sod29-muted" role="status" data-research-add={adding.phase}>{adding.notice}</div>}
      </div>
      <div className="sod29-spine" aria-label="Research Spine">
        <span>שורש · {subject.label || subject.id}</span>
        {selectionText ? <span>בחירה · {selectionText}</span> : null}
        <span>היכל · Deep Research</span>
      </div>
      <div className="sod29-muted" style={{ marginTop: 9 }}>Research Spine מקרין את ה־Context הקיים. הוא לא טוען ל־research_path שמור אם runtime כזה עדיין לא נוצר.</div>
    </section>

    <section className="sod29-section">
      <div className="sod29-section-head"><div><div className="sod29-kicker">RESEARCH CANVAS</div><h2>משטח העבודה</h2><div className="sod29-muted">זהו המוקד: עובדות, ממצאים, מקורות וקשרים נאספים סביב אותו Root, עם Evidence Inspector לצדם.</div></div></div>
      <div className="sod29-two">
        <div className="sod29-canvas">
          {worldSource ? <article className="sod29-card" aria-label="מקור מהעולם">
            <h3>{subject.label}</h3><code dir="ltr">{worldSource}</code>
            <button className="sod29-action" type="button" onClick={() => shell.returnExact()}>קריאת המקור בעולם</button>
          </article> : null}
          {findingId ? <HeichalSelectedFinding2029 key={findingId} findingId={findingId} onOpen={shell.go} /> : null}
          {entityPending ? <FrameState kind="loading" title="מרכיב את משטח המחקר" progress={{ phase: "מחבר את העוגן לנתוני המחקר", steps: [{ id: "anchor", label: "העוגן הפעיל נשמר", state: "done" }, { id: "projection", label: "קורא את ה־projection: קשרים, ממצאים ומקורות", state: "active" }], engagement: [{ id: "continuity", title: "העוגן לא הולך לאיבוד", detail: "אפשר להמשיך מאותה נקודה גם כשהעומק עוד נטען." }, { id: "truth", title: "אין תוכן מומצא בזמן ההמתנה", detail: "רק חומר שהגיע מה־owners הקנוניים יופיע בתוצאה." }] }}>קורא קשרים, ממצאים ומקורות סביב העוגן שנבחר.</FrameState> : null}
          {readKey && !entityPending && state.error ? <div className="sod29-state error">קריאת העוגן מן העץ נכשלה.</div> : null}
          {!worldSource && !findingId && !entityPending && !(readKey && state.error) && !data ? <div className="sod29-state warn">לא נמצאה זהות עץ זמינה לעוגן שנבחר.</div> : null}
          {data ? <>
            <div className="sod29-grid">
              <div className="sod29-card"><div className="sod29-stat">{counts.findings}</div><div className="sod29-stat-label">Findings</div></div>
              <div className="sod29-card"><div className="sod29-stat">{counts.relations}</div><div className="sod29-stat-label">Relations</div></div>
              <div className="sod29-card"><div className="sod29-stat">{counts.sources}</div><div className="sod29-stat-label">Sources</div></div>
            </div>
            {data.research?.findings?.length ? <div className="sod29-list" style={{ marginTop: 14 }}>{data.research.findings.slice(0, 8).map((f,i) => <div className="sod29-row" key={f.id || i}><div><strong>{f.statement || f.subject?.label || f.kind}</strong><small>{f.stage || f.kind || "research"} · {f.verification?.verification_state || "verification unknown"}</small></div></div>)}</div> : <div className="sod29-state" style={{ marginTop: 14 }}>אין ממצאים קריאים לעוגן הזה כרגע.</div>}
            <HeichalGraphRelations2029 key={readKey} data={data} />
          </> : null}
        </div>

        <aside className="sod29-inspector">
          <div className="sod29-kicker">CONTEXT / EVIDENCE INSPECTOR</div>
          <h3 style={{ marginTop: 5 }}>מה ידוע על המצב הנוכחי</h3>
          <div className="sod29-divider" />
          <div className="sod29-muted">Subject</div><b>{subject.type}:{subject.id}</b>
          <div className="sod29-divider" />
          <div className="sod29-muted">Selection</div><b>{selectionText || "אין בחירה ממוקדת"}</b>
          <div className="sod29-divider" />
          <div className="sod29-muted">Access / Truth</div>
          <div className="sod29-actions">
            <span className="sod29-chip">projection ≠ truth</span>
            {data?.research?.access?.available === false ? <span className="sod29-chip">research protected</span> : null}
            {data?.truthLifecycle?.humanGateRequired ? <span className="sod29-chip">Human Gate</span> : null}
          </div>
          {data?.sources?.length ? <><div className="sod29-divider" /><div className="sod29-muted">מקורות זמינים</div>{data.sources.slice(0,5).map((s,i)=><div key={`${s.ref || s.label}-${i}`} style={{ fontSize: 12, marginTop: 6 }}>{s.label || s.ref}</div>)}</> : null}
        </aside>
      </div>
    </section>

    <ScriptureDiscoveryPanel
      researchProjection={data?.research || null}
      ordinalProjection={ordinalState.data}
      subject={subject}
    />

    {context?.selection?.expression ? (
      <GematriaOpeningProjection
        expression={context.selection.expression}
        initialMethodKey={context.selection.method || null}
      />
    ) : null}

    <section className="sod29-section">
      <div className="sod29-section-head"><div><div className="sod29-kicker">NEXT BEST ACTIONS</div><h2>מה אפשר לעשות עכשיו</h2><div className="sod29-muted">הפעולות נגזרות מההקשר ומהיכולות שכבר מחוברות; לא Toolbar קבוע של כל הכלים.</div></div></div>
      <div className="sod29-actions">
        <Link className="sod29-action primary" to="/2029/gematria">חשב / בדוק שיטה</Link>
        {data?.sources?.length ? <Link className="sod29-action" to="/books">פתח מקורות</Link> : null}
        {canProbeTorahOrdinal ? (
          <button className="sod29-action" onClick={runOrdinalDiscovery} disabled={actionsLocked || ordinalState.loading}>
            {ordinalState.loading ? "בודק מיקום פסוק…" : `בדוק כפסוק #${ordinalValue} בתורה`}
          </button>
        ) : null}
        <Link className="sod29-action" to="/verse-gematria">חיפוש גימטריית פסוקים</Link>
        <Link className="sod29-action" to="/els">ELS</Link>
        {!findingId ? <button type="button" className="sod29-action" onClick={() => shell.go("/world?focus=context")}>פתח בעולם</button> : null}
        <button className="sod29-action" disabled={actionsLocked || shell.razielLocked} onClick={openRazielFromServerGatedResult}>✦ שאל את רזיאל</button>
      </div>
    </section>

    <section className="sod29-section sod29-placeholder">
      <div className="sod29-section-head"><div><div className="sod29-kicker">FUTURE RENDERERS</div><h2>Journey persistence / Spatial renderer</h2></div></div>
      <p className="sod29-muted">ה־Foundation נעול, אבל research_path persistence וה־2029 Spatial renderer עדיין אינם מחוברים למסך הזה. לכן לא מוצג מסע או 3D מזויף. כשיתחברו, הם יצרכו את אותו Context/Result lineage ולא ידרשו Heichal חדש.</p>
    </section>
  </>;
}

export default function Heichal2029Page() {
  const research = useResearch();
  const location = useLocation();
  // Same decision as the server document (api/og.js): the bare address is indexed, a room or saved research is a variant of it.
  // This page mounts only after the live switch admitted the viewer.
  const variant = Boolean(location.search);
  useEffect(() => { applySeo({ ...HALL_SEO_2029, path: "/heichal", noindex: variant, follow: true }); }, [variant]);
  const hasContext = Boolean(research.context?.subject);
  const params = new URLSearchParams(location.search);
  const royal = import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === "true";
  // Keep existing research handoffs intact, particularly ?from=world.
  const workspace = params.get("workspace")==="research" || params.get("mode")==="workspace" || params.get("from")==="world";
  if (royal && !workspace) return <Sod2029Shell wide surface="heichal" title="היכל המחקר" introVariant="none" pageOwnsEmblem>
    <RoyalHeichalPreview canonical key={location.key}/>
  </Sod2029Shell>;
  return <Sod2029Shell wide surface="heichal" symbol="◇" eyebrow="מחקר · מקורות · חיבורים" title="היכל" description="חוקרים שאלה, בודקים חישובים ומקורות, וממשיכים מאותו הקשר.">
    {royal && <Link data-action-id="hall.gates" className="r29-btn is-quiet" to="/heichal" state={{sodResearchIntent:"continue"}}>לשערי ההיכל</Link>}
    {hasContext ? <ActiveResearchEnvironment /> : <NoContextEntry />}</Sod2029Shell>;
}

// The owner review lives inside the existing public frame. It never mounts the
// gated route, calls its loaders or changes the availability of /heichal.
import { useThemePreset } from "../lib/themePreset2029.js";
import { useExperienceMode } from "../lib/experiencePreset2029.js";
import { ROOM, hallVars, roomColours } from "../components/heichal/roomColours.js";
import HallKeep2029 from "../components/heichal/HallKeep2029.jsx";
import HallRow2029 from "../components/heichal/HallRow2029.jsx";
import useRoomSize from "../components/heichal/useRoomSize.js";
import HallFamily2029 from "../components/heichal/HallFamily2029.jsx";
import { CROSS_EXAMPLE } from "../lib/research/birkatKohanim2029.js";
// The living example of the room of the crossings: the stones of the priestly blessing. It stands until the reader writes a word.
const BirkatCrossing = React.lazy(() => import("../components/heichal/birkat/BirkatCrossing2029.jsx"));
import { useHallArrival } from "../components/heichal/useHallFocus.js";
import { focusPatch } from "../lib/research/hallFocus2029.js";
import "../components/heichal/lab.css";
import foundation from "../components/experience2029/royal2029.css?inline";
import writing from "../components/heichal/writing.css?inline";
import scroll from "../components/heichal/scroll337.css?inline";

// Keep the lab's own opaque return point only for this tab and history entry.
// Never put its expression or journey in links, storage or network requests.

import CanonicalProgress from "../components/CanonicalProgress.jsx";
import Hall20 from "../components/heichal/royal20/Hall.jsx";
import {allRooms as rooms20} from "../components/heichal/royal20/map.js";
import Steps2029,{Arrow,around} from "../components/heichal/Steps2029.jsx";
import {useLiveLocks} from "../lib/featureState.js";
import {activityFor,labHref,labOpen,labsBeside,roomHref,hallBase,wingHref,wingOf} from "../components/heichal/royal20/destinations.js";
// The laboratory of discovery is read only when somebody enters it.
const MethodsLab = React.lazy(() => import("../components/heichal/methods/MethodsLab2029.jsx"));
export function RoyalHeichalPreview({canonical=false}) {
  const v20=OWNER_HALL || canonical;
  const frame = React.useRef(null);
  const light = useThemePreset();
  // The page stands on the ground of the Hall, so there is one background and not two (lab.css paints it; nothing above the Hall knows this colour).
  React.useLayoutEffect(()=>{
    const page=document.documentElement;
    page.style.setProperty("--royal-ground",hallVars(light)["--royal-ground"]);
    return ()=>page.style.removeProperty("--royal-ground");
  },[light]);
  const mode = useExperienceMode();
  const location = useLocation();
  const id20 = new URLSearchParams(location.search).get("lab");
  const activity = v20 && (OWNER_HALL || labOpen(id20)) ? activityFor(id20) : null;
  const lab = v20 ? !!activity : id20==="gematria";
  const labTitle = v20 ? rooms20.find(r=>r.id===id20)?.title || "שערי הספרים" : "מעבדת הגימטריה המלכותית v14";
  const letters = id20==="gematria";
  const locks = useLiveLocks();
  const wing20 = wingOf(rooms20.find(r=>r.id===id20)) || {id:"sources",title:"שערי המקורות"};
  const hallState = {labFrom:location.state?.labFrom,sodResearchIntent:"continue"};
  const research = useResearch();
  const shell = use2029Shell();
  const view = research.viewReturn;
  const entryKey = location.state?.sodViewEntry || location.key;
  const cached = view?.read("heichal",entryKey);
  const sourceEntry = letters && (location.state?.labFrom || cached?.sourceEntry);
  const source = sourceEntry && view?.read("number",sourceEntry);
  const target = research.context?.returnTo;
  // After a refresh the number page no longer holds its point, but the way back to it is in the Research Context.
  const origin = sourceEntry && target?.dimensions?.viewEntry === sourceEntry && (!source || target.subject?.id === String(source.root)) ? target : cached?.origin || null;
  // The word, the method and the exact place that the research holds: a refresh and the next room open on them.
  const arrival = useHallArrival();
  const anchor = React.useRef(origin);
  anchor.current = origin;
  const gate = hallBase(location.pathname);
  const [selection,select] = useState(null);
  const [notice,setNotice] = useState("");
  const [held,setHeld] = useState(null), place = React.useRef(null); // the verse that stands open in the laboratory of the Tanakh
  // The calculator stands open on an example until the reader writes a word (heichal-v20.html). It is shown and can be kept, and it is never told as the reader's research.
  const [example,setExample] = useState(null);
  const {height,stands} = useRoomSize(frame,"lab:"+id20), [late,setLate] = useState(false), arrived = stands || late;
  // Ignore v14's initial example and all intermediate recalculations.
  const transfer = React.useRef(sourceEntry && cached?.point ? "restore" : source ? "pending" : "open");
  const [ready,setReady] = useState(transfer.current==="open");
  React.useLayoutEffect(()=>{
    if(lab && sourceEntry)window.scrollTo({top:0,behavior:"instant"});
  },[lab,sourceEntry]);
  // A room that is entered from the façade opens at its head; the way back keeps the place that was left.
  const moved = useNavigationType();
  React.useLayoutEffect(()=>{
    if(id20 && moved==="PUSH" && !location.state?.returned)window.scrollTo({top:0,behavior:"instant"});
  },[id20]); // eslint-disable-line react-hooks/exhaustive-deps
  const openResult = (selected, drawer) => {
    if (!selected) return;
    const id = String(selected.resultValue);
    if (drawer) shell.openNumber({...selected, id, type:"number", label:selected.expression});
    else shell.go(numberExpressionFocusHref(id, selected));
  };
  const open = React.useRef();
  open.current = openResult;
  const update = React.useRef();
  update.current = research.updateResearchContext;
  const context = React.useRef();
  context.current = research.context;
  const sync = React.useCallback(() => {
    if (!frame.current) return;
    const tokens = getComputedStyle(frame.current);
    const palette = Object.fromEntries(Array.from(tokens).filter(k => /^--s29-[\w-]+$/.test(k)).map(k => [k,tokens.getPropertyValue(k)]));
    frame.current.contentWindow.postMessage({kind:"royal337",light,mode,foundation:foundation+writing+scroll,palette,room:roomColours(frame.current,light)},"*");
  }, [light,mode]);
  useEffect(sync,[sync,lab]);
  React.useLayoutEffect(()=>{
    if(!lab)return;
    let last = "", mappedCells = [];
    const fail = () => {
      transfer.current = "failed";
      setReady(false);
      select(null);
      setNotice("לא ניתן לאמת את החישוב במעבדה. אפשר לחזור לבחירה המקורית.");
    };
    const timeout = transfer.current==="open" ? null : setTimeout(()=>{if(transfer.current!=="open")fail()},15000);
    function onTotal(event){
      if(!frame.current || event.source!==frame.current?.contentWindow || event.origin!=="null")return;
      const msg=event.data;
      if(v20 && msg?.kind==="palace-journey")return shell.openWorkspace();
      if(v20 && msg?.kind==="palace-gate"){
        const room=rooms20.find(r=>r.id===msg.room);
        shell.go(room?roomHref(room,gate):gate,{state:{labFrom:location.state?.labFrom,sodResearchIntent:"continue"}});
        return;
      }
      // A place only (book, chapter, verse); the page names it and builds its address. What it holds loads with the first place.
      if(v20 && msg?.kind==="lab-verse"){const turn=place.current={};if(!msg.place)return setHeld(null);
        import("../components/heichal/methods/kept.js").then(({placeThing})=>{if(turn===place.current)setHeld({lab:id20,thing:placeThing(msg.place),at:"tanakh:"+[msg.place.book,msg.place.chapter,msg.place.verse,msg.place.to].join(":")})}).catch(()=>{});return;}
      if(msg?.kind==="royal-subject" && !msg.ok)return setNotice("הביטוי לא נפתח כאן. אפשר להקיש אותו שוב.");
      if(!letters && !["space","cross","math"].includes(activity))return;
      if(transfer.current==="failed")return;
      if(msg?.kind==="v14-seeded" && transfer.current==="pending") {
        if(!["exact","region","partial"].includes(msg.message))return fail();
        mappedCells=msg.ids;
        transfer.current=msg.message;
        window.scrollTo({top:0,behavior:"instant"});
        if(msg.message==="partial")setNotice("הביטוי והשיטה עברו. החתך המקורי נשמר לחזרה בלבד.");
        return;
      }
      if(transfer.current==="pending")return;
      if (msg?.kind === "v14-open") {
        if(transfer.current!=="open")return;
        // The embedded button can select only the current result, never a URL.
        const selected = view?.read("heichal",entryKey)?.selection;
        if (selected && selected.locator === msg.locator && selected.resultValue === msg.value
          && selected.expression === msg.expression && selected.method === msg.method
          && ["number","drawer"].includes(msg.target)) open.current(selected, msg.target === "drawer");
        return;
      }
      if(msg?.kind!=="v14-return")return;
      const point=msg.point;
      const c=point?.context;
      if(c?.href!=="/heichal" || !Array.isArray(point.trail) || !c.selection) return;
      const {expression,method,resultValue,locator}=c.selection;
      if(typeof expression!=="string" || expression.length>500 || typeof method!=="string" ||
         method.length>100 || typeof locator!=="string" || locator.length>2048 ||
         !Number.isSafeInteger(resultValue) || resultValue<0 || resultValue>999999999) return;
      if(msg.example===true && (transfer.current!=="open" || arrival.held?.word))return;
      if(transfer.current!=="open"){
        const d=c.dimensions;
        const from=anchor.current;
        if(transfer.current==="restore"){
          if(locator!==cached?.selection?.locator || resultValue!==cached?.selection?.resultValue)return;
        }else{
          if(!from || d?.word8!==source?.text || d?.entryMethod!==source?.key ||
             d?.entryValue!==from.selection?.resultValue)return fail();
          if(transfer.current==="region"){
            const cut=from.dimensions;
            const ids=mappedCells;
            if(d.title8!==cut.cutLabel || d.cutContribution!==cut.cutValue ||
              !Array.isArray(ids) || !ids.length || ids.length!==cut.cutCells?.length ||
              JSON.stringify(ids)!==JSON.stringify(d.ids8))return fail();
          }
        }
        transfer.current="open";
        setReady(true);
        clearTimeout(timeout);
      }
      const value=String(resultValue);
      const id=JSON.stringify([expression,method,resultValue,locator]);
      if(msg.example===true)return setExample({expression,method,resultValue,locator});
      // v14 supplies a local focus only. No identity, rights, URLs, findings,
      // Journey writes or decisions are accepted from the isolated document.
      const next={entityId:value,entityType:"number",expression,method,resultValue,locator,
        sourceRef:"heichal-v14",focusKind:"calculation"};
      // Refresh even on scroll. Keep the complete lab point in the original
      // ephemeral slot, never in a share address or persistent Journey.
      view?.remember("heichal",entryKey,{point,sourceEntry,origin:anchor.current,selection:next});
      if(last===id)return;
      last=id;
      select(next);
      update.current?.(focusPatch(context.current,{value:next,href:location.pathname+location.search,entry:entryKey,
        room:labTitle,carried:arrival.carried || !!anchor.current,returnTo:anchor.current,dimensions:{labKind:id20,labSelection:locator}}));
    }
    window.addEventListener("message",onTotal);
    return ()=>{clearTimeout(timeout);window.removeEventListener("message",onTotal)};
  },[lab,entryKey,view,sourceEntry]);
  // The place of the head is kept from the first frame: a room of a word always holds a number, and the room of the Tanakh holds a verse.
  const counts=["letters","space","cross","math"].includes(activity), holds=activity==="tanakh";
  const shown=ready ? selection || example : null, total=shown?.resultValue ?? null;
  const blessing=v20 && activity==="cross" && !selection && !sourceEntry && !cached?.point && !arrival.held?.word, blessed=React.useRef(blessing);
  // The first word that is written takes the example away, and its own number stands at the head of the room.
  React.useLayoutEffect(()=>{if(blessed.current && !blessing && selection)window.scrollTo({top:0,behavior:"instant"});blessed.current=blessing},[blessing]); // eslint-disable-line react-hooks/exhaustive-deps

  if (v20 && id20 === "methods" && labOpen(id20)) return <React.Suspense fallback={<CanonicalProgress compact title="פותחים את מעבדת הגילוי" />}><MethodsLab /></React.Suspense>;
  if (lab) return <section className="r29 hall-lab" data-family={wing20.royal||undefined} aria-labelledby="hall-lab-title" style={{...hallVars(light),"--lab-ink":ROOM[light].ink}}>
    {/* The room writes its own name inside its document; the page still needs one heading of its own. */}
    <h1 id="hall-lab-title" className="hall-lab-title">{labTitle}</h1>
    {v20 && <Steps2029 label="בין חדרי האגף" {...around(labsBeside(id20,locks).map(r=>({id:r.id,title:r.title.split(" · ")[0]})),id20,id=>shell.go(labHref(id,gate),{state:hallState}))} first="החדר הראשון" last="החדר האחרון">
      <div className="hall-beside"><Link className="r29-btn is-quiet" state={hallState} aria-label={"חזרה אל "+wing20.title} to={wingHref(wing20,gate)}>{wing20.title}</Link>{!counts && !holds && <HallRow2029 title={labTitle+" · היכל המחקר"}/>}</div></Steps2029>}
    {v20 && <HallFamily2029 at={id20} counted={total!=null && selection ? {method:selection.method,expression:view?.read("heichal",entryKey)?.point?.context?.dimensions?.word8 || selection.expression} : null} gate={gate} state={hallState} locks={locks}/>}
    {!origin && !v20 && <Link className="r29-btn is-quiet" state={{labFrom:location.state?.labFrom,sodResearchIntent:"continue"}} to={gate}>חזרה להיכל</Link>}
    {/* One head for every room: the five actions of the number page, the dial of the number and its doors. A room without a number keeps what stands open in it. */}
    {blessing ? <HallKeep2029 key="blessing" still value={CROSS_EXAMPLE} title={labTitle+" · היכל המחקר"} stage={<div className="hall-example"><React.Suspense fallback={<CanonicalProgress compact title="פותחים את הדוגמה" />}><BirkatCrossing /></React.Suspense></div>}/>
      : total!=null ? <HallKeep2029 key={shown.locator} still value={shown} root={source?.root ?? (origin?.subject?.type==="number" ? Number(origin.subject.id) : undefined)}
      partial={Boolean(selection && view?.read("heichal",entryKey)?.point?.context?.dimensions?.ids8?.length) && !shown.locator.endsWith("/all")} enter={openResult} title={labTitle+" · היכל המחקר"}/>
      : v20 && held?.lab===id20 && held.thing ? <HallKeep2029 thing={held.thing} at={held.at} title={labTitle+" · היכל המחקר"}/>
      : v20 && (counts || holds) && <div className="hall-wait" data-counts={counts||undefined}>{ready && arrived && !counts && <HallRow2029 title={labTitle+" · היכל המחקר"}/>}</div>}
    {/* What the room is doing stands over the empty document and takes no line of its own, so nothing moves when the document arrives. */}
    <div className="hall-opening">{!arrived ? <CanonicalProgress compact title={"פותחים את "+labTitle} /> : (notice || !ready) && <p role="status">{notice || "מאמת את הבחירה בהיכל…"}</p>}</div>
    <iframe key={activity} ref={frame} aria-hidden={!ready} tabIndex={ready ? undefined : -1} style={{...(height && {height}),...(!(ready && arrived) && {opacity:0,pointerEvents:"none"})}} title={labTitle} sandbox="allow-scripts allow-forms"
      src={v20 ? "/royal337/heichal-"+(OWNER_HALL ? "v20" : "lab")+".html?activity="+activity : "/royal337/heichal-v14.html"} onLoad={()=>{
        setTimeout(()=>setLate(true),4000);
        const point=view?.read("heichal",entryKey)?.point;
        sync();
        if(["letters","space"].includes(activity)){const paper=frame.current.contentWindow;import("../components/heichal/methodSeals.js").then(m=>paper.postMessage({kind:"hall-seals",seals:m.methodSeals()},"*")).catch(()=>{})}
        if(point) frame.current.contentWindow.postMessage({kind:"v14-restore",point},"*");
        else if(source) frame.current.contentWindow.postMessage({kind:"royal-seed",
          expression:source.text,method:source.key,label:methodLabel(source.key),branch:source.choice?.branch,
          cutLabel:origin?.dimensions?.cutLabel,cells:origin?.dimensions?.cutCells,
          cut:origin?.dimensions?.cutValue,result:origin?.selection?.resultValue},"*");
        else {
          const carry=arrival.held, at=arrival.at.startsWith("tanakh:") ? arrival.at : "";
          frame.current.contentWindow.postMessage({kind:"royal-ready"},"*");
          if(["letters","space","cross","math"].includes(activity) ? carry?.word : activity==="tanakh" && (carry?.word || at))
            frame.current.contentWindow.postMessage({kind:"royal-subject",alone:true,space:activity,word:carry?.word,method:carry?.method,locator:carry?.locator,at},"*");
        }
      }}/>
  </section>;
  if(v20)return <Hall20 go={shell.go} openWorkspace={shell.openWorkspace}/>;
  return <section className="r29 hall-gate">
    <h1>היכל המחקר</h1>
    <img alt="" src="/royal337/portal.webp"/>
    <h2 id="hall-gematria">מעבדת הגימטריה המלכותית</h2>
    <p>פתיחת אותיות, מילויים, חתכים ומבנים</p>
    <Link to={gate+"&lab=gematria"} className="r29-btn is-primary" onClick={event=>{
      if (!OWNER_HALL || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      shell.go(gate+"&lab=gematria");
    }}>כניסה למעבדה</Link>
    <h3 id="hall-gates">שערים בבנייה</h3>
    <ul>{ACTIONS.filter(a=>!a.live).map(a=><li key={a.id}>{a.label}</li>)}</ul>
  </section>;
}
