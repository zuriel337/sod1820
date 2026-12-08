// ניהול SEO צד-לקוח ל-SPA: כותרת, תיאור, canonical, Open Graph ו-Twitter.
// ה-SPA מוגש כ-index.html יחיד, ולכן כל דף מעדכן את התגיות בעצמו בעת טעינה.
import { resolveThumb, isVideoUrl } from "./thumbResolve.js"; // Thumbnail Validity Gate — thumbnail=תמונה בלבד
import { decodePublicEntities } from "./presentation/htmlEntities.js";

// כתובת האתר הקנונית (דומיין המותג). לשנות כאן אם הדומיין משתנה.
export const SITE_URL = "https://sod1820.co.il";
export const SITE_NAME = "SOD1820";
// Approved homepage identity, projected by the existing client and OG owners. Wording: ZURIEL 21.11.2026 (#1470), verbatim
// (geresh ׳ and gershayim ״ as in the issue). The home document's readable words are in homePublicWords2029.js (server only).
export const PUBLIC_HOME_SEO = Object.freeze({
  fullTitle: "כי לה׳ המלוכה | רמזי הגאולה, גימטריה וצפנים בתורה",
  description: "סוד 1820 — תיעוד אירועים ורמזי הגאולה דרך מספרים, מילים ופסוקים. גלו את מפת המציאות, חקרו במחשבון הגימטריה ובצופן התנ״כי, ועיינו במקורות ובמחקרים.",
  path: "/",
});
export const DEFAULT_DESC =
  "אתר כי לה' המלוכה – רמזי הגאולה הגדול בעולם. 14 שנות מחקר, תוכנת דילוגי אותיות, מחשבון גימטריה, עץ המספרים, מאגר חי של צפנים, גילויים ותובנות וכלים לקריאת המציאות בשפת המספרים.";
// תמונת ברירת מחדל לשיתוף — PNG (לא SVG: רשתות חברתיות וגוגל לא מציגות SVG).
export const DEFAULT_IMAGE = SITE_URL + "/logo.png";

// ניקוי טקסט לתיאור מטא: הסרת HTML/בוילרפלייט, קיצור לגבול מילה (~160 תווים).
export function cleanDescription(raw = "", max = 160) {
  let s = String(raw)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/^\s*מאת[:\s].{0,40}?(?=\s)/, " ")  // הסרת "מאת ..." בתחילת התוכן
    .replace(/\s+/g, " ")
    .trim();
  if (s.length <= max) return s;
  s = s.slice(0, max);
  const cut = s.lastIndexOf(" ");
  if (cut > max * 0.6) s = s.slice(0, cut);
  return s.replace(/[\s,.;:–-]+$/, "") + "…";
}

