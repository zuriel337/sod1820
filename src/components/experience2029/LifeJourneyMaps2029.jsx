import React, { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import { formatTanakhRef } from "../../lib/presentation/canonicalPresentation.js";
import { buildLifeJourneyMaps } from "../../lib/research/lifeJourneyMaps.js";
import LifeJourneyTree2029 from "./LifeJourneyTree2029.jsx";
import LifeJourneyAtlas2029 from "./LifeJourneyAtlas2029.jsx";
import LifeJourneyHints2029 from "./LifeJourneyHints2029.jsx";
import "./life-journey-maps-2029.css";
import { GemValue2029 } from "./GemOperand2029.jsx";

const loadBirthMapStudio2029 = () => import("./BirthMapStudio2029.jsx");
const loadLifeJourneyTimeMap2029 = () => import("./LifeJourneyTimeMap2029.jsx");
const BirthMapStudio2029 = lazy(loadBirthMapStudio2029);
const LifeJourneyTimeMap2029 = lazy(loadLifeJourneyTimeMap2029);
const LifeJourneyPicture2029 = lazy(() => import("./LifeJourneyPicture2029.jsx"));

const MAP_TABS = Object.freeze([
  { id: "summary", label: "התמונה שלי" },
  { id: "overview", label: "מפת־על" },
  { id: "matrix", label: "מטריצה" },
  { id: "generations", label: "דורות" },
  { id: "relationships", label: "קשרים" },
  { id: "convergences", label: "התכנסויות" },
  { id: "evidence", label: "עוצמות/פערים" },
  { id: "timeline", label: "ציר זמן" },
  { id: "time", label: "שערי זמן", preload: loadLifeJourneyTimeMap2029 },
  { id: "creation", label: "מפת יצירה", preload: loadBirthMapStudio2029 },
  { id: "sources", label: "מקורות" },
  { id: "coverage", label: "כיסוי" },
  { id: "hints", label: "הרמזים הפרטיים שלי" },
  { id: "path", label: "מסלול" },
]);

const PATH_STATE_LABEL = Object.freeze({
  ready: "מוכן",
  empty: "נבדק · אין תוצאה",
  waiting: "ממתין למחקר מפורש",
  available: "זמין לפתיחה",
  not_connected: "ממתין לחיבור · טרם נבדק",
});

const EVIDENCE_BAND_LABEL = Object.freeze({
  three_plus_groups: "3+ קבוצות שיטה עצמאיות",
  two_groups: "2 קבוצות שיטה עצמאיות",
  one_group: "קבוצת שיטה עצמאית אחת",
  engine_connection: "חיבור מנוע ללא ספירת קבוצות",
  not_found: "טרם נמצא חיבור מנורמל",
});

const CREATION_GROUP_LABEL = Object.freeze({ mothers: "אמות", doubles: "כפולות", simples: "פשוטות" });

function EmptyMap({ children }) {
  return <div className="person-journey-map-empty">{children}</div>;
}

function LazyMapLoading() {
  return <div className="person-journey-map-lazy-loading" role="status"><i aria-hidden="true" /><span><strong>פותח את המפה…</strong><small>הרכיב נטען רק כשצריך אותו.</small></span></div>;
}

function JourneyGuide({ data, onSelect }) {
  const complete = data.complete;
  return <section className="person-journey-guide" data-experience-capability="life-journey-guided-map-flow" aria-label="המסלול המודרך">
    <header>
      <div><small>{data.steps.map(step => step.label).join(" ← ")}</small><h4>המסלול המודרך</h4></div>
      <div className="person-journey-guide-progress" style={{ "--guide-progress": `${data.progressPercent}%` }} aria-label={`${data.completedCount} מתוך ${data.steps.length} תחנות הושלמו`}>
        <strong>{data.progressPercent}%</strong><span>{data.completedCount}/{data.steps.length}</span>
      </div>
    </header>
    <ol>{data.steps.map((step, index) => <li key={step.id} data-state={step.state}>
      <button type="button" disabled={!step.tab} onClick={() => { if (step.tab) onSelect(step.tab); }} aria-current={data.nextStep?.id === step.id ? "step" : undefined}>
        <i aria-hidden="true">{step.state === "ready" || step.state === "empty" ? "✓" : index + 1}</i>
        <span><strong>{step.label}</strong><small>{PATH_STATE_LABEL[step.state]}</small></span>
      </button>
    </li>)}</ol>
    <footer>
      <p>{complete
        ? "השרשרת המחקרית מלאה. אפשר לחזור לכל תחנה בלי להפעיל את המנוע מחדש."
        : data.nextStep ? "ההמשך פותח את התצוגה המתאימה בלבד. מחקר חדש יתחיל רק בלחיצה המפורשת באזור המחקר המשפחתי."
          : "הבדיקות הזמינות הושלמו. בדיקת רמזים ופענוח רזיאל זמינים בענף הפרטי; ELS עדיין ממתין לחיבור."}</p>
      {data.nextStep ? <button type="button" onClick={() => onSelect(data.nextStep.tab)}>המשך ל־{data.nextStep.label}</button> : <span>{complete ? "המסלול הושלם" : "המסע ממשיך — השכבות הבאות טרם נבדקו"}</span>}
    </footer>
  </section>;
}

function OverviewMap({ data, path, onSelect, showStations }) {
  const cards = [
    ["אנשים שנבחרו", data.selectedPeople],
    ["תאריכים על הציר", data.datedPeople],
    ["אנשים במטריצה", data.matrixPeople],
    ["התכנסויות", data.convergenceCount],
    ["חיבורים", data.connectionCount],
    ["קבוצות מקור", data.sourceCount],
  ];
  return <div className="person-journey-map-overview-shell">
    <JourneyGuide data={path} onSelect={onSelect} />
    <div className="person-journey-map-overview">
      {cards.map(([label, value]) => <article key={label}><strong>{value}</strong><span>{label}</span></article>)}
      <p>{data.researchReady
        ? "המפות נגזרות מאותו מחקר משפחתי שמור. מעבר בין מפות אינו מפעיל מנוע מחדש."
        : "מפת הדורות וציר הזמן כבר זמינים. המטריצה, ההתכנסויות והמקורות יתמלאו רק בלחיצה על יצירת המחקר."}</p>
    </div>
    {showStations ? <details className="person-journey-engine-layer">
      <summary>רשימת התחנות המלאה</summary>
      <PathMap data={path} />
    </details> : null}
  </div>;
}

function MatrixMap({ rows }) {
  if (!rows.length) return <EmptyMap>המטריצה תופיע לאחר הפעלת המחקר המפורש לאנשים שנבחרו.</EmptyMap>;
  return <div className="person-journey-map-table-wrap">
    <table className="person-journey-map-table">
      <thead><tr><th>אדם</th><th>ערך השם</th><th>תאריך עברי</th><th>שיטות וערכים</th><th>נקודות מפגש</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.memberRef}>
        <th scope="row">{row.name}</th>
        <td>{row.nameValue ?? "—"}</td>
        <td>{row.hebrewDate || "—"}</td>
        <td><div className="person-journey-map-chips">{row.methods.length
          ? row.methods.map(item => <span key={`${item.label}:${item.value}`}>{item.label} <b>{item.value}</b></span>)
          : <span>אין תוצאה</span>}</div></td>
        <td><div className="person-journey-map-chips">{row.crossValues.length
          ? row.crossValues.map(value => <strong key={value}><GemValue2029 value={value} /></strong>)
          : <span>לא נמצאו</span>}</div></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

function GenerationsMap({ data }) {
  if (!data.links.length && !data.unlinkedPeople.length) return <EmptyMap>אין כרגע אנשים שנבחרו למפת הדורות.</EmptyMap>;
  return <div className="person-journey-generation-map">
    {data.links.map(link => <article key={link.id}>
      <span>{link.parentName}</span><i aria-hidden="true">←</i><small>הורה של</small><i aria-hidden="true">←</i><span>{link.childName}</span>
    </article>)}
    {data.unlinkedPeople.length ? <div className="person-journey-map-unlinked">
      <small>ללא קשר דורי מוגדר במפה</small>
      <div>{data.unlinkedPeople.map(person => <span key={person.memberRef}>{person.name}</span>)}</div>
    </div> : null}
  </div>;
}

function RelationshipsMap({ rows, ready }) {
  if (!rows.length) return <EmptyMap>נדרשים לפחות שני אנשים נבחרים כדי להציג קשרים ביניהם.</EmptyMap>;
  return <div className="person-journey-relationship-map">
    {rows.map(row => <article key={row.id} data-research={row.hasResearchConnection ? "found" : "not-found"}>
      <header><strong>{row.leftName}</strong><i aria-hidden="true">↔</i><strong>{row.rightName}</strong></header>
      {row.generation ? <p>{row.generation.parentName} · הורה של · {row.generation.childName}</p> : <p>לא הוגדר קשר דורי ישיר ב־Ledger.</p>}
      {row.hasResearchConnection ? <div>
        <span>{row.leftExpressionLabel || "ביטוי"}</span><i aria-hidden="true">↔</i><span>{row.rightExpressionLabel || "ביטוי"}</span>
      </div> : null}
      <small>{row.hasResearchConnection
        ? `${EVIDENCE_BAND_LABEL[row.evidenceBand]} · ${row.expressionConnectionCount} חיבורי ביטויים`
        : ready ? "הזוג נבדק, אך לא נמצא כרגע חיבור מנורמל להצגה." : "הקשר המחקרי יתמלא רק לאחר מחקר מפורש."}</small>
    </article>)}
    <p>המפה מחברת בין הקשר המשפחתי שהוזן לבין תוצאות המנוע. היא אינה קובעת מה טיב היחסים בין האנשים.</p>
  </div>;
}

function ConvergencesMap({ rows, ready }) {
  if (!rows.length) return <EmptyMap>{ready
    ? "לא נמצאה כרגע התכנסות בין ביטויים שונים. זו אינה קביעה שאין קשר."
    : "ההתכנסויות יופיעו לאחר מחקר מפורש; בחירת בני משפחה לבדה אינה מחפשת אותם."}</EmptyMap>;
  return <div className="person-journey-convergence-map">
    {rows.map(row => <article key={row.value}>
      <strong>{row.value}</strong>
      <div>{row.participantNames.map(name => <span key={name}>{name}</span>)}</div>
      <small>{row.personCount} אנשים · {row.expressionCount} ביטויים · {row.methodGroupCount} קבוצות שיטה</small>
    </article>)}
  </div>;
}

function EvidenceMap({ data, ready }) {
  if (!data.signals.length && !data.gaps.length) return <EmptyMap>נדרשים לפחות שני אנשים כדי למפות עוצמת ראיה ופערי מחקר.</EmptyMap>;
  return <div className="person-journey-evidence-map">
    <p>“עוצמה” כאן היא מספר קבוצות השיטה העצמאיות לאחר נרמול — לא עוצמת קשר אישי. “פער” הוא רק תוצאה שטרם נמצאה.</p>
    {data.signals.length ? <section aria-label="חיבורים עם ראיה חישובית">
      <h4>ראיה חישובית שנמצאה</h4>
      <div>{data.signals.map(row => <article key={row.id} data-band={row.evidenceBand}>
        <strong>{row.leftName} ↔ {row.rightName}</strong>
        <span>{EVIDENCE_BAND_LABEL[row.evidenceBand]}</span>
        <small>{row.expressionConnectionCount} חיבורי ביטויים שנקבצו לזוג אחד</small>
      </article>)}</div>
    </section> : null}
    {data.gaps.length ? <section aria-label="פערי מחקר">
      <h4>פערי מחקר</h4>
      <div>{data.gaps.map(row => <article key={row.id} data-band="not_found">
        <strong>{row.leftName} ↔ {row.rightName}</strong>
        <span>{ready ? "טרם נמצא חיבור מנורמל" : "טרם בוצע מחקר מפורש"}</span>
        <small>אין להסיק מכך שאין קשר.</small>
      </article>)}</div>
    </section> : null}
  </div>;
}

function TimelineMap({ rows, missing, hintRows = [] }) {
  if (!rows.length && !hintRows.length) return <EmptyMap>לאנשים שנבחרו עדיין אין תאריכי לידה או תצפיות פרטיות מתוארכות.</EmptyMap>;
  return <section className="person-journey-map-timeline" data-experience-capability="life-journey-birth-timeline">
    <h4>ציר אירועי היסוד</h4>
    <p>תצוגה כרונולוגית מה־Ledger הפרטי הקיים; לא נוצר Event store חדש.</p>
    {rows.length ? <ol>{rows.map(event => <li key={event.id}>
      <time dateTime={event.dateIso} dir="ltr">{event.dateDisplay}</time>
      <i aria-hidden="true" />
      <div><strong>{event.name}</strong><span>לידה</span>{event.hebrewDate ? <small>{event.hebrewDate}</small> : null}{event.birthTime ? <small dir="ltr">שעת לידה · {event.birthTime}</small> : null}{event.birthPlace ? <small>מקום לידה · {event.birthPlace}</small> : null}</div>
    </li>)}</ol> : null}
    {missing.length ? <small className="person-journey-map-timeline-missing">ללא תאריך שמור: {missing.join(" · ")}</small> : null}
    {hintRows.length ? <section className="person-journey-map-hint-timeline" aria-label="תצפיות פרטיות מתוארכות">
      <h4>תצפיות פרטיות מתוארכות</h4>
      <p>הציר מציג מועד ושיוך שאושרו בלבד. תוכן התצפית נשאר בתוך הרמז הפרטי.</p>
      <ol>{hintRows.map(event => <li key={event.id}>
        <time dateTime={event.dateIso} dir="ltr">{event.dateDisplay}</time>
        <i aria-hidden="true" />
        <div><strong>{event.label}</strong><span>{event.hebrewDate}</span></div>
      </li>)}</ol>
    </section> : null}
  </section>;
}

function CreationMap({ data }) {
  const pageLabel = sourceRef => sourceRef.match(/#p(\d+):/)?.[1];
  return <div className="person-journey-creation-map" data-experience-capability="life-journey-sefer-yetzirah-map">
    <header>
      <div><small>ספר יצירה · הקרנה פרטית</small><h4>מפת האותיות והמערכות</h4></div>
      <span>3 · 7 · 12</span>
    </header>
    <p>המפה מסדרת את הנתונים שכבר שמורים במסע מול מסגרת מקורית מספר יצירה. היא אינה הורוסקופ ואינה קובעת אופי, גורל או “מזל אישי”.</p>

    <section className="person-journey-creation-groups" aria-label="שלוש קבוצות האותיות">
      {data.letterGroups.map(group => <article key={group.id}>
        <strong>{group.label}</strong>
        <div>{group.letters.map(letter => <span key={letter}>{letter}</span>)}</div>
        <small>ספר יצירה · עמ׳ {pageLabel(group.sourceRef)}</small>
      </article>)}
    </section>

    <section className="person-journey-creation-people" aria-label="מפת אותיות השמות">
      <h4>אותיות השמות במסע</h4>
      {data.people.map(person => <article key={person.memberRef}>
        <header><strong>{person.name}</strong><small>{person.sequence.length} אותיות</small></header>
        <div className="person-journey-creation-sequence">{person.sequence.map(item => <span key={item.id} data-group={item.group} title={CREATION_GROUP_LABEL[item.group]}>{item.letter}</span>)}</div>
        <div className="person-journey-creation-counts">
          <span>אמות <b>{person.counts.mothers}</b></span>
          <span>כפולות <b>{person.counts.doubles}</b></span>
          <span>פשוטות <b>{person.counts.simples}</b></span>
        </div>
      </article>)}
      {data.sharedLetters.length ? <div className="person-journey-creation-shared">
        <small>אותיות שמופיעות אצל לפחות שני אנשים שנבחרו</small>
        <div>{data.sharedLetters.map(item => <span key={item.letter} data-group={item.group}><b>{item.letter}</b> · {item.personCount} אנשים</span>)}</div>
      </div> : <small>לא נמצאה כרגע אות משותפת בין לפחות שני שמות שנבחרו.</small>}
    </section>

    <section className="person-journey-creation-cosmos" aria-label="מסגרות הכוכבים והחודשים בספר יצירה">
      {data.cosmicFrames.map(frame => <article key={frame.id}>
        <strong>{frame.label}</strong>
        {frame.items.length ? <div>{frame.items.map(item => <span key={item}>{item}</span>)}</div> : <p>הקשר בין הקבוצות מאומת במקור; התאמה אישית לא חושבה.</p>}
        <small>ספר יצירה · עמ׳ {pageLabel(frame.sourceRef)}</small>
      </article>)}
    </section>

    <section className="person-journey-creation-triad" aria-label="עולם שנה נפש במסע החיים">
      <article><small>עולם</small><strong>{data.triad.olam.people}</strong><span>אנשים · {data.triad.olam.relations} קשרים</span></article>
      <article><small>שנה</small><strong>{data.triad.shana.datedPeople}</strong><span>תאריכים שמורים</span></article>
      <article><small>נפש</small><strong>{data.triad.nefesh.namedPeople}</strong><span>שמות שמופו לאותיות</span></article>
    </section>

    <section className="person-journey-creation-births" aria-label="עוגני לידה שמורים">
      <h4>עוגני הלידה</h4>
      {data.birthAnchors.map(item => <article key={item.memberRef}>
        <strong>{item.name}</strong>
        <span>{item.hebrewDate || "תאריך עברי חסר"}</span>
        <small>{item.birthTime ? `שעת לידה · ${item.birthTime}` : "שעת לידה חסרה"}</small>
        <small>{item.birthPlace ? `מקום לידה · ${item.birthPlace}` : "מקום לידה חסר"}</small>
      </article>)}
    </section>

    <footer>מפת השמיים ו־Human Design מופעלים ידנית בסטודיו בלבד. אזור זמן וקואורדינטות מוזנים במפורש, נשארים בזיכרון המסך ואינם מוסקים ממקום הלידה.</footer>
  </div>;
}

function SourcesMap({ data, ready }) {
  if (!data.members.length && !data.numbers.length) return <EmptyMap>{ready
    ? "שכבת המקורות לא החזירה כרגע פסוק או ביטוי להצגה."
    : "מפת המקורות תיבנה רק לאחר מחקר מפורש, ללא ELS וללא חיפוש אוטומטי."}</EmptyMap>;
  return <div className="person-journey-source-map">
    {data.members.map(member => <article key={member.memberRef}>
      <strong>{member.name}</strong>
      <div>{member.verses.map(verse => <span key={verse.id || verse.ref}>{formatTanakhRef(verse.ref)}</span>)}</div>
      <small>{member.trackCount} מסלולי מקור עם תוצאה</small>
    </article>)}
    {data.numbers.map(source => <article key={source.value}>
      <strong>{source.value}</strong>
      <div>{source.phrases.map(phrase => <span key={phrase}>{phrase}</span>)}</div>
      <small>התאמות־ערך מהמאגר הקנוני</small>
    </article>)}
  </div>;
}

function CoverageMap({ rows, ready }) {
  if (!rows.length) return <EmptyMap>אין אנשים נבחרים למפת הכיסוי.</EmptyMap>;
  return <div className="person-journey-coverage-map">
    {rows.map(row => <article key={row.memberRef}>
      <header><strong>{row.name}</strong><span>{row.researchReady ? "נבדק" : ready ? "חלקי" : "ממתין"}</span></header>
      <dl>
        <div><dt>תאריך</dt><dd>{row.hasBirthdate ? "קיים" : "חסר"}</dd></div>
        <div><dt>שיטות</dt><dd>{row.methodCount}</dd></div>
        <div><dt>התכנסויות</dt><dd>{row.convergenceCount}</dd></div>
        <div><dt>פסוקים</dt><dd>{row.verseCount}</dd></div>
        <div><dt>מסלולי מקור</dt><dd>{row.sourceTrackCount}</dd></div>
        <div><dt>זוגות עם חיבור</dt><dd>{row.researchedRelationshipCount}/{row.relationshipCount}</dd></div>
      </dl>
    </article>)}
    <p>כיסוי מציין מה נבדק ומה חסר. הוא אינו ציון איכות לאדם ואינו משלים נתונים שלא נשמרו.</p>
  </div>;
}

function PathMap({ data }) {
  return <div className="person-journey-path-map">
    <ol>{data.steps.map((step, index) => <li key={step.id} data-state={step.state}>
      <i>{index + 1}</i><div><strong>{step.label}</strong><small>{PATH_STATE_LABEL[step.state]}</small></div>
    </li>)}</ol>
    <p>{data.saved
      ? `מסלול המחקר הקיים מזוהה ונשמר${data.position != null ? ` · מיקום ${data.position}` : ""}.`
      : "המעברים משתמשים ב־Research Context ובחזרה המדויקת הקיימים; לא נוצר Journey store נוסף."}</p>
  </div>;
}

function MapPanel({ active, atlasMode, projection, hintState, hintUserId, onSaveHint, onRefreshHints, hintInvestigations, onInvestigateHint, onExplainHint, onSelect, onBirthCalculationChange, birthReflections, birthFocus, focusedMemberRef, onPersonFocus }) {
  if (active === "matrix") return <MatrixMap rows={projection.matrix} />;
  if (active === "generations") return <GenerationsMap data={projection.generations} />;
  if (active === "relationships") return <RelationshipsMap rows={projection.relationships} ready={projection.overview.researchReady} />;
  if (active === "convergences") return <ConvergencesMap rows={projection.convergences} ready={projection.overview.researchReady} />;
  if (active === "evidence") return <EvidenceMap data={projection.evidence} ready={projection.overview.researchReady} />;
  if (active === "timeline") return <TimelineMap rows={projection.timeline} missing={projection.timelineMissing} hintRows={projection.hintTimeline} />;
  if (active === "time") return <LifeJourneyTimeMap2029 key={focusedMemberRef} data={projection.timeMap} initialMemberRef={focusedMemberRef} onPersonFocus={onPersonFocus} />;
  if (active === "creation") return <BirthMapStudio2029
    key={birthFocus.memberRef}
    data={projection.birthMap}
    initialMemberRef={birthFocus.memberRef}
    initialLens={birthFocus.lens}
    birthReflections={birthReflections}
    onReturnToPicture={() => onSelect("summary")}
    onPersonFocus={onPersonFocus}
    onLensChange={lens => onSelect("creation", { memberRef: focusedMemberRef, lens })}
    seferContent={<CreationMap data={projection.creation} />}
    onCalculationChange={onBirthCalculationChange}
  />;
  if (active === "sources") return <SourcesMap data={projection.sources} ready={projection.overview.researchReady} />;
  if (active === "coverage") return <CoverageMap rows={projection.coverage} ready={projection.overview.researchReady} />;
  if (active === "hints") return <LifeJourneyHints2029 state={hintState} members={projection.coverage} userId={hintUserId} onSave={onSaveHint} onRefresh={onRefreshHints} investigationState={hintInvestigations} onInvestigate={onInvestigateHint} onExplain={onExplainHint} onOpenTimeline={() => onSelect("timeline")} />;
  if (active === "summary") return <LifeJourneyPicture2029 data={projection.picture} summary={projection.summary} onSelect={onSelect} focusedMemberRef={focusedMemberRef} onPersonFocus={onPersonFocus}><JourneyGuide data={projection.path} onSelect={onSelect} /></LifeJourneyPicture2029>;
  if (active === "path") return <PathMap data={projection.path} />;
  return <OverviewMap data={projection.overview} path={projection.path} onSelect={onSelect} showStations={atlasMode} />;
}

export default function LifeJourneyMaps2029({ members, relations, selectedRefs, research, analysis, birthReflections, onBirthCalculationChange, context, birthTimeline, position, onPositionChange, hintState, hintUserId, onSaveHint, onRefreshHints, hintInvestigations, onInvestigateHint, onExplainHint, includeProgramBranches = false, onOpenCapability }) {
  const [localPosition, setLocalPosition] = useState({ tab: "summary", memberRef: "", lens: "spatial" });
  const currentPosition = position || localPosition;
  const active = currentPosition.tab;
  const focusedMemberRef = currentPosition.memberRef;
  const birthFocus = { memberRef: focusedMemberRef, lens: currentPosition.lens };
  const atlasMode = Boolean(includeProgramBranches && onOpenCapability);
  const [panelOpen, setPanelOpen] = useState(() => !atlasMode || active !== "summary");
  const panelRef = useRef(null);
  const atlasRef = useRef(null);
  const treeRef = useRef(null);
  const focusTarget = useRef(null);
  const commitPosition = next => { setLocalPosition(next); onPositionChange?.(next); };
  const focusPerson = memberRef => commitPosition({ ...currentPosition, memberRef });
  const selectMap = (tab, options) => {
    commitPosition({ ...currentPosition, tab, ...(tab === "creation" ? { lens: "spatial" } : {}), ...options });
    setPanelOpen(true);
  };
  // Atlas cards open the existing view in place and move focus there (no research starts).
  const openFromAtlas = (tab, options) => { focusTarget.current = "panel"; selectMap(tab, options); };
  const closePanel = () => { focusTarget.current = "atlas"; setPanelOpen(false); };
  const [focusTick, setFocusTick] = useState(0);
  const showTree = () => { focusTarget.current = "tree"; setFocusTick(value => value + 1); };
  useEffect(() => {
    const target = focusTarget.current;
    if (!target) return;
    focusTarget.current = null;
    const node = target === "panel" ? panelRef.current : target === "tree" ? treeRef.current : atlasRef.current;
    if (!node) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    node.scrollIntoView?.({ block: "start", behavior: reduced ? "auto" : "smooth" });
    node.focus?.({ preventScroll: true });
  }, [panelOpen, active, focusTick]);
  const id = useId();
  const projection = useMemo(() => buildLifeJourneyMaps({ members, relations, selectedRefs, research, analysis, birthReflections, context, birthTimeline, hintState, includeProgramBranches }), [members, relations, selectedRefs, research, analysis, birthReflections, context, birthTimeline, hintState, includeProgramBranches]);
  if (!projection.overview.selectedPeople) return null;
  const selfRef = members.map(member => String(member?.source_ref || "")).find(ref => /:self$/.test(ref) && projection.coverage.some(row => row.memberRef === ref));
  const effectiveFocus = projection.coverage.some(row => row.memberRef === focusedMemberRef) ? focusedMemberRef : (selfRef || projection.coverage[0]?.memberRef || "");
  const panelLabel = MAP_TABS.find(tab => tab.id === active)?.label || "";

  return <section className="person-journey-maps" data-experience-capability="life-journey-maps" aria-labelledby={`${id}-title`}>
    <header>
      <div><small>אותו מחקר · כמה תצוגות</small><h3 id={`${id}-title`}>מפות החיים</h3></div>
      <span>{projection.overview.selectedPeople} אנשים נבחרו</span>
    </header>
    <p>כל מפה היא תצוגה של ה־Ledger וה־Research Context הקיימים. מעבר בין מפות אינו מחפש שמות ואינו משנה את הממצאים.</p>
    {atlasMode ? <>
      <LifeJourneyTree2029
        ref={treeRef}
        generations={projection.generations}
        coverage={projection.coverage}
        hints={projection.synthesisPack.observations.hints}
        hintsActive={panelOpen && active === "hints"}
        focusedMemberRef={effectiveFocus}
        onFocus={focusPerson}
        onOpenHints={() => openFromAtlas("hints")}
      />
      <div ref={atlasRef} tabIndex={-1} className="person-journey-atlas-anchor">
        <LifeJourneyAtlas2029
          projection={projection}
          members={members}
          focusedMemberRef={effectiveFocus}
          position={currentPosition}
          panelOpen={panelOpen}
          onOpenMap={openFromAtlas}
          onOpenCapability={onOpenCapability}
          onShowTree={showTree}
        />
      </div>
    </> : <div className="person-journey-map-tabs" role="tablist" aria-label="סוג מפת חיים">
      {MAP_TABS.map(tab => <button
        type="button"
        role="tab"
        key={tab.id}
        id={`${id}-${tab.id}-tab`}
        aria-selected={active === tab.id}
        aria-controls={`${id}-panel`}
        tabIndex={active === tab.id ? 0 : -1}
        onMouseEnter={tab.preload}
        onFocus={tab.preload}
        onPointerDown={tab.preload}
        onClick={() => selectMap(tab.id)}
      >{tab.label}</button>)}
    </div>}
    {panelOpen ? <div
      className="person-journey-map-panel"
      id={`${id}-panel`}
      ref={panelRef}
      tabIndex={atlasMode ? -1 : undefined}
      role={atlasMode ? "region" : "tabpanel"}
      aria-label={atlasMode ? `התצוגה הפתוחה: ${panelLabel}` : undefined}
      aria-labelledby={atlasMode ? undefined : `${id}-${active}-tab`}
    >
      {atlasMode ? <div className="person-journey-map-panel-bar">
        <strong>{panelLabel}</strong>
        <button type="button" onClick={closePanel}>חזרה לאטלס</button>
      </div> : null}
      <Suspense fallback={<LazyMapLoading />}>
        <MapPanel active={active} atlasMode={atlasMode} projection={projection} hintState={hintState} hintUserId={hintUserId} onSaveHint={onSaveHint} onRefreshHints={onRefreshHints} hintInvestigations={hintInvestigations} onInvestigateHint={onInvestigateHint} onExplainHint={onExplainHint} onSelect={selectMap} onBirthCalculationChange={onBirthCalculationChange} birthReflections={birthReflections} birthFocus={birthFocus} focusedMemberRef={focusedMemberRef} onPersonFocus={focusPerson} />
      </Suspense>
    </div> : null}
    <footer>{includeProgramBranches ? "תצוגה פרטית בלבד · הרמזים הקיימים מחוברים בהפניה · ELS ממתין לחיבור · ללא Graph או store חדש" : "תצוגה פרטית בלבד · ללא ELS · ללא Graph או store חדש"}</footer>
  </section>;
}
