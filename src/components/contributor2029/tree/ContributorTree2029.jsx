// The shared reading is the entrance. The original tree, timeline and every deep address remain available.
import { RoyalNumber2029 } from "../../royalRoom2029/RoyalRoom2029.jsx";
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CommunityHistorySeal2029 from "../../community2029/CommunityHistorySeal2029.jsx";
import CommunityMessageContent from "../../community2029/CommunityMessageContent.jsx";
import CanonicalProgress from "../../CanonicalProgress.jsx";
import ShareActions from "../../ShareActions.jsx";
import NavigationIcon2029 from "../../experience2029/NavigationIcon2029.jsx";
import { GemExpression2029, GemValue2029 } from "../../experience2029/GemOperand2029.jsx";
import TreeStage2029 from "../../tree2029/TreeStage2029.jsx";
import TreeWalk2029, { TreeTrunk2029 } from "../../tree2029/TreeWalk2029.jsx";
import { useReturnPlace } from "../../../lib/returnPlace2029.js";
import { bilingualDateLabel } from "../../../lib/relativeTime2029.js";
import { NUMBER_PAGE_BASE } from "../../../lib/research/numberPageAddress.js";
import ContributorActionsController2029 from "../ContributorActionsController2029.jsx";
import { WriterDiscoveryGroups2029 } from "../WriterDiscoveryFocus2029.jsx";
import { royalStats } from "../contributorRoyalStats2029.js";
import { writerDiscoveryGroups2029 } from "../writerDiscoveries2029.js";
import { cleanWords, kindLabel } from "./contributorMaterial2029.js";
import { contributorWings, courseOf, daysOf } from "./contributorWings2029.js";
import "./contributorTree2029.css";

const ResearcherReading = React.lazy(() => import("../../research/WorldResearcherReading2029.jsx").then(module => ({ default: module.ResearcherReading2029 })));