function upsertMeta(attr, key, content) {
  if (typeof document === "undefined") return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel, href) {
  if (typeof document === "undefined") return;
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * מעדכן את כל תגיות ה-SEO של הדף הנוכחי.
 * @param {object} o
 * @param {string} o.title         כותרת הדף (ללא שם האתר; יתווסף אוטומטית)
 * @param {string} [o.fullTitle]   כותרת מלאה לשימוש כמות שהיא (לא יתווסף שם האתר)
 * @param {string} [o.description] תיאור מטא
 * @param {string} [o.path]        נתיב canonical (למשל "/post"); ברירת מחדל: location.pathname
 * @param {string} [o.image]       תמונת שיתוף (URL מלא)
 * @param {string} [o.type]        og:type ("website" / "article")
 * @param {boolean} [o.noindex]    האם לחסום אינדוקס (דפי ניהול)
 * @param {boolean} [o.follow]     עם noindex: דף ציבורי שאינו מאושר לאינדוקס אך הקישורים בו נשארים נסרקים ("noindex, follow", כמו התגית
 *                                 מהשרת). בלי follow, noindex נשאר "noindex, nofollow" (דפים פרטיים, סגורים וניהול).
 * @param {string} [o.publishedTime] תאריך פרסום (ISO) — למאמרים
 * @param {string} [o.modifiedTime]  תאריך עדכון (ISO) — למאמרים
 * @param {string} [o.author]        שם הכותב — למאמרים
 * @param {string[]} [o.tags]        תגיות — למאמרים (article:tag)
 * @param {string} [o.section]       קטגוריה ראשית — למאמרים (article:section)
 */
// The site name is added once, here, for every page: a caller that already ends its title with it ("העולם · SOD1820", "ספר · SOD1820") must not get it twice.
// Titles that arrive from WP-shaped sources carry HTML entities (&quot;, &#8211;). The tab, og:title, twitter:title, the Article headline and the GA4 page_title
// (measurement reads this same <title>) must show the text, never the entity: decoded here once, as plain text (every sink below sets text or an attribute, never HTML).
export function composeSeoTitle(title) {
  const text = decodePublicEntities(String(title ?? "")).trim();
  if (!text) return SITE_NAME;
  return text === SITE_NAME || text.endsWith(` · ${SITE_NAME}`) ? text : `${text} · ${SITE_NAME}`;
}
export function applySeo(o = {}) {
  if (typeof document === "undefined") return;
  const description = o.description || DEFAULT_DESC;
  if (o.fullTitle) o = { ...o, fullTitle: decodePublicEntities(String(o.fullTitle)).trim() };
  const title = o.fullTitle ? o.fullTitle : composeSeoTitle(o.title);
  const plainTitle = decodePublicEntities(String(o.title ?? "")).trim();
  const path = o.path != null ? o.path : window.location.pathname;
  const canonical = SITE_URL + (path === "/" ? "" : path);
  const image = o.image || DEFAULT_IMAGE;
  const type = o.type || "website";

  document.title = title;
  // Measurement consumes this existing SEO projection after it belongs to the
  // current route. An old SPA title must never label the next page's view.
  const titleElement = document.head.querySelector("title");
  if (titleElement) {
    titleElement.dataset.analyticsRoute = window.location.pathname;
    titleElement.dataset.analyticsPath = path;
    titleElement.dataset.analyticsPublic = String(!o.noindex || o.follow === true);
  }
  upsertMeta("name", "description", description);
  const protectedPreview = import.meta.env?.VITE_INTEGRATED_PREVIEW === "true";
  // The browser tag and the server tag (api/og.js) are one decision: a public page that is not admitted for indexing is
  // "noindex, follow"; private, closed and protected-review pages stay "noindex, nofollow".
  upsertMeta("name", "robots", protectedPreview ? "noindex, nofollow"
    : o.noindex ? (o.follow === true ? "noindex, follow" : "noindex, nofollow") : "index, follow");
  upsertLink("canonical", canonical);

  upsertMeta("property", "og:site_name", SITE_NAME);
  upsertMeta("property", "og:locale", "he_IL");
  upsertMeta("property", "og:type", type);
  upsertMeta("property", "og:title", title);
  upsertMeta("property", "og:description", description);
  upsertMeta("property", "og:url", canonical);
  upsertMeta("property", "og:image", image);
  upsertMeta("property", "og:image:alt", plainTitle || SITE_NAME);

  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", title);
  upsertMeta("name", "twitter:description", description);
  upsertMeta("name", "twitter:image", image);

  // ── מטא ייעודי למאמרים (article:*) ──
  const artKeys = ["article:published_time", "article:modified_time", "article:author", "article:section"];
  if (type === "article") {
    if (o.publishedTime) upsertMeta("property", "article:published_time", o.publishedTime);
    if (o.modifiedTime)  upsertMeta("property", "article:modified_time", o.modifiedTime);
    if (o.author)        upsertMeta("property", "article:author", o.author);
    if (o.section)       upsertMeta("property", "article:section", o.section);
    removeMeta("property", "article:tag");
    (o.tags || []).slice(0, 8).forEach(t => addMeta("property", "article:tag", t));
  } else {
    // ניקוי שאריות ממאמר קודם בניווט SPA
    artKeys.forEach(k => removeMeta("property", k));
    removeMeta("property", "article:tag");
  }

  // ── נתוני מבנה (JSON-LD) ──
  if (type === "article") {
    setJsonLd("sod-article-ld", {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: plainTitle.slice(0, 110),
      description,
      image: [image],
      datePublished: o.publishedTime || undefined,
      dateModified: o.modifiedTime || o.publishedTime || undefined,
      author: { "@type": o.author ? "Person" : "Organization", name: o.author || SITE_NAME },
      publisher: {
        "@type": "Organization", name: SITE_NAME,
        logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png" },
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
      inLanguage: "he-IL",
    });
  } else {
    removeJsonLd("sod-article-ld");
  }
}

// ── JSON-LD לדף-ישות (מספר/ביטוי) — נעילת צוריאל #2: מתאר ישות, לא כתבה ──
// @graph: DefinedTerm (הישות עצמה) + WebPage (הדף) + BreadcrumbList (בית→מספרים→הערך).
// לא Article: מספר אינו חדשה. משתמשים בזה במקום article-ld בדף המספר.
export function setEntityJsonLd({ term, value, isNumber, path, description, image } = {}) {
  if (typeof document === "undefined") return;
  const canonical = SITE_URL + (path || "");
  const name = isNumber ? String(value) : `${term} · ${value}`;
  const desc = description || DEFAULT_DESC;
  const graph = [
    {
      "@type": "DefinedTerm",
      "@id": canonical + "#term",
      name,
      termCode: String(value),
      description: desc,
      inDefinedTermSet: { "@type": "DefinedTermSet", name: "גימטריה — סוד 1820", url: SITE_URL + "/gematria" },
      url: canonical,
    },
    {
      "@type": "WebPage",
      "@id": canonical,
      url: canonical,
      name: isNumber ? `${value} — דף המספר · ${SITE_NAME}` : `${term} · ${value} — דף הביטוי · ${SITE_NAME}`,
      description: desc,
      inLanguage: "he-IL",
      isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
      about: { "@id": canonical + "#term" },
      primaryImageOfPage: image ? { "@type": "ImageObject", url: image } : undefined,
      breadcrumb: { "@id": canonical + "#breadcrumb" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": canonical + "#breadcrumb",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "בית", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "מספרים", item: SITE_URL + "/number" },
        { "@type": "ListItem", position: 3, name, item: canonical },
      ],
    },
  ];
  setJsonLd("sod-entity-ld", { "@context": "https://schema.org", "@graph": graph });
  removeJsonLd("sod-article-ld"); // ודא שאין כפילות עם ה-Article הישן
}
export function clearEntityJsonLd() { removeJsonLd("sod-entity-ld"); }


// ── JSON-LD להתכנסות (/topic/:slug) ──
// Convergence is a research/discovery WebPage, not automatically an Article and never a Fact.
// Uses only owner-backed public metadata already present on the canonical Topic projection.
export function setConvergenceJsonLd({
  title,
  description,
  path,
  numbers = [],
  datePublished = null,
  dateModified = null,
  image = null,
} = {}) {
  const canonical = SITE_URL + (path || "");
  const name = plain(title || "התכנסות", 110);
  const desc = cleanDescription(description || name, 300);
  const numericAbout = [...new Set((Array.isArray(numbers) ? numbers : [])
    .map(Number)
    .filter(Number.isFinite))]
    .slice(0, 20)
    .map((value) => ({
      "@type": "Thing",
      name: String(value),
      url: `${SITE_URL}/number/${encodeURIComponent(value)}`,
    }));

  const page = {
    "@type": "WebPage",
    "@id": canonical,
    url: canonical,
    name,
    description: desc,
    inLanguage: "he",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png" } },
    breadcrumb: { "@id": canonical + "#breadcrumb" },
    ...(numericAbout.length ? { about: numericAbout } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(image ? { primaryImageOfPage: { "@type": "ImageObject", url: image } } : {}),
  };

  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@id": canonical + "#breadcrumb",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "SOD1820", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "העולם", item: SITE_URL + "/world" },
      { "@type": "ListItem", position: 3, name, item: canonical },
    ],
  };

  setJsonLd("sod-convergence-ld", { "@context": "https://schema.org", "@graph": [page, breadcrumb] });
  removeJsonLd("sod-article-ld");
  removeJsonLd("sod-entity-ld");
}

export function clearConvergenceJsonLd() { removeJsonLd("sod-convergence-ld"); }

// ── JSON-LD לדף חוקר/תורם (/community/researcher/:slug) — ProfilePage + Person ──
// נבנה אך-ורק מנתוני-ה-contributor הקיימים (שם/תפקיד/ביו/אווטאר) — בלי להמציא עובדות.
// מוצג רק לחוקרים אצורים (לא לפרופילי-r-hash האוטומטיים שהם noindex).
export function setResearcherJsonLd({ name, role, path, image, bio } = {}) {
  if (typeof document === "undefined") return;
  const canonical = SITE_URL + (path || "");
  setJsonLd("sod-researcher-ld", {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": canonical,
    url: canonical,
    inLanguage: "he-IL",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
    mainEntity: {
      "@type": "Person",
      name: name || SITE_NAME,
      ...(role ? { jobTitle: role } : {}),
      ...(bio ? { description: String(bio).slice(0, 500) } : {}),
      ...(image ? { image } : {}),
      url: canonical,
    },
  });
}
export function clearResearcherJsonLd() { removeJsonLd("sod-researcher-ld"); }

// ── JSON-LD לפתיל פורום (/forum/:id) — DiscussionForumPosting ──
// זה המארקאפ שמזין את דוח «פורום דיונים» (Discussion Forum) ב-Search Console.
// הפתיל = תרומת-מחקר (research_contributions); התגובות = רשומות עם parent_id=הפתיל.
// גוגל מרנדר את ה-SPA וקורא את ה-JSON-LD הזה (הבוט-routing של הסושיאל נפרד, ב-api/og.js).
// דרישות גוגל: author + datePublished על הפוסט; author + text על כל Comment.
function plain(raw = "", max = 5000) {
  return String(raw).replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ")
    .replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
export function setForumThreadJsonLd({ thread, replies = [], path, image } = {}) {
  if (typeof document === "undefined" || !thread) return;
  const canonical = SITE_URL + (path || "");
  const person = n => ({ "@type": "Person", name: (n && String(n).trim()) || "חבר הקהילה" });
  const text = plain(thread.body || thread.title || "");
  const headline = plain(thread.title || text, 110) || "דיון מחקר";
  const when = thread.created_at || undefined;
  const comments = (replies || [])
    .filter(r => r && (r.body || r.title))
    .map(r => ({
      "@type": "Comment",
      text: plain(r.body || r.title || ""),
      datePublished: r.created_at || undefined,
      author: person(r.author_name),
    }));
  const ld = {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    "@id": canonical + "#discussion",
    headline,
    articleBody: text,
    url: canonical,
    mainEntityOfPage: canonical,
    datePublished: when,
    dateModified: when,
    author: person(thread.author_name),
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png" } },
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
    inLanguage: "he-IL",
    image: image ? [image] : undefined,
    interactionStatistic: {
      "@type": "InteractionCounter",
      interactionType: "https://schema.org/CommentAction",
      userInteractionCount: comments.length,
    },
  };
  if (comments.length) { ld.comment = comments; ld.commentCount = comments.length; }
  setJsonLd("sod-forum-ld", ld);
  removeJsonLd("sod-article-ld"); // דיון אינו Article — מונע כפילות-סוג
}
export function clearForumJsonLd() { removeJsonLd("sod-forum-ld"); }

// 📅 uploadDate ל-VideoObject חייב להיות ISO 8601 **עם אזור-זמן** (דרישת דוח «סרטונים» ב-GSC:
//    date בלבד «YYYY-MM-DD» → אזהרות «ערך לא תקין» + «חסר אזור-זמן»). המקור אצלנו הוא תאריך-בלבד
//    (home_videos.uploaded_at = date · פוסטים = date), לכן מעגנים לחצות UTC (+00:00) — תקין,
//    יציב (לא מזיז את היום), ומספק את דרישת ה-timezone. ערך שכבר מלא-ותקין נשאר כפי-שהוא.
function videoUploadDate(raw) {
  if (!raw) return undefined;
  const s = String(raw).trim();
  const day = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!day) return undefined;                                   // ערך לא-מזוהה → משמיטים (עדיף מ«לא תקין»)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(s)) return s; // כבר תקין עם tz
  return `${day[1]}T00:00:00+00:00`;                            // date-only → חצות UTC עם offset מפורש
}

// ── JSON-LD לגלריית הסרטים (דף הבית) — ItemList של VideoObject ──
// מזין את דוח «וידאו» ב-Search Console → הסרטונים מופיעים כתוצאות-וידאו עשירות בגוגל
// (thumbnail + כותרת), כדי שמי שמחפש את הסרטונים של סוד1820 יגיע אליהם ראשון.
// דרישות גוגל ל-VideoObject: name · thumbnailUrl · uploadDate · embedUrl/contentUrl.
export function setVideoGalleryJsonLd(videos = []) {
  if (typeof document === "undefined") return;
  const list = (videos || []).filter(v => v && v.yt);
  if (!list.length) { removeJsonLd("sod-video-ld"); return; }
  const items = list.map((v, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "VideoObject",
      name: plain(v.title || "", 110) || SITE_NAME,
      description: plain(v.title || "", 300) || SITE_NAME,
      thumbnailUrl: [resolveThumb([v.poster_url, `https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg`], plain(v.title || "", 60))],
      uploadDate: videoUploadDate(v.uploaded_at),
      embedUrl: v.yt ? `https://www.youtube-nocookie.com/embed/${v.yt}` : undefined,
      contentUrl: v.video_url || (v.yt ? `https://www.youtube.com/watch?v=${v.yt}` : undefined),
      url: v.slug ? `${SITE_URL}/${v.slug}` : `https://youtu.be/${v.yt}`,
      inLanguage: "he-IL",
      publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png" } },
    },
  }));
  setJsonLd("sod-video-ld", {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": SITE_URL + "/#video-gallery",
    name: "גלריית הסרטים — סוד 1820",
    itemListElement: items,
  });
}
export function clearVideoGalleryJsonLd() { removeJsonLd("sod-video-ld"); }

