// "עולם הגילויים והתרומות" (ZURIEL 26.11.2026): the Home section and the pieces /stats reuses. One reader pair (lib/research/discoveryCenter2029.js), one cache,
// no counting here. A surface draws a part only when the reader gave it real data; a reader that is not available draws nothing.
// Layout follows the Dense Row Law: columns stretch to one height and are filled by their content, short items share a row, nothing is a box around one empty line.
import React, { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import {
  readDiscoveryFeed, readDiscoveryStats, discoveryModel, discoveryTotals, writerHref, numberHref, writerActivityLine,
  setFeaturedDiscovery, forgetDiscoveryReads, CONTENT_SOURCES_2029, DISCOVERY_FEED_TTL_MS, WORLD_ACTIVITY_PERIODS,
} from "../../lib/research/discoveryCenter2029.js";
// The ONE existing display of a gematria finding (letters, steps, the equation, from the canonical engine trace): loaded when the card nears the screen, never built again here.
const loadUnitGematria = () => import("./UnitGematria2029.jsx");
const UnitGematria2029 = lazy(loadUnitGematria);
import "./royal2029.css";
import "./discoveryCenter2029.css";

const dateOf = (value, mode) => recordTimeLabel(value, mode === "home" ? "relative" : "bilingual");
const fmt = n => n.toLocaleString("he-IL");

/** The two readers, once, with a reload after the admin changes the featured discovery. */
export function useDiscoveryCenter(enabled = true) {
  const [state, setState] = useState({ status: "loading", model: null, totals: null });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    let running = false, timer;
    const load = async () => {
      if (running) return;
      running = true;
      const [feed, stats] = await Promise.all([readDiscoveryFeed(), readDiscoveryStats()]);
      running = false;
      if (!live) return;
      const model = discoveryModel(feed), byType = discoveryTotals(stats);
      const totals = { byType, activityPeriods: model?.worldActivity?.periods };
      setState({ status: model || byType.length ? "ready" : "none", model, totals });
      if (model?.worldActivity && timer == null) timer = setInterval(onVisible, DISCOVERY_FEED_TTL_MS);
    };
    function onVisible() {
      if (timer != null && document.visibilityState === "visible") load();
    }
    load();
    document.addEventListener("visibilitychange", onVisible);
    return () => { live = false; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [enabled, revision]);
  const reload = () => { forgetDiscoveryReads(); setRevision(value => value + 1); };
  return { ...state, reload };
}

function DiscoveryCountTiles({ items }) {
  if (!items?.length) return null;
  return <ul className="dc29-totals" aria-label="המספרים לפי סוג">
    {items.map(item => <li key={item.key}>{item.to ? <Link to={item.to}><b>{fmt(item.value)}</b><span>{item.label}</span></Link> : <div><b>{fmt(item.value)}</b><span>{item.label}</span></div>}</li>)}
  </ul>;
}

export function DiscoveryTotals({ totals, includeActivity = true }) {
  return <>
    <DiscoveryCountTiles items={totals?.byType} />
    {includeActivity ? <DiscoveryWorldActivityStats periods={totals?.activityPeriods} /> : null}
  </>;
}

function Credit({ name, slug }) {
  if (!name) return null;
  const source = CONTENT_SOURCES_2029[name] || CONTENT_SOURCES_2029[Object.keys(CONTENT_SOURCES_2029).find(key => key.toLowerCase() === String(name).toLowerCase())];
  if (source) return <>{name} · {source}</>;
  const href = writerHref(slug);
  return <>מאת {href ? <Link to={href}>{name}</Link> : name}</>;
}

// "חדש בעולם" (ZURIEL 2.12.2026): newest first; each row is one finding with its researcher's credit, both calendars and a link to the exact finding or cipher.
// A NEW discovery and HISTORICAL material connected to the tree today are told apart in words and by badge (never by colour alone): the first carries the
// date it was approved, the second the date it was connected and, apart from it, the date of its source.
export function DiscoveryWorldActivity({ items }) {
  const [expanded, setExpanded] = useState(false);
  if (!items?.length) return null;
  return <section className="dc29-world r29 r29-hall" aria-labelledby="dc29-world-title" data-discovery-world-activity>
    <div className="dc29-head"><h3 id="dc29-world-title">חדש בעולם</h3><Link to="/stats#discovery-world-stats">לסטטיסטיקת הגילויים ←</Link></div>
    <ul className="dc29-world-list">
      {(expanded ? items : items.slice(0, 5)).map(item => <li key={item.id} data-world-activity-kind={item.kind} data-world-activity-source={item.source}>
        <Link className="dc29-world-finding" to={item.href}>
          {item.value != null ? <bdi className="dc29-n">{fmt(item.value)}</bdi> : null}
          <strong>{item.phrase}</strong>
        </Link>
        <div className="dc29-world-meta">
          <span className={`r29-badge ${item.kind === "discovery" ? "is-new" : "is-updated"}`}>{item.kindLabel}</span>
          <span>{item.typeLabel}</span>
          {item.creditName ? <span><Credit name={item.creditName} slug={item.creditSlug} /></span> : null}
        </div>
        <div className="dc29-world-dates">
          <span>{item.kind === "discovery" ? "נוסף" : "חובר לעץ"} <time dateTime={item.at}>{dateOf(item.at, "home")}</time></span>
          {item.sourceAt && item.sourceAt !== item.at ? <small>מועד המקור <time dateTime={item.sourceAt}>{dateOf(item.sourceAt, "stats")}</time></small> : null}
        </div>
      </li>)}
    </ul>
    {!expanded && items.length > 5 ? <button type="button" className="r29-btn is-quiet" onClick={() => setExpanded(true)}>
      לעוד גילויים וחיבורים
    </button> : null}
  </section>;
}

function DiscoveryWorldActivityStats({ periods }) {
  const [selected, setSelected] = useState("day");
  const choices = Object.entries(WORLD_ACTIVITY_PERIODS).filter(([key]) => periods?.[key]);
  if (!choices.length) return null;
  const current = periods[selected] ? selected : choices[0][0];
  const period = periods[current];
  return <section id="discovery-world-stats" className="dc29-world r29 r29-hall" aria-labelledby="dc29-world-stats-title">
    <h3 id="dc29-world-stats-title">גילויים וחיבורים לעץ</h3>
    <div className="dc29-world-periods" role="group" aria-label="טווח פעילות הגילויים">
      {choices.map(([key, label]) => <button className="r29-btn is-quiet" type="button" key={key}
        aria-pressed={current === key} onClick={() => setSelected(key)}>{label}</button>)}
    </div>
    <DiscoveryCountTiles items={[
      { key: "new-research", label: "גילויים חדשים", value: period.discovery },
      { key: "attached-research", label: "חיבורים של חומר היסטורי", value: period.attachment },
    ]} />
    {[["חוקרים", period.researchers], ["אצוות", period.batches]].map(([label, rows]) => rows.length ? <details key={label} className="dc29-world-groups">
      <summary>לפי {label}</summary>
      <ul>{rows.map(row => <li key={row.id}>
        {row.slug ? <Link to={writerHref(row.slug)}>{row.label}</Link> : <span>{row.label || "אצווה"}
          {row.at ? <> · <time dateTime={row.at}>{dateOf(row.at, "stats")}</time></> : null}</span>}
        <small>{fmt(row.discovery)} גילויים · {fmt(row.attachment)} חיבורים היסטוריים</small>
      </li>)}</ul>
    </details> : null)}
  </section>;
}

function FeaturedCard({ item, primary, mode }) {
  const href = numberHref(item.value), writer = writerHref(item.creditSlug);
  return <article className={`dc29-featured${primary ? " is-primary" : ""}`} aria-label={primary ? "הגילוי הנבחר" : "גילוי נוסף לצד הנבחר"}>
    <span className="dc29-tag">{primary ? "גילוי נבחר" : "ולצדו"}</span>
    <p className="dc29-eq">{item.phrase} = {href ? <Link to={href} aria-label={`פתיחת דף המספר ${fmt(item.value)}`}><em>{fmt(item.value)}</em></Link> : <em>{fmt(item.value)}</em>}</p>
    <p className="dc29-method">שיטת {item.methodLabel}</p>
    <p className="dc29-credit">{item.creditName ? <Credit name={item.creditName} slug={item.creditSlug} /> : null}{item.creditName && item.createdAt ? " · " : ""}{dateOf(item.createdAt, mode)}</p>
    <Suspense fallback={<p className="dc29-credit" role="status">פותח את פירוט החישוב…</p>}>
      <UnitGematria2029 item={{ phrase: item.phrase, methodKey: item.method, stated: item.value, display: "full" }} />
    </Suspense>
    <div className="dc29-actions">
      {writer ? <Link className="r29-btn" to={writer}>{item.creditName}</Link> : null}
      {primary ? <Link className="r29-btn is-primary" to="/world">בעולם</Link> : null}
    </div>
  </article>;
}

/** The featured discovery and what stands beside it (up to two), each with its own method and value. */
export function DiscoveryFeatured({ featured, featuredWith = [], mode }) {
  if (!featured) return null;
  return <div className="dc29-featuredrow" data-count={1 + featuredWith.length}>
    <FeaturedCard item={featured} primary mode={mode} />
    {featuredWith.map(item => <FeaturedCard key={item.id + item.method} item={item} mode={mode} />)}
  </div>;
}

/** Admin only (the server refuses anyone else): choose a listed discovery, in its own method, as the featured one or beside it. The public never receives this control. */
function ChooseFeatured({ item, model, onDone }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const current = model.featured ? [model.featured, ...model.featuredWith] : [];
  const save = async (picks, done) => {
    setBusy(true); setNote("");
    try { await setFeaturedDiscovery(picks); setNote(done); onDone?.(); } catch { setNote("לא נשמר"); } finally { setBusy(false); }
  };
  const mine = { id: item.id, method: item.method };
  const canAdd = current.length > 0 && current.length < 3;
  return <span className="dc29-admin">
    <button type="button" className="r29-btn" onClick={() => save([mine], "נבחר")} disabled={busy} aria-busy={busy}>הצג כנבחר</button>
    {canAdd ? <button type="button" className="r29-btn" onClick={() => save([...current.map(c => ({ id: c.id, method: c.method })), mine], "נוסף לצד הנבחר")} disabled={busy}>הוסף לצד הנבחר</button> : null}
    {note ? <small role="status">{note}</small> : null}
  </span>;
}

// The newest ten discoveries bundled by number + writer (server order: active anchors first, then the rest, newest first in each).
// A bundle opens to its phrases; the writer's full history is on the writer page. Nothing is hidden or re-dated.
function DiscoveryGroups({ groups, model, mode, admin, onChanged }) {
  return <section className="dc29-card dc29-fill dc29-latest" aria-label="גילויים חדשים">
    <h3>גילויים חדשים</h3>
    <ul className="dc29-list dc29-groups">
      {groups.map(group => {
        const href = numberHref(group.value);
        const writer = writerHref(group.creditSlug);
        // An anchor number shows every phrase added to it, open, not a count (ZURIEL 30.11.2026); the number page holds the rest of its gematria.
        if (group.anchor) return <li key={`${group.value}:${group.creditSlug || ""}`} className="dc29-anchor" data-dc-anchor-open="true">
          <div className="dc29-anchor-head">
            {href ? <Link className="dc29-n" to={href}>{fmt(group.value)}</Link> : <b className="dc29-n">{fmt(group.value)}</b>}
            <span className="dc29-anchor-mark">מספר עוגן</span>
            <small>{group.creditName ? <Credit name={group.creditName} slug={group.creditSlug} /> : null}{group.creditName && group.latestAt ? " · " : ""}{dateOf(group.latestAt, mode)}</small>
          </div>
          <ul className="dc29-members">
            {group.members.map(item => <li key={item.id}>
              <span className="dc29-t">{item.phrase}{item.method !== "רגיל" ? <i className="dc29-m"> · שיטת {item.methodLabel}</i> : null}</span>
              <small>{dateOf(item.createdAt, mode)}</small>
              {admin && !(model.featured?.id === item.id && model.featured.method === item.method) ? <ChooseFeatured item={item} model={model} onDone={onChanged} /> : null}
            </li>)}
          </ul>
          {group.total > group.count && href ? <Link className="dc29-more" to={href}>כל {fmt(group.total)} הגימטריות של {group.creditName || "הכותב"} במספר {fmt(group.value)}</Link> : null}
          {writer ? <Link className="dc29-more" to={`${writer}#pc-discoveries-title`}>כל היסטוריית הגילויים של {group.creditName}</Link> : null}
        </li>;
        return <li key={`${group.value}:${group.creditSlug || ""}`}>
          <details>
            <summary>
              {href ? <Link className="dc29-n" to={href} onClick={event => event.stopPropagation()}>{fmt(group.value)}</Link> : <b className="dc29-n">{fmt(group.value)}</b>}
              {group.anchor ? <span className="dc29-anchor-mark">מספר עוגן</span> : null}
              <span className="dc29-t">{group.count === 1 ? group.members[0].phrase : `${group.count} גימטריות`}{group.total > group.count ? ` מתוך ${group.total}` : ""}</span>
              <small>{group.creditName ? <Credit name={group.creditName} slug={group.creditSlug} /> : null}{group.creditName && group.latestAt ? " · " : ""}{dateOf(group.latestAt, mode)}</small>
            </summary>
            <ul className="dc29-members">
              {group.members.map(item => <li key={item.id}>
                <span className="dc29-t">{item.phrase}{item.method !== "רגיל" ? <i className="dc29-m"> · שיטת {item.methodLabel}</i> : null}</span>
                <small>{dateOf(item.createdAt, mode)}</small>
                {admin && !(model.featured?.id === item.id && model.featured.method === item.method) ? <ChooseFeatured item={item} model={model} onDone={onChanged} /> : null}
              </li>)}
            </ul>
            {writer ? <Link className="dc29-more" to={`${writer}#pc-discoveries-title`}>כל היסטוריית הגילויים של {group.creditName}</Link> : null}
          </details>
        </li>;
      })}
    </ul>
  </section>;
}

export function DiscoveryLatest({ items, groups, model, mode, admin, onChanged }) {
  if (groups?.length) return <DiscoveryGroups groups={groups} model={model} mode={mode} admin={admin} onChanged={onChanged} />;
  if (!items?.length) return null;
  return <section className="dc29-card dc29-fill dc29-latest" aria-label="גילויים חדשים">
    <h3>גילויים חדשים</h3>
    <ul className="dc29-list">
      {items.map(item => {
        const href = numberHref(item.value);
        return <li key={item.id}>
          <span className="dc29-t">{item.phrase}{item.method !== "רגיל" ? <i className="dc29-m"> · שיטת {item.methodLabel}</i> : null}</span>
          {href ? <Link className="dc29-n" to={href}>{fmt(item.value)}</Link> : <b className="dc29-n">{fmt(item.value)}</b>}
          <small>{item.creditName ? <Credit name={item.creditName} slug={item.creditSlug} /> : null}{item.creditName && item.createdAt ? " · " : ""}{dateOf(item.createdAt, mode)}</small>
          {admin && !(model.featured?.id === item.id && model.featured.method === item.method) ? <ChooseFeatured item={item} model={model} onDone={onChanged} /> : null}
        </li>;
      })}
    </ul>
  </section>;
}

export function DiscoveryContributions({ items, mode, stack = false }) {
  if (!items?.length) return null;
  return <section className={`dc29-card${stack ? " dc29-fill" : ""}`} aria-label="תרומות חדשות">
    <h3>תרומות חדשות</h3>
    <ul className={`dc29-list${stack ? "" : " dc29-cols"}`}>
      {items.map(item => <li key={item.id}>
        <span className="dc29-t">{item.excerpt}</span>
        <small>{item.authorSlug && item.authorName ? <Link to={writerHref(item.authorSlug)}>{item.authorName}</Link> : item.authorName}{item.authorName && item.createdAt ? " · " : ""}{dateOf(item.createdAt, mode)}</small>
      </li>)}
    </ul>
  </section>;
}

export function DiscoveryWriters({ writers, fill = false, bare = false }) {
  if (!writers?.length) return null;
  const list = <ul className="dc29-chips">
    {writers.map(writer => {
      const href = writer.siteAccount ? null : writerHref(writer.slug), line = writerActivityLine(writer);
      const body = <><span>{writer.siteAccount ? "תוכן האתר" : writer.name}</span>{line ? <i>{line}</i> : null}</>;
      return <li key={writer.slug || writer.name}>{href ? <Link to={href}>{body}</Link> : <span className="dc29-plain">{body}</span>}</li>;
    })}
  </ul>;
  if (bare) return <div className="dc29-bare"><p className="stats29-note">מי הוסיף חומר ב־30 הימים האחרונים, לפי סוג. חומר ציבורי בלבד.</p>{list}</div>;
  return <section className={`dc29-card${fill ? " dc29-fill" : ""} dc29-writers`} aria-label="כותבים פעילים">
    <h3>כותבים פעילים ב־30 הימים האחרונים</h3>
    {list}
  </section>;
}

/** The Home section: totals, then the featured discovery with the active writers beside the new discoveries, then the new contributions. */
// `findings={false}` (the living Home, ZURIEL 7.12.2026): the featured finding and the "גילויים חדשים" list are the findings the Home already draws ("העת הזאת", the reality stream, 1237),
// so this block keeps its own part only: the activity, the totals, the writers and the contributions. /stats keeps the full set (and the admin's choice of the featured finding).
export default function DiscoveryCenter2029({ findings = true }) {
  const { user, isAdmin } = useAuth();
  const admin = isAdmin === true && Boolean(user?.id);
  const { status, model, totals, reload } = useDiscoveryCenter();
  // The featured card's calculation detail is its own chunk. It is fetched while the feed is on its way, so it does not arrive a second later and push the section down by about 400 px (measured on a phone).
  useEffect(() => { void loadUnitGematria().catch(() => {}); }, []);
  if (status === "loading") return <section className="dc29 dc29-reserve" aria-label="עולם הגילויים והתרומות" aria-busy="true" />;
  if (status === "none") return null;
  const left = findings && Boolean(model?.latest.length || model?.groups?.length), right = Boolean(model?.writers.length || model?.contributions.length);
  return <section className="dc29 r29" aria-labelledby="dc29-title" data-home-discovery="open">
    <div className="dc29-head"><h2 id="dc29-title">עולם הגילויים והתרומות</h2><Link to="/stats">לכל הסטטיסטיקה ←</Link></div>
    <p className="dc29-sub">מה שנוסף לעולם הידע שלנו, ומי הוסיף אותו</p>
    <DiscoveryWorldActivity items={model?.worldActivity?.items} />
    <DiscoveryTotals totals={totals} includeActivity={false} />
    {findings ? <DiscoveryFeatured featured={model?.featured} featuredWith={model?.featuredWith} mode="home" /> : null}
    {left || right ? <div className={`dc29-grid${left && right ? "" : " dc29-one"}`}>
      {left ? <div className="dc29-col"><DiscoveryLatest items={model.latest} groups={model.groups} model={model} mode="home" admin={admin} onChanged={reload} /></div> : null}
      {right ? <div className="dc29-col"><DiscoveryWriters writers={model.writers} fill={!model.contributions.length} /><DiscoveryContributions items={model.contributions} mode="home" stack /></div> : null}
    </div> : null}
    <p className="dc29-foot">המספרים לפי סוג ואינם מסוכמים: כל פריט נספר פעם אחת. תוכן מוסתר או ממתין לאישור אינו נכלל.</p>
  </section>;
}
