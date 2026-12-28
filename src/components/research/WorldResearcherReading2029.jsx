import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import WaitingLine from "../WaitingLine.jsx";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { messageTarget } from "../../lib/research/worldReaderActions2029.js";
import { spatialSurfaceHref } from "../../lib/research/worldSpatialAddress2029.js";
import { ZVI_READINGS, readZviLens2029, readResearchStory, readingEchoes, readingSourceHref, contributorReadingMap, readingHref, readingPosition, readEditorialFindings, researcherGuideHref } from "../../lib/research/worldResearcherReading2029.js";
import TreeWalk2029 from "../tree2029/TreeWalk2029.jsx";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { departEntry, holdPlace, readAnchor, returnDecision, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { contributorSourceLibraryHref } from "../../lib/research/worldContributorSourceLocator.js";
import "../experience2029/royal2029.css";
import "./realityTreasury2029.css";
import "./worldRealm2029.css";

export function ZviReading({ lens, go, embedded = false }) {
  const entry = useRef(null), location = useLocation();
  useEffect(() => {
    if (embedded || returnDecision().returning) return undefined;
    const frame = requestAnimationFrame(() => {
      entry.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const [data, setData] = useState(null), [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const [{ fetchWorldPublicFindingById }, { sourcePassageDigest }, { METHODS, normalizeForCalc }] = await Promise.all([
        import("../../lib/research/worldPublicFindingReader.js"), import("../../lib/research/contributorSourcePassages.js"),
        import("../../lib/gematria.js"),
      ]);
      const proof = await readZviLens2029(lens, fetchWorldPublicFindingById, sourcePassageDigest);
      if (!active) return;
      const values = proof.complete && lens.values ? lens.lines.map((line, n) => {
        const method = METHODS.find(item => item.key === (lens.methods?.[n] ?? "רגיל"));
        return { value: method.fn(normalizeForCalc(line)), method: method.key };
      }) : null;
      setData({ ...proof, values });
    };
    load().catch(() => active && setData({ error: true }));
    return () => { active = false; };
  }, [lens, attempt]);
  const place = location.pathname + location.search + location.hash;
  const focus = (id) => { if (id !== lens.id) go(id); };
  const nextReading = ZVI_READINGS.find(item => item.id === lens.continuation);
  const state = worldReturnLinkState(place);
  const evidence = (
    <article id={"world-zvi-" + lens.id} data-world-return-anchor aria-busy={!data}>
      {!data ? <CanonicalProgress compact title="פותח את הממצאים והמקורות" /> : data.error ?
        <p role="alert">הקריאה נקטעה. <button type="button" data-action-id="world.readingretry" className="r29-btn is-quiet" onClick={() => { setData(null); retry(n => n + 1); }}>טעינה חוזרת של הקריאה</button></p> :
        <>
          {data.complete ? <>
            {lens.station ? <p className="wr29-quiet">מכפרה לנחמה · חלק {lens.station} מתוך 5</p> : null}
            <h3>{lens.question}</h3>
            <p className="wr29-quiet">{lens.citation}</p>
            <div className="wr29-verse">
              {lens.lines.map((line, n) => <div key={line + n}>
                {data.values ? <>{lens.methods ? <small>{data.values[n].method}</small> : null}<GemExpression2029 phrase={line} method={data.values[n].method} value={data.values[n].value} />
                  <GemValue2029 className="r29-medal" value={data.values[n].value} phrase={line} method={data.values[n].method}><bdi>{data.values[n].value}</bdi></GemValue2029></>
                  : <bdi>{line}</bdi>}
              </div>)}
            </div>
            {data.values ? <p className="wr29-quiet">{lens.methods ? "השוואת שיטות" : "גימטריה רגילה"} · חושב במנוע האתר</p> : null}
            <p className="wr29-reading-note">{lens.note}</p>
            {nextReading ? <div className="wr29-doors">
              <Link to={"/world?room=topics&zvi=" + nextReading.id}>בהמשך הדרשה · {nextReading.question}</Link>
            </div> : null}
          </> : <p>ההשוואה אינה זמינה כרגע. אפשר להמשיך אל המקורות הזמינים בספרייה.</p>}
          {data.rows.length ? <section className="wr29-witness" aria-label="הממצאים ומקורותיהם">
            <h4>{data.sources.length === 1 ? "הודעת מקור אחת" : "שתי הודעות מקור"}</h4>
            <div className="wr29-doors">
              {data.sources.map(({ row, label, sourceHref }) => <Link key={row.sourceRef} state={state} to={sourceHref}>
                {data.sources.length === 1 ? "פתיחת מקור בספריית צבי" : "למקור · " + label}</Link>)}
            </div>
            <p className="wr29-quiet">ממצאים שחולצו מההודעות · לעיון במחקר ובאימות</p>
            <div className="wr29-doors">{data.rows.map(({ row, label }) =>
              <Link key={row.sourceId} state={state} to={row.canonicalFindingHref}>ממצא · {label}</Link>)}</div>
          </section> : null}
        </>}
    </article>
  );
  if (embedded) return evidence;
  return <div ref={entry} className="r29 tr29 wr29 wr29-reading" dir="rtl" data-tree="yes" data-world-return-pending={!data ? "reading" : undefined}>
    <nav className="wr29-doors" aria-label="מקום הקריאה">
      <Link to={researcherGuideHref}>לכל האוצר של צבי</Link>
      <Link to={researcherGuideHref + "#guide-methods"}>שיטות המחקר</Link>
      <Link to="/world?room=topics">שערי הנושאים</Link>
      <Link to={contributorSourceLibraryHref("tzvi-opoc")} state={state}>ספריית צבי</Link>
    </nav>
    <h2>אוצר צבי</h2>
    <nav className="wr29-inner" aria-label="ענפי המחקר של צבי">
      {ZVI_READINGS.map(item => <Link key={item.id} to={"/world?room=topics&zvi=" + item.id}
        aria-current={lens === item ? "page" : undefined}>{item.title}</Link>)}
    </nav>
    {evidence}
    <TreeWalk2029 label="מעבר בין קריאות באוצר צבי" walk={ZVI_READINGS} here={lens.id} go={focus} />
  </div>;
}

const HallHandoff = React.lazy(() => import("./WorldHeichalHandoff2029.jsx"));
const SourceActions = React.lazy(() => import("./WorldResearchActions2029.jsx"));

function LinkedFindings({ page, state }) {
  const [resolved, setResolved] = useState(null);
  useEffect(() => {
    let active = true;
    import("../../lib/research/worldPublicFindingReader.js")
      .then(({ fetchWorldPublicFindingById }) => readEditorialFindings(page, fetchWorldPublicFindingById))
      .then(rows => { if (active) setResolved(rows); }, () => { if (active) setResolved([]); });
    return () => { active = false; };
  }, [page]);
  if (!resolved) return <WaitingLine>מאתר את הממצאים בהודעות המקור</WaitingLine>;
  return <section className="wr29-witness" aria-label="ממצאים בקריאה הזאת">
    <h4>מן ההודעה אל הממצא</h4>
    {resolved.map(row => <p key={row.sourceId} className="wr29-reading-note">
      <Link state={state} to={row.canonicalFindingHref}>{row.originalStatement || row.statement}</Link>
    </p>)}
    {resolved.length !== page.claims.length ? <p role="status">חלק מהממצאים אינם זמינים כרגע. המקורות הזמינים מופיעים בהמשך.</p> : null}
  </section>;
}

function ResearchStory({ page, items, base, state, restoreId }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    async function resolve() {
      const [{ sourcePassageDigest }, engine] = await Promise.all([
        import("../../lib/research/contributorSourcePassages.js"),
        page.story.lines?.length ? import("../../lib/gematria.js") : null,
      ]);
      return readResearchStory(page, sourcePassageDigest, engine);
    }
    resolve().then(data => { if (active) setResult({ page, data }); })
      .catch(() => { if (active) setResult({ page, data: null }); });
    return () => { active = false; };
  }, [page]);
  const matches = useMemo(() => result?.page === page && result.data ? readingEchoes(items, page) : [], [result, page, items]);
  if (result?.page !== page) return <WaitingLine className="wr29-quiet">בודק את נוסח המקורות</WaitingLine>;
  if (!result.data) return <><p role="status">לא ניתן לאמת כעת את נוסח הקריאה. אפשר לעיין במקורות הזמינים בהמשך.</p>
    {page.methodGroup ? <ReadingSources page={page} state={state} /> : null}</>;
  const { text, lines, plate } = result.data;
  const ordinary = lines.every(line => line.method === "רגיל");
  return <><section className="wr29-story" aria-label="מהלך המחקר">
    {plate ? <figure className="wr29-plate">
      <Link to={readingSourceHref(plate.item)} id={"plate-" + plate.item.id} state={state} data-world-return-anchor>
        <img src={plate.item.mediaUrl} alt={plate.caption} decoding="async" />
        <span>לתמונה בהודעת המקור</span>
      </Link>
    </figure> : null}
    <h3>{page.methodGroup || "מהלך המחקר"}</h3>
    <p className="wr29-quiet">קריאה מערכתית · דברי החוקר במקור בהמשך</p>
    {plate ? <p className="wr29-quiet">{plate.caption}</p> : null}
    <p className="wr29-reading-note">{text}</p>
    {lines.length ? <>
      <h4>{ordinary ? "בדיקת הנוסח · גימטריה רגילה" : "בדיקת הנוסח לפי השיטה"}</h4>
      <div className="wr29-verse">{lines.map(({ phrase, method, value, claim, citation }) =>
        <React.Fragment key={method + ":" + phrase}>
          {!ordinary ? <p className="wr29-quiet">{method}</p> : null}
          <div>
            <GemExpression2029 phrase={phrase} method={method} value={value} />
            <GemValue2029 className="r29-medal" value={value} phrase={phrase} method={method}><bdi>{value}</bdi></GemValue2029>
          </div>
          {citation ? <p className="wr29-quiet">{citation} · במקור {claim}{claim !== value ? " · הפער בבירור" : ""}</p> : null}
        </React.Fragment>)}</div>
    </> : null}
    {page.connections.length ? <nav className="wr29-doors" aria-label="המשך לפי תוכן המחקר">
      {page.connections.map(peer => <Link key={peer.id} to={readingHref(base, null, peer.id)}>{peer.name}</Link>)}
    </nav> : null}
    {matches.length ? <details className="wr29-map" open={matches.some(x => "echo-" + x.item.id === restoreId)}>
      <summary>אותה לשון במקורות נוספים · {matches.length}</summary>
      <p className="wr29-quiet">המילים חוזרות גם כאן. כל מופע נקרא בהקשר שלו.</p>
      <nav className="wr29-titles" aria-label="מופעים לשוניים נוספים">{matches.map(({ item, cue }) =>
        <Link key={item.id} state={state} to={readingSourceHref(item)} data-world-return-anchor id={"echo-" + item.id}>
          ״{cue}״ · {item.title} · {formatFullContentCardDate(item.date)?.gregorian}
        </Link>)}</nav>
    </details> : null}
  </section>
  {page.methodGroup ? <ReadingSources page={page} state={state} illustrated={plate?.item} /> : null}</>;
}

function ReadingSources({ page, state, illustrated }) {
  const witness = page.post || page.sources[0];
  return <section className="wr29-witness" aria-label="מקורות והמשך מחקר">
    {page.topics.length || page.post || page.model ? <nav className="wr29-doors" aria-label="בהקשר הרחב">
      {page.topics.map(item => <Link key={item.id} state={state} to={item.href}>לנושא בעולם · {item.title}</Link>)}
      {page.post ? <Link state={state} to={page.post.href}>למאמר · {page.post.title}</Link> : null}
      {page.model ? <Link state={state} to={spatialSurfaceHref({ search: "", hash: "" }, page.model, true)}>למבנה ולפעולות במרחב</Link> : null}
    </nav> : null}
    {page.model && witness?.sourceRef ? <React.Suspense fallback={<WaitingLine>בודק את הזמינות בהיכל</WaitingLine>}>
      <HallHandoff id={witness.sourceRef} type="source" sourceRef={witness.sourceRef} label={page.name}
        labelAction="המשך מחקר המבנה בהיכל" returnAnchor={"reading-" + page.id} className="r29-btn is-quiet" />
    </React.Suspense> : null}
    {page.sources.length ? <h4>במילים של הכותב</h4> : null}
    {page.sources.map(item => <div className="wr29-original" key={item.id}>
      {item.summary ? <blockquote dir="auto">{item.summary}</blockquote> : null}
      {item !== illustrated && item.media && item.mediaUrl && !/\.(mov|mp4|webm|m4v)([?#]|$)/i.test(item.mediaUrl) && item.mediaType !== "video"
        ? <Link id={"image-" + item.id} data-world-return-anchor to={readingSourceHref(item)} state={state}><img src={item.mediaThumb || item.mediaUrl} alt={item.title} loading="lazy" /></Link> : null}
      <div className="wr29-doors">
        <Link id={"message-" + item.id} data-world-return-anchor to={readingSourceHref(item)} state={state}>למקור המלא · {item.title} · {formatFullContentCardDate(item.date)?.gregorian}</Link>
        {item.href !== readingSourceHref(item) ? <Link id={"shelf-" + item.id} data-world-return-anchor to={item.href} state={state}>למיקום בספרייה</Link> : null}
      </div>
      <React.Suspense fallback={<WaitingLine>בודק אילו פעולות זמינות</WaitingLine>}><SourceActions target={messageTarget(item.sourceRef, { readingKind: "published", at: item.date })} /></React.Suspense>
    </div>)}
  </section>;
}

// Same royal reading as the World. The writer page supplies the admitted catalogue and
// its existing source, activity, search and archive controls. No second fetch of the catalogue.
export function ResearcherReading2029({ view, sections, archive, children }) {
  const location = useLocation(), params = new URLSearchParams(location.search);
  const map = useMemo(() => contributorReadingMap(view), [view]);
  const { path, page, walk, reading, method, missing } = readingPosition(map, location.search);
  const base = view.canonicalHref;
  const link = (id, lens) => readingHref(base, path?.id, id, lens, Boolean(method));
  const address = location.pathname + location.search + location.hash;
  const state = worldReturnLinkState(address);
  // The source reader POPs only to /world. Its explicit return link to a writer
  // creates a new entry instead. Match that exact round trip, scoped to this
  // URL and history index. Native Back is already owned by useReturnPlace.
  const returnSlot = index => "writer-reading:" + address + ":" + index;
  const leave = event => {
    const link = event.target.closest?.("a[href]");
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !link || !link.getAttribute("href").startsWith("/world?") || state.worldReturnIndex === null) return;
    departEntry(returnSlot(state.worldReturnIndex + 2), window.scrollY, readAnchor(link));
  };
  const current = walk.indexOf(page);
  const opening = view.opening && base === researcherGuideHref && !params.has("folio") && !params.has("path") && !params.has("via") && !location.hash;
  const active = opening ? ZVI_READINGS[0] : reading;
  const firstRead = opening || active === ZVI_READINGS[0];
  const place = location.pathname + location.search;
  const indexLink = (section, label) => <Link to={place + section}
    aria-current={location.hash === section ? "location" : undefined}>{label}</Link>;
  const jump = <nav className="wr29-doors wr29-skip" aria-label="דרכי כניסה לאוצר">
    {map.methods.length ? indexLink("#guide-methods", "שיטות המחקר") : null}
    {map.paths.length ? indexLink("#guide-paths", "נושאים") : null}
    {map.leaves.length ? indexLink("#guide-secrets", "סודות") : null}
    {indexLink("#guide-material", "כל החומר")}
  </nav>;
  const heading = useRef(null);
  useEffect(() => {
    if (archive || view.opening || returnDecision().returning) return;
    const saved = returnDecision(returnSlot(state.worldReturnIndex));
    if (saved.returning && saved.anchor) {
      return holdPlace(saved.top ?? NaN, { anchor: saved.anchor, settled: () => !heading.current?.querySelector("[aria-busy=true]") });
    }
    if (["#guide-methods", "#guide-paths", "#guide-secrets", "#guide-material"].includes(location.hash)) {
      // The chapter above the index revalidates its sources after navigation.
      // Anchor the requested section, even if its initial offset is still provisional.
      const target = document.getElementById(location.hash.slice(1));
      if (!target) return;
      if (target.id === "guide-secrets") target.open = true;
      target.focus({ preventScroll: true });
      const base = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      target.scrollIntoView({ block: "start", behavior: "instant" });
      return holdPlace(NaN, {
        anchor: { id: target.id, base },
        settled: () => !heading.current?.querySelector("[aria-busy=true]"),
      });
    }
    if (!params.has("folio") && !params.has("path") && location.hash !== "#" + heading.current?.id) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [location.key, view.opening, archive, location.hash]);
  const doors = <nav className="wr29-doors wr29-material" aria-label="סוגי החומר">
    {sections.map(([key, label]) => <Link key={key} to={base + "?section=" + key}
      aria-current={archive && params.get("section") === key && !params.has("kind") ? "page" : undefined}>{key === "all" ? "כל החומר" : label}</Link>)}
    {view.items.some(x => x.id.startsWith("insight:")) ? <Link aria-current={params.get("kind") === "insight" ? "page" : undefined} to={base + "?section=all&kind=insight"}>תובנות</Link> : null}
    {view.worldHref ? <Link to={view.worldHref} state={state}>ספריית המקורות</Link> : null}
  </nav>;
  if (archive) return <><div className="r29 tr29 wr29 wr29-reading wr29-guide">
    <nav className="wr29-doors"><Link to={base}>לענפי המחקר של {view.profile.name}</Link>
      {params.get("section") === "all" && params.get("kind") === "insight" ? <Link to={base + "?section=findings"}>לכל הממצאים</Link> : null}
    </nav>{doors}
  </div>{children}</>;
  return <div className="r29 tr29 wr29 wr29-reading wr29-guide" onClickCapture={leave} data-world-return-pending={view.opening ? "reading" : undefined}>
    <div className="wr29-chapter" ref={heading} tabIndex={-1} id={"reading-" + (page?.id || "start")} data-world-return-anchor>
      {opening ? <div className="wr29-opening-index"><WaitingLine as="span">מכין את מפתח המחקר</WaitingLine></div>
        : !view.opening && !params.has("folio") && !params.has("path") ? jump : null}
      {view.opening && !opening ? children : missing ? <p role="status">הקריאה המבוקשת אינה זמינה כאן. <Link to={base}>לחזרה לתחילת האוצר</Link></p> :
        active || page ? <>
          <h2>{firstRead ? "מן הרחמים אל האור" : page.name}</h2>
          {!firstRead ? <p className="wr29-quiet">{page?.open ? "שאלה פתוחה · " : ""}{page?.id.startsWith("topic:") ? "נושא בעולם" : "קריאה במחקר"} · {view.profile.name}</p> : null}
          {page?.lead && !opening && !firstRead ? <p className="wr29-reading-note">{page.lead}</p> : null}
          {!view.opening && (params.has("folio") || params.has("path")) ? jump : null}
          {method ? <p className="wr29-quiet">שיטת מחקר · {method.name} · {current + 1} מתוך {walk.length}</p> : null}
          {active ? <ZviReading embedded key={active.id} lens={active} /> : null}
          {page?.readings.length > 1 && !opening ? <nav className="wr29-doors" aria-label="מהלכי הקריאה">
            {page.readings.map(item => <Link to={link(page.id, item.id)} key={item.id} aria-current={active === item ? "page" : undefined}>{item.title}</Link>)}
          </nav> : null}
          {page?.story && !opening ? <ResearchStory key={"story-" + page.id} page={page} items={view.items} base={base} state={state}
            restoreId={returnDecision().anchor?.id || returnDecision(returnSlot(state.worldReturnIndex)).anchor?.id} /> : null}
          {page?.claims?.length ? <LinkedFindings key={"findings-" + page.id} page={page} state={state} /> : null}
          {page && !opening && !page.methodGroup ? <ReadingSources page={page} state={state} /> : null}
        </> : map.initial ? <>
          <h2>{map.initial.title}</h2>
          <p className="wr29-reading-note">{map.initial.summary || map.initial.reason}</p>
          <div className="wr29-doors"><Link state={state} to={map.initial.href}>{map.initial.linkLabel || "לקריאה במקור"}</Link></div>
        </> : null}
    </div>
    {view.opening ? (opening ? children : null) : <>
      {current >= 0 && walk.length > 1 ? <nav className="wr29-doors wr29-next" aria-label="המשך הקריאה">
        {current > 0 ? <Link to={link(walk[current - 1].id)}>הקודם · {walk[current - 1].name}</Link> : null}
        {current < walk.length - 1 ? <Link to={link(walk[current + 1].id)}>הבא · {walk[current + 1].name}</Link> : null}
      </nav> : null}
      {map.methods.length ? <section id="guide-methods" className="wr29-index" tabIndex={-1} aria-labelledby="guide-methods-title">
        <h3 id="guide-methods-title">שיטות המחקר</h3>
        <p className="wr29-quiet">בחרו שיטה כדי לקרוא את המחקרים שלה ברצף, או פתחו את רשימת הקריאות ובחרו מאיפה להתחיל.</p>
        {map.methods.map(({ name, pages }) => <div className="wr29-method" key={name}>
          <Link to={readingHref(base, null, pages[0].id, null, true)} aria-current={method?.name === name ? "true" : undefined}>{name}</Link>
          <p>{pages[0].name}</p>
          {pages.length > 1 ? <details key={page?.id} open={method?.name === name}>
            <summary aria-label={"כל הקריאות בשיטה · " + pages.length + " · " + name}>כל הקריאות בשיטה · {pages.length}</summary>
            <nav className="wr29-titles" aria-label={name}>
              {pages.map(item => <Link key={item.id} aria-current={page === item ? "page" : undefined}
                to={readingHref(base, null, item.id, null, true)}>{item.name}</Link>)}
            </nav>
          </details> : null}
        </div>)}
      </section> : null}
      {map.paths.length ? <section id="guide-paths" tabIndex={-1} className="wr29-index">
        <h3>נושאים וענפי מחקר</h3>
        <nav className="wr29-doors" aria-label="ענפי המחקר">
          {map.paths.map(group => <Link key={group.id} to={readingHref(base, group.id, group.leaves[0].id)}
            aria-current={path === group ? "page" : undefined}>{group.title} · {group.leaves.length}</Link>)}
        </nav>
        <details id="guide-secrets" tabIndex={-1} key={path?.id || "all"} open={Boolean(path) || location.hash === "#guide-secrets"}>
          <summary>{path?.title || "סודות וממצאים"} · {(path?.leaves || map.leaves).length} קריאות</summary>
          <nav className="wr29-titles" aria-label="מפתח הקריאות">{(path?.leaves || map.leaves).map(item =>
            <Link key={item.id} state={state} id={"folio-" + item.id} data-world-return-anchor to={readingHref(base, path?.id, item.id)}
              aria-current={page === item ? "page" : undefined}>{item.name}{item.open ? " · בבירור" : ""}</Link>)}</nav>
        </details>
        {path ? <div className="wr29-doors"><Link to={base}>לכל הענפים</Link></div> : null}
      </section> : null}
      {map.readings.length ? <nav className="wr29-doors" aria-label="קריאות מודרכות">
        {map.readings.map(item => <Link key={item.id} to={"/world?room=topics&zvi=" + item.id} state={state}>{item.title}</Link>)}
      </nav> : null}
      <h3 id="guide-material" tabIndex={-1}>חומרי המחקר</h3>{doors}{children}
    </>}
  </div>;
}
