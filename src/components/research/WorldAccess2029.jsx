import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { getPublicResearchClient, researchReaderForMode, PROJECTOR_MODE } from "../../lib/research/researchViewMode.js";
import { numberPageHref } from "../../lib/research/numberPageAddress.js";
import { worldNodeLocation } from "../../lib/research/worldLandingNavigation.js";
import { publicPostOnlyFilter } from "../../lib/research/publicPostBoundary.js";
import { postRowToWorldUpdate } from "../../lib/research/worldDiscoveryStream.js";
import { worldExactSourceHref, exactSourceGapLabels } from "../../lib/research/worldExactSource2029.js";
import { readWorldExactSources } from "../../lib/research/worldExactSourceReader2029.js";
import { gallerySourceHref2029 } from "../../lib/research/topicSourceContext.js";
import { CONTENT_SERIES_2029 } from "../../lib/research/contentSeries2029Identity.js";
import { readWorldPublicPeopleIndex } from "../../lib/research/worldPublicPeopleIndex.js";
import { publicCipherToSystemItem } from "../../lib/research/systemFeedPublicSources2029.js";
import { verseIdentity } from "../../lib/research/tanakhVerseIdentity.js";
import { worldResearchAccess } from "../../lib/research/worldLandingNavigation.js";
import { RESEARCH_PUBLIC_VISIBLE_STATUSES, researchPublicStatusPresentation } from "../../lib/research/researchObjectPresentation.js";
import { useRememberedOpen, useReturnPlace } from "../../lib/returnPlace2029.js";
import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";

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

