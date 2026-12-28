import { fullContentCardDateLabel } from "./contentCardDate2029.js";
// One page of the World reader. Components receive admitted destinations, never a query builder.
import { getPublicResearchClient, researchReaderForMode, PROJECTOR_MODE } from "./researchViewMode.js";
import { numberPageHref } from "./numberPageAddress.js";
import { calcGem } from "../gematriaCore.js";
import { recordedFindingCalculation } from "./zviFindingEvidence.js";
import { readWorldStudyRows, studyCalculation, studyVerseIdentity, worldReadableSource, worldSourceDestination } from "./worldLandingNavigation.js";
import { worldReviewFilter, worldAccessWindow, worldAccessLocation, readWorldPageWithRetry, cleanTitle, worldStudyHref, worldNodeLocation, worldVerseLocation, worldResearchAccess } from "./worldLandingNavigation.js";
import { publicPostOnlyFilter } from "./publicPostBoundary.js";
import { postRowToWorldUpdate } from "./worldDiscoveryStream.js";
import { worldExactSourceHref, exactSourceGapLabels } from "./worldExactSource2029.js";
import { readWorldExactSources } from "./worldExactSourceReader2029.js";
import { gallerySourceHref2029 } from "./topicSourceContext.js";
import { CONTENT_SERIES_2029 } from "./contentSeries2029Identity.js";
import { readWorldPublicPeopleIndex } from "./worldPublicPeopleIndex.js";
import { publicCipherToSystemItem } from "./systemFeedPublicSources2029.js";
import { verseIdentity } from "./tanakhVerseIdentity.js";
import { MATRIX_IMAGE_FIELDS } from "../elsMatrixImage.js";
import { fetchPublicWorldMediaPage } from "./entityHubProjection.js";
import { fetchContentSeriesMembers2029 } from "./contentSeries2029Projection.js";
import { fetchPublicVideo2029, readPublicVideoRows2029, publicVideoSourceQuery2029 } from "./publicVideo2029Reading.js";
import { publicNowMediaHref } from "./systemFeedPublicSources2029.js";
import { describeMessageLink } from "../community/messageLinks.js";
import { worldPreviewMaterialExclusion } from "./worldPreviewMaterialScope.js";
import { publicStorageMedia } from "../mediaEgressGuard.js";
import { RESEARCH_PUBLIC_VISIBLE_STATUSES, researchPublicStatusPresentation } from "./researchObjectPresentation.js";
import { publicCreditName } from "../publicIdentity.js";

export const size = 24;
export const families = {
  number: "מספרים", expression: "ביטויים", verse: "פסוקים", entity: "ישויות",
  contributor: "חוקרים", post: "מקורות ופוסטים", message: "הודעות", image: "תמונות",
  video: "סרטונים", cipher: "צפנים", research: "מחקרים", topic: "נושאים",
  event: "אירועים", convergence: "התכנסויות", series: "סדרות",
};
export const management = { records: "מחקר בכל המצבים", raw: "הודעות מקור", relations: "קשרים בבירור" };
const number = value => /^\d+$/.test(value) ? numberPageHref(value) : null;
const topic = slug => slug ? "/topic/" + encodeURIComponent(slug) : null;

export const actions = {
  number:"לחקירת המספר", expression:"לביטוי ולשיטות החישוב", verse:"לדף המספר",
  entity:"לקשרי הישות",contributor:"לספריית החוקר",post:"לקריאת הפוסט",message:"להודעה המלאה",
  image:"לתמונה בגלריה",video:"לדף הסרטון",cipher:"לפתיחת המטריצה",research:"לממצא ולראיות",
  topic:"לחקירת הנושא",event:"לקשרי האירוע",convergence:"לפרטי ההתכנסות",series:"לכל פרקי הסדרה",
};

