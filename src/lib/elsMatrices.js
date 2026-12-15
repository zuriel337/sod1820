// 🖼️ מטריצות-דילוג שמורות (els_records) — עדשת-לקוח על הטבלה הקיימת. שיתופיות ולשיתוף.
// קריאה ציבורית למאושרות (status=published). כתיבה/אישור דרך RPC (SECURITY DEFINER).
import { supabase, SUPABASE_URL, SUPABASE_ANON } from "./supabase.js";

import { MATRIX_IMAGE_FIELDS } from "./elsMatrixImage.js";

const COLS = "id,slug,title,search_term,scope,skip_distance,direction,start_index,corpus_id,engine_detail,positions,image_url,description,author_name,primary_number,anchor_numbers,source,created_at,self_published";

// Cards need metadata only. The full saved positions are fetched on explicit open.
const LIBRARY_COLS = COLS.split(",").filter(column => !["positions", "engine_detail"].includes(column)).join(",") + "," + MATRIX_IMAGE_FIELDS + ",saved_shape:positions->>shapeUrl,saved_mini:positions->mediaVariants->>mini,saved_library:positions->mediaVariants->>library";
const REVIEW_COLS = `${LIBRARY_COLS},term_norm,engine_detail`;

// The native library reads the same rows under the caller's RLS. Pagination never
// silently turns an arbitrary first 100 records into the complete collection.
export async function getMatrixLibraryPage({ view = "public", userId, query = "", offset = 0, pageSize = 24 } = {}) {
  if (view !== "mine" && view !== "review") {
    const { publicLibraryQuery2029, readPublicLibraryRows2029 } = await import("./research/publicLibraryContinuity2029.js");
    const spec = publicLibraryQuery2029({ kind: "codes", sort: "date", collection: view === "latest" ? "latest" : "published", q: query, offset, limit: pageSize });
    const rows = await readPublicLibraryRows2029(spec);
    return { rows: rows.slice(0, spec.pageSize), more: rows.length > spec.pageSize };
  }
  if (!supabase) throw new Error("library_unavailable");
  if (view === "mine" && !userId) return { rows: [], more: false };
  const size = Math.max(1, Math.min(48, Math.trunc(Number(pageSize)) || 24));
  const start = Math.max(0, Math.trunc(Number(offset)) || 0);
  const reviewView = view === "review";
  let request = supabase.from("els_records").select((reviewView ? REVIEW_COLS : LIBRARY_COLS) + ",status,visibility,owner_user_id,auto_published");
  if (view === "mine") request = request.eq("owner_user_id", userId);
  // Remove PostgREST filter syntax, while retaining Hebrew terms and normal titles.
  const words = String(query).replace(/[%,()."\\]/g, " ").trim().slice(0, 120);
  if (words) request = request.or(`search_term.ilike.%${words}%,title.ilike.%${words}%`);
  const { data, error } = await request.order("created_at", { ascending: false }).order("id", { ascending: false }).range(start, start + size);
  if (error) throw error;
  return { rows: (data || []).slice(0, size), more: (data || []).length > size };
}

export async function getMatrixById(id) {
  if (!supabase || !id) return null;
  const { data, error } = await supabase.from("els_records").select(COLS + ",status,visibility,owner_user_id").eq("id", id).maybeSingle();
  if (error) throw error;
  return data || null;
}

// The embedded gallery replays only these saved fields. Do not transfer
// inline image bytes for up to 60 records just to initialise the engine.
const REPLAY_KEYS = ["findings", "searchWindow", "view", "hideMain", "postUrl", "postTitle"];
const REPLAY_COLS = COLS.replace(",positions,", "," + REPLAY_KEYS.map(key => `saved_${key}:positions->${key}`).join(",") + ",");

// Recent public publications from all sources for the existing embedded gallery.
export async function getSavedMatrices(limit = 100) {
  if (!supabase) return [];
  try {
    const { data } = await supabase.from("els_records").select(REPLAY_COLS)
      .eq("status", "published").eq("visibility", "public")
      .order("created_at", { ascending: false }).limit(limit);
    return (data || []).map(row => ({ ...row,
      positions: Object.fromEntries(REPLAY_KEYS.map(key => [key, row[`saved_${key}`]])),
    }));
  } catch { return []; }
}

// 🔠 צפני-מערכת — published שהמערכת/אדמין הוסיפה (לא 'community' → פורום; לא 'research' → תיקייה נסתרת).
//    שייכים לזרם-המערכת הקנוני («פעילות האתר»/עדכונים אחרונים). עץ אחד: אותו els_records, עדשה שונה.
export async function getSystemCiphers(limit = 20) {
  if (!supabase) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS)
      .eq("status", "published").not("source", "in", "(community,research)")
      .not("home_hidden", "is", true)   // 🙈 צופן שאדמין הסתיר מ«עדכונים אחרונים» בבית
      .order("created_at", { ascending: false }).limit(limit);
    return data || [];
  } catch { return []; }
}

