// Links into existing readers only. Do not infer post taxonomy, membership,
// publication state or tool grants from the text used to describe a link.
import { WORLD_KNOWLEDGE_KIND as K, WORLD_LANDING_VIEW as V, worldAccessLocation, worldLandingViewLocation } from "./worldLandingNavigation.js";
import { numberExpressionFocusHref } from "./numberExpressionFocus.js";
import { sourceOccurrenceElementId } from "./worldContributorSourceLocator.js";
import { CONTENT_SERIES_2029 } from "./contentSeries2029Identity.js";

export const mapHref = "/world?view=access&map=1";
export const treeHref = worldAccessLocation("entity") + "&lens=sephirot";
export const letterHref = word => worldAccessLocation("expression",0,word) + "&lens=letters";
const explore = kind => worldLandingViewLocation(V.EXPLORE,"",{kind});
const category = value => "/2029/posts?category=" + encodeURIComponent(value);
const seriesFamily = key => CONTENT_SERIES_2029.flatMap(s=>s.families || []).find(f=>f.key===key)?.category;
const post = q => worldAccessLocation("post",0,q);

export function worldMapLinks({admin}) {
  if (admin !== true) return [];
  const movies = seriesFamily("movies-cipher");
  const language = seriesFamily("language-paths");
  return [
    ["עשר הספירות ודעת", treeHref, "עדשה", "זהויות בעץ החיים, ממצאים וקשרים"],
    ["גימטריות ושמות", "/2029/calculator", "כלי", "חישוב ביטוי או שם בשיטות המחשבון"],
    ["שיטות המערכת", numberExpressionFocusHref(456), "כלי", "דוגמה בדף 456 · כללי מחקר בנפרד משיטות החישוב"],
    ["אותיות ואנגרמות",letterHref("כפרת"),"כלי","כפרת ופרכת · פתיחת כלי האותיות"],
    ["נוטריקון",letterHref("טוב"),"כלי","ראשי תיבות וסופי תיבות במקרא"],
    ["שיטת המפתח",letterHref("אור"),"כלי","פירוק אור · חישוב ופרשנות בנפרד"],
    ["תמורות", "/2029/calculator", "חישוב", "חילופי אותיות בשיטות הרשומות, ובהן אתב״ש ואלב״ם"],
    ["מספרים ומשפחות מספרים",explore(K.NUMBERS),"עדשה","עוגנים וענפים בעולם"],
    ["שפות וגשרי שפה",explore(K.LANGUAGES),"עדשה","קשרים מאושרים ומקורותיהם"],
    ["תנ״ך",worldAccessLocation("verse"),"מקור","פסוקים, מראי מקום וקריאת פרק"],
    ["צפנים ומטריצות",explore(K.CIPHERS),"עדשה","צפנים שפורסמו ופתיחה במטריצה כשהיא זמינה"],
    ["ספרים ומקורות",explore(K.BOOKS),"עדשה","זהויות הספרים בעולם"],
    ["קבלה",post("קבלה"),"נושא","חיפוש בכותרות המקור"],
    ["מחקר מרחבי",explore(K.SPATIAL),"עדשה","מבנים, פעולות וראיות"],
    ["גוף האדם",post("איברי"),"נושא","מקורות המזכירים איברים · טענות המחברים"],
    ["תודעה",post("תודעה"),"נושא","פרסומים לפי כותרת"],
    ["אירועים וזמן",explore(K.TIME),"עדשה","אירועים ושנים במאגר"],
    ["מוזיקה",post("מוסיקה"),"נושא","חיפוש בכתיב המקור · מוסיקה"],
    ...(movies ? [[movies,category(movies),"נושא","הקטגוריה הקיימת בתוך מפת המציאות"]] : []),
    ...(language ? [[language,category(language),"נושא","פרסומים לפי השיוך המקורי"]] : []),
    ["מדיה",explore(K.MEDIA),"עדשה","תמונות והפניות למקור"],
    ["סדרות",worldAccessLocation("series"),"סדרה","כל הסדרות לפי זהותן המאושרת"],
    ["חוקרים ומקורות",worldLandingViewLocation(V.SOURCES),"מקור","ספריות החוקרים והודעות המקור"],
    ["התכנסויות",worldAccessLocation("convergence"),"ידע","צמתים וכרטיסי נושא קשורים"],
    ["מסעות מחקר",worldLandingViewLocation(V.JOURNEY),"עדשה","מסלולי העולם"],
    ["היכל המחקר","/heichal","כלי","כניסת מנהל בכפוף לבדיקת ההרשאה בהיכל"],
  ].map(([label,href,type,note])=>({label,href,type,note}));
}