// Reuse the public video reader's identity and source checks. Read just the
// current page's origin rows, once per source family, as in the sitemap reader.
export async function videoCards(client, assets, signal, readAlias = readPublicVideoRows2029) {
  const now = Date.now(), sources = new Map(), failed = new Set();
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
    signal?.throwIfAborted();
    if (error || !Array.isArray(data)) {
      failed.add(kind);
      return;
    }
    sources.set(spec.table,new Map(data.map(row => [String(row.id), row])));
  }));
  return async row => {
    const id = row.public_id;
    const retry = { id, retry:true, gap:"קריאת מקור הסרטון נכשלה זמנית" };
    const unavailable = { id, gap: "מקור הסרטון אינו זמין בעולם" };
    // Only the public reader resolves aliases. If it asks for a different
    // asset, re-admit the destination and its source, never the alias media.
    let redirected = false, result;
    try {
      result = await fetchPublicVideo2029(id, { signal, now, readRows: async (table, params, options) => {
        if (table === "video_media_assets_v1" && params.public_id !== "eq." + id) redirected = true;
        if (redirected) return readAlias(table, params, options);
        if (table === "video_media_assets_v1") return [row];
        return [sources.get(table)?.get(params.id.slice(3))].filter(Boolean);
      }});
    } catch (error) {
      if (!redirected || signal?.aborted || error?.name === "AbortError") throw error;
      return retry;
    }
    if (!redirected && failed.has(row.primary_source_type)) return retry;
    if (!result) return unavailable;
    if (redirected) {
      if (!result.redirectHref) return unavailable;
      return { id, title: cleanTitle(result.title), href: result.redirectHref,
        action: "לפוסט עם הסרטון", note: "הפניה מהכתובת המקורית" };
    }
    if (row.primary_source_type === "channel_update" && !result.worldSourceRef) {
      // The channel owns this video. Reuse its exact reader on the already admitted
      // source row. Only the exit link belongs here, never a World copy or player.
      const origin = sources.get("channel_updates")?.get(String(row.primary_source_id));
      if (worldPreviewMaterialExclusion(origin, "source_message") !== "or_geula") return unavailable;
      const { publicOrGeulaItem2029 } = await import("../publicContinuityReaders2029.js");
      const item = publicOrGeulaItem2029(origin, { now });
      if (!item?.href || item.mediaKind !== "video" || item.mediaHref !== result.media_url) return unavailable;
      return { id, title: "סרטון בערוץ אור הגאולה", href:item.href, action:"לצפייה בסרטון בערוץ המקור" };
    }
    const mediaUrl = result.redirectHref ? row.media_url : result.media_url;
    const link = describeMessageLink(mediaUrl);
    const external = ["youtube","vimeo"].includes(link?.kind) && link.kind === row.video_kind ? link : null;
    const drive = row.video_kind === "gdrive" && link?.host === "drive.google.com"
      && /^https:\/\/drive\.google\.com\/file\/d\/[a-zA-Z0-9_-]+$/.test(link.href) ? link.href : null;
    const local = row.video_kind === "selfhost" && publicNowMediaHref(mediaUrl);
    const video = local ? { video_kind: row.video_kind, title: result.title, media_url: local } : null;
    const poster = result.thumb_url || publicNowMediaHref(row.thumb_url) || publicNowMediaHref(row.poster_url);
    return { id, title: cleanTitle(result.title), video, poster, external, drive, href: result.redirectHref || "/video/" + id,
      action: result.redirectHref ? "לפוסט עם הסרטון" : actions.video,
      note: [result.author || result.credit,fullContentCardDateLabel(result.first_seen_at),
        video ? "וידאו באתר" : external ? link.host : drive ? "קובץ ב־Google Drive · תמונת הפוסט" : "צפייה במקור"].filter(Boolean).join(" · ") };
  };
}

// A held finding and its published message have separate admission decisions.
// Only direct message references can use this path. Keep the finding body out
// of the result even when the public source can be opened.
async function candidateMessages(rows, access, client, signal) {
  const allowed = new Set();
  const candidates = rows.filter(r => access.has(r.id) && r.status === "candidate"
    && r.privacy_scope === "public" && r.source === "channel_updates"
    && worldExactSourceHref(r.source_ref) && !worldPreviewMaterialExclusion(r, "research_object"));
  if (!candidates.length) return allowed;
  const { projectPublicResearchFinding } = await import("./worldZviApprovedFindings2029.js");
  const safe = candidates.filter(r => projectPublicResearchFinding(r, {sourceRef:r.source_ref}));
  const ids = safe.map(r => r.source_ref.slice("channel_updates:".length));
  if (!ids.length) return allowed;
  const query = publicMessages(client.from("channel_updates").select("id")).in("id", ids);
  if (signal) query.abortSignal(signal);
  const {data,error} = await query;
  signal?.throwIfAborted();
  if (!error && Array.isArray(data)) {
    const admitted = new Set(data.map(row => "channel_updates:" + row.id));
    for (const row of safe) {
      if (admitted.has(row.source_ref)) allowed.add(row.id);
    }
  }
  return allowed;
}

function publicMessages(query) {
  return query.eq("status", "live").eq("page_only", false)
    .neq("channel", "or-geula").or("expires_at.is.null,expires_at.gt." + new Date().toISOString());
}

export async function fetchAccessPage(family, page, admin, search = "", signal, chapter = null) {
  const read = () => readAccessPage(family, page, admin, search, signal, chapter);
  return readWorldPageWithRetry(read, signal);
}

