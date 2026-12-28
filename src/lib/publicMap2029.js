import { siteLinkById } from "../../supabase/functions/_shared/siteLinkRegistry.js";

function registered(id, label) {
  const link = siteLinkById(id);
  return [link.href, label || link.label];
}

// The public site map and the expanded navigation share these destinations. Original document
// addresses stay with their route owner; filtered views link directly to the corresponding reader.
export function publicMapGroups2029(production) {
  return [
    { title: "ראשי", links: [["/", "בית"]] },
    { title: "פוסטים ותיעוד", links: [
      registered("posts", "פוסטים"), ...(production ? [
        ["/post#posts-series-title", "סדרות פוסטים"], ["/verified", "פוסטים מאומתים"],
        registered("dimension-five"), registered("electricity"),
        registered("archive", "ארכיון לפי שנה ונושא"), ["/timeline", "ציר הזמן"],
      ] : []),
      registered("gallery", "גלריות ותמונות"),
    ] },
    { title: "העולם והממצאים", links: [
      registered("world"), registered("heichal"), registered("findings"), ...(production ? [
        ["/world?view=connections", "נושאים וחיבורים"], ["/world?view=sources", "אנשים ומקורות"],
        ["/world?view=explore", "גילוי לפי סוג הידע"], ["/world?view=live", "מה חדש בעולם"],
        ["/world?view=reality-map", "מפת המציאות"], ["/reality", "זרם המציאות"],
        ["/cross", "חידושי הצלבות"], ["/languages", "שבילי שפה"],
      ] : []), registered("books"), registered("beit-midrash"),
    ] },
    { title: "מספרים וצפנים", links: [
      registered("number", "מספר או ביטוי"), registered("gematria"),
      ["/community/calculator", "מחשבון הקהילה לשמות"], registered("codes"),
      registered("els", "כלי הצופן התנ״כי"), ["/codes/מחקר", "אוסף המחקר בצפנים"],
    ] },
    { title: "שידורים וסרטונים", links: [
      ...(production ? [["/broadcasts", "מרכז השידורים"], ["/post?media=video&view=videos", "כל הסרטונים"],
        ["/post?media=video", "פוסטים עם וידאו"], ["/melech-hamisparim/718", "מלך המספרים · 718"]] : []),
      registered("or-geula"),
    ] },
    { title: "קהילה", links: [
      registered("community-chat", "צ'אט הקהילה"), ["/community/researchers", "כותבי הקהילה"], ["/community/comments", "תגובות לפוסטים"],
    ] },
    ...(production ? [{ title: "הרצאות", links: [
      ["/category/הרצאות", "קטלוג ההרצאות"],
    ] }] : []),
    { title: "מידע ושירות", links: [
      registered("map"), ...(production ? [["/stats", "נתוני האתר"]] : []),
      registered("contact", "דיווח או הצעה"), ["/login", "כניסה לחשבון"],
      registered("updates", production ? "עדכונים במייל" : "עדכונים במייל · בהכנה"),
      registered("privacy", "פרטיות ומחיקת נתונים"), registered("accessibility"),
    ] },
  ];
}

// A hall that has opened joins the menu and the site map by itself (productLifecycle2029.js, `menu`): the sections above keep their hand-made
// order, and only a hall that none of them lists is added, under "ראשי". Small products stay inside the hall that holds them.
export function withOpenHalls2029(groups, halls = []) {
  const listed = new Set(groups.flatMap(group => group.links.map(([href]) => href))), fresh = halls.filter(hall => hall.href && !listed.has(hall.href)).map(hall => [hall.href, hall.title]);
  return fresh.length ? groups.map((group, index) => (index ? group : { ...group, links: [...group.links, ...fresh] })) : groups;
}

export function publicMapLinks2029(production) {
  const sections = publicMapGroups2029(production).flatMap(group => group.links);
  // The signed email action keeps its existing support link on the site map.
  return [...sections.filter(([href]) => href !== "/map"), ["/unsubscribe", "עזרה בהסרה מהדיוור"]];
}