// Reader destinations use the same public IDs as the catalogue. The owner
// map above remains role-gated. A selection is a query, never a new edge.
const exactId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function worldReadingLinks(target, { publicReading = false } = {}) {
  const query = String(target?.label ?? "").trim().slice(0, 120);
  const links = [];
  if (exactId.test(target?.findingId || "")) {
    links.push({ label: "לממצא המלא ולראיות", href: "/world?finding=" + target.findingId + "#finding-" + target.findingId });
  }
  if (query && target?.type === "phrase") {
    links.push({ label: "חיפוש במילון הביטויים", href: worldAccessLocation("expression", 0, query) });
    links.push({ label: "חיפוש בפסוקי המקרא", href: worldAccessLocation("verse", 0, query) });
  }
  const language = new URLSearchParams({ view: V.EXPLORE, kind: K.LANGUAGES });
  if (query && target?.type === "phrase") language.set("languageQuery", query);
  links.push({ languageSearch: language.has("languageQuery"), label: language.has("languageQuery") ? "חיפוש בגשרי שפה" : "גשרי שפה", href: "/world?" + language });
  if (publicReading) links.push({ label: "מאמרי שבילי שפה", href: "/languages" });
  return links;
}

// Content series, source categories and number sequences have distinct
// owners. Never assign a selected word to a series or infer a family by value.
export function worldSeriesDoors({ publicReading = false } = {}) {
  if (!publicReading) return [];
  return [
    { label: "סדרות המספרים בעץ", href: "/world?room=series" },
    { label: "משפחות בתיעודי המציאות", href: "/world?room=river" },
    ...CONTENT_SERIES_2029.map(s => ({ label: "סדרת " + s.label, href: "/2029/posts?series=" + encodeURIComponent(s.key) })),
    ...CONTENT_SERIES_2029.flatMap(s => (s.families || []).filter(f => f.category && f.key !== "language-paths")
      .map(f => ({ label: "מדור " + f.label, href: category(f.category) }))),
  ];
}

export function publicCatalogDoors(families) {
  return Object.entries(families).map(([key, label]) => ({ label, href: worldAccessLocation(key) }));
}

export function selectionSource(target, origin) {
  const raw = target?.sourceHref;
  if (typeof raw !== "string" || !/^(?:\/|https?:\/\/)/.test(raw) || /[\\\u0000-\u001f]/.test(raw) || raw.startsWith("//")) return null;
  try {
    const url = new URL(raw, origin);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
    if (url.origin !== origin) return url.protocol === "https:" ? { external: true, href: url.href } : null;
    if (url.searchParams.has("admin") || url.searchParams.has("study")) return null;
    const ref = url.searchParams.get("sourceRef");
    if (url.searchParams.getAll("sourceRef").length > 1) return null;
    if (ref && target.sourceRef && ref !== target.sourceRef.split("#")[0]) return null;
    // The finding footer is a different reading destination. Selecting
    // "source" should land on the message, retaining its group time and via.
    if (url.pathname === "/world" && url.searchParams.get("view") === "sources"
      && url.searchParams.get("read") === "message" && url.searchParams.has("focusedFinding")) {
      const anchor = sourceOccurrenceElementId(ref);
      if (!anchor || !target.sourceRef) return null;
      url.hash = anchor;
    }
    return { external: false, href: url.pathname + url.search + url.hash };
  } catch { return null; }
}

export function returningFromFinding(returnHref, findingId) {
  if (!exactId.test(findingId) || typeof returnHref !== "string" || !returnHref.startsWith("/world?")) return false;
  const [path, hash] = returnHref.split("#", 2);
  if (hash?.startsWith("finding-") && hash !== "finding-" + findingId) return false;
  const params = new URLSearchParams(path.slice(7));
  return params.getAll("finding").length === 1 && params.get("finding") === findingId
    && !params.has("admin") && !params.has("study");
}