async function readAccessPage(family, page, admin, search, signal, chapter) {
  const privileged = Object.hasOwn(management, family);
  const [from, end] = worldAccessWindow(page, size);
  if (privileged && !admin) throw new Error("admin_only");
  const client = privileged ? researchReaderForMode(PROJECTOR_MODE.ADMIN_ALL) : getPublicResearchClient();
  const filter = privileged ? worldReviewFilter(family, search) : null;
  if (privileged && !filter) throw new Error("invalid_private_filter");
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
        : (await readWorldPublicPeopleIndex(client)).people.map(p => ({ id: p.id, title: p.displayName, note: p.role, avatar: p.avatar, detail: ["ספריית החוקר",p.updatedAt && "עדכון פרטי החוקר " + fullContentCardDateLabel(p.updatedAt)].filter(Boolean).join(" · "), href: p.sourceHref })))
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
        note: ["עץ הידע · רשומה פעילה", r.hebrew_date, r.incoming[0].count ? "קשרים נכנסים " + r.incoming[0].count : null, r.outgoing[0].count ? "קשרים יוצאים " + r.outgoing[0].count : null].filter(Boolean).join(" · "),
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
      map = r => { const entry = postRowToWorldUpdate(r); return { title: cleanTitle(entry?.label), href: entry?.href, detail: cleanTitle(r.excerpt).slice(0,280) || r.categories?.join?.(" · "), note: [r.author,fullContentCardDateLabel(r.date), r.verified ? "אומת" : "פורסם"].filter(Boolean).join(" · ") }; };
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
      query = publicMessages(select("channel_updates", "id,created_at"));
      break;
    case "research":
      field = "statement";
      query = select("research_objects", "id,statement,kind,status,value,meta,privacy_scope,engine_verified,engine_detail,promoted_node_id,source_ref,contributor,source,terms,relates")
        .eq("privacy_scope", "public").in("status", RESEARCH_PUBLIC_VISIBLE_STATUSES);
      break;
    case "raw":
      query = select("channel_updates", "id,channel,status,text,created_at,credit,speaker,image_url,thumb_url")
        .or("channel.is.null,channel.neq.or-geula");
      map = r => {
        if (worldPreviewMaterialExclusion(r,"source_message")) return { gap:"מחוץ לתחום הקריאה בעולם" };
        const media = publicStorageMedia(r.image_url) || publicStorageMedia(r.thumb_url);
        return { title:r.channel || "הודעת מקור", body:r.text,
          source:{ text:r.text, media, attribution:publicCreditName(r.credit || r.speaker), createdAt:r.created_at,
            mediaUnavailable:Boolean((r.image_url || r.thumb_url) && !media) },
          note:[r.status, "קריאת מנהל"].filter(Boolean).join(" · "),
          href:worldAccessLocation("records",0,"channel_updates:" + r.id), action:"לרשומות המחקר של ההודעה" };
      };
      break;
    case "records":
    case "relations":
      query = select("research_objects", "id,kind,source,contributor,statement,terms,relates,status,value,privacy_scope,source_ref,engine_verified,promoted_node_id,fidelity:meta->ext->extraction_integrity->>fidelity_status,verification:engine_detail->>verification_state,extraction:meta->ext->presentation->compiled->>mode");
      if (family === "relations") query.eq("kind", "relation").is("promoted_node_id", null);
      map = r => {
        if (worldPreviewMaterialExclusion(r,"research_object")) return { gap:"מחוץ לתחום הקריאה בעולם" };
        const verified = r.verification === "mismatch" ? "אי־התאמה בבירור" : r.engine_verified ? "קיים סימון אימות ברשומה" : "טרם אומת במלואו";
        return { title:r.statement, values:r.value == null ? [] : [r.value],
          body:[r.id, r.source_ref, ...(r.terms || []), ...(r.relates || [])].filter(Boolean).join(" · "),
          note:[r.contributor, researchPublicStatusPresentation(r.status)?.label || r.status,
            r.privacy_scope === "public" ? "ציבורי" : "גישה מוגבלת", r.fidelity,
            r.extraction?.startsWith("research_extract") && "חילוץ AI", verified].filter(Boolean).join(" · "),
          href:worldStudyHref(r.id), action:r.kind === "relation" ? "לקריאת הקשר והראיות" : "לממצא ולבדיקת המקור" };
      };
      break;
    default: throw new Error("unknown_world_family");
  }
  if (filter?.type === "id") query.eq("id",filter.value);
  if (filter?.type === "number") query.eq("value",filter.value);
  if (filter?.type === "source") query.or("source_ref.eq." + filter.value + ",source_ref.like." + filter.value + "#*");
  if (!privileged && search) query.ilike(field, "%" + search.replace(/[\\%_*]/g, "\\$&") + "%");
  for (const column of order) query.order(column);
  if (signal) query.abortSignal(signal);
  // A chapter has a canonical locator, whereas a catalog page has an offset.
  const { data, count, error, status } = await (chapter ? query : query.range(from, end));
  signal?.throwIfAborted();
  if (error) throw Object.assign(new Error("world_page_read"), { status });
  if (!Array.isArray(data) || !Number.isSafeInteger(count) || (chapter && count !== data.length)) throw Error("missing_page");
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
    const messages = await candidateMessages(data, access, client, signal);
    const refs = [...new Set(data.filter(r => !access.has(r.id) || messages.has(r.id)).map(r => r.source_ref?.split("#")[0])
      .filter(worldReadableSource))];
    const sources = await readWorldExactSources(refs,{client});
    map = r => {
      if (access.has(r.id)) {
        const reviewHref = admin && !worldPreviewMaterialExclusion(r,"research_object") ? worldAccessLocation("records",0,r.id) : null;
        const entry = messages.has(r.id) && sources.get(r.source_ref);
        const href = entry?.state === "ready" && worldSourceDestination(r.source_ref,entry.source);
        return href ? { title:"הודעת מקור · הממצא בבדיקת תצוגה", href, reviewHref,
          note:"המועמד טרם אומת. הקישור פותח את ההודעה המקורית.", action:"לקריאת הודעת המקור" }
          : { gap:access.get(r.id), reviewHref, retry:entry?.state === "read_failed" };
      }
      const entry = sources.get(r.source_ref?.split("#")[0]);
      return { title:r.statement, research:r, source:entry?.source, retry:entry?.state === "read_failed",
        href:"/world?finding=" + r.id };
    };
  }
  if (family === "message") {
    const sources = await readWorldExactSources(data.map(r => "channel_updates:" + r.id), { client });
    map = r => {
      const ref = "channel_updates:" + r.id;
      const entry = sources.get(ref);
      return entry?.state === "ready" ? { title: "הודעת מקור", source: entry.source, href: worldExactSourceHref(ref) }
        : { retry:entry?.state === "read_failed", gap: exactSourceGapLabels[entry?.state] || "נדרש בירור המקור" };
    };
  }
  return { total: count, items: await Promise.all(data.map(async r => ({ id: r.id, ...await map(r) }))) };
}