// ── JSON-LD לדף «אור הגאולה» (/or-geula) — ItemList של VideoObject מקבצי-הווידאו של הערוץ ──
// מזין את דוח «וידאו» ב-Search Console → הסרטונים של אור הגאולה מופיעים כתוצאות-וידאו עשירות
// (thumbnail + כותרת) בגוגל. אלו **קבצי-מדיה** (channel_updates: image_url=mp4, thumb_url=תמונה),
// לא יוטיוב — לכן VideoObject עם contentUrl (הקובץ) + thumbnailUrl + uploadDate + url לסרטון הספציפי
// (/or-geula?v=id, ה-deep-link הקיים). דרישות גוגל ל-VideoObject: name · thumbnailUrl · uploadDate · contentUrl.
const OG_VIDEO_RE = /\.(mp4|mov|webm|m4v|avi|mkv)($|\?|#)/i;
export function setOrGeulaVideosJsonLd(rows = []) {
  if (typeof document === "undefined") return;
  const clean = (t) => { const s = plain(t || ""); return (s && s !== "📷 עדכון" && s !== "🎬 עדכון וידאו") ? s : ""; };
  const vids = (rows || []).filter(r => r && r.image_url && OG_VIDEO_RE.test(r.image_url)).slice(0, 50);
  if (!vids.length) { removeJsonLd("sod-orgeula-vid-ld"); return; }
  const items = vids.map((v, i) => {
    const name = clean(v.seo_title || v.text).slice(0, 110) || "אור הגאולה — סרטון";
    return {
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "VideoObject",
        name,
        description: clean(v.text).slice(0, 300) || name,
        // Thumbnail Validity Gate: thumb_url רק אם תמונה; אחרת cardThumb.
        thumbnailUrl: [resolveThumb([v.thumb_url], name, "אור הגאולה · סרטון", "orgeula")],
        uploadDate: videoUploadDate(v.created_at),
        contentUrl: v.image_url,
        url: `${SITE_URL}/or-geula/video/${v.id}`,
        inLanguage: "he-IL",
        publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png" } },
      },
    };
  });
  setJsonLd("sod-orgeula-vid-ld", {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": SITE_URL + "/or-geula#videos",
    name: "אור הגאולה — אוסף הסרטונים והרמזים",
    numberOfItems: items.length,
    itemListElement: items,
  });
}
export function clearOrGeulaVideosJsonLd() { removeJsonLd("sod-orgeula-vid-ld"); }

