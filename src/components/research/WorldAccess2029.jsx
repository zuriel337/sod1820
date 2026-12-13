import React, { useEffect, useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { getPublicResearchClient, researchReaderForMode, PROJECTOR_MODE } from "../../lib/research/researchViewMode.js";
import { numberPageHref } from "../../lib/research/numberPageAddress.js";
import { worldNodeLocation, worldVerseLocation, worldResearchAccess } from "../../lib/research/worldLandingNavigation.js";
import { publicPostOnlyFilter } from "../../lib/research/publicPostBoundary.js";
import { postRowToWorldUpdate } from "../../lib/research/worldDiscoveryStream.js";
import { worldExactSourceHref, exactSourceGapLabels } from "../../lib/research/worldExactSource2029.js";
import { readWorldExactSources } from "../../lib/research/worldExactSourceReader2029.js";
import { gallerySourceHref2029 } from "../../lib/research/topicSourceContext.js";
import { CONTENT_SERIES_2029 } from "../../lib/research/contentSeries2029Identity.js";
import { readWorldPublicPeopleIndex } from "../../lib/research/worldPublicPeopleIndex.js";
import { publicCipherToSystemItem } from "../../lib/research/systemFeedPublicSources2029.js";
import { verseIdentity } from "../../lib/research/tanakhVerseIdentity.js";
import { cleanTitle, RegularEvidence, ResearchEvidence, SourceEvidence } from "./WorldEvidence2029.jsx";
import { MATRIX_IMAGE_FIELDS } from "../../lib/elsMatrixImage.js";
import CanonicalMediaFigure2029 from "../experience2029/CanonicalMediaFigure2029.jsx";
import { fetchPublicWorldMediaPage } from "../../lib/research/entityHubProjection.js";
import { fetchContentSeriesMembers2029 } from "../../lib/research/contentSeries2029Projection.js";
import { fetchPublicVideo2029, publicVideoSourceQuery2029 } from "../../lib/research/publicVideo2029Reading.js";
import { publicNowMediaHref } from "../../lib/research/systemFeedPublicSources2029.js";
import { describeMessageLink } from "../../lib/community/messageLinks.js";
import { GemValue2029, GemExpression2029 } from "../experience2029/GemOperand2029.jsx";
import { RESEARCH_PUBLIC_VISIBLE_STATUSES } from "../../lib/research/researchObjectPresentation.js";
import { useRememberedOpen, useReturnPlace } from "../../lib/returnPlace2029.js";
import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";

const Player = React.lazy(() => import("../../pages/VideoAssetPage.jsx").then(m => ({ default: m.Player })));
const ExternalVideoFacade2029 = React.lazy(() => import("../experience2029/ExternalVideoFacade2029.jsx"));
const CipherCardImage2029 = React.lazy(() => import("../experience2029/CipherCardDetails2029.jsx").then(m => ({ default: m.CipherCardImage2029 })));
const size = 24;
export const families = {
  number: "מספרים", expression: "ביטויים", verse: "פסוקים", entity: "ישויות",
  contributor: "חוקרים", post: "מקורות ופוסטים", message: "הודעות", image: "תמונות",
  video: "סרטונים", cipher: "צפנים", research: "מחקרים", topic: "נושאים",
  event: "אירועים", convergence: "התכנסויות", series: "סדרות",
};
const management = { records: "מחקר בכל המצבים", raw: "הודעות מקור", relations: "קשרים בבירור" };
const number = value => /^\d+$/.test(value) ? numberPageHref(value) : null;
const topic = slug => slug ? "/topic/" + encodeURIComponent(slug) : null;

const shortDate = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString("he-IL") : null;
const actions = {
  number:"לחקירת המספר", expression:"לביטוי ולשיטות החישוב", verse:"לדף המספר",
  entity:"לקשרי הישות",contributor:"לספריית החוקר",post:"לקריאת הפוסט",message:"להודעה המלאה",
  image:"לתמונה בגלריה",video:"לדף הסרטון",cipher:"לפתיחת המטריצה",research:"לממצא ולראיות",
  topic:"לחקירת הנושא",event:"לקשרי האירוע",convergence:"לפרטי ההתכנסות",series:"לכל פרקי הסדרה",
};

// Reuse the public video reader's identity and source checks. Read just the
// current page's origin rows, once per source family, as in the sitemap reader.
async function videoCards(client, assets, signal) {
  const now = Date.now(), sources = new Map();
  await Promise.all([...new Set(assets.map(r => r.primary_source_type))].map(async kind => {
    const ids = assets.filter(r => r.primary_source_type === kind).map(r => r.primary_source_id)
      .filter(id => /^[a-f0-9-]{1,64}$/i.test(String(id)));
    if (!ids.length) return;
    const spec = publicVideoSourceQuery2029(kind, ids[0], now);
    if (!spec) return;
    const query = client.from(spec.table).select(spec.params.select).in("id", ids);
    for (const [key,value] of Object.entries(spec.params)) {
      if (["select","id","limit"].includes(key)) continue;
      if (key === "or") query.or(value.slice(1,-1));
      else if (value.startsWith("eq.")) query.eq(key,value.slice(3));
      else throw new Error("unknown_source_filter");
    }
    if (signal) query.abortSignal(signal);
    const {data,error} = await query;
    if (error) throw error;
    sources.set(spec.table,new Map(data.map(row => [String(row.id), row])));
  }));
  return async row => {
    const id = row.public_id;
    const result = await fetchPublicVideo2029(id,{ signal, now, readRows: async (table,params) => {
      if (table === "video_media_assets_v1") return [row];
      return [sources.get(table)?.get(params.id.slice(3))].filter(Boolean);
    }});
    if (!result || (row.primary_source_type === "channel_update" && !result.worldSourceRef))
      return { id, gap: "מקור הסרטון אינו זמין בעולם" };
    const link = describeMessageLink(row.media_url);
    const external = ["youtube","vimeo"].includes(link?.kind) && link.kind === row.video_kind ? link : null;
    const drive = row.video_kind === "gdrive" && link?.host === "drive.google.com"
      && /^https:\/\/drive\.google\.com\/file\/d\/[a-zA-Z0-9_-]+$/.test(link.href) ? link.href : null;
    const local = row.video_kind === "selfhost" && publicNowMediaHref(row.media_url);
    const video = local ? { video_kind: row.video_kind, title: result.title, media_url: local } : null;
    const poster = result.thumb_url || publicNowMediaHref(row.thumb_url) || publicNowMediaHref(row.poster_url);
    return { id, title: cleanTitle(result.title), video, poster, external, drive, href: result.redirectHref || "/video/" + id,
      action: result.redirectHref ? "לפוסט עם הסרטון" : actions.video,
      note: [result.author || result.credit,shortDate(result.first_seen_at),
        video ? "וידאו באתר" : external ? link.host : drive ? "קובץ ב־Google Drive · תמונת הפוסט" : "צפייה במקור"].filter(Boolean).join(" · ") };
  };
}

export async function fetchAccessPage(family, page, admin, search = "", signal, chapter = null) {
  const privileged = Object.hasOwn(management, family);
  if (!Number.isSafeInteger(page) || page < 0) throw new Error("invalid_page");
  if (privileged && !admin) throw new Error("admin_only");
  const client = privileged ? researchReaderForMode(PROJECTOR_MODE.ADMIN_ALL) : getPublicResearchClient();
  const from = page * size;
  const pattern = "%" + search.replace(/[\\%_*]/g, "\\$&") + "%";
  const select = (table, columns) => client.from(table).select(columns, { count: "exact" });
  let query, field, map, order = ["id"];
  switch (family) {
    case "series":
    case "contributor": {
      const rows = (family === "series"
        ? await Promise.all(CONTENT_SERIES_2029.map(async s => ({
          id: s.key, title: s.label, note: s.writerLabel || s.publisherLabel,
          detail: (await fetchContentSeriesMembers2029(s.key, { limit: 2, client, signal })).map(r => cleanTitle(r.title)).join(" · "),
          href: "/2029/posts?series=" + encodeURIComponent(s.key) })))
        : (await readWorldPublicPeopleIndex(client)).people.map(p => ({ id: p.id, title: p.displayName, note: p.role, avatar: p.avatar, detail: ["ספריית החוקר",p.updatedAt && "עדכון פרטי החוקר " + shortDate(p.updatedAt)].filter(Boolean).join(" · "), href: p.sourceHref })))
        .filter(r => r.title.includes(search));
      return { total: rows.length, items: rows.slice(from, from + size) };
    }
    case "number":
    case "entity":
    case "event":
    case "convergence":
      query = select("nodes", "id,type,label,description,hebrew_date,incoming:edges!edges_to_node_fkey(count),outgoing:edges!edges_from_node_fkey(count)").eq("is_active", true).eq("type", family);
      field = "label";
      map = r => ({ title: cleanTitle(r.label), detail: cleanTitle(r.description).slice(0, 300),
        note: ["עץ הידע · רשומה פעילה", r.hebrew_date, "קשרים נכנסים " + r.incoming[0].count, "קשרים יוצאים " + r.outgoing[0].count].filter(Boolean).join(" · "),
        href: family === "number" ? number(r.label) || worldNodeLocation(r.id) : worldNodeLocation(r.id) });
      break;
    case "expression":
      query = select("gematria_words", "id,phrase,ragil,is_verified").eq("is_published", true)
        .or("is_encrypted.eq.false,is_encrypted.is.null");
      field = "phrase";
      map = r => ({ title: r.phrase, value: r.ragil, note: r.is_verified ? "הביטוי אומת במילון" : "הביטוי טרם אומת במילון", href: r.phrase && numberPageHref(r.phrase) });
      break;
    case "verse":
      query = select("tanach_verses", "book_idx,chapter,verse,text,ragil");
      if (chapter) query.eq("book_idx", chapter.corpusBookIndex).eq("chapter",chapter.chapter);
      field = "text";
      order = ["book_idx", "chapter", "verse"];
      map = r => {
        const identity = verseIdentity({ bookIdx: r.book_idx, chapter: r.chapter, verse: r.verse });
        return { id: identity?.verseIdentity, title: identity?.displayRef, verse: { ...identity, ref: identity?.displayRef }, text: r.text, value: r.ragil,
          chapterHref: !chapter && worldVerseLocation(identity), href: number(r.ragil) };
      };
      break;
    case "topic":
      field = "title";
      query = select("topic_cards_public", "id,title,slug,subtitle,numbers").eq("status", "approved");
      map = r => ({ title: cleanTitle(r.title), detail: cleanTitle(r.subtitle), values: r.numbers, note: "כרטיס נושא מאושר", href: topic(r.slug) });
      break;
    case "video":
      field = "title";
      query = select("video_media_assets_v1", "public_id,title,video_kind,media_url,youtube_id,thumb_url,poster_url,primary_source_type,primary_source_id,google_indexable");
      order = ["public_id"];
      break;
    case "post":
      field = "title";
      query = select("posts", "id,slug,title,author,source,link,wp_id,tags,home_hidden,date,created_at,excerpt,verified,categories")
        .or(publicPostOnlyFilter()).or("home_hidden.is.null,home_hidden.eq.false")
        .or("source.is.null,source.not.in.(web,gpt-draft)");
      map = r => { const entry = postRowToWorldUpdate(r); return { title: cleanTitle(entry?.label), href: entry?.href, detail: cleanTitle(r.excerpt).slice(0,280) || r.categories?.join?.(" · "), note: [r.author,shortDate(r.date), r.verified ? "אומת" : "פורסם"].filter(Boolean).join(" · ") }; };
      break;
    case "cipher":
      field = "title";
      query = select("els_records", "id,title,slug,status,visibility,home_hidden,library_published_at,created_at,search_term,torah_book,skip_distance,author_name,image_url,saved_shape:positions->>shapeUrl,saved_mini:positions->mediaVariants->>mini,saved_library:positions->mediaVariants->>library," + MATRIX_IMAGE_FIELDS)
        .eq("status", "published").eq("visibility", "public").or("home_hidden.is.null,home_hidden.eq.false");
      map = r => { const entry = publicCipherToSystemItem(r); return { title: cleanTitle(entry?.label), href: entry?.href, cipher: entry && r, detail: entry && [r.search_term,r.torah_book,r.skip_distance != null ? "דילוג " + r.skip_distance : null].filter(Boolean).join(" · "), note: entry && [r.author_name,"צופן שפורסם"].filter(Boolean).join(" · ") }; };
      break;
    case "image": {
      const batch = await fetchPublicWorldMediaPage({ client, signal, worldCatalog: true, limit:size, offset:from, namePattern: search && pattern });
      if (!batch.access.available || !Number.isSafeInteger(batch.total)) throw new Error("gallery_unavailable");
      return { total: batch.total, items: batch.items.map(media => ({
        id:media.galleryImageId, title: media.presentation?.label || "תמונת מקור", media,
        detail: media.presentation?.summary, note: "תמונת מקור · גלריה " + media.legacyPlacement.wpGalleryId,
        href: gallerySourceHref2029(Number(media.legacyPlacement.wpGalleryId), media.galleryImageId) })) };
    }
    case "message":
      field = "text";
      query = select("channel_updates", "id,created_at").eq("status", "live").eq("page_only", false)
        .neq("channel", "or-geula").or("expires_at.is.null,expires_at.gt." + new Date().toISOString());
      break;
    case "research":
      field = "statement";
      query = select("research_objects", "id,statement,kind,status,value,meta,privacy_scope,engine_verified,engine_detail,promoted_node_id,source_ref,contributor,source,terms,relates")
        .eq("privacy_scope", "public").in("status", RESEARCH_PUBLIC_VISIBLE_STATUSES);
      break;
    case "raw":
      field = "text";
      query = select("channel_updates", "id,channel,status,text,created_at").neq("channel", "or-geula");
      map = r => ({ title: r.channel, detail: r.text?.slice(0,330), note: [r.status,shortDate(r.created_at)].filter(Boolean).join(" · "), body: r.text || r.id });
      break;
    case "records":
    case "relations":
      field = "statement";
      query = select("research_objects", "id,kind,statement,terms,relates,status,privacy_scope,source_ref,engine_verified,promoted_node_id,fidelity:meta->ext->extraction_integrity->>fidelity_status");
      if (family === "relations") query.eq("kind", "relation").is("promoted_node_id", null);
      map = r => ({ title: r.statement, body: [r.id, r.source_ref, ...(r.terms || []), ...(r.relates || [])].filter(Boolean).join(" · "),
        note: [r.status, r.privacy_scope, r.fidelity, r.engine_verified ? "חישוב אומת" : "טרם אומת"].filter(Boolean).join(" · ") });
      break;
    default: throw new Error("unknown_world_family");
  }
  if (search) query.ilike(field, "%" + search.replace(/[\\%_*]/g, "\\$&") + "%");
  for (const column of order) query.order(column);
  if (signal) query.abortSignal(signal);
  const { data, count, error } = await query.range(from, chapter ? 999 : from + size - 1);
  if (error || !Array.isArray(data) || !Number.isSafeInteger(count)) throw error || new Error("missing_page");
  if (family === "number" && data.length) {
    const values = data.map(r => r.label).filter(n => /^\d+$/.test(n) && Number(n) <= 2147483647).map(Number);
    const examples = new Map();
    for (let start=0; values.length; start+=400) {
      const request = client.from("gematria_words").select("phrase,ragil").eq("is_published",true)
        .or("is_encrypted.is.null,is_encrypted.eq.false").in("ragil",values).order("id").range(start,start+399);
      if (signal) request.abortSignal(signal);
      const { data:words, error } = await request;
      if (error) break;
      for (const word of words) {
        if (!examples.has(word.ragil)) examples.set(word.ragil,[]);
        examples.get(word.ragil).push(word.phrase);
      }
      if (words.length<400) break;
    }
    const node = map;
    map = row => ({...node(row), examples:examples.get(Number(row.label))?.slice(0,2), value:Number(row.label)});
  }
  if (family === "video") map = await videoCards(client, data, signal);
  if (family === "convergence" && data.length) {
    const { data: topics, error } = await client.from("topic_cards_public")
      .select("slug,node_id,subtitle,numbers").eq("status", "approved").in("node_id", data.map(r => r.id));
    if (error) throw error;
    const node = map;
    map = r => {
      const matches = topics.filter(t => t.node_id === r.id);
      return { ...node(r), detail: cleanTitle(matches[0]?.subtitle) || node(r).detail, values: matches.length === 1 && matches[0].numbers, href: (matches.length === 1 && topic(matches[0].slug)) || worldNodeLocation(r.id) };
    };
  }
  if (family === "research") {
    const access = await worldResearchAccess(data, client);
    const refs = data.filter(r => !access.has(r.id)).map(r => r.source_ref?.split("#")[0]).filter(worldExactSourceHref);
    const sources = await readWorldExactSources(refs,{client});
    map = r => access.has(r.id) ? { gap: access.get(r.id) }
      : { title: r.statement, research: r, source: sources.get(r.source_ref?.split("#")[0])?.source, href: "/world?finding=" + r.id };
  }
  if (family === "message") {
    const sources = await readWorldExactSources(data.map(r => "channel_updates:" + r.id), { client });
    map = r => {
      const ref = "channel_updates:" + r.id;
      const entry = sources.get(ref);
      return entry?.state === "ready" ? { title: "הודעת מקור", source: entry.source, href: worldExactSourceHref(ref) }
        : { gap: exactSourceGapLabels[entry?.state] || "נדרש בירור המקור" };
    };
  }
  return { total: count, items: await Promise.all(data.map(async r => ({ id: r.id, ...await map(r) }))) };
}

function RecordBody({ id, body }) {
  const [open, toggle] = useRememberedOpen("world-access-" + id, false);
  return <details open={open} onToggle={toggle}>
    <summary>לרשומה המלאה</summary>
    <p style={{ whiteSpace: "pre-wrap" }}>{body}</p>
  </details>;
}

export default function WorldAccess2029() {
  const { isAdmin, loading, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const allowed = isAdmin && !loading;
  const options = allowed ? { ...families, ...management } : families;
  const family = params.get("family") || "number";
  const chapter = family === "verse" && params.has("book") && /^\d+$/u.test(params.get("book"))
    ? verseIdentity({ bookIdx: Number(params.get("book")), chapter: params.get("chapter"), verse: params.get("verse") }) : null;
  const requested = chapter ? 0 : Number(params.get("page"));
  const page = Number.isSafeInteger(requested * size) && Number.isInteger(requested) && requested >= 0 ? requested : 0;
  const search = chapter || Object.hasOwn(management, family) ? "" : (params.get("q") || "").slice(0, 150);
  const authorized = Object.hasOwn(options, family);
  const key = JSON.stringify([family, chapter?.verseIdentity, page, search, allowed, user?.id]);
  const [result, set] = useState(null);
  const [attempt, retry] = useState(0);
  const state = result?.key === key ? result : null;
  useReturnPlace({ entryKey: location.key, ready: Boolean(state) });
  const url = (f, index, query = "") => "/world?" + new URLSearchParams({ view: "access", family: f, page: String(index), q: query });
  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    fetchAccessPage(family, page, allowed, search, controller.signal, chapter).then(data => {
      if (!controller.signal.aborted) set({ key, ...data });
    }).catch(() => { if (!controller.signal.aborted) set({ key, error: true }); });
    return () => controller.abort();
  }, [key, attempt, authorized]);
  const positioned = useRef(null);
  useEffect(() => {
    if (!state?.items || !chapter || positioned.current === location.key) return;
    const el = document.getElementById("world-access-" + chapter.verseIdentity);
    if (el && !document.documentElement.dataset.worldReturnEntry) {
      positioned.current = location.key;
      el.scrollIntoView({block:"center",behavior:"instant"});
    }
  }, [state, chapter?.verseIdentity, location.key]);
  return <section className="sod29-section" aria-label="גישה לכל הידע">
    <div className="sod29-section-head"><h2>כל הידע בעולם</h2><Link className="sod29-action" to="/world">לעולם</Link></div>
    <div className="sod29-actions">{Object.entries(options).map(([k, title]) => <Link key={k} to={url(k, 0)}
      className={"sod29-action" + (family === k ? " primary" : "")} aria-current={family === k ? "page" : undefined}>{title}</Link>)}</div>
    {!authorized ? <p>נדרשת הרשאה לצפייה בחומר הזה.</p> : <>
      {!Object.hasOwn(management, family) && <form className="sod29-actions" key={key} onSubmit={e => {
        e.preventDefault(); navigate(url(family, 0, e.currentTarget.elements.term.value.trim()));
      }}><input name="term" aria-label="חיפוש במשפחה" maxLength={150} defaultValue={search} /><button className="sod29-action">חיפוש</button></form>}
      {!state ? <p role="status">טוען…</p> : state.error ? <button className="sod29-action" onClick={() => { set(null); retry(n => n + 1); }}>הקריאה נכשלה · נסו שוב</button> : <>
        <p role="status" data-total={state.total}>{chapter ? chapter.hebrewLabel + " · פרק " + chapter.chapter : options[family]} · {state.total.toLocaleString("he-IL")} רשומות
          {!chapter && " · עמוד " + (page + 1) + " מתוך " + Math.max(1, Math.ceil(state.total / size))}</p>
        {state.items.some(r => r.gap) && <p>{state.items.filter(r => r.href || r.body).length} מתוך {state.items.length} ניתנות לפתיחה בעמוד הנוכחי לפי הרשאה ומקור</p>}
        {chapter && !state.items.some(r => r.id === chapter.verseIdentity) && <p role="alert">הפסוק המבוקש לא נמצא בפרק.</p>}
        <div className="sod29-list">{state.items.map((item,i) => <article className="sod29-row"
          style={{overflowWrap:"anywhere",display:"grid",gridTemplateColumns:"minmax(0,1fr)",gap:8}}
          data-world-return-anchor="" key={item.id || i} id={"world-access-" + (item.id || i)} data-access-row={item.id}
          aria-current={chapter && item.id === chapter.verseIdentity ? "location" : undefined}>
          {chapter && item.id === chapter.verseIdentity && <strong>הפסוק שנבחר</strong>}
          {item.gap ? <small>{item.gap}</small> : <>
            <React.Suspense fallback={<p data-world-return-pending="media" role="status">טוען מדיה…</p>}>
            {item.media && <div className="sod29-world-story-source" style={{display:"block",margin:0,width:"100%",maxWidth:535}}><CanonicalMediaFigure2029 item={item.media} thumbnail alt={item.title} /></div>}
            {item.external && <ExternalVideoFacade2029 link={item.poster ? {...item.external,thumbnail:item.poster} : item.external} title={item.title} />}
            {!item.external && !item.video && item.poster && <img src={item.poster} loading="lazy" alt="תמונת פוסט המקור" style={{width:"100%",objectFit:"contain",maxHeight:230}}/>}
            {item.video && <div style={{maxWidth:535,width:"100%"}}><Player asset={item.video} poster={item.poster || "/logo.png"} /></div>}
            {item.cipher && <div style={{maxWidth:460}}><CipherCardImage2029 row={item.cipher} width={460} className="" fallbackText="המטריצה המלאה בקורא הצופן" /></div>}
            </React.Suspense>
            {item.avatar && <img width="60" height="60" loading="lazy" src={item.avatar} alt="" />}
            {item.verse || family === "expression" ? <RegularEvidence text={item.text || item.title} recorded={item.value} verse={item.verse} />
              : family === "message" ? <SourceEvidence source={item.source} />
              : <strong>{item.title || "רשומה חסרת כותרת"}</strong>}
            {item.examples?.length > 0 && <div>דוגמאות מהמילון בגימטריה רגילה · {item.examples.map((text,k) =>
              <React.Fragment key={k}>{k > 0 && " · "}<GemExpression2029 value={item.value} phrase={text} method="ragil" /></React.Fragment>)}</div>}
            {item.detail && item.detail !== item.title && <div>{item.detail}</div>}
            {Array.isArray(item.values) && item.values.length > 0 && <div>מספרים משויכים · {item.values.map((value,k) =>
              <React.Fragment key={k}>{k > 0 && " · "}<GemValue2029 value={value} /></React.Fragment>)}</div>}
            {item.note && <small>{item.note}</small>}
            {item.research && <ResearchEvidence row={item.research} source={item.source}/>}
            {item.body && <RecordBody id={item.id} body={item.body} />}
            <div className="sod29-actions">
              {item.drive && <a className="sod29-action" href={item.drive} target="_blank" rel="noopener noreferrer">לסרטון ב־Drive ↗</a>}
              {item.href ? <Link className="sod29-action" data-access-open={family} state={worldReturnLinkState(location.pathname + location.search)} to={item.href}>{item.action || actions[family]}</Link>
                : !item.body && <small>חסר יעד מאומת</small>}
              {item.chapterHref && <Link className="sod29-action" to={item.chapterHref}>לקריאה בפרק</Link>}
            </div>
          </>}
        </article>)}</div>
        <div className="sod29-actions">
          {page > 0 && <Link className="sod29-action" to={url(family, page - 1, search)}>הקודם</Link>}
          {!chapter && (page + 1) * size < state.total && <Link className="sod29-action" to={url(family, page + 1, search)}>הבא</Link>}
          {!chapter && state.total > size && <form onSubmit={e => { e.preventDefault(); navigate(url(family, Number(e.currentTarget.elements.p.value) - 1, search)); }}>
            <input name="p" type="number" required min="1" max={Math.ceil(state.total / size)} aria-label="מספר עמוד" />
            <button className="sod29-action">מעבר לעמוד</button></form>}
        </div>
      </>}
    </>}
  </section>;
}