// Public research publications are also available as a filtered collection.
export async function getResearchMatrices(limit = 100) {
  if (!supabase) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS)
      .eq("status", "published").eq("visibility", "public").eq("source", "research")
      .order("importance", { ascending: false }).order("created_at", { ascending: false }).limit(limit);
    return data || [];
  } catch { return []; }
}

// 🔗 עמוד קנוני לצופן — שליפה לפי slug. בלי סינון-סטטוס בצד-לקוח: ה-RLS מחליט —
// אנונימי רואה רק published+public; בעל-הצופן/אדמין רואים גם טיוטה/מוסתר (לניהול מהעמוד).
// 🔄 עוקף קאש-דפדפן (cache:no-store): PostgREST מחזיר את התגובה בלי Cache-Control, ולכן אחרי
//    עריכה/שמירה-מחדש הדפדפן עלול להגיש את ה-JSON הישן (הבאג «בחלון-סתר מופיעה הגרסה הישנה»).
//    fetch ישיר עם no-store מבטיח שהעמוד תמיד מקבל את הרשומה הטרייה. RLS נשמר: משתמש מחובר
//    שולח את access_token שלו (רואה גם טיוטה/פרטי משלו), אנונימי שולח anon (רק published+public).
export async function getMatrixBySlug(slug) {
  if (!supabase || !slug) return null;
  try {
    let token = SUPABASE_ANON;
    try { const { data: s } = await supabase.auth.getSession(); if (s?.session?.access_token) token = s.session.access_token; } catch { /* אנונימי */ }
    const url = `${SUPABASE_URL}/rest/v1/els_records?slug=eq.${encodeURIComponent(slug)}&select=${COLS},status,visibility,owner_user_id&limit=1`;
    const res = await fetch(url, {
      cache: "no-store",
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    if (!res.ok) throw new Error("rest " + res.status);
    const rows = await res.json();
    return (Array.isArray(rows) ? rows[0] : rows) || null;
  } catch {
    // נפילה ל-supabase-js אם ה-fetch נכשל (רשת/CORS חריג) — לפחות נטען, גם אם דרך הקאש
    try {
      const { data } = await supabase.from("els_records").select(COLS + ",status,visibility,owner_user_id").eq("slug", slug).maybeSingle();
      return data || null;
    } catch { return null; }
  }
}

// 🔠 הצפנים שלי — כל המטריצות ששמרתי (els_records שבבעלותי), בכל הסטטוסים.
// RLS els_owner_read מתיר לבעלים לקרוא את שלו (כולל pending/private). עדשה אישית — מקשרת
// לעמוד הקנוני /codes/:slug (לפורסמו), לא משכפלת. עץ אחד.
export async function getMyMatrices(uid, limit = 100) {
  if (!supabase || !uid) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS + ",status,visibility")
      .eq("owner_user_id", uid).order("created_at", { ascending: false }).limit(limit);
    return data || [];
  } catch { return []; }
}

// 🌳 עץ אחד — הצפנים שמחוברים למספר הזה: primary_number=המספר (הדילוג) או שהמספר בין
// anchor_numbers (דילוג/גימטריית-המונח/גימטריית-הממצאים). עדשה הפוכה לדף-המספר (/number/:n).
// כך צופן «מלך ישראל בדילוג 103» מופיע גם ב-/number/103 וגם ב-/number/631 — לא משכפל, מפנה ל-/codes/:slug.
export async function getCiphersForNumber(n, limit = 12) {
  const num = parseInt(n, 10);
  if (!supabase || !Number.isFinite(num) || num <= 0) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS)
      .eq("status", "published")
      .or(`primary_number.eq.${num},anchor_numbers.cs.{${num}}`)
      .order("created_at", { ascending: false }).limit(limit);
    return data || [];
  } catch { return []; }
}

// 🔀 אדמין — כל ה«גרסאות» הממתינות (positions.variantOf קיים, לא-מוסתרות), לתור-האישור המרוכז.
// כל גרסה נושאת variantOfSlug (נשמר ב-#2) → קישור לעמוד-המקור למיזוג.
export async function getAllVariants(limit = 100) {
  if (!supabase) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS + ",status")
      .not("positions->>variantOf", "is", null).neq("status", "hidden")
      .order("created_at", { ascending: false }).limit(limit);
    return data || [];
  } catch { return []; }
}