// ── חילוץ ווידאו-ראשי מתוכן-פוסט ──────────────────────────────────────────────
// מחזיר {contentUrl?, embedUrl?, poster?} מתוך ה-HTML של הפוסט, או null אם אין ווידאו.
// מקורות: <source>/<video> עם .mp4 מאוחסן-עצמי · יוטיוב (embed/watch/youtu.be). poster= לתמונה.
const _POST_MP4_RE = /<(?:source|video)[^>]+src="([^"]+\.mp4[^"]*)"/i;
const _POST_MP4_BARE_RE = /(https?:\/\/[^"'\s<>]+\.mp4)/i;
const _POST_YT_RE = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([A-Za-z0-9_-]{11})/i;
export function extractPostVideo(post = {}) {
  const c = typeof post.content === "string" ? post.content : "";
  if (!c) return null;
  const mp4 = c.match(_POST_MP4_RE) || c.match(_POST_MP4_BARE_RE);
  const yt = c.match(_POST_YT_RE);
  const poster = (c.match(/poster="([^"]+)"/i) || [])[1] || null;
  if (!mp4 && !yt) return null;
  return {
    contentUrl: mp4 ? mp4[1] : undefined,
    embedUrl: yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}` : undefined,
    poster,
  };
}

// ── JSON-LD VideoObject לפוסט שיש בו סרטון מוטמע (video-primary או incidental) ──
// דרישות גוגל: name · thumbnailUrl · uploadDate · (contentUrl|embedUrl). מתקן «הסרטון לא מופיע בדף
// צפייה» — GSC מזהה סרטון מוטמע בעמוד (crawl/render) בלי JSON-LD תואם ומדווח שהוא "נעלם". לכן
// מיושם על **כל** פוסט עם וידאו-בתוכן, לא רק category='וידאו' (תיקון 1.9.2026 — פוסטים ישנים עם
// סרטון-אגבי, כמו "עילוי נשמה"/"מסר חדש", דווחו חסרים כי נגזרו על-ידי בדיקת-קטגוריה בלבד).
// primary=true (video-primary, category='וידאו'): הסרטון הוא הישות המרכזית → mainEntityOfPage +
// מסיר את ה-Article LD (מונע סתירת-זהות Article↔Video). primary=false (וידאו אגבי בתוך מאמר):
// משאירים את ה-Article כישות המרכזית — מוסיפים VideoObject בלי mainEntityOfPage, כתיאור-משלים
// בלבד (שני סוגי-מבנה יכולים לדור זה-לצד-זה כל עוד רק אחד תובע את "הישות המרכזית של העמוד").
// נכשל-שקט (מחזיר false) אם אין וידאו בתוכן כלל — אז נשארים עם ה-Article (Rank, Don't Hide).
export function setPostVideoJsonLd({ post = {}, path, description, primary = true } = {}) {
  if (typeof document === "undefined") return false;
  const v = extractPostVideo(post);
  if (!v || (!v.contentUrl && !v.embedUrl)) { removeJsonLd("sod-post-video-ld"); return false; }
  const canonical = SITE_URL + (path || "");
  const name = plain(post.title || "", 110) || SITE_NAME;
  const desc = description || cleanDescription(post.excerpt || post.content || "") || name;
  // Thumbnail Validity Gate: מועמדי-תמונה (image_url/poster) שאינם קובץ-וידאו; אחרת cardThumb.
  const thumb = resolveThumb([post.image_url, v && v.poster], name);
  setJsonLd("sod-post-video-ld", {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    "@id": canonical + "#video",
    name,
    description: desc,
    thumbnailUrl: [thumb],
    uploadDate: videoUploadDate(post.date || post.modified),
    contentUrl: v.contentUrl || undefined,
    embedUrl: v.embedUrl || undefined,
    url: canonical,
    mainEntityOfPage: primary ? { "@type": "WebPage", "@id": canonical } : undefined,
    inLanguage: "he-IL",
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png" } },
  });
  if (primary) removeJsonLd("sod-article-ld"); // video-primary → הישות המרכזית היא הסרטון, לא מאמר
  return true;
}
export function clearPostVideoJsonLd() { removeJsonLd("sod-post-video-ld"); }

// ── JSON-LD VideoObject יחיד לדף-הצפייה של סרטון אור-הגאולה (/or-geula/video/:id) ──
// canonical עצמאי לכל סרטון (מתקן את קריסת-ה-canonical של /or-geula?v=). mainEntityOfPage = ה-watch URL.
export function setOrGeulaSingleVideoJsonLd(v, path) {
  if (typeof document === "undefined") return false;
  const clean = (t) => { const s = plain(t || ""); return (s && s !== "📷 עדכון" && s !== "🎬 עדכון וידאו") ? s : ""; };
  if (!v || !v.image_url || !OG_VIDEO_RE.test(v.image_url)) { removeJsonLd("sod-orgeula-one-ld"); return false; }
  const canonical = SITE_URL + (path || `/or-geula/video/${v.id}`);
  const name = clean(v.seo_title || v.text).slice(0, 110) || "אור הגאולה — סרטון";
  // Thumbnail Validity Gate: thumb_url רק אם תמונה (לא mp4); אחרת cardThumb.
  const thumb = resolveThumb([v.thumb_url], name, "אור הגאולה · סרטון", "orgeula");
  setJsonLd("sod-orgeula-one-ld", {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    "@id": canonical + "#video",
    name,
    description: clean(v.text).slice(0, 300) || name,
    thumbnailUrl: [thumb],
    uploadDate: videoUploadDate(v.created_at),
    contentUrl: v.image_url,
    url: canonical,
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    inLanguage: "he-IL",
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png" } },
  });
  removeJsonLd("sod-orgeula-vid-ld"); // בדף-צפייה יחיד אין ItemList — רק ה-VideoObject הזה
  return true;
}
export function clearOrGeulaSingleVideoJsonLd() { removeJsonLd("sod-orgeula-one-ld"); }

// ── JSON-LD VideoObject אחיד ל-/video/:assetId (fallback קנוני ל-assets בלי דף עשיר) ──
export function setUnifiedVideoJsonLd(asset, path) {
  if (typeof document === "undefined") return false;
  if (!asset || !asset.media_url) { removeJsonLd("sod-unified-video-ld"); return false; }
  const canonical = SITE_URL + (path || `/video/${asset.public_id || ""}`);
  const name = plain(asset.title || "סרטון", 110) || "סרטון";
  const topics = Array.isArray(asset.topics) ? asset.topics.filter(Boolean) : [];
  const desc = topics.length ? `${name} — ${topics.slice(0, 5).join(" · ")}` : name;
  const thumb = resolveThumb([asset.thumb_url, asset.poster_url], name, "SOD1820 · וידאו", "video");
  const yt = asset.youtube_id || (asset.video_kind === "youtube" ? String(asset.media_url || "").match(/[?&]v=([A-Za-z0-9_-]{11})/)?.[1] : null);
  const vimeo = asset.video_kind === "vimeo" ? String(asset.media_url || "").match(/vimeo\.com\/(\d+)/)?.[1] : null;
  setJsonLd("sod-unified-video-ld", {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    "@id": canonical + "#video",
    name,
    description: desc.slice(0, 300),
    thumbnailUrl: [thumb],
    uploadDate: videoUploadDate(asset.first_seen_at || asset.last_seen_at),
    contentUrl: asset.video_kind === "selfhost" ? asset.media_url : undefined,
    embedUrl: yt ? `https://www.youtube-nocookie.com/embed/${yt}` : (vimeo ? `https://player.vimeo.com/video/${vimeo}` : undefined),
    url: canonical,
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    inLanguage: "he-IL",
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png" } },
  });
  return true;
}
export function clearUnifiedVideoJsonLd() { removeJsonLd("sod-unified-video-ld"); }

// ── עוזרי מטא נוספים ──
function addMeta(attr, key, content) {
  if (typeof document === "undefined") return;
  const el = document.createElement("meta");
  el.setAttribute(attr, key);
  el.setAttribute("content", content);
  el.setAttribute("data-sod-multi", key);
  document.head.appendChild(el);
}
function removeMeta(attr, key) {
  if (typeof document === "undefined") return;
  document.head.querySelectorAll(`meta[${attr}="${key}"]`).forEach(el => el.remove());
}
export function setJsonLd(id, obj) {
  if (typeof document === "undefined") return;
  const clean = JSON.parse(JSON.stringify(obj)); // מסיר undefined
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(clean);
}
export function removeJsonLd(id) {
  if (typeof document === "undefined") return;
  document.getElementById(id)?.remove();
}