// The same guarded occurrence is read again on arrival in the workspace.
// No message body, member list, or calculation is accepted from the URL.
export async function readStudy(id, expectedRef, signal) {
  const [access, sources, registry, arithmetic, methods] = await Promise.all([
    import("./researchViewMode.js"), import("./contributorFindingsProjection.js"),
    import("./worldAllResearchProjection.js"),
    import("./worldLegacyReplayProjection.js"), import("../gematria.js"),
  ]);
  const client = access.researchReaderForMode(access.PROJECTOR_MODE.ADMIN_ALL);
  const { row, rows, source } = await readWorldStudyRows({ client, id, expectedRef, signal,
    occurrence:sources.readChannelSourceOccurrence, excluded:worldPreviewMaterialExclusion });
  const verses = new Map();
  const members = rows.map(item => {
    const parts = [...new Set([...(item.terms || []), ...(item.relates || [])].filter(t => typeof t === "string" && t.trim()))];
    const references = new Map();
    for (const word of parts) {
      const ref = studyVerseIdentity(word, verseIdentity, calcGem, methods.hebrewNumeral);
      if (ref) {
        references.set(word,ref);
        if (!verses.has(ref.verseIdentity)) verses.set(ref.verseIdentity,ref);
      }
    }
    const terms = (item.terms || []).filter(t => typeof t === "string" && !references.has(t));
    const projection = registry.normalizeWorldAllResearchRow(item);
    const check = studyCalculation(item, { calcGem, terms, replay:arithmetic.replayWorldArithmeticExpression,
      recorded:recordedFindingCalculation(item) });
    return { item, projection, check, parts, references };
  });
  // Only the named book, chapter and verse. An equal number isn't a locator.
  for (const ref of verses.values()) {
    const { data, error } = await access.getPublicResearchClient().from("tanach_verses")
      .select("book_idx,chapter,verse,text,ragil").eq("book_idx",ref.corpusBookIndex)
      .eq("chapter",ref.chapter).eq("verse",ref.verse).abortSignal(signal).maybeSingle();
    if (!error && data?.text && verseIdentity({ bookIdx:data.book_idx,chapter:data.chapter,verse:data.verse })?.verseIdentity === ref.verseIdentity) {
      verses.set(ref.verseIdentity,{ ...ref, text:data.text, value:data.ragil });
    }
  }
  const ref = row.source_ref?.split("#")[0];
  let destination = null;
  if (!source && worldReadableSource(ref)) {
    const result = await readWorldExactSources([ref]);
    if (result.get(ref)?.state === "read_failed") throw Error("study_source_read_failed");
    destination = worldSourceDestination(ref,result.get(ref)?.source);
  }
  return { row, source, members, verses, destination };
}