// אדמין — מטריצות ממתינות לאישור
export async function getPendingMatrices(limit = 100) {
  if (!supabase) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS + ",status")
      .eq("status", "pending").order("created_at", { ascending: false }).limit(limit);
    return data || [];
  } catch { return []; }
}

// 🗂️ אדמין — כל הטיוטות והמוסתרים (status != published). RLS admin_all_els מתיר לאדמין
// לקרוא הכל; ללא-אדמין הפוליסי חוסם → מוחזר ריק. עדשה לתיקיית-הניהול בספריית-הצפנים.
export async function getDraftMatrices(limit = 200) {
  if (!supabase) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS + ",status,visibility")
      .neq("status", "published").order("created_at", { ascending: false }).limit(limit);
    return data || [];
  } catch { return []; }
}

// 📁 תיק המחקר — כל המטריצות של חוקר שגלויות בתיק שלו: «בתיק שלי» (self_published) או שפורסמו לאתר.
// עדשה ציבורית — anon רואה דרך policy public_read_self_published_els/public_read_published_els.
// לא כולל טיוטות פרטיות. מקשרת לעמוד הקנוני /codes/:slug (עץ אחד), לא משכפלת.
export async function getMatricesByOwner(uid, limit = 200) {
  if (!supabase || !uid) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS + ",status")
      .eq("owner_user_id", uid)
      .or("self_published.eq.true,status.eq.published")
      .order("created_at", { ascending: false }).limit(limit);
    return data || [];
  } catch { return []; }
}

// Consent comes from the current confirmation, never saved positions or a public flag.
// Preserve old request shapes for the personal page and for withdrawal.
const libraryChoice = choice => choice === "central_library_v1" ? { p_library_consent: { central_library: "v1" } } : {};

export async function selfPublishMatrix(id, on, libraryConsent) {
  if (typeof on !== "boolean") return { ok: false, error: "missing_choice" };
  if (libraryConsent !== undefined && (!on || libraryConsent !== "central_library_v1")) return { ok: false, error: "invalid_library_consent" };
  const { data, error } = await supabase.rpc("self_publish_matrix", { p_id: id, p_on: on, ...libraryChoice(libraryConsent) });
  if (libraryConsent && (error?.code === "PGRST202" || error?.status === 404)) return { ok: false, error: "unavailable" };
  if (libraryConsent && data?.ok && (data.visibility !== "public" || !(data.status === "published" || (data.status === "pending" && data.self_published === true)))) return { ok: false, error: "unavailable" };
  if (error) throw error;
  return data;
}

// 📚 בקשת אישור לספרייה המרכזית — בעלים בלבד, רק על צופן שפורסם בדף שלי. אינה מאשרת דבר: האישור נשאר בידי המנהל (moderate_els_matrix).
// מחזיר {ok:true,status} או {ok:false,error:'not_public'|'withheld'|'not_owner'|'not_found'|'not_authenticated'}.
export async function requestLibraryReview(id, on = true) {
  const { data, error } = await supabase.rpc("request_els_library_review", { p_id: id, p_on: on });
  // Deploy-order safety: before the SQL is applied the function does not exist (PGRST202 / 404). Say so; never throw a raw error at the owner.
  if (error?.code === "PGRST202" || error?.status === 404) return { ok: false, error: "unavailable" };
  if (error) throw error;
  return data;
}