const VIDEO = /\.(mp4|webm|mov|m4v)([?#]|$)/i, EMPTY_NAME = /^(?:📷 עדכון|🎬 עדכון וידאו|עדכון|תמונה מהמקור|סרטון מהמקור|קישור מהמקור|עדכון מהמקור|תרומת מחקר)$/u, ALL = "all";
const isVideo = (item) => Boolean(item.mediaUrl) && (item.mediaType === "video" || VIDEO.test(item.mediaUrl)), isPicture = (item) => Boolean(item.mediaUrl) && !isVideo(item);
const plainWords = (value) => cleanWords(value).replace(/\n*\[Image [^\]\n]{1,80}\]\s*$/u, "");
const wordsOf = (item) => { const title = plainWords(item.title), body = plainWords(item.summary), name = EMPTY_NAME.test(title) ? "" : title; return body.length > name.length || !name ? EMPTY_NAME.test(body) ? name : body : name; };
const Go = ({ href, children, ...rest }) => href?.startsWith("/") && !href.includes("#") ? <Link to={href} {...rest}>{children}</Link> : <a href={href} {...rest}>{children}</a>;

function When({ at }) { const [hebrew, civil] = (bilingualDateLabel(at) || "").split(" · "); return hebrew ? <time dateTime={at}>{hebrew}{civil ? <small>{civil}</small> : null}</time> : <span>תאריך לא זמין</span>; }

/** One thing of the material. The words stand on the right of the trunk and their number on its left; a picture stands whole, with its own words. */
function Leaf({ item, method, open, onOpen, detail, reading, focusRef, solo }) {
  // An opened thing shows the whole of its source in its own place, once.
  const words = open && item.group?.source?.text ? wordsOf({ title: item.title, summary: item.group.source.text }) : wordsOf(item), picture = isPicture(item) ? item.mediaThumb || item.mediaUrl : null, video = isVideo(item), opened = () => reading.recordOpen(item), value = Number.isSafeInteger(item.value) ? item.value : null;
  const told = item.kind === "gematria" ? item.title.match(/^(.*?)\s*=\s*\d[\d,]*\s*(?:\(([^()]{2,24})\))?\s*$/su) : null, phrase = item.kind === "gematria" ? told?.[1] || item.title : null, [, number, name] = item.type === "topics" ? item.title.match(/^(\d{1,6})\s*[—–-]\s*(.+)$/su) || [] : [];
  const more = <button data-action-id="writer.expand" type="button" className="r29-btn is-quiet tl-more" aria-expanded={open} aria-controls={`pc-detail-${encodeURIComponent(item.id)}`} aria-label={`${open ? "סגירת הפרטים" : "לקריאה והקשר"}: ${(phrase || words || kindLabel(item)).slice(0, 70)}`} onClick={() => onOpen(open ? null : item.id)}><i aria-hidden="true" /><span>{open ? "סגירת הפרטים" : "לקריאה והקשר"}</span></button>;
  const body = phrase ? <p className="tl-axis"><GemExpression2029 className="tl-say" phrase={phrase} value={value} method={method || null} /><i aria-hidden="true">=</i><span className="tl-val"><GemValue2029 className="tl-num" value={value} phrase={phrase} method={method || null} />{told?.[2] ? <small>{told[2]}</small> : null}</span></p>
    : number ? <p className="tl-axis"><Go className="tl-say" href={item.href} onClick={opened}>{name}</Go><i aria-hidden="true" className="is-dot" /><Go className="tl-num" href={item.href} onClick={opened} tabIndex={-1} aria-hidden="true">{number}</Go></p>
      : value !== null ? <p className="tl-axis"><Go className="tl-say" href={item.href} onClick={opened}>{words || item.title}</Go><i aria-hidden="true" className="is-dot" /><GemValue2029 className="tl-num" value={value} /></p>
        : <>
          {item.realityTitle ? <p className="tl-reality">{item.realityTitle}</p> : null}
          {video ? <video className="tl-media" src={item.mediaUrl} poster={item.mediaThumb || undefined} controls preload="none" aria-label={words || item.title} />
            : picture ? <a className="tl-picture" href={item.href || item.mediaUrl} onClick={opened} aria-label={`פתיחת ${kindLabel(item)}${words ? `: ${words.slice(0, 80)}` : ""}`}><img src={picture} alt="" loading="lazy" decoding="async" /></a> : null}
          {item.communityBody ? <div className="tl-words"><CommunityMessageContent text={item.communityBody} />{item.href ? <Link className="tl-go" to={item.href} onClick={opened}>לפתיחת ההודעה בקהילה</Link> : null}</div>
            : words ? <p className="tl-words" data-long={words.length > 90 || undefined}>{item.href ? <Go href={item.href} onClick={opened}>{words}</Go> : words}</p>
              : picture || video ? null : <p className="tl-words">{item.href ? <Go href={item.href} onClick={opened}>{kindLabel(item)}</Go> : kindLabel(item)}</p>}
        </>;
  // A subject is a gate, the same gate as in the World and in the page of a subject: its number in the medal and its name below.
  if (number) return <article className="rr29-gate" id={`tl-${encodeURIComponent(item.id)}`} data-form="axis" data-open={open || undefined} ref={focusRef} tabIndex={-1}><Go href={item.href} onClick={opened}><RoyalNumber2029 value={Number(number)} /><strong>{name}</strong></Go>{more}{open ? detail(item) : null}</article>;
  const kind = !phrase && !number && !picture && !video && item.kind !== "message" ? kindLabel(item) : null;
  return <article className="tl" id={`tl-${encodeURIComponent(item.id)}`} data-form={phrase || number || value !== null ? "axis" : picture ? "picture" : "words"} data-open={open || undefined} data-solo={solo || undefined} ref={focusRef} tabIndex={-1}>{body}{kind && kind !== words ? <p className="tl-kind">{kind}</p> : null}{more}{open ? detail(item) : null}</article>;
}

/** A day of the material: its date on the trunk, and what it holds on both sides of it. */
function Day({ day, dated, ...leaf }) {
  const { openId, focusRef, methods } = leaf, one = (item, solo) => <Leaf key={item.id} item={item} solo={solo} method={methods.get(item.id)} open={openId === item.id || Boolean(item.sourceRef) && openId === item.sourceRef} focusRef={openId === item.id || Boolean(item.sourceRef) && openId === item.sourceRef ? focusRef : null} {...leaf} />;
  const axis = day.items.filter((item) => item.kind === "gematria" || item.type === "topics" || Number.isSafeInteger(item.value)), rest = day.items.filter((item) => !axis.includes(item)), wall = rest.filter((item) => isPicture(item) && !wordsOf(item) && !item.communityBody && openId !== item.id && openId !== item.sourceRef), speak = rest.filter((item) => !wall.includes(item));
  const gates = axis.filter((item) => item.type === "topics" && /^\d{1,6}\s*[—–-]\s*\S/u.test(item.title));
  // Both sides of the trunk carry about the same; a single thing stands on the trunk itself.
  const sides = [[], []], load = [0, 0]; for (const item of speak) { const side = load[1] < load[0] ? 1 : 0; sides[side].push(item); load[side] += (item.mediaUrl ? 340 : 0) + 60 + Math.min(260, wordsOf(item).length * .62); }
  return <section className="td" aria-label={dated ? bilingualDateLabel(day.date) || undefined : undefined}>
    {dated ? <h3 className="td-when"><When at={day.date} /></h3> : null}
    {speak.length > 1 ? <div className="td-sides">{sides.map((items, side) => <div key={side}>{items.map((item) => one(item))}</div>)}</div> : speak.map((item) => one(item, true))}
    {wall.length ? <div className="td-wall" data-count={Math.min(wall.length, 4)}>{wall.map((item) => one(item))}</div> : null}
    {gates.length ? <div className="r29 rr29 tr29 td-gates"><div className="rr29-gates">{gates.map((item) => one(item))}</div></div> : null}
    {axis.length > gates.length ? <div className="td-axis">{axis.filter((item) => !gates.includes(item)).map((item) => one(item))}</div> : null}
  </section>;
}

const WHOLE = "pc-discoveries-title", WIDE = "(min-width:900px)", isWide = () => window.matchMedia(WIDE).matches, watchWide = (tell) => { const media = window.matchMedia(WIDE); media.addEventListener("change", tell); return () => media.removeEventListener("change", tell); };

export default function ContributorTree2029({ view, person, reading, sections, context, selection, shown, start, query, rawQuery, change, detail, selectedRef, activity, states, more, avatarAction, title }) {
  const [about, setAbout] = useState(false), [seek, setSeek] = useState(false), [page, setPage] = useState(0), name = view.profile.name, section = context.section, avatar = view.profile.avatar;
  const [failed, setFailed] = useState(null), narrow = typeof window === "undefined" || window.innerWidth < 760;
  const wings = useMemo(() => contributorWings(view, sections, { requested: section === ALL ? null : section, page, narrow }).map((wing) => ({ ...wing, fruits: wing.fruits.map((fruit) => fruit.href ? fruit : { ...fruit, on: fruit.value !== undefined && query === String(fruit.value), pick: () => fruit.month ? change("item", fruit.item) : change("q", query === String(fruit.value) ? null : String(fruit.value)) }) })), [view, sections, section, page, narrow, query, change]);
  const methods = useMemo(() => new Map((view.discoveries?.availability === "ok" ? view.discoveries.history : []).map((row) => [`gematria:${row.id}`, row.method])), [view.discoveries]);
  const first = { id: ALL, title: sections.find(([key]) => key === ALL)?.[1] || "הכול", count: view.items.length, countText: !view.opening && !view.partial && !view.deferred && view.items.length ? view.items.length.toLocaleString("he-IL") : "" };
  const walk = [first, ...wings], here = walk.find((wing) => wing.id === section) || first, go = (id) => change("section", id === ALL ? null : id), wing = wings.find((item) => item.id === section);
  const role = view.profile.role, bio = view.profile.bio, portrait = avatar && failed !== avatar ? avatar : null, single = /^\d{1,6}$/.test(query) ? query : null, topic = single ? view.items.find((item) => item.type === "topics" && item.href && new RegExp(`^${single}\\s*[—–-]`).test(item.title)) : null, canSeek = !activity && view.items.length > 1;
  const panel = useRef(null), openAbout = () => { setAbout(!about); if (!about) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "center", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })); };
  // The address the site already gives for a writer's whole history of discoveries leads to the branch that holds it, opened.
  const place = useLocation(), navigate = useNavigate(), history = view.discoveries?.availability === "ok" ? view.discoveries.history : [], [whole, setWhole] = useState(false), wholeRef = useRef(null), arriving = useRef(false);
  useEffect(() => { if (place.hash !== `#${WHOLE}`) return; const next = new URLSearchParams(place.search); next.set("section", "gematria"); arriving.current = true; setWhole(true); navigate({ search: `?${next}` }, { replace: true }); }, [place.hash, place.search, navigate]);
  useEffect(() => { if (arriving.current && wholeRef.current) { arriving.current = false; requestAnimationFrame(() => wholeRef.current?.scrollIntoView({ block: "start" })); } }, [section, history.length]);
  const params = new URLSearchParams(place.search);
  const insights = params.get("section") === ALL && section === ALL && params.get("kind") === "insight";
  const gateway = place.pathname.startsWith("/community/researcher/") && Boolean(view.canonicalHref);
  const archive = !gateway || seek || Boolean(rawQuery || context.item || activity) ||
    ["section", "item", "sort", "q"].some(key => params.has(key)) || place.hash === "#" + WHOLE;
  useReturnPlace({ active: gateway, ready: !view.opening, entryKey: place.key });
  const visible = useMemo(() => insights ? selection.rows.filter(item => item.id.startsWith("insight:")) : shown, [insights, selection.rows, shown]);
  const wide = useSyncExternalStore(watchWide, isWide, () => false), course = useMemo(() => courseOf(daysOf(visible, selection.sort), wide), [visible, selection.sort, wide]);
  const day = (one) => <Day key={`${one.key}${one.items[0].id}`} day={one} dated openId={context.item} onOpen={(id) => change("item", id)} detail={detail} reading={reading} focusRef={selectedRef} methods={methods} />;
  const heart = <button data-action-id="writer.about" type="button" data-art="tree-heart" className="ct-heart" aria-expanded={about} aria-controls="ct-about" aria-label={`על ${name}`} onClick={openAbout}><span className="r29-medal" data-picture={portrait ? "yes" : undefined}>{portrait ? <img src={portrait} alt="" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(avatar)} /> : <b>{person?.initial || Array.from(name)[0]}</b>}</span></button>;
  const stage = <TreeStage2029 label={`ענפי המחקר של ${name}`} wings={wings} focus={wing ? section : null} onFocus={(id) => go(id || ALL)} heart={heart} seed={view.canonicalHref || name} ready={!view.opening && wings.length > 0} />;
  return <div className="r29 tree-space ct" data-section={here.id}>
    <header className="ct-head">{title}{role ? <p>{role}</p> : null}</header>
    <ContributorActionsController2029Slot view={view} reading={reading}>{(act) => <>
      <div className="ct-acts" role="group" aria-label={`פעולות על ${name}`}>
        {act?.follow}
        {act?.message ? act.message.open ? <button data-action-id="writer.message" type="button" onClick={act.message.open}><NavigationIcon2029 name="mail" size={20} /><span>הודעה</span></button> : <a href={act.message.href} aria-label="התחברות לשליחת הודעה"><NavigationIcon2029 name="mail" size={20} /><span>הודעה</span></a> : null}
        <ShareActions type="researcher" variant="icon" appearance="quiet" url={act?.shareUrl} title={name} image={avatar} sourceSurface="public-contributor-2029" force />
        {canSeek ? <button data-action-id="writer.search" type="button" aria-expanded={seek || Boolean(rawQuery)} aria-controls={seek || rawQuery ? "ct-seek" : undefined} onClick={() => { if (seek || rawQuery) { setSeek(false); if (rawQuery) change("q", null); } else setSeek(true); }}><NavigationIcon2029 name="search" size={20} /><span>חיפוש</span></button> : null}
        <button data-action-id="writer.details" type="button" aria-expanded={about} aria-controls="ct-about" onClick={openAbout}><NavigationIcon2029 name="personal" size={20} /><span>{person?.aboutLabel || "על הכותב"}</span></button>
      </div>
      <section className="ct-about" id="ct-about" ref={panel} hidden={!about} aria-label={person?.aboutLabel || "על הכותב"}>{about ? <About view={view} person={person} bio={bio} act={act} avatarAction={avatarAction} /> : null}</section>
      {act?.sent}{act?.dialog}{reading.header}
    </>}</ContributorActionsController2029Slot>
    {gateway ? <React.Suspense fallback={<CanonicalProgress compact title="פותח את אוצר המחקר" detail="מכין את מפתח הקריאה של החוקר" />}>
      <ResearcherReading view={view} sections={sections} archive={archive}>{archive ? null : <>{states}{view.deferred ? more : null}</>}</ResearcherReading>
    </React.Suspense> : null}
    {archive ? <>
    {gateway ? <details className="wr29-map"><summary>מפת החומרים של {name}</summary>{stage}</details> : stage}
    <TreeWalk2029 label={`מעבר בין הענפים של ${name}`} walk={insights ? [{ ...first, title: "תובנות", countText: view.opening ? "" : String(visible.length) }, ...wings] : walk} here={here.id} go={go} />
    <div className="ct-river">
      <TreeTrunk2029 />
      {seek || rawQuery ? <label className="ct-seek" id="ct-seek"><span>חיפוש בחומרי {name}</span><input type="search" value={rawQuery} maxLength={80} placeholder="מילה, מספר או כותרת" autoFocus={seek && !rawQuery} onChange={(event) => change("q", event.target.value.trim() ? event.target.value : null)} /></label> : null}
      {single && selection.rows.length ? <p className="ct-number"><GemValue2029 className="tl-num" value={Number(single)} /><Link to={`${NUMBER_PAGE_BASE}/${single}`}>דף המספר {single}</Link>{topic ? <Go href={topic.href}>הטופיק: {topic.title.replace(/^\d+\s*[—–-]\s*/, "")}</Go> : null}<button data-action-id="writer.branch" type="button" onClick={() => change("q", null)}>לכל הענף</button></p> : null}
      <p className="ct-order">
        {wing?.more && !single ? <button data-action-id="writer.numbers" type="button" onClick={() => setPage(page + 1)}>עוד מספרים על העץ</button> : null}
        {section === "gematria" && history.length > 1 && !query ? <button data-action-id="writer.history" type="button" id={WHOLE} ref={wholeRef} aria-expanded={whole} aria-controls="ct-whole" onClick={() => setWhole(!whole)}>כל היסטוריית הגילויים ({history.length}{view.discoveries.complete ? "" : "+"})</button> : null}
        {wing && !single ? <button data-action-id="writer.all" type="button" onClick={() => go(ALL)}>לכל הכתבים</button> : null}
        {selection.rows.length > 1 || activity ? <label><span className="ct-sr">מיון</span><select value={selection.sort} onChange={(event) => change("sort", event.target.value)}><option value="newest">החדש ביותר</option><option value="oldest">הישן ביותר</option>
          {selection.canDiscuss ? <option value="discussed">המדובר ביותר</option> : null}{selection.canStrength ? <option value="strength">החזקים תחילה</option> : null}</select></label> : null}
        {view.worldHref && ["findings", "gematria", "topics"].includes(section) ? <Link to={view.worldHref}>הממצאים בעולם</Link> : null}
        {view.mediaLibraryHref && section === "media" ? <Link to={view.mediaLibraryHref}>תמונה אחת וכל הופעותיה בעולם</Link> : null}</p>
      {section === "gematria" && whole && !query ? <div className="ct-whole" id="ct-whole"><WriterDiscoveryGroups2029 groups={writerDiscoveryGroups2029(history, { window: history.length })} /></div> : null}
      {states}
      {activity || null}
      {activity ? null : <>
        {start ? <button data-action-id="writer.latest" className="r29-btn is-quiet ct-on" type="button" onClick={() => change("item", null)}>לחומרים החדשים יותר</button> : null}
        {course.map((part) => part.run ? <div className="td-run" key={part.key}>{[0, 1].map((side) => <div key={side}>{part.run.filter((_, i) => (i + part.side) % 2 === side).map(day)}</div>)}</div> : day(part.day))}
        {insights && !visible.length && !view.opening ? <p role="status">לא נמצאו תובנות בחומר שנטען.</p> : null}
        {insights ? null : more}</>}
    </div>
    </> : null}
  </div>;
}
const ContributorActionsController2029Slot = ({ view, reading, children }) => view.publicActions === false ? children(null) : <ContributorActionsController2029 view={view} onPublicData={reading.receivePublicData} excludedStudioIds={reading.featuredIds}>{children}</ContributorActionsController2029>;