export async function fetchAccessPage(family, page, admin, search = "", signal) {
  const privileged = Object.hasOwn(management, family);
  if (!Number.isSafeInteger(page) || page < 0) throw new Error("invalid_page");
  if (privileged && !admin) throw new Error("admin_only");
  const client = privileged ? researchReaderForMode(PROJECTOR_MODE.ADMIN_ALL) : getPublicResearchClient();
  const from = page * size;
  const select = (table, columns) => client.from(table).select(columns, { count: "exact" });
  let query, field, map, order = ["id"];
  switch (family) {
    case "series":
    case "contributor": {
      const rows = (family === "series"
        ? CONTENT_SERIES_2029.map(s => ({ id: s.key, title: s.label, href: "/2029/posts?series=" + encodeURIComponent(s.key) }))
        : (await readWorldPublicPeopleIndex(client)).people.map(p => ({ id: p.id, title: p.displayName, href: p.sourceHref })))
        .filter(r => r.title.includes(search));
      return { total: rows.length, items: rows.slice(from, from + size) };
    }
    case "number":
    case "entity":
    case "event":
    case "convergence":
      query = select("nodes", "id,type,label").eq("is_active", true).eq("type", family);
      field = "label";
      map = r => ({ title: r.label, href: family === "number" ? number(r.label) || worldNodeLocation(r.id) : worldNodeLocation(r.id) });
      break;
    case "expression":
      query = select("gematria_words", "id,phrase,ragil,is_verified").eq("is_published", true)
        .or("is_encrypted.eq.false,is_encrypted.is.null");
      field = "phrase";
      map = r => ({ title: r.phrase, note: [r.ragil, r.is_verified ? "אומת" : "טרם אומת"].join(" · "), href: r.phrase && numberPageHref(r.phrase) });
      break;
    case "verse":
      query = select("tanach_verses", "book_idx,chapter,verse,text,ragil");
      field = "text";
      order = ["book_idx", "chapter", "verse"];
      map = r => {
        const identity = verseIdentity({ bookIdx: r.book_idx, chapter: r.chapter, verse: r.verse });
        return { id: identity?.verseIdentity, title: identity?.displayRef, body: r.text, note: "רגיל · " + r.ragil, href: number(r.ragil) };
      };
      break;
    case "topic":
      field = "title";
      query = select("topic_cards_public", "id,title,slug").eq("status", "approved");
      map = r => ({ title: r.title, href: topic(r.slug) });
      break;
    case "video":
      field = "title";
      query = select("video_media_assets_v1", "public_id,title,video_kind");
      order = ["public_id"];
      map = r => ({ id: r.public_id, title: r.title || "סרטון", href: /^[a-f0-9]{32}$/i.test(r.public_id) ? "/video/" + r.public_id : null });
      break;
    case "post":
      field = "title";
      query = select("posts", "id,slug,title,author,source,link,wp_id,tags,home_hidden,date,created_at")
        .or(publicPostOnlyFilter()).or("home_hidden.is.null,home_hidden.eq.false")
        .or("source.is.null,source.not.in.(web,gpt-draft)");
      map = r => { const entry = postRowToWorldUpdate(r); return { title: entry?.label, href: entry?.href }; };
      break;
    case "cipher":
      field = "title";
      query = select("els_records", "id,title,slug,status,visibility,home_hidden,library_published_at,created_at")
        .eq("status", "published").eq("visibility", "public").or("home_hidden.is.null,home_hidden.eq.false");
      map = r => { const entry = publicCipherToSystemItem(r); return { title: entry?.label, href: entry?.href }; };
      break;
    case "image":
      field = "name";
      query = select("gallery_images", "id,name,wp_gallery_id").eq("published", 1).eq("min_tier", 0)
        .or("curator_hidden.is.null,curator_hidden.eq.false").not("image_url", "is", null);
      map = r => ({ title: r.name || "תמונה", href: gallerySourceHref2029(Number(r.wp_gallery_id), r.id) });
      break;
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
      map = r => ({ title: r.channel, note: r.status, body: r.text || r.id });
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
  const { data, count, error } = await query.range(from, from + size - 1);
  if (error || !Array.isArray(data) || !Number.isSafeInteger(count)) throw error || new Error("missing_page");
  if (family === "convergence" && data.length) {
    const { data: topics, error } = await client.from("topic_cards_public")
      .select("slug,node_id").eq("status", "approved").in("node_id", data.map(r => r.id));
    if (error) throw error;
    map = r => {
      const matches = topics.filter(t => t.node_id === r.id);
      return { title: r.label, href: (matches.length === 1 && topic(matches[0].slug)) || worldNodeLocation(r.id) };
    };
  }
  if (family === "research") {
    const access = await worldResearchAccess(data, client);
    map = r => access.has(r.id) ? { gap: access.get(r.id) }
      : { title: r.statement, note: researchPublicStatusPresentation(r.status)?.label, href: "/world?finding=" + r.id };
  }
  if (family === "message") {
    const sources = await readWorldExactSources(data.map(r => "channel_updates:" + r.id), { client });
    map = r => {
      const ref = "channel_updates:" + r.id;
      const entry = sources.get(ref);
      return entry?.state === "ready" ? { title: entry.source.text?.slice(0, 110) || "מדיה בהודעה", href: worldExactSourceHref(ref) }
        : { gap: exactSourceGapLabels[entry?.state] || "נדרש בירור המקור" };
    };
  }
  return { total: count, items: await Promise.all(data.map(async r => ({ id: r.id, ...await map(r) }))) };
}

function RecordBody({ id, body }) {
  const [open, toggle] = useRememberedOpen("world-access-" + id, false);
  return <details open={open} onToggle={toggle}>
    <summary>קריאה מלאה</summary>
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
  const requested = Number(params.get("page"));
  const page = Number.isSafeInteger(requested * size) && Number.isInteger(requested) && requested >= 0 ? requested : 0;
  const search = Object.hasOwn(management, family) ? "" : (params.get("q") || "").slice(0, 150);
  const authorized = Object.hasOwn(options, family);
  const key = JSON.stringify([family, page, search, allowed, user?.id]);
  const [result, set] = useState(null);
  const [attempt, retry] = useState(0);
  const state = result?.key === key ? result : null;
  useReturnPlace({ entryKey: location.key, ready: Boolean(state) });
  const url = (f, index, query = "") => "/world?" + new URLSearchParams({ view: "access", family: f, page: String(index), q: query });
  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    fetchAccessPage(family, page, allowed, search, controller.signal).then(data => {
      if (!controller.signal.aborted) set({ key, ...data });
    }).catch(() => { if (!controller.signal.aborted) set({ key, error: true }); });
    return () => controller.abort();
  }, [key, attempt, authorized]);
  return <section className="sod29-section" aria-label="גישה לכל הידע">
    <div className="sod29-section-head"><h2>כל הידע בעולם</h2><Link className="sod29-action" to="/world">לעולם</Link></div>
    <div className="sod29-actions">{Object.entries(options).map(([k, title]) => <Link key={k} to={url(k, 0)}
      className={"sod29-action" + (family === k ? " primary" : "")} aria-current={family === k ? "page" : undefined}>{title}</Link>)}</div>
    {!authorized ? <p>נדרשת הרשאה לצפייה בחומר הזה.</p> : <>
      {!Object.hasOwn(management, family) && <form className="sod29-actions" key={key} onSubmit={e => {
        e.preventDefault(); navigate(url(family, 0, e.currentTarget.elements.term.value.trim()));
      }}><input name="term" aria-label="חיפוש במשפחה" maxLength={150} defaultValue={search} /><button className="sod29-action">חיפוש</button></form>}
      {!state ? <p role="status">טוען…</p> : state.error ? <button className="sod29-action" onClick={() => { set(null); retry(n => n + 1); }}>הקריאה נכשלה · נסו שוב</button> : <>
        <p role="status" data-total={state.total}>{options[family]} · {state.total.toLocaleString("he-IL")} רשומות לפני בדיקת מקור ותצוגה · עמוד {page + 1} מתוך {Math.max(1, Math.ceil(state.total / size))}</p>
        <p>{state.items.filter(r => r.href || r.body).length} מתוך {state.items.length} ניתנות לפתיחה בעמוד הנוכחי</p>
        <div className="sod29-list">{state.items.map((item,i) => <article className="sod29-row" style={{overflowWrap:"anywhere"}} key={item.id || i} id={"world-access-" + (item.id || i)} data-access-row={item.id}>
          <div><strong>{item.title || item.gap || "רשומה חסרת כותרת"}</strong><small>{item.note}</small>
            {item.body && <RecordBody id={item.id} body={item.body} />}
          </div>{item.href ? <Link className="sod29-action" state={worldReturnLinkState(location.pathname + location.search)} to={item.href}>{family === "verse" ? "לדף המספר" : "פתיחה"}</Link>
            : !item.body && !item.gap ? <small>חסר יעד מאומת</small> : null}
        </article>)}</div>
        <div className="sod29-actions">
          {page > 0 && <Link className="sod29-action" to={url(family, page - 1, search)}>הקודם</Link>}
          {(page + 1) * size < state.total && <Link className="sod29-action" to={url(family, page + 1, search)}>הבא</Link>}
          {state.total > size && <form onSubmit={e => { e.preventDefault(); navigate(url(family, Number(e.currentTarget.elements.p.value) - 1, search)); }}>
            <input name="p" type="number" required min="1" max={Math.ceil(state.total / size)} aria-label="מספר עמוד" />
            <button className="sod29-action">מעבר לעמוד</button></form>}
        </div>
      </>}
    </>}
  </section>;
}