// 💡 צפנים חזקים של המשתמש עצמו — המלצה פרטית לבעלים בלבד (heuristic לא מכויל). ריק כשאין.
export async function getMyStrongCiphers() {
  const { data, error } = await supabase.rpc("els_my_strong_ciphers", {});
  if (error?.code === "PGRST202" || error?.status === 404) return [];   // SQL not applied yet: no recommendation, nothing breaks
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// ✏️🗑 ניהול הצפנים שלי — בעלים בלבד, ורק על רשומה שלא אושרה לפרסום (status != 'published').
// RPC מחזיר {ok:true} או {ok:false,error:'not_authenticated'|'not_found'|'not_owner'|'published_locked'|'invalid_title'}.
export async function renameMyMatrix(id, title) {
  const { data, error } = await supabase.rpc("rename_my_els_matrix", { p_id: id, p_title: title });
  if (error) throw error;
  return data;
}

export async function deleteMyMatrix(id) {
  const { data, error } = await supabase.rpc("delete_my_els_matrix", { p_id: id });
  if (error) throw error;
  return data;
}

export async function saveMatrix({ term, scope = "torah", skip = null, direction = null, positions = null, imageUrl = null, title = null, note = null, isPublic = false, libraryConsent, fromTopic = null, startIndex = null, engineDetail = null }) {
  // 🆔 startIndex = עוגן-הממצא 0-based (occ().start). corpus_id/term_norm נגזרים בשרת — לא בצד-לקוח.
  // 🧬 engineDetail = מעטפת-שחזור (GAP-5, Pass 3) — תוספתית בלבד, לעולם לא מחליפה את שדות-הזהות למעלה.
  if (libraryConsent !== undefined && (isPublic !== true || libraryConsent !== "central_library_v1")) throw new Error("invalid_library_consent");
  const { data, error } = await supabase.rpc("save_els_matrix", {
    ...libraryChoice(libraryConsent),
    p_term: term, p_scope: scope, p_skip: skip, p_direction: direction,
    p_positions: positions, p_image_url: imageUrl, p_title: title, p_note: note,
    p_public: isPublic === true, p_from_topic: fromTopic, p_start_index: startIndex,
    p_engine_detail: engineDetail,
  });
  if (error) throw error;
  return data;
}

// 👤 שמירה למשתמש לא-רשום (אנונימי) — נשמר עם visitor_id, נכנס כ«ממתין לאישור»
// (status=pending, source=community) ומופיע לאדמין בטאב-האישור. לא ציבורי עד אישור.
export async function saveMatrixAnon({ visitorId, authorName = null, term, scope = "torah", skip = null, direction = null, positions = null, imageUrl = null, title = null, note = null, startIndex = null, engineDetail = null }) {
  const { data, error } = await supabase.rpc("save_els_matrix_anon", {
    p_visitor_id: visitorId, p_term: term, p_scope: scope, p_skip: skip,
    p_direction: direction, p_positions: positions, p_image_url: imageUrl,
    p_title: title, p_note: note, p_author_name: authorName, p_start_index: startIndex,
    p_engine_detail: engineDetail,
  });
  if (error) throw error;
  return data;
}

export async function moderateMatrix(id, status) {
  const { error } = await supabase.rpc("moderate_els_matrix", { p_id: id, p_status: status });
  if (error) throw error;
}

// 📁 אדמין — אישור צופן ממתין «לדף הכתב בלבד»: יורד מהספרייה הראשית ומהתור, נשאר בדף-החוקר
// של היוצר (status=hidden + self_published=true). מקביל ל-moderateMatrix('published') אך היעד
// הוא דף-הכתב, לא הספרייה. RPC admin_els_to_dossier (SECURITY DEFINER, אדמין בלבד).
export async function elsToDossier(id) {
  const { error } = await supabase.rpc("admin_els_to_dossier", { p_id: id });
  if (error) throw error;
}

// 🔀 «גרסאות» שממתינות למיזוג לצופן זה — els_records שנשמרו על צופן קיים (positions.variantOf=parentId)
// ולא הוסתרו. אדמין-בלבד בפועל (RLS admin_all_els); ללא-אדמין מוחזר ריק. לפאנל-הניהול בעמוד-הצופן.
export async function getVariantsOf(parentId) {
  if (!supabase || !parentId) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS + ",status")
      .eq("positions->>variantOf", parentId).neq("status", "hidden")
      .order("created_at", { ascending: false });
    return data || [];
  } catch { return []; }
}

// 🔀 מיזוג גרסה לצופן המקורי (#1) + התראה לתורם (#3) — אטומי דרך RPC (אדמין). מחזיר {added,total}.
// משמש גם למיזוג-כפילויות: p_variant_id = הכפילות למזג, p_parent_id = הצופן שנשאר. גנרי.
export async function mergeVariant(variantId, parentId) {
  const { data, error } = await supabase.rpc("merge_els_variant", { p_variant_id: variantId, p_parent_id: parentId });
  if (error) throw error;
  return data;
}

// 🔁 כפילויות של צופן — רשומות אחרות עם אותו מונח·דילוג·היקף (מלבד הצופן עצמו). אדמין-בלבד
// (RLS admin_all_els) — מוצג בפאנל-הניהול כדי למזג ולנקות. כולל כל סטטוס (גם מוסתרים ישנים).
export async function getDuplicatesOf(m) {
  if (!supabase || !m?.id || !m.search_term) return [];
  try {
    const { data } = await supabase.from("els_records").select(COLS + ",status")
      .eq("search_term", m.search_term).eq("skip_distance", m.skip_distance || 0)
      .eq("scope", m.scope || "torah").neq("id", m.id)
      .order("created_at", { ascending: true });
    return data || [];
  } catch { return []; }
}

// 🗑 מחיקה-לצמיתות (אדמין) — delete_els_matrix (SECURITY DEFINER). לא ניתן לשחזר.
export async function deleteMatrix(id) {
  const { error } = await supabase.rpc("delete_els_matrix", { p_id: id });
  if (error) throw error;
}