/** Everything known about the person, opened from the heart of the tree and from the row of actions. */
function About({ view, person, bio, act, avatarAction }) {
  const links = view.publicLinks || [{ href: `${view.canonicalHref}?section=findings`, label: "ממצאים וכתבים" }, ...(view.worldHref ? [{ href: view.worldHref, label: "הממצאים בעולם" }, { href: `${view.canonicalHref}?section=all`, label: "כל הכתבים" }] : [])];
  // The full counts of the public material, only while they are fully known; what the person's own path already tells is not told twice.
  const told = new Set((person?.measured || []).flatMap((group) => group.items).map((item) => item.label)), counts = royalStats(view).tiles.filter((tile) => !told.has(tile.label));
  const registered = person?.registeredAt ? bilingualDateLabel(person.registeredAt) : "";
  return <>
    <CommunityHistorySeal2029 authorKey={view.communityAuthorKey} />
    {person?.labels?.length ? <p className="ct-roles">{person.labels.join(", ")}</p> : null}
    {bio ? <p>{bio}</p> : null}
    {avatarAction}
    {view.firstPublicationAt ? <p>פרסום מתועד באתר מאז <time dateTime={view.firstPublicationAt}>{bilingualDateLabel(view.firstPublicationAt)}</time></p> : null}
    {act?.overview}{act?.studio}
    {person?.measured?.length || registered || counts.length ? <><dl>{(person?.measured || []).flatMap((group) => group.items).map((item) => <div key={item.key}><dt>{item.label}</dt><dd><bdi>{item.valueText}</bdi></dd></div>)}
      {registered ? <div><dt>רישום לאתר</dt><dd>{registered}</dd></div> : null}</dl>
      <details className="ct-how"><summary>איך זה נספר</summary><ul>{counts.length ? <li><b>סוגי החומר</b> {counts.map((tile) => `${tile.label} ${tile.value.toLocaleString("he-IL")}`).join(", ")}. כל ספירה היא הסכום המלא של החומר הציבורי המשויך לכותב, ומופיעה רק כשהקריאה שלמה.</li> : null}{(person?.measured || []).flatMap((group) => group.items).map((item) => <li key={item.key}><b>{item.label}</b> {item.explain} מקור: {item.source}.</li>)}{registered ? <li><b>רישום לאתר</b> {person.registrationNote}</li> : null}</ul></details></> : null}
    <p className="ct-soft">{person?.boundary || "מה שהאדם כתב והעלה בקהילה ובמקורות. שיוך לאדם אינו אימות של תוכן."}</p>
    <p className="ct-links">{links.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
      {act?.owner ? <><a href={act.owner.edit}>עריכת הדף הציבורי שלי</a><a href={act.owner.messages}>תיבת ההודעות שלי</a></> : null}{act?.noMailbox ? <span className="ct-soft">לכותב אין תיבת הודעות מקושרת.</span> : null}</p>
    {act?.notes ? <div className="ct-soft">{act.notes}</div> : null}
  </>;
}
