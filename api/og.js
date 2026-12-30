import { orGeulaVideoObject2029, orGeulaVideoThumbnail2029 } from '../src/lib/orGeulaVideoObject2029.js';
import { postVideoObject2029 } from '../src/lib/postVideoObject2029.js';
import { requestedPublicInsight2029, readPublicInsight2029 } from "../src/lib/publicInsightReading2029.js";
import { automaticContributorSlug2029, writerProfileSchema2029 } from "../src/lib/research/contributorProfileAddress2029.js";
import { PUBLIC_HISTORY_READING, readPublicHistory2029 } from "../src/lib/publicHistoryReading2029.js";
import { PUBLIC_ARCHIVE_2029, readPublicArchive2029 } from "../src/lib/research/publicArchive2029.js";
import { PUBLISHED_FINDINGS_READING } from "../src/lib/publishedFindingsReading2029.js";
import { PUBLIC_REALITY_STREAM_2029, isPublicResearchReading2029, publicResearchCategory2029, PUBLIC_READING_PROFILE_ID, publicReadingFeatureLock, publicReadingPath, publicReadingCapability, publicTemporarilyClosed } from "../src/lib/publicReadingRelease2029.js";
import { postsTaxonomyRoute2029, postsTaxonomyScope2029, postsTaxonomyPage2029, postsTaxonomySelection2029, postsTaxonomyEvidence2029 } from "../src/lib/research/postsTaxonomy2029Route.js";
import { loadPublicOrGeulaOccurrence2029, loadPublicOrGeulaCollection2029,
  loadPublicForumContinuation2029, loadPublicCommentPostContinuation2029,
  loadPublicPeopleContinuation2029, publicPeopleSlice2029, WRITERS_DIRECTORY_2029, publicContinuityPage2029, publicContinuityHttpStatus2029,
  publicForumChatHref2029, publicHistoricalLecturePage2029 } from "../src/lib/publicContinuityReaders2029.js";
import { fetchPublicLibrary2029, fetchPublicLibraryItem2029, publicLibraryMetadata2029 } from "../src/lib/research/publicLibraryContinuity2029.js";
import { normalizeCommunityThreadFocus } from "../src/lib/community/communityThreadFocus.js";
import { numberIndexable2029 } from "../src/lib/admittedNumbers2029.js";
import { PUBLIC_HOME_SEO, SITE_BRAND, SITE_NAME, composeSeoTitle } from "../src/lib/seo.js";
import { BOOK_WAITS, royalBookDocument2029 } from "../src/lib/royalBookDocument2029.js";
import { bookFlagQuery, bookIsOpen2029 } from "../src/lib/bookOpen2029.js";
import { bookFlag } from "../src/data/bookRegistrations2029.js";
import { decodePublicEntities } from "../src/lib/presentation/contentTitle.js";
import { COMMUNITY_CHAT_SEO_DESCRIPTION, COMMUNITY_CHAT_SEO_TITLE } from "../src/lib/research/communityChatSeo2029.js";
import { COMMUNITY_CALCULATOR_SEO } from "../src/lib/research/communityCalculatorSeo2029.js";
import { CALCULATOR_PRO_SEO } from "../src/lib/research/calculatorProSeo2029.js";
import { HALL_SEO_2029 } from "../src/lib/research/hallSeo2029.js";
import { communityCardSuitable } from "../src/lib/research/communityCalculatorEquals2029.js";
import { publicPostLinkedMedia } from "../src/lib/research/publicPostSourceLinks2029.js";
import { publicPostUrl } from "../src/lib/publicPostUrls.js";
import { POST_DOCUMENT_SELECT } from "../src/lib/postReaderColumns.js";
import { previewUnitOgMeta } from "../src/lib/research/postPreviewUnits2029.js";
import { PROVEN_POST_SOURCE_UPDATES } from "../src/lib/research/postSourceUpdates2029.js";
import { withoutTrackingParams2029 } from "../src/lib/research/documentTrackingParams2029.js";
import { hasSuppressedPublicPostTag } from "../src/lib/research/publicPostBoundary.js";
import { fetchPublicVideo2029 } from "../src/lib/research/publicVideo2029Reading.js";
import { createVideoAssetReader, createVideoAssetSource, VIDEO_ASSET_MV } from "../src/lib/research/publicVideoAssetReader2029.js";
// Vercel Serverless Function — הזרקת תגיות Open Graph לכל עמוד עבור רובוטי הרשתות.
import { resolveResearchObjectPresentation } from '../src/lib/research/researchObjectPresentation.js';
import { worldFindingShareCard } from '../src/lib/research/worldFindingShare.js';
import { worldPreviewMaterialExclusion } from '../src/lib/research/worldPreviewMaterialScope.js';
import { publicCreditName, publicSpeakerName } from '../src/lib/publicIdentity.js';
import { publicResearchPresentationEligible, researchRowDisplayPolicyOk } from '../src/lib/research/worldZviApprovedFindings2029.js';
// רובוטים של פייסבוק/וואטסאפ/טלגרם לא מריצים JS, ולכן הם מנותבים לכאן (לפי User-Agent
// ב-vercel.json) ומקבלים HTML עם הכותרת/התיאור/התמונה הנכונים של אותו פוסט. משתמשים
// רגילים (וגוגל, שמריץ JS) ממשיכים לקבל את ה-SPA כרגיל.

const SUPABASE_URL = 'https://linswmnnkjxvweumprav.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxpbnN3bW5ua2p4dndldW1wcmF2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA2Mjg3NjIsImV4cCI6MjA5NjIwNDc2Mn0.R6Zz1PCdGdCDnZ0Ltza4OMFOc146zCIOQrBtTWpujiM';

const SITE = 'https://sod1820.co.il';
const DEFAULT_DESC = "סוד 1820 כי לה׳ המלוכה – רמזי הגאולה הגדול בעולם. 13 שנות מחקר, תוכנת דילוגי אותיות, מחשבון גימטריה, עץ המספרים, מאגר חי של צפנים, חידושי AI וכלים לקריאת המציאות בשפת המספרים.";
const DEFAULT_IMAGE = SITE + '/logo.png';

// CLN-04 — site identity of the home document ONLY. These lived in the retired Legacy index.html (git 8ae69125f:index.html;
// the Google tag was added deliberately by 99f476343, the Meta tag by f0263bf31) and were lost when the 2029 shell became the
// served document. Values are byte-identical to that history. They are search-engine / platform ownership proofs and
// site-level structured data, so they are emitted for the home address and never for any other route (see homeIdentity below).
const HOME_SITE_VERIFICATION = Object.freeze([
  ['google-site-verification', 'kgWILoBLnsZrbYQ6ApBbxmc0VWFZatRVFttxsMGYKrY'],
  ['facebook-domain-verification', 'uvblasa08zc9m3xf1145ncc6zx4bz5'],
]);
const homeIdentityLd = () => [
  { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_BRAND, alternateName: [SITE_NAME, 'SOD1820'], url: SITE, inLanguage: 'he-IL',
    potentialAction: { '@type': 'SearchAction', target: SITE + '/post?q={search_term_string}', 'query-input': 'required name=search_term_string' } },
  { '@context': 'https://schema.org', '@type': 'Organization', name: SITE_BRAND, alternateName: [SITE_NAME, 'SOD1820'], url: SITE, logo: DEFAULT_IMAGE },
];

// בונה כתובת לתמונת שיתוף דינמית (כרטיס 1200×630) — w=גיבור · sub=שורת משנה · cap=טיזר · sig=חתימה
const cardUrl = (o = {}) => {
  const p = new URLSearchParams();
  if (o.w) p.set('w', o.w);
  if (o.n != null) p.set('n', String(o.n));
  if (o.sub) p.set('sub', o.sub);
  if (o.cap) p.set('cap', o.cap);
  if (o.sig) p.set('sig', o.sig);
  if (o.k) p.set('k', o.k);
  return `${SITE}/api/card?${p.toString()}`;
};

// גימטריה רגילה (יסוד) — פונקציה טהורה, סופיות מקופלות לבסיס (method_hierarchy_ragil_foundation).
const RAGIL = { 'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400 };
const ragil = (s) => Array.from(String(s || '')).reduce((a, c) => a + (RAGIL[c] || 0), 0);

// עמודים סטטיים — כותרת/תיאור + כרטיס שיתוף ייעודי (card) כדי שכל לינק יביא תמונה יפה ומסבירה
const STATIC = {
  '/login': { title: 'כניסה לחשבון · ' + SITE_NAME, desc: 'כניסה לחשבון הקיים וחזרה לגלישה.' },
  '/auth/callback': { title: 'משלימים כניסה · ' + SITE_NAME, desc: 'השלמת הכניסה לחשבון.' },
  '/posts': { title: 'פוסטים · ' + SITE_NAME, desc: 'הפוסטים, המקורות והסיפורים של סוד 1820.' },
  '/privacy': { title: 'מדיניות פרטיות · ' + SITE_NAME, desc: 'מדיניות הפרטיות ומחיקת נתונים באתר סוד 1820.' },
  '/unsubscribe': { title: 'הסרה מהדיוור · ' + SITE_NAME, desc: 'הסרה מרשימת העדכונים של סוד 1820.' },
  '/updates': { title: 'עדכונים במייל · ' + SITE_NAME, desc: 'הרשמה מפורשת לעדכוני סוד 1820 בדואר אלקטרוני.' },
  // ⛔ SEO_BRAND_HOMEPAGE_IDENTITY_ADDENDUM (Human Gate ZURIEL, 2026-09-07). זה מה שרובוטי-
  // תצוגה שלא מריצים JS (וואטסאפ/פייסבוק/טלגרם, דרך ה-UA-rewrite ב-vercel.json) רואים בפועל —
  // חייב לשאת את אותה זהות-מותג עברית מאושרת כמו index.html/routes.jsx ROUTE_META["/"].
  '/': { title: PUBLIC_HOME_SEO.fullTitle,
    desc: PUBLIC_HOME_SEO.description,
    card: { w: SITE_NAME, sub: "כי לה׳ המלוכה · לגלות את המציאות בשפת המספרים", cap: 'מה המספרים יודעים עליך?' } },
  '/2029': { title: "מערכת המחקר · " + SITE_NAME,
    desc: `שער הכניסה למערכת החדשה של ${SITE_NAME} — עולם, מספרים, מקורות, ELS, היכל ורזיאל על עץ ידע אחד.`,
    card: { w: SITE_NAME, sub: 'מערכת מחקר אחת · עץ ידע אחד', cap: 'לגלות · לחקור · להמשיך' } },
  '/world': { title: "העולם · " + SITE_NAME,
    desc: `העולם של ${SITE_NAME} — מפת ידע ציבורית של מספרים, ביטויים, מקורות, אירועים וקשרים מתועדים.`,
    card: { w: 'העולם', sub: 'מה מתחבר?', cap: 'מספרים · מקורות · אנשים · אירועים' } },
  '/books': { title: "ספרים ומקורות · " + SITE_NAME,
    desc: `ספרים, מקורות, עדים ומחקר בתוך עץ הידע האחד של ${SITE_NAME}.`,
    card: { w: 'ספרים ומקורות', sub: 'מקור · עדות · מחקר', cap: 'להיכנס אל המקור' } },
  '/els': { title: "ELS · " + SITE_NAME,
    desc: "חיפוש צפנים בתנ״ך, מטריצות וממצאים שמורים",
    card: { w: 'ELS', sub: 'הצופן התנ״כי · מנוע אחד', cap: 'דילוגים · הקשר · מחקר', sig: 'els' } },
  '/heichal': { title: HALL_SEO_2029.title + " · " + SITE_NAME,
    desc: HALL_SEO_2029.description,
    card: { w: 'היכל המחקר', sub: 'מעבדות המחקר', cap: 'אותיות · גימטריה · תנ״ך · ספר יצירה' } },
  '/היכל': { title: HALL_SEO_2029.title + " · " + SITE_NAME,
    desc: HALL_SEO_2029.description,
    card: { w: 'היכל המחקר', sub: 'מעבדות המחקר', cap: 'אותיות · גימטריה · תנ״ך · ספר יצירה' } },
  '/journey': { title: "המסע — כל מספר פותח עולם · " + SITE_NAME,
    desc: "צא למסע במפת המספרים — כל צעד פותח סוד חדש, וכל מספר מתחבר לבא אחריו. לא תאמין לאן זה מוביל. פלא פלאים.",
    card: { w: 'המסע', sub: 'מספר → מספר → סוד', cap: 'לאן זה יוביל אותך?' } },
  '/community/chat': { title: COMMUNITY_CHAT_SEO_TITLE,
    desc: COMMUNITY_CHAT_SEO_DESCRIPTION,
    card: { w: "צ'אט הקהילה", cap: 'מה מתגלה עכשיו?' } },
  '/community/calculator': { title: "מחשבון גימטריה חינם — גלו את הסוד שבשם שלכם · " + SITE_NAME, desc: `רוצים לדעת מה מסתתר בשם שלכם? מחשבון הגימטריה החינמי והמדויק של ${SITE_NAME} — חישוב כל שם או מילה ב-8 שיטות, השוואה בין שני שמות וגילוי הקשרים הנסתרים בשפת המספרים.`,
    card: { w: 'מחשבון הגימטריה', sub: 'חשבו כל מילה · שם · ביטוי', cap: 'מה מסתתר בשם שלכם?' } },
  '/code': { title: "הצופן התנ״כי — חיפוש דילוגי אותיות בתורה", desc: "חפשו מילה בדילוגי אותיות (ELS) בתורה, ראו אותה במטריצה וקראו את הפסוקים שסביבה.",
    card: { w: 'הצופן התנ"כי', sub: 'דילוגי אותיות · חיפוש בתורה', cap: 'מה חבוי בתורה?' } },
  '/codes': { title: "ספריית הצפנים — כל דילוגי-האותיות · " + SITE_NAME, desc: "כל הצפנים שנחקרו ואומתו בסוד 1820 — דילוגי אותיות (ELS) עם המונח, הדילוג והממצאים. כל צופן בעמוד משלו. עדות — לא ניבוי.",
    card: { w: 'ספריית הצפנים', sub: 'דילוגי אותיות · ELS', cap: 'כל הצפנים שנחקרו ואומתו' } },
  '/codes/מחקר': { title: "תיקיית המחקר — צירים ארוכים (ELS) בתנ״ך · " + SITE_NAME,
    desc: "אוסף דילוגי-אותיות ארוכים שנמצאו בכל התנ״ך — עד 9 אותיות, כולל «משיח בן דוד». עדות — לא ניבוי.",
    card: { w: 'תיקיית המחקר', sub: 'צירים ארוכים · ELS', cap: 'עדות — לא ניבוי', sig: 'els' } },
  '/post': { title: "פוסטים אחרונים · " + SITE_NAME, desc: `כל הפוסטים והתיעודים באתר ${SITE_NAME} — חיפוש, גימטריה וסינון.`,
    card: { w: 'פוסטים', sub: 'החדשות והרמזים האחרונים', cap: 'מה מתגלה עכשיו?' } },
  '/timeline': { title: "ציר ההתגלות · " + SITE_NAME, desc: "ציר הזמן של אירועי הגאולה — כל תחנה מחוברת לפוסט המתעד ולתמונות הממצאים.",
    card: { w: 'ציר ההתגלות', sub: 'כל אירועי הגאולה — מחוברים', cap: 'המסע בזמן של סוד 1820' } },
  '/archive': { title: PUBLIC_ARCHIVE_2029.title + ' · ' + SITE_NAME, desc: PUBLIC_ARCHIVE_2029.description,
    card: { w: PUBLIC_ARCHIVE_2029.title, sub: 'תיעוד לפי שנה ונושא' } },
  '/map': { title: "מרכז הניווט · " + SITE_NAME, desc: `מפת האתר החיה — כל מערכות ${SITE_NAME} במקום אחד.`,
    card: { w: 'מרכז הניווט', sub: 'כל מערכות סוד 1820', cap: 'מאיפה מתחילים?' } },
  '/community': { title: "קהילה · " + SITE_NAME, desc: `מרכז הפעילות של ${SITE_NAME} — צ'אט, תגובות, מחשבון קהילתי ופעילות אחרונה.`,
    card: { w: 'הקהילה', sub: "צ'אט · תגובות · מחשבון", cap: 'הצטרפו לחוקרים' } },
  '/members': { title: "בני ההיכל · " + SITE_NAME, desc: "אזור המנויים — שיעורים, קורסים, עץ מתקדם וצפנים בלעדיים.",
    card: { w: 'בני ההיכל', sub: 'אזור המנויים', cap: 'הצטרפו להיכל' } },
  '/start': { title: "כאן מתחילים · " + SITE_NAME, desc: "מה זה סוד 1820? הסרטון שמסביר את הסוד, הצפנים האחרונים מצפונות בתורה וכניסה לבית המדרש. הכול פתוח לקריאה ולצפייה, בלי הרשמה.",
    card: { w: 'כאן מתחילים', sub: 'הסוד של 1820 — בשתי דקות', cap: 'בואו נתחיל את המסע' } },
  // 🌊 קוד המציאות — עדשת-הפוסטים. שיתוף מביא כרטיס ממותג במקום כרטיס-בית גנרי.
  '/reality': { title: "קוד המציאות · " + SITE_NAME, desc: "המספרים שמאחורי המציאות: דפוסים, צירופים והקוד שמתחת לפני השטח.",
    card: { w: 'קוד המציאות', sub: 'הקוד שמתחת לפני השטח', cap: 'מה המספרים יודעים על המציאות?' } },
  // 🔢 חיפוש פסוקים לפי גימטריה (+ alias עברי /פסוקים)
  '/verse-gematria': { title: "חיפוש פסוקים לפי גימטריה · " + SITE_NAME, desc: "מקלידים מספר ומגלים את כל הפסוקים והצירופים בתנ\"ך ששווים לו — מאומת במנוע.",
    card: { w: 'פסוקים לפי גימטריה', sub: 'כל הפסוקים ששווים למספר', cap: 'איזה פסוק שווה למספר שלך?', sig: 'gem' } },
  '/פסוקים': { title: "חיפוש פסוקים לפי גימטריה · " + SITE_NAME, desc: "מקלידים מספר ומגלים את כל הפסוקים והצירופים בתנ\"ך ששווים לו — מאומת במנוע.",
    card: { w: 'פסוקים לפי גימטריה', sub: 'כל הפסוקים ששווים למספר', cap: 'איזה פסוק שווה למספר שלך?', sig: 'gem' } },
  // 🔀 הצלבה (+ alias עברי /הצלבה)
  '/cross': { title: "הצלבת גימטריה · " + SITE_NAME, desc: "שני ביטויים ששווים לאותו ערך — הצורה החזקה של העדות. הצליבו ביטויים וגלו את הקשר.",
    card: { w: 'הצלבה', sub: 'שני ביטויים · ערך אחד', cap: 'מה מצטלב במספר שלך?', sig: 'gem' } },
  '/הצלבה': { title: "הצלבת גימטריה · " + SITE_NAME, desc: "שני ביטויים ששווים לאותו ערך — הצורה החזקה של העדות. הצליבו ביטויים וגלו את הקשר.",
    card: { w: 'הצלבה', sub: 'שני ביטויים · ערך אחד', cap: 'מה מצטלב במספר שלך?', sig: 'gem' } },
  // 📣 מרכז השידורים
  '/broadcasts': { title: "מרכז השידורים · " + SITE_NAME, desc: "בית אחד לכל מה שקורה בסוד 1820: פורום ותגובות, שידורי הערוצים, פעילות האתר וזרם המציאות.",
    card: { w: 'מרכז השידורים', sub: 'כל מה שקורה בסוד 1820', cap: 'מה מתחדש עכשיו?' } },
  // 🎬 אור הגאולה — אוסף מדיה (סרטונים + ריבועים)
  '/or-geula': { title: "אור הגאולה — אוסף הסרטונים והרמזים · " + SITE_NAME, desc: "אור הגאולה — אוסף הסרטונים, הריבועים והרמזים החזותיים של הגאולה. תיעוד חי ומתעדכן בסוד 1820.",
    card: { w: 'אור הגאולה', sub: 'סרטונים · ריבועים · רמזי גאולה', cap: 'אוסף חי שמתעדכן' } },
  // 🌐 קשרי שפות
  '/languages': { title: "קשרי שפות · " + SITE_NAME, desc: "הקשרים הנסתרים בין השפות — שורשים, גימטריה ומשמעות. עדות — לא ניבוי.",
    card: { w: 'קשרי שפות', sub: 'שורשים · גימטריה · משמעות', cap: 'מה מקשר בין השפות?', sig: 'gem' } },
  '/קשרי-שפות': { title: "קשרי שפות · " + SITE_NAME, desc: "הקשרים הנסתרים בין השפות — שורשים, גימטריה ומשמעות. עדות — לא ניבוי.",
    card: { w: 'קשרי שפות', sub: 'שורשים · גימטריה · משמעות', cap: 'מה מקשר בין השפות?', sig: 'gem' } },
  // 📖 ספרים ומקורות — אינדקס (Book Hub, research_clean). /book/:slug בודד מטופל למטה דינמית.
  '/book': { title: "ספרים ומקורות · " + SITE_NAME, desc: "כל ספר הוא ישות בעץ האחד — המקור, המחקר והקשרים שלו במקום אחד.",
    card: { w: 'ספרים ומקורות', sub: 'מקור · מחקר · קשרים', cap: 'להיכנס לתוך הספר' } },
};

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Known entities become their text (&quot; -> ", &#8211; -> –) so a title is never shown with the entity or with a hole; unknown ones are still dropped. Output goes through esc().
const stripHtml = (s = '') => decodePublicEntities(String(s).replace(/<[^>]*>/g, ' ')).replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

// WhatsApp לא מציג באופן אמין תמונות WebP בתצוגה המקדימה (פייסבוק כן). ממירים WebP
// מאחסון Supabase ל-JPEG דרך נקודת ה-render — שומר על יחס הממדים, ללא חיתוך — כך
// שיתוף תפילה/פוסט מביא תמונה גם בוואטסאפ, גם בפייסבוק וגם בטלגרם. jpg/png נשארים כמו שהם.
function waSafeImage(url) {
  if (!url || typeof url !== 'string') return url;
  const m = url.match(/^(https?:\/\/[^/]+)\/storage\/v1\/object\/public\/(.+?\.webp)(?:\?.*)?$/i);
  if (!m) return url;
  return `${m[1]}/storage/v1/render/image/public/${m[2]}?width=1200&quality=82`;
}
// ממדי התמונה ל-og:image:width/height — לכרטיס הדינמי (/api/card) ולתמונות השיתוף של הספרים, שתמיד 1200×630.
// תמונות render/raw (webp→jpeg, תמונת פוסט) — היחס נשמר והגובה משתנה, ולכן לא מצהירים
// ממדים קבועים (הצהרה שגויה גרועה מהיעדר הצהרה: הרובוט חותך/מותח).
const ogImageDims = (url = '') => /\/api\/card|\/book-data\/[a-z-]+\.share\.jpg$/.test(url) ? { w: 1200, h: 630 } : null;
// סוג התמונה ל-og:image:type — עוזר לרובוטים להציג מיד בלי לנחש.
const ogImageType = (url = '') =>
  /\/api\/card/.test(url) ? 'image/png'
  : /\/render\/image\//.test(url) ? 'image/jpeg'
  : /\.png(\?|$)/i.test(url) ? 'image/png'
  : /\.webp(\?|$)/i.test(url) ? 'image/webp'
  : 'image/jpeg';

// תיאור מטא נקי, קצוץ לגבול מילה (~160 תווים) — ללא חיתוך באמצע מילה.
function cleanDesc(raw = '', max = 160) {
  let s = stripHtml(raw).replace(/^\s*מאת[:\s].{0,40}?(?=\s)/, ' ').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  s = s.slice(0, max);
  const cut = s.lastIndexOf(' ');
  if (cut > max * 0.6) s = s.slice(0, cut);
  return s.replace(/[\s,.;:–-]+$/, '') + '…';
}

async function publicSiteFlags(keys, headers) {
  const closed = { found: false, enabled: true, mode: 'all', message: null };
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/site_flags?select=key,enabled,mode,message&key=in.(${keys.join(',')})`, { headers, signal: AbortSignal.timeout(5000) });
    if (!r.ok) return { flags: new Map(), failed: true };
    const rows = await r.json();
    if (!Array.isArray(rows)) return { flags: new Map(), failed: true };
    const flags = new Map();
    for (const row of rows) {
      if (!row || !keys.includes(row.key)) continue;
      // World keeps the existing public default. Only an explicit true flag
      // closes its metadata; missing/unavailable truth never hides an open area.
      if (row.key === 'lock_world') {
        const prior = flags.get(row.key);
        const enabled = prior?.enabled === true || row.enabled === true;
        flags.set(row.key, {
          found: true, enabled, mode: row.mode || 'all',
          message: row.enabled === true && typeof row.message === 'string' ? row.message : prior?.message || null,
        });
        continue;
      }
      const valid = typeof row.enabled === 'boolean' && ['all', 'anon'].includes(row.mode);
      flags.set(row.key, flags.has(row.key) || !valid ? closed : {
        found: true, enabled: row.enabled, mode: row.mode,
        message: typeof row.message === 'string' ? row.message : null,
      });
    }
    return { flags, failed: false };
  } catch {
    return { flags: new Map(), failed: true };
  }
}

function launchGateForPath(path) {
  if (/^\/(?:world|topic|researcher)(?:\/|$)/.test(path)) return { key: 'lock_world', title: 'העולם', message: 'העולם נבנה וייפתח בהמשך.' };
  if (/^\/books?(?:\/|$)/.test(path)) return { key: 'lock_books', title: 'ספרים ומקורות', message: 'אזור הספרים נבנה וייפתח בהמשך.' };
  if (/^\/(?:journey|journey-beta|מסע)(?:\/|$)/.test(path) || /^\/2029\/journey(?:\/|$)/.test(path)) return { key: 'lock_life_journey', title: 'המסע האישי', message: 'המסע האישי נבנה וייפתח בהמשך.' };
  if (/^\/numbers?(?:\/|$)/.test(path) || /^\/2029\/number(?:\/|$)/.test(path)) return { key: 'lock_number', title: 'דף המספר', message: 'דף המספר נבנה וייפתח בהמשך.' };
  if (/^\/(?:heichal|היכל)(?:\/|$)/.test(path)) return { key: 'lock_heichal', title: 'היכל', message: 'ההיכל סגור זמנית לציבור לצורך השלמת האימות.' };
  if (/^\/(?:2029\/)?raziel(?:\/|$)/.test(path)) return { key: 'lock_raziel_site', title: 'רזיאל', message: 'רזיאל נבנה וייפתח בהמשך.' };
  return null;
}

// 🎬 og:video — סוג המדיה לפי סיומת (לתצוגה מתנגנת ברשתות שתומכות)
const ogVideoType = (u = '') => /\.webm/i.test(u) ? 'video/webm' : /\.mov/i.test(u) ? 'video/quicktime' : /\.m4v/i.test(u) ? 'video/x-m4v' : 'video/mp4';
// uploadDate ל-VideoObject — ISO 8601 עם אזור-זמן (created_at מ-REST כבר תקין; date-only → חצות UTC)
const vidUploadIso = (s) => { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}T/.test(s) ? s : (/^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) + 'T00:00:00+00:00' : undefined); };

// DEF-003: one bounded network read per video asset per request (see publicVideoAssetReader2029.js). Per request on purpose: no state
// is shared between requests, so a source outage is never masked and a newly published video is visible at once.
function publicVideoRows(headers) {
  const read = async (table, params) => {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${new URLSearchParams(params)}`, { headers, signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      // PostgREST answers 404 (PGRST205) for a relation it does not know: the optional materialized projection before the DB step is applied.
      throw Object.assign(new Error('video-source-unavailable'), { relationMissing: table === VIDEO_ASSET_MV && response.status === 404 });
    }
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('video-source-invalid');
    return rows;
  };
  // Dormant until the DB step is applied AND SOD_VIDEO_ASSETS_MV=1 is set on the project (a production setting that needs its own approval).
  return createVideoAssetReader({ fetchRows: createVideoAssetSource({ read, preferMaterialized: process.env.SOD_VIDEO_ASSETS_MV === '1' }) });
}

// Discover and rich results need large image previews (owner decision 4f449608, ZURIEL 8.12.2026): every ADMITTED page ("index, ...")
// carries max-image-preview:large in the same directive list, in the HTML tag and in the crawler header. A noindex page is untouched.
const robotsWithImagePreview = value => /^index\b/.test(String(value)) && !/max-image-preview/.test(String(value)) ? `${value}, max-image-preview:large` : value;

export default async function handler(req, res) {
  const productionReading = req.publicReadingProductionArtifact === true && req.publicReadingRelease === PUBLIC_READING_PROFILE_ID;
  const crawlerMode = String((req.query && req.query.crawler) || '');
  const searchCrawlerDocument = crawlerMode === 'search';
  const directVideoMetadataAllowed = searchCrawlerDocument;
  const isVideoUrl = (url = '') => /\.(mp4|mov|webm|m4v|avi|mkv)(?:$|[?#])/i.test(String(url || ''));
  const safeVideoThumb = (thumb, fallback) => thumb && !isVideoUrl(thumb) ? thumb : fallback;
  let path = String((req.query && req.query.path) || '/').split('?')[0];
  if (!path.startsWith('/')) path = '/' + path;

  let title = STATIC['/'].title;
  let desc = DEFAULT_DESC;
  let image = cardUrl(STATIC['/'].card);
  let type = 'website';
  let robots = 'index, follow';
  let writerProfile = null;
  let convergenceLd = null;
  let documentStatus = 200;
  let royalBook = null;   // the library of the books and the pages of Ahavat Torah (royalBookDocument2029.js)
  let cipherLd = null;   // schema.org for a public cipher (library or the owner's page): set only for a real, public row
  let postLookupFailed = false;
  let post = null;  // נתוני הפוסט (לתגיות article ו-JSON-LD)
  let orgeulaVid = null;   // 🎬 payload משותף ל-VideoObject server-side
  let orGeulaLd = null;    // VideoObject of the Or HaGeula watch page /or-geula/video/<id> (the item's own video or its YouTube link)
  let videoCanonical = null;
  let canonical = SITE + (path === '/' ? '' : path);

  const key = path.replace(/\/$/, '') || '/';
  const wpValue = String(req.query?.p || new URLSearchParams(String(req.query?.path || '').split('?').slice(1).join('?')).get('p') || '');
  const wpId = key === '/' && /^[1-9][0-9]*$/.test(wpValue) ? wpValue : null;
  // Vercel rewrites preserve unmatched request query params. Also accept the
  // path query in direct /api/og calls; fragments never arrive over HTTP.
  const queryInPath = String(req.query?.path || '').split('?').slice(1).join('?');
  const requestedFindingId = key === '/world'
    ? String(req.query?.finding || new URLSearchParams(queryInPath).get('finding') || '').trim()
    : '';
  const exactWorldFindingRequest = key === '/world' && Boolean(requestedFindingId);
  // This public collection shares the /codes prefix with cipher slugs. Resolve
  // its encoded Hebrew address before the individual-record metadata branch.
  let researchFolderPath = false;
  try { researchFolderPath = decodeURIComponent(key) === '/codes/מחקר'; } catch { /* malformed URL remains unmatched */ }
  let decodedKey = key;
  try { decodedKey = decodeURIComponent(key); } catch { /* malformed paths stay unmatched */ }
  const journeyAlias = ['/journey-beta', '/מסע', '/2029/journey'].includes(decodedKey);
  const staticKey = researchFolderPath ? '/codes/מחקר' : journeyAlias ? '/journey' : decodedKey === '/היכל' ? '/היכל' : key;
  if (researchFolderPath) canonical = SITE + '/codes/מחקר';
  // /היכל is an addressable legacy alias; the hydrated 2029 page already
  // declares /heichal as canonical. Server/crawler metadata must agree.
  if (decodedKey === '/היכל') canonical = SITE + '/heichal';
  if (key === '/els') canonical = SITE + '/code';
  const ogHeaders = { apikey: ANON, Authorization: 'Bearer ' + ANON };
  const launchGate = launchGateForPath(decodedKey);
  const flagKeys = launchGate ? [launchGate.key] : key === '/code' || key === '/els' ? ['lock_els'] : [];
  const legacyNumbersAlias = /^\/numbers(?:\/|$)/.test(decodedKey);
  if (legacyNumbersAlias) flagKeys.push('lock_convergence_tree');
  // The Hall is the one area the public release opens by its live switch (useFeatureState reads the same row in the browser), so its
  // metadata reads that row too: open is indexed, closed, malformed or unreadable is not.
  const flagState = req.publicReadingRelease === PUBLIC_READING_PROFILE_ID && launchGate?.key !== 'lock_heichal'
    ? { failed: false, flags: new Map(flagKeys.map(key => [key, { ...publicReadingFeatureLock(key), found: true }])) }
    : flagKeys.length ? await publicSiteFlags(flagKeys, ogHeaders) : null;
  const routeFlag = flagKeys.length ? flagState.flags.get(flagKeys[0]) : null;
  const convergenceFlag = legacyNumbersAlias ? flagState.flags.get('lock_convergence_tree') : null;
  const convergenceClosed = legacyNumbersAlias && (flagState.failed || flagState.flags.has('lock_convergence_tree') && convergenceFlag?.enabled !== false);
  const launchClosed = !(productionReading && /^\/books?(?:\/|$)/.test(key)) && launchGate && (launchGate.key === 'lock_world'
    ? routeFlag?.enabled === true
    : !routeFlag?.found || routeFlag.enabled || convergenceClosed);
  if (req.publicReadingRelease === PUBLIC_READING_PROFILE_ID && decodedKey === "/gematria"
    && ["q", "w", "calc", "m", "v", "n", "s"].some(key => req.query?.[key] != null)) robots = "noindex, follow";
  // deep-link לסרטון ספציפי (?v=<id>) — נשלף מ-req.query.v וגם מתוך path כגיבוי
  let vParam = (req.query && req.query.v) ? String(req.query.v) : '';
  if (!vParam) {
    const rp = String((req.query && req.query.path) || '');
    const qi = rp.indexOf('?');
    if (qi >= 0) { try { vParam = new URLSearchParams(rp.slice(qi + 1)).get('v') || ''; } catch { /* ignore */ } }
  }
  async function resolvePostMetadata() {
    // לטפל כ-slug של פוסט.
    // חלק מהפוסטים שמורים עם slug בעברית (תפילה-לרפואה…) וחלק עם slug מקודד-אחוזים
    // בסגנון וורדפרס (%d7%aa…). הרובוט מגיע עם הנתיב המפוענח, לכן מנסים את שתי הצורות:
    // (1) ה-slug המפוענח, (2) קידוד-אחוזים באותיות קטנות (כמו שוורדפרס שמר).
    let slug = key.startsWith('/post/') ? key.slice('/post/'.length) : key.replace(/^\//, '');
    try { slug = decodeURIComponent(slug); } catch { /* keep */ }
    const variants = [slug];
    const encLower = encodeURIComponent(slug).replace(/%[0-9A-Fa-f]{2}/g, m => m.toLowerCase());
    if (encLower !== slug) variants.push(encLower);
    const readRows = async (identityFilter, limit = 1) => {
      const url = `${SUPABASE_URL}/rest/v1/posts?${identityFilter}&select=${POST_DOCUMENT_SELECT}&limit=${limit}`;
      const r = await fetch(url, { headers: { apikey: ANON, Authorization: 'Bearer ' + ANON } });
      if (!r.ok) throw new Error('post-source-unavailable');
      const rows = await r.json();
      if (productionReading && !Array.isArray(rows)) throw new Error('post-source-invalid');
      return rows;
    };
    // The spellings of one address are alternatives, not dependent steps. Every imported WordPress post is stored percent-encoded in lower case, so its
    // record used to wait for a complete round trip (iad1 -> Tokyo) that could only miss on the decoded spelling. Ask for all of them in ONE request
    // (one connection, one round trip, whatever the state of the connection pool) and keep the old preference: the first spelling wins when both exist.
    // If that request fails, fall back to the previous behaviour exactly: one request per spelling, one after the other, each with its own failure handling.
    // A `?p=` address names its record by id and an ASCII address has one spelling: both keep their single request.
    let outcomes = null;
    if (!wpId && variants.length > 1) {
      try {
        const list = variants.map(v => (/[,()"\\]/.test(v) ? '"' + v.replace(/["\\]/g, '\\$&') + '"' : v)).join(',');
        const rows = await readRows(`slug=${encodeURIComponent('in.(' + list + ')')}`, 2);
        const first = Array.isArray(rows) ? variants.map(v => rows.find(row => row?.slug === v)).find(Boolean) ?? rows[0] : null;
        outcomes = [first ? [first] : []];
      } catch { /* per-spelling reads below */ }
    }
    const spellings = outcomes ? [variants[0]] : variants;   // after one combined answer there is one outcome to judge
    for (const [index, v] of spellings.entries()) {
      try {
        const rows = outcomes ? outcomes[index] : await readRows(wpId ? `wp_id=eq.${wpId}` : `slug=eq.${encodeURIComponent(v)}`);
        if (Array.isArray(rows) && rows[0]) {
          if (hasSuppressedPublicPostTag(rows[0]) || !publicPostUrl(rows[0])) break;
          post = rows[0];
          canonical = publicPostUrl(post);
          title = composeSeoTitle(stripHtml(post.title));
          desc = cleanDesc(post.excerpt || post.content) || DEFAULT_DESC;
          // 🛡 post_og_image_law: og:image חייב רסטר (זחלנים לא מציגים SVG, ולא raw.githubusercontent).
          //    image_url לא-תקין → נפילה אוטומטית לכרטיס /api/card ממותג (self-healing).
          const okOg = post.image_url
            && !/\.svg(\?|#|$)/i.test(post.image_url)
            && !/raw\.githubusercontent\.com/i.test(post.image_url);
          if (okOg) {
            image = post.image_url;
          } else {
            const ttl = stripHtml(post.title);
            const heroTitle = ttl.length > 46 ? ttl.slice(0, 46).replace(/\s+\S*$/, '') + '…' : ttl;
            const cat = Array.isArray(post.categories) && post.categories[0] ? stripHtml(post.categories[0]) : '';
            image = cardUrl({ w: heroTitle, sub: cat || 'כי לה׳ המלוכה', cap: 'לקריאת הרמז המלא ←' });
          }
          type = 'article';
          // The first-document article (public-document, OLD_POST_ARTICLE_FIRST) uses this same admitted row: no second read, the same suppression.
          if (typeof req.publicReadingArticleSource === 'function') req.publicReadingArticleSource(post);
          // A preview unit link (?unit=<id>) shares the unit's own title and royal card. The helper itself is gated on the exact preview branch
          // of the protected Preview (VERCEL_ENV=preview + that branch ref); anywhere else it returns null and nothing changes.
          const unitMeta = req.query?.unit ? previewUnitOgMeta({ postId: post.id, unitId: String(req.query.unit), env: process.env, origin: process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : SITE }) : null;
          if (unitMeta) { title = composeSeoTitle(unitMeta.title); desc = unitMeta.description; image = unitMeta.image; robots = unitMeta.robots; }
          // A PUBLISHED unit (a registered proven unit whose anchor is really in this Post's public source): its own title in the existing card. Canonical stays the parent
          // Post and the unit variant is noindex (no independent indexable page). Anything else — unknown id, an id not present in the source — gets the Post's own meta.
          else if (req.query?.unit) {
            const wanted = String(req.query.unit);
            const registered = (PROVEN_POST_SOURCE_UPDATES[Number(post.id)] || []).find((entry) => entry.targetId === wanted);
            if (registered && typeof post.content === 'string' && post.content.includes(`id="${wanted}"`)) {
              title = composeSeoTitle(registered.label);
              desc = 'יחידה בפוסט «' + stripHtml(post.title) + '» · ' + SITE_NAME;
              image = cardUrl({ w: registered.label.length > 46 ? registered.label.slice(0, 46) : registered.label, sub: stripHtml(post.title).slice(0, 60), cap: 'לקריאת היחידה ←' });
              robots = 'noindex, follow';
            }
          }
          break;
        }
      } catch { postLookupFailed = true; /* try next variant */ }
    }
    if (post && productionReading && continuityParams.has("sourceAttachment")) {
      const selected=continuityParams.getAll("sourceAttachment");
      const binding=selected.length===1?publicPostLinkedMedia(post.content,selected[0]):null;
      robots='noindex, follow';
      if(!binding){documentStatus=404;title='המדיה לא נמצאה · '+SITE_NAME;}
      else image=binding.href;
    }
    if (!post) {
      documentStatus = postLookupFailed ? 503 : 404;
      robots = 'noindex, follow';
      title = 'הפוסט לא נמצא · ' + SITE_NAME;
      desc = `המקור המבוקש אינו זמין באתר ${SITE_NAME}.`;
    }
  }
  // An attribution parameter never changes which document is read or its words. It is still a duplicate address of an open page, so the
  // indexing decision reads the address as it was requested (Open Index Law 3): the clean canonical is the one that is indexed.
  const requestedSearch = req.publicReadingSearch ?? queryInPath;
  const continuitySearch = withoutTrackingParams2029(requestedSearch);
  const continuityParams = new URLSearchParams(continuitySearch), requestedParams = new URLSearchParams(requestedSearch);
  const readContinuityRows = async (table, params, { signal } = {}) => {
    const result = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${new URLSearchParams(params)}`, { headers: ogHeaders, signal });
    if (!result.ok) throw new Error('continuity-source-unavailable');
    const rows = await result.json();
    if (!Array.isArray(rows)) throw new Error('continuity-source-invalid');
    return rows;
  };
  const readPublicSourcePath = (path, signal) => {
    const [table, params] = path.split('?');
    return readContinuityRows(table, new URLSearchParams(params), { signal });
  };
  const readLibraryRows = async (spec, { signal } = {}) => {
    const params = new URLSearchParams({ select: spec.select, limit: String(spec.limit), offset: String(spec.offset) });
    for (const [field, value] of Object.entries(spec.eq || {})) params.set(field, `eq.${value}`);
    for (const [field, value] of Object.entries(spec.ilike || {})) params.set(field, `ilike.${value}`);
    if (spec.or?.length) params.set('and', `(${spec.or.map(value => `or(${value})`).join(',')})`);
    if (spec.order?.length) params.set('order', spec.order.map(([field, ascending, nullsFirst]) => {
      const nulls = nullsFirst === undefined ? '' : nullsFirst ? '.nullsfirst' : '.nullslast';
      return field + (ascending ? '.asc' : '.desc') + nulls;
    }).join(','));
    return readContinuityRows(spec.table, Object.fromEntries(params), { signal });
  };
  const productionRouteState = productionReading ? decodedKey === "/unsubscribe" ? "public" : publicReadingPath(key, { search: continuitySearch }) : null;
  const researchCategory = productionReading && productionRouteState === "public" ? publicResearchCategory2029(key) : null;
  let taxonomy = productionReading ? postsTaxonomyRoute2029(researchCategory?.path || key, continuitySearch) : null;
  const catalogTaxonomy = productionReading && ['/post', '/2029/posts'].includes(key)
    && (continuityParams.has('tag') || continuityParams.has('category'));
  if (catalogTaxonomy) {
    const selectors = ['tag', 'category', 'series'].flatMap(field => continuityParams.getAll(field).map(value => [field, value]));
    taxonomy = selectors.length === 1 ? postsTaxonomyScope2029(...selectors[0]) : { kind: 'invalid', key: '', label: 'בחירה לא תקינה' };
  }
  if (productionReading && ["closed", "missing", "service-closed"].includes(productionRouteState)) {
    // A feature area that is only closed until it reopens in a few days stays in the index (the document is answered 503 + Retry-After).
    const researchRequest = continuityParams.size > 0 && (isPublicResearchReading2029(key) || ['/research', '/heichal', '/היכל'].includes(decodedKey));
    robots = productionRouteState === "closed" && publicTemporarilyClosed(key, continuitySearch) && !researchRequest ? 'index, follow' : 'noindex, nofollow';
    documentStatus = productionRouteState === "missing" ? 404 : 200;
    title = `${documentStatus === 404 ? 'העמוד לא נמצא' : 'האזור ייפתח בהמשך'} · ${SITE_NAME}`;
    desc = documentStatus === 404 ? 'המקור המבוקש אינו זמין.' : 'האזור אינו פתוח בגרסת הקריאה הציבורית.';
    const capability = publicReadingCapability(key, continuitySearch);
    if (capability) { title = `${capability.title} · ${SITE_NAME}`; desc = capability.description; image = cardUrl({ w: capability.title, sub: 'בבנייה' }); }
  } else if (productionReading && decodedKey === '/map') {
    title = 'מפת האתר · ' + SITE_NAME;
    desc = 'מפת האתר של סוד 1820. פוסטים, מחשבונים, מספרים, צפנים ומקורות לקריאה.';
    canonical = SITE + '/map';
    robots = requestedParams.size ? 'noindex, follow' : 'index, follow';
    if (!continuityParams.size) req.publicReadingFirstWords?.({ kind: 'map' });
  } else if (productionReading && decodedKey === '/findings') {
    title = PUBLISHED_FINDINGS_READING.title + ' · ' + SITE_NAME;
    desc = PUBLISHED_FINDINGS_READING.description;
    canonical = SITE + '/findings';
    type = 'website';
    robots = requestedParams.size ? 'noindex, follow' : 'index, follow';
    image = cardUrl({ w: PUBLISHED_FINDINGS_READING.title, sub: 'ממצאים ומקורות' });
    if (continuityParams.has('insight')) {
      const id = requestedPublicInsight2029(continuityParams);
      try {
        const signal = AbortSignal.timeout(2500);
        const item = await readPublicInsight2029(path => readPublicSourcePath(path, signal), id);
        if (item) {
          title = composeSeoTitle(item.title);
          desc = item.body.slice(0, 170);
          canonical = SITE + item.href;
          robots = requestedParams.size === 1 ? 'index, follow' : 'noindex, follow';
          req.publicReadingFirstWords?.({ kind: 'insight', ...item });
        } else {
          documentStatus = 404;
          title = 'החידוש לא נמצא · ' + SITE_NAME;
          robots = 'noindex, follow';
        }
      } catch {
        documentStatus = 503;
        robots = 'noindex, nofollow';
      }
    } else if (!continuityParams.size) req.publicReadingFirstWords?.({ kind: 'findings' });
  } else if (productionReading && decodedKey === '/archive') {
    title = PUBLIC_ARCHIVE_2029.title + ' · ' + SITE_NAME;
    desc = PUBLIC_ARCHIVE_2029.description;
    canonical = SITE + '/archive';
    image = cardUrl(STATIC['/archive'].card);
    type = 'website';
    try {
      const signal = AbortSignal.timeout(2500);
      const archive = await readPublicArchive2029(path => readPublicSourcePath(path, signal), continuitySearch);
      robots = requestedParams.size || !archive.collections.length ? 'noindex, follow' : 'index, follow';
      req.publicReadingFirstWords?.({ kind: 'archive', ...archive });
    } catch {
      documentStatus = 503;
      robots = 'noindex, nofollow';
    }
  } else if (productionReading && (decodedKey === '/timeline' || decodedKey === '/broadcasts')) {
    const reading = PUBLIC_HISTORY_READING[decodedKey];
    title = reading.title + ' · ' + SITE_NAME;
    desc = reading.description;
    canonical = SITE + decodedKey;
    type = 'website';
    image = cardUrl({ w: reading.title, sub: SITE_NAME });
    try {
      const signal = AbortSignal.timeout(2500);
      const data = await readPublicHistory2029(path => readPublicSourcePath(path, signal), decodedKey, continuitySearch);
      robots = requestedParams.size || !data.sections.some(section => section.items.length) ? 'noindex, follow' : 'index, follow';
      req.publicReadingFirstWords?.({ ...data, kind: decodedKey.slice(1) });
    } catch {
      documentStatus = 503;
      robots = 'noindex, nofollow';
    }
  } else if (productionReading && decodedKey === '/reality') {
    title = PUBLIC_REALITY_STREAM_2029.title + ' · ' + SITE_NAME;
    desc = PUBLIC_REALITY_STREAM_2029.description;
    canonical = SITE + '/reality';
    type = 'website';
    robots = requestedParams.size ? 'noindex, follow' : 'index, follow';
    if (!continuityParams.size) req.publicReadingFirstWords?.({ kind: 'reality' });
  } else if (productionReading && decodedKey === '/gallery') {
    // This admitted collection is not a Post slug. Selected images still pass
    // through the existing public gallery reader; no query becomes metadata.
    title = 'גלריות ומקורות · ' + SITE_NAME;
    desc = 'תמונות, מקורות וממצאים שפורסמו בגלריות סוד 1820.';
    canonical = SITE + '/gallery'; type = 'website';
    if (!continuityParams.size) req.publicReadingFirstWords?.({ kind: 'gallery' });
    image = cardUrl({ w: 'גלריות ומקורות', sub: 'תמונות · מקורות · ממצאים' });
    if (['gallery', 'image', 'q', 'source', 'tab', 'nums'].some(key => continuityParams.has(key))) robots = 'noindex, follow';
  } else if (productionReading && decodedKey === '/verified') {
    title='פוסטים עם סימון אימות · '+SITE_NAME;desc='הפרסומים הציבוריים עם סימון האימות השמור במקור.';
    canonical=SITE+'/verified';
    const page=publicContinuityPage2029(continuityParams.has('page')?continuityParams.getAll('page'):undefined);
    if(page===null||['category','tag','series'].some(key=>continuityParams.has(key))){documentStatus=404;robots='noindex, follow';}
    else try{
      const q=String(continuityParams.get('q')||'').trim();
      if(q.length>120){documentStatus=400;robots='noindex, follow';}
      else {
      const params=new URLSearchParams({select:'id',verified:'eq.true',or:'(tags.is.null,tags.not.ov.{טיוטה,פורום})',order:'modified.desc.nullslast,id.asc',limit:'24',offset:String((page-1)*24)});
      if(q)params.set('title','ilike.%'+q.replace(/[\\%_*]/g,'\\$&')+'%');
      const response=await fetch(SUPABASE_URL+'/rest/v1/posts?'+params,{headers:ogHeaders});
      if(!response.ok)throw Error('source_failed');const rows=await response.json();
      if(!Array.isArray(rows))throw Error('invalid_source');
      if(page>1&&!rows.length)documentStatus=404;
      if(q||page>1)robots='noindex, follow';
      }
    }catch{documentStatus=503;robots='noindex, follow';}
  } else if (taxonomy) {
    const selection = postsTaxonomySelection2029(taxonomy);
    const page = postsTaxonomyPage2029(continuitySearch);
    const params = new URLSearchParams(continuitySearch);
    const term = String(params.get('q') || '').replace(/\s+/g, ' ').trim();
    title = `${taxonomy.kind === 'tag' ? 'תגית' : 'סיווג'}: ${taxonomy.label} · ${SITE_NAME}`;
    desc = `הפרסומים הציבוריים המשויכים ל${taxonomy.label}, עם התוכן, המדיה והמקורות שלהם.`;
    const canonicalParams = new URLSearchParams();
    if (catalogTaxonomy && selection) canonicalParams.set(selection.kind, selection.key);
    // One address per label: the route convention maps hyphens to spaces (postsTaxonomyRoute2029), so the spaced address and the hyphen address are the same
    // page. The sitemap lists the hyphen form; declare it as the canonical of both (the spaced form kept 31 Search Console clicks as a duplicate).
    canonical = SITE + (researchCategory ? encodeURI(researchCategory.path) : key.replace(/%20| /gi, '-')) + (canonicalParams.size ? `?${canonicalParams}` : '');
    if (!selection || page === null) { documentStatus = 404; robots = 'noindex, follow'; }
    else if (term.length > 120 || /[\u0000-\u001f\u007f]/.test(term)) { documentStatus = 400; robots = 'noindex, follow'; }
    else try {
      const query = new URLSearchParams({ select: 'id,slug,wp_id,source,link,date,title,tags,categories,image_url,thumb_url',
        or: `(${selection.publicFilter})`, [selection.field]: `${selection.operator === 'contains' ? 'cs' : 'ov'}.${selection.arrayLiteral}`,
        order: 'modified.desc.nullslast,id.asc', limit: '24', offset: String((page - 1) * 24) });
      if (term) query.set('title', `ilike.%${term.replace(/[\\%_*]/g, '\\$&')}%`);
      const r = await fetch(`${SUPABASE_URL}/rest/v1/posts?${query}`, { headers: { ...ogHeaders, Prefer: 'count=exact' } });
      const totalText = r.headers.get('content-range')?.split('/').at(-1);
      const total = /^\d+$/.test(totalText || '') ? Number(totalText) : null;
      if (r.status === 416 && total !== null && (page - 1) * 24 >= total) {
        documentStatus = 404; robots = 'noindex, follow';
      } else {
        if (!r.ok) throw new Error('taxonomy-unavailable');
        const rows = await r.json();
        let exists = null;
        if (total === 0 && term) {
          query.delete('title'); query.set('offset', '0'); query.set('limit', '1');
          const witness = await fetch(`${SUPABASE_URL}/rest/v1/posts?${query}`, { headers: ogHeaders });
          if (!witness.ok) throw new Error('taxonomy-witness-unavailable');
          const admitted = await witness.json();
          const proof = postsTaxonomyEvidence2029({ scope: taxonomy, posts: admitted, total: Array.isArray(admitted) ? admitted.length : null });
          if (proof.status >= 500) throw new Error('taxonomy-witness-invalid');
          exists = proof.state === 'ready';
        }
        const evidence = postsTaxonomyEvidence2029({ scope: taxonomy, posts: rows, total, page, search: term, exists });
        documentStatus = evidence.status;
        if (documentStatus !== 200 || term || page > 1) robots = 'noindex, follow';
        // First words (public-reading-deploy/first-words.js): the first page of an existing collection hands its own admitted rows to the document.
        if (documentStatus === 200 && !term && page === 1 && typeof req.publicReadingFirstWords === 'function') req.publicReadingFirstWords({ kind: 'taxonomy', taxonomyKind: taxonomy.kind, label: taxonomy.label, toolNotice: researchCategory?.toolNotice, posts: rows });
        image = documentStatus === 200 && (rows[0]?.thumb_url || rows[0]?.image_url)
          ? waSafeImage(rows[0].thumb_url || rows[0].image_url) : cardUrl({ w: taxonomy.label, sub: 'פרסומים ומקורות' });
      }
    } catch { documentStatus = 503; robots = 'noindex, follow'; }
    if (documentStatus === 404) { title = 'האוסף לא נמצא · ' + SITE_NAME; desc = 'אין אוסף ציבורי זמין בכתובת הזו.'; }
  } else if (productionReading && publicHistoricalLecturePage2029(decodedKey)) {
    const page = publicHistoricalLecturePage2029(decodedKey);
    title = page.title + ' · ' + SITE_NAME;
    desc = 'הרצאות המקור ההיסטוריות, בסדרן ובכתובתן המקורית. תאריכי המקור והגרסה המתועדת מוצגים בנפרד.';
    canonical = SITE + page.canonicalPath; type = 'article'; documentStatus = 200;
    image = cardUrl({w:page.title,sub:'הרצאות המקור · תיעוד היסטורי'});
  } else if (productionReading && decodedKey === '/community/calculator') {
    // One wording for the server, the client and the visible page (src/lib/research/communityCalculatorSeo2029.js): the phrase searchers type,
    // "מחשבון גימטריה", is in the title, the description and the heading.
    title = COMMUNITY_CALCULATOR_SEO.title + ' · ' + SITE_NAME;
    desc = COMMUNITY_CALCULATOR_SEO.description;
    // The bare calculator page brings search traffic (about 500 Google visits in 45 days) and stays indexable. Any query string can carry
    // names, dates or other private inputs, so those variants stay out of the index (and never reach the server metadata).
    robots = requestedParams.toString() ? 'noindex, follow' : 'index, follow';
    image = cardUrl({ w: 'מחשבון הקהילה', sub: 'גימטריה · שמות · תאריך' });
  } else if (productionReading && (decodedKey === '/or-geula' || /^\/or-geula\/video\/[^/]+$/.test(decodedKey))) {
    const id = decodedKey.startsWith('/or-geula/video/') ? decodedKey.slice('/or-geula/video/'.length) : continuityParams.get('v');
    title = STATIC['/or-geula'].title; desc = STATIC['/or-geula'].desc;
    image = cardUrl(STATIC['/or-geula'].card);
    try {
      const result = id !== null ? await loadPublicOrGeulaOccurrence2029(id, { readRows: readContinuityRows })
        : await loadPublicOrGeulaCollection2029({ page: continuityParams.has('page') ? continuityParams.getAll('page') : undefined, readRows: readContinuityRows });
      documentStatus = publicContinuityHttpStatus2029(result);
      if (result.item) {
        // #1448: a source title and description; without a source title the item stays readable but is held out of search.
        title = result.item.seoHeld ? `אור הגאולה · ${SITE_NAME}` : `${result.item.title} — אור הגאולה · ${SITE_NAME}`;
        desc = cleanDesc(result.item.seoDescription || STATIC['/or-geula'].desc, 180);
        canonical = SITE + result.item.href;
        image = result.item.posterHref || image;
        if (!result.item.posterHref) image = orGeulaVideoThumbnail2029(result.item) || image; // a YouTube link item: the video's own thumbnail instead of the branded card
        if (result.item.seoHeld) robots = 'noindex, follow';
        orGeulaLd = orGeulaVideoObject2029(result.item, { site: SITE, canonical });
      }
      if (documentStatus === 404) { title = 'הפריט לא נמצא · ' + SITE_NAME; desc = 'הפריט אינו זמין לציבור.'; robots = 'noindex, follow'; }
    } catch { documentStatus = 503; robots = 'noindex, follow'; }
  } else if (productionReading && /^\/forum(?:\/[^/]+)?$/.test(decodedKey)) {
    title = 'פורום המחקר · ' + SITE_NAME; desc = 'הפורום הקיים בתהליך התאמה. הקריאה והשיחה הציבורית בקהילה זמינות בנפרד.';
    robots = 'noindex, follow';
    try {
      const forum = await loadPublicForumContinuation2029(decodedKey === '/forum' ? null : decodedKey.slice(7), { readRows: readContinuityRows });
      documentStatus = publicContinuityHttpStatus2029(forum);
      if (forum.item) {
        title = composeSeoTitle(forum.item.title);
        desc = cleanDesc(forum.item.body || forum.item.title, 180);
        canonical = SITE + forum.item.href;
        if (forum.item.image) image = forum.item.image;
        robots = requestedParams.size ? 'noindex, follow' : 'index, follow';
        req.publicReadingFirstWords?.({ kind: 'forum', title: forum.item.title, excerpt: forum.item.body.slice(0, 700) });
      } else if (documentStatus === 404 && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(decodedKey.slice(7))) {
        // Old addresses without a current public discussion retain their uniform continuation.
        res.setHeader('Location', publicForumChatHref2029(continuitySearch));
        return res.status(308).send('');
      }
      if (documentStatus === 404) { title = 'הדיון לא נמצא · ' + SITE_NAME; desc = 'הדיון אינו זמין לציבור.'; }
    } catch { documentStatus = 503; }
  } else if (productionReading && decodedKey === '/community/comments') {
    title = 'תגובות לפוסטים · ' + SITE_NAME; desc = 'התגובות שייכות לפוסט שבו נכתבו. אפשר להמשיך לפוסט המקורי או לצ׳אט הקהילתי.';
    robots = 'noindex, follow';
    try {
      const result = await loadPublicCommentPostContinuation2029(continuityParams.get('p'), { readRows: readContinuityRows });
      documentStatus = publicContinuityHttpStatus2029(result);
      if (result.post) { title = `${result.post.title} — תגובות · ${SITE_NAME}`; canonical = SITE + result.post.href.split('#')[0]; }
    } catch { documentStatus = 503; }
  } else if (productionReading && decodedKey === '/stats') {
    // Public statistics page (ZURIEL 21.11.2026): SPA route. Same posture as the client applySeo (noindex) until the owner opens it to search.
    title = 'סטטיסטיקה · מה קורה עכשיו באתר · ' + SITE_NAME;
    desc = 'מה נחקר, נקרא ונסרק באתר: מספרים, פוסטים, מחשבונים, צפנים, קהילה ומנועי חיפוש. נתונים מצרפיים בלבד.';
    canonical = SITE + '/stats'; type = 'website'; robots = 'noindex, nofollow';
    image = cardUrl({ w: 'סטטיסטיקה', sub: `מה קורה באתר ${SITE_NAME}` });
  } else if (productionReading && ['/community', '/community/researchers', '/members', '/contact', '/early-access', '/melech-hamisparim/718'].includes(decodedKey)) {
    const info = {
      '/community': ['הקהילה', 'שיחות ציבוריות, אנשים ומחשבון הקהילה.'],
      '/community/researchers': [WRITERS_DIRECTORY_2029.title, WRITERS_DIRECTORY_2029.description],
      '/members': [WRITERS_DIRECTORY_2029.title, WRITERS_DIRECTORY_2029.description],
      '/contact': ['דיווח או הצעה', 'טופס הקשר הקיים: דיווח על תקלה, רעיון או פנייה לצוות.'],
      '/early-access': ['גישה מוקדמת', 'עמוד הגישה המוקדמת של סוד 1820. ההרשמה אינה מופעלת בכניסה לדף.'],
      '/melech-hamisparim/718': ['מלך המספרים · 718', 'העמוד והפרסומים של מלך המספרים בסוד 1820.'],
    }[decodedKey];
    title = `${info[0]} · ${SITE_NAME}`; desc = info[1]; image = cardUrl({ w: info[0], sub: SITE_NAME });
    // /community shows the same chat: consolidate it onto the chat address (the client declares the same canonical).
    if (decodedKey === '/community') canonical = SITE + '/community/chat';
    if (!['/community', '/community/researchers', '/members'].includes(decodedKey)) robots = 'noindex, follow';
    if (['/community/researchers', '/members'].includes(decodedKey)) {
      canonical = SITE + WRITERS_DIRECTORY_2029.href;
      const page = publicContinuityPage2029(continuityParams.has('page') ? continuityParams.getAll('page') : null);
      if (page === null) { documentStatus = 404; robots = 'noindex, follow'; }
      else try {
        const query = (continuityParams.get('q') || '').trim();
        if (page > 1 || query) robots = 'noindex, follow';
        if (page > 1 && !query) canonical += '?page=' + page;
        const result = await loadPublicPeopleContinuation2029();
        const { visible, hasMore } = publicPeopleSlice2029(result.people, page, query);
        if (page > 1 && !visible.length) { documentStatus = 404; robots = 'noindex, follow'; }
        else if (!query) req.publicReadingFirstWords?.({ kind: 'writers', people: visible, page, hasMore });
      } catch {
        // The permanent directory still exists during a source outage. Only another page needs membership evidence.
        if (page === 1 && !continuityParams.has('q')) req.publicReadingFirstWords?.({ kind: 'writers', people: [], page, unavailable: true });
        else { documentStatus = 503; robots = 'noindex, follow'; }
      }
    }
  } else if (productionReading && (decodedKey === '/books' || decodedKey.startsWith('/book/')) && (royalBook = await royalBookDocument2029(decodedKey, continuitySearch, SITE))) {
    title = `${royalBook.title} · ${SITE_NAME}`; desc = royalBook.description; image = royalBook.image || cardUrl({ w: royalBook.title, sub: 'היכל הספרים' }); canonical = SITE + royalBook.path;
    if (royalBook.missing) { documentStatus = 404; robots = 'noindex, follow'; }
    else {
      robots = 'index, follow';
      // The book is withdrawn or closed at its existing owners (its node, its flag). A source that did not answer never hides a page that needs no source,
      // and a flag that did not answer leaves the registered state. A closed book is named and nothing more is said of it.
      if (royalBook.slug) {
        const { slug } = royalBook, flags = readLibraryRows(bookFlagQuery(bookFlag(slug))).catch(() => []), readFlags = () => flags;
        const [item, open] = await Promise.all([fetchPublicLibraryItem2029('books', slug, { readRows: readLibraryRows, readFlags, checkBookSource: async () => true }).catch(() => undefined), bookIsOpen2029(slug, readFlags)]);
        if (item === null) documentStatus = 404;
        if (item === null || !open) { robots = 'noindex, follow'; desc = BOOK_WAITS; royalBook = { ...royalBook, ld: null }; }
      }
      if (robots === 'index, follow') req.publicReadingFirstWords?.(royalBook.words);
    }
  } else if (productionReading && (/^\/book\/[^/]+$/.test(decodedKey) || /^\/codes\/[^/]+$/.test(decodedKey) && decodedKey !== '/codes/מחקר')) {
    const kind = decodedKey.startsWith('/book/') ? 'books' : 'codes';
    const slug = decodedKey.slice(decodedKey.indexOf('/', 1) + 1);
    try {
      const item = await fetchPublicLibraryItem2029(kind, slug, { readRows: readLibraryRows });
      if (kind === 'codes' && item && !continuityParams.size) req.publicReadingFirstWords?.({
        kind: 'code', code: { title: item.title, search_term: item.term, scope: item.scope, skip_distance: item.skip },
        findings: item.annotations.slice(0, 12).map(annotation => annotation.term),
        // Saved facts of this cipher only (exactLocator exists only when the saved matrix was proven); a missing fact stays missing.
        saved: { direction: item.direction, startIndex: item.exactLocator?.startIndex, corpusId: item.exactLocator?.corpusId, matrixImage: item.matrixImage, href: item.href, description: item.description, author: item.author, createdAt: item.createdAt },
      });
      const meta = publicLibraryMetadata2029({ kind, item, detail: true });
      documentStatus = item ? 200 : 404;
      if (kind === 'codes' && item) cipherLd = { '@context': 'https://schema.org', '@type': 'Article', headline: String(item.title).slice(0, 110), name: item.title, description: cleanDesc(meta.description, 300), url: canonical,
        inLanguage: 'he-IL', mainEntityOfPage: canonical, ...(item.createdAt ? { datePublished: item.createdAt } : {}), ...(meta.image ? { image: [meta.image] } : {}),
        author: { '@type': 'Person', name: publicCreditName(item.author) || SITE_NAME }, publisher: { '@type': 'Organization', name: SITE_BRAND, logo: { '@type': 'ImageObject', url: SITE + '/logo.png' } } };
      title = composeSeoTitle(meta.title); desc = cleanDesc(meta.description, 180);
      robots = meta.noindex ? 'noindex, follow' : 'index, follow';
      image = meta.image || cardUrl({ w: meta.title, sub: kind === 'books' ? 'ספר ומקור' : 'פרסום צופן שמור' });
    } catch { documentStatus = 503; robots = 'noindex, follow'; title = 'המקור לא נטען · ' + SITE_NAME; desc = 'לא הצלחנו לקרוא את המקור כרגע. אפשר לנסות שוב.'; }
  } else if (productionReading && ['/books', '/codes', '/codes/מחקר'].includes(decodedKey)) {
    const meta = publicLibraryMetadata2029({ kind: decodedKey === '/books' ? 'books' : 'codes', collection: decodedKey === '/codes/מחקר' ? 'research' : 'published' });
    title = `${meta.title} · ${SITE_NAME}`; desc = meta.description;
    image = cardUrl({ w: meta.title, sub: 'מקורות ציבוריים' });
    robots = meta.noindex ? 'noindex, follow' : 'index, follow';
    if (decodedKey.startsWith('/codes') && continuityParams.size) {
      const pages = continuityParams.getAll('page'), page = Number(pages[0] || 1);
      const validPage = !pages.length || pages.length === 1 && /^[1-9]\d{0,3}$/.test(pages[0]) && page <= 4167;
      if (!validPage) { documentStatus = 404; robots = 'noindex, follow'; }
      else if ([...continuityParams.keys()].some(key => key !== 'page')) robots = 'noindex, follow';
      else try {
        const research = decodedKey === '/codes/מחקר';
        const result = await fetchPublicLibrary2029({ kind: 'codes', collection: research ? 'research' : 'published', offset: (page - 1) * 24, readRows: readLibraryRows });
        if (page > 1 && !result.items.length) { documentStatus = 404; robots = 'noindex, follow'; }
        else {
          canonical = SITE + encodeURI(decodedKey) + (page > 1 ? '?page=' + page : '');
          if (page > 1) title = `${meta.title} · עמוד ${page} · ${SITE_NAME}`;
          req.publicReadingFirstWords?.({ kind: 'codes', page, research, more: result.more,
            codes: result.items.map(item => ({ slug: item.slug, title: item.title, skip_distance: item.skip })) });
        }
      } catch { documentStatus = 503; robots = 'noindex, follow'; }
    }
    if (decodedKey.startsWith('/codes') && requestedParams.size !== continuityParams.size) robots = 'noindex, follow';
  } else if (productionReading && (decodedKey === '/beit-midrash' || /^\/beit-midrash\/[^/]+$/.test(decodedKey))) {
    // The learning area is a public SPA route, not a Post slug: without this branch the document fell through to the
    // post lookup and answered 404 "הפוסט לא נמצא" although the page renders. The method/section in the URL is resolved
    // client-side, so every address shares one canonical. Open to search since 20.11.2026 (ZURIEL: the whole site is open to Google); the
    // method addresses and query variants consolidate on the one canonical.
    title = 'בית המדרש · לומדים לגלות · ' + SITE_NAME;
    desc = 'לומדים את דרכי החישוב, הקריאה והפענוח: שיטות, מקורות, דוגמאות מודרכות ותרגול.';
    canonical = SITE + '/beit-midrash'; type = 'website'; robots = 'index, follow';
    image = cardUrl({ w: 'בית המדרש', sub: 'לומדים לגלות' });
  } else if (productionReading && productionRouteState === "post-lookup") {
    await resolvePostMetadata();
  } else if (/^\/forum(?:\/|$)/.test(decodedKey)) {
    robots = 'noindex, follow';
    title = `הצ'אט הקהילתי · ${SITE_NAME}`;
    desc = 'הפורום הישן נסגר. השיחות ממשיכות בצ׳אט הקהילתי.';
    image = cardUrl({ w: "הצ'אט הקהילתי", sub: SITE_NAME, cap: 'שיחות · שאלות · גילויים' });
    canonical = SITE + '/community/chat';
  } else if (launchClosed) {
    robots = 'noindex, follow';
    title = `${launchGate.title} · ${SITE_NAME}`;
    desc = cleanDesc(routeFlag?.message || launchGate.message, 180);
    image = cardUrl({ w: launchGate.title, sub: 'בבנייה', cap: 'האזור ייפתח בהמשך' });
  } else if (decodedKey === '/community/chat') {
    // The bare chat page was indexed and brings search traffic: it stays indexable (as before the 2029 move).
    // Any query string (thread, reply, member, search, sort...) is a variant of it and stays out of the index.
    robots = requestedParams.toString() ? 'noindex, follow' : 'index, follow';
    title = STATIC['/community/chat'].title;
    desc = STATIC['/community/chat'].desc;
    image = cardUrl(STATIC['/community/chat'].card);
    if (productionReading && ['thread', 'reply', 'path'].some(field => continuityParams.has(field))) {
      const focus = ['thread','reply','path'].some(field => continuityParams.getAll(field).length > 1) ? null : normalizeCommunityThreadFocus({
        threadId: continuityParams.get('thread') || '', replyId: continuityParams.get('reply') || '', path: continuityParams.get('path') || '',
      });
      if (!focus) { documentStatus = 404; title = 'השיחה לא נמצאה · ' + SITE_NAME; }
      else try {
        // This existing stable read-only RPC admits the whole visible ancestor
        // chain. Request identity fields only: no account or message body in OG.
        const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/community_message_context?select=id,parent_id,origin,is_deleted`, {
          method: 'POST', headers: { ...ogHeaders, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_id: focus.replyId || focus.threadId }), signal: AbortSignal.timeout(5000),
        });
        if (!r.ok) throw new Error('community-source-unavailable');
        const rows = await r.json();
        if (!Array.isArray(rows)) throw new Error('community-source-invalid');
        const verified = focus.path.every((id, index) => rows.some(row => row.id === id
          && (index === 0 ? row.parent_id == null : row.parent_id === focus.path[index - 1])
          && ['openweb','community_2029'].includes(row.origin)));
        if (!verified) { documentStatus = 404; title = 'השיחה לא נמצאה · ' + SITE_NAME; }
        else {
          const share = new URLSearchParams({ thread: focus.threadId });
          if (focus.replyId) share.set('reply', focus.replyId);
          if (continuityParams.has('path')) share.set('path', focus.path.join(','));
          canonical = `${SITE}/community/chat?${share}`;
          title = `${focus.replyId ? 'תגובה בשיחה הקהילתית' : 'שיחה בקהילה'} · ${SITE_NAME}`;
        }
      } catch { documentStatus = 503; }
    }
  } else if (key === '/2029/gematria') {
    // 2029 viral Gematria result — projection only. Never recalculate in OG.
    // The live page re-verifies q+m+v through fn_method_profile before presenting it as canonical.
    const rawPath = String((req.query && req.query.path) || '');
    let sharedParams = new URLSearchParams();
    const qi = rawPath.indexOf('?');
    if (qi >= 0) {
      try { sharedParams = new URLSearchParams(rawPath.slice(qi + 1)); } catch { /* keep empty */ }
    }
    const pick = (name) => String((req.query && req.query[name]) || sharedParams.get(name) || '').trim();
    const q = pick('q');
    const m = pick('m');
    const vRaw = pick('v');
    const d = pick('d');
    const s = pick('s');
    const v = vRaw !== '' && Number.isFinite(Number(vRaw)) && Number(vRaw) > 0 ? Number(vRaw) : null;

    robots = 'noindex, nofollow';
    type = 'website';
    if (q && m && v != null) {
      title = `${q} = ${v} · ${m} · ${SITE_NAME}`;
      desc = d
        ? `תוצאת גימטריה משותפת: ${q} = ${v} בשיטת ${m}. קשר מאומת שנבחר: ${d} = ${v}. שוויון מספרי אינו הוכחה למשמעות. מה מסתתר בשם שלך?`
        : `תוצאת גימטריה משותפת: ${q} = ${v} בשיטת ${m}. מה מסתתר בשם שלך? חשבו דרך מנוע ${SITE_NAME}.`;
      image = cardUrl({
        w: q,
        n: v,
        sub: `${m} · תוצאה משותפת`,
        cap: d ? `${d} = ${v} · מה מסתתר בשם שלך?` : 'מה מסתתר בשם שלך?',
        sig: 'gem',
      });
      const canonicalParams = new URLSearchParams({ q, m, v: String(v) });
      if (d) canonicalParams.set('d', d);
      if (s) canonicalParams.set('s', s);
      canonical = `${SITE}/2029/gematria?${canonicalParams.toString()}`;
    } else {
      title = `מה מסתתר בשם שלך? · ${SITE_NAME}`;
      desc = `חשבו שם, מילה או ביטוי דרך מנוע הגימטריה הקנוני של ${SITE_NAME} ופתחו מסע גילוי.`;
      image = cardUrl({ w: 'מה מסתתר בשם שלך?', sub: 'מחשבון גימטריה', cap: 'חשב · גלה · שתף', sig: 'gem' });
      canonical = SITE + '/2029/gematria';
    }
  } else if (key === '/gematria' || key === '/גימטריה') {
    // מחשבון הגימטריה — אם שותפו מילה+ערך (?w=&n=) → תמונת כרטיס ויראלית עם המילה.
    const w = String((req.query && req.query.w) || '').trim();
    const nq = parseInt(String((req.query && req.query.n) || ''), 10);
    // An explicit calculator share (ZURIEL 18.11.2026): the sharer chose to send the expression, the method and the result (q, m, v, with the
    // share id s). The preview shows them — a name or a date included, because the person chose to share them. The value is stated only when
    // this server's own regular gematria agrees with it; for another method the page computes it on opening, and the preview does not repeat
    // a number it has not computed. The address stays noindex (query variant) and its canonical stays the calculator.
    const sq = String((req.query && req.query.q) || '').trim().slice(0, 120);
    const sm = String((req.query && req.query.m) || '').trim().slice(0, 40);
    const sv = Number(String((req.query && req.query.v) || ''));
    const sid = String((req.query && req.query.s) || '').trim();
    const regularMethod = sm.replace(/[\s"'״׳’‘\-_/]/g, '') === 'רגיל';
    if (productionReading && sq && sm && sid) {
      const verified = regularMethod && Number.isSafeInteger(sv) && ragil(sq) === sv;
      const methodLabel = regularMethod ? 'גימטריה רגילה' : `שיטה: ${sm}`;
      title = verified ? `${sq} = ${sv} · ${methodLabel} · ${SITE_NAME}` : `${sq} · ${methodLabel} · ${SITE_NAME}`;
      desc = verified ? `"${sq}" שווה ${sv} ב${methodLabel}. מה מסתתר בשם שלך? פתחו את הממצא במחשבון של סוד 1820.`
        : `"${sq}" ב${methodLabel}. התוצאה מחושבת בעת פתיחת הממצא במחשבון של סוד 1820. מה מסתתר בשם שלך?`;
      image = verified ? cardUrl({ w: sq, n: sv, sub: methodLabel, k: 'calc' }) : cardUrl({ w: sq, sub: methodLabel, k: 'calc' });
      // The match the sharer chose (d): named in the preview only when it is a verified, published phrase of the same regular value, read
      // from the public corpus; a phrase that anyone could put in the address is never repeated on this site's card. Any failure: no match.
      const sd = String((req.query && req.query.d) || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (verified && sd && sd !== sq && ragil(sd) === sv && communityCardSuitable(sd)) {
        try {
          const r = await fetch(`${SUPABASE_URL}/rest/v1/gematria_words?phrase=eq.${encodeURIComponent(sd)}&ragil=eq.${sv}&is_verified=eq.true&is_published=eq.true&select=phrase&limit=1`,
            { headers: ogHeaders, signal: AbortSignal.timeout(2500) });
          const rows = r.ok ? await r.json() : [];
          if (Array.isArray(rows) && rows[0]?.phrase === sd) {
            title = `${sq} = ${sv}, כמו ${sd} · ${methodLabel} · ${SITE_NAME}`;
            desc = `"${sq}" שווה ${sv} ב${methodLabel}, כמו "${sd}". ומה השם שלך שווה? חשבו אותו במחשבון של סוד 1820.`;
            image = cardUrl({ w: sq, n: sv, sub: `כמו ${sd} · ${methodLabel}`, k: 'calc' });
          }
        } catch { /* the preview without the match */ }
      }
      robots = 'noindex, follow';
    } else if (w && Number.isFinite(nq) && !productionReading) {
      title = `${w} = ${nq} · ${SITE_NAME}`;
      desc = `"${w}" שווה ${nq} בגימטריה. מה המספר אומר עליכם? בדקו גם את השם שלכם במחשבון הגימטריה של סוד 1820.`;
      image = `${SITE}/api/card?w=${encodeURIComponent(w)}&n=${nq}`;
    } else {
      // One wording for the server, the page and the first words (src/lib/research/calculatorProSeo2029.js).
      title = CALCULATOR_PRO_SEO.title + " · " + SITE_NAME;
      desc = CALCULATOR_PRO_SEO.description;
      image = `${SITE}/api/card?w=${encodeURIComponent('מחשבון הגימטריה')}&sub=${encodeURIComponent('חשבו כל מילה · שם · ביטוי')}&cap=${encodeURIComponent('בדקו את השם שלכם · מה המספר אומר עליכם?')}&sig=gem`;
    }
  } else if (key === '/research') {
    // 🔑 שיטת המפתח — עדשת פירוק-אותיות. שיתוף מילה (?tool=maftech&w=<מילה>) → כרטיס ממותג.
    const tool = String((req.query && req.query.tool) || '').trim();
    if (tool === 'maftech') {
      const w = String((req.query && req.query.w) || '').trim();
      if (w) {
        title = `«${w}» בשיטת המפתח · ${SITE_NAME}`;
        desc = `פירוק «${w}» בשיטת המפתח — עובדת-מנוע (רגיל · מסתתר · משולש) לצד שכבת-פרשנות. גלו את השכבות בסוד 1820.`;
        image = `${SITE}/api/card?w=${encodeURIComponent(w)}&sub=${encodeURIComponent('שיטת המפתח · פירוק אותיות')}&cap=${encodeURIComponent('כל מילה נפתחת לשכבותיה · סוד 1820')}&sig=gem`;
      } else {
        title = `שיטת המפתח — פירוק אותיות · ${SITE_NAME}`;
        desc = 'עדשת פירוק-אותיות: כל מילה נפתחת לשכבותיה — עובדת-מנוע לצד פרשנות. סוד 1820.';
        image = `${SITE}/api/card?w=${encodeURIComponent('שיטת המפתח')}&sub=${encodeURIComponent('פירוק אותיות · כל מילה נפתחת לשכבותיה')}&cap=${encodeURIComponent('סוד 1820')}&sig=gem`;
      }
    } else {
      title = 'היכל — סביבת המחקר · ' + SITE_NAME;
      desc = 'כל כלי המחקר של סוד 1820 במקום אחד — גימטריה, דילוגי אותיות, דף המספר, פסוקים ועוד.';
      image = `${SITE}/api/card?w=${encodeURIComponent('היכל')}&sub=${encodeURIComponent('סביבת המחקר של סוד 1820')}&sig=gem`;
    }
  } else if (key === '/gematria-3d' || key === '/spatial-gematria' || key === '/גימטריה-מרחבית' || key === '/גימטריה-תלת-ממדית') {
    // 🧊 גימטריה מרחבית — ענף-מחקר: מספר → צורה → משמעות. כרטיס ממותג (מקביל ל-applySeo בעמוד).
    title = "גימטריה מרחבית — הגיאומטריה של העץ · " + SITE_NAME;
    desc = "ענף מחקר: מספר הופך לצורה, וצורה למשמעות — טקסט · גימטריה מאומתת · מבנה · צורה. קוביית טוב (1020) וקוביית אחד (910) מתכנסות ל-1820.";
    image = `${SITE}/api/card?w=${encodeURIComponent('גימטריה מרחבית')}&sub=${encodeURIComponent('הגיאומטריה של העץ')}&cap=${encodeURIComponent('מספר → צורה → משמעות · מתכנס ל-1820')}&sig=gem`;
  } else if (key === '/number') {
    // "הגוגל של המספרים" — דף הנחיתה
    title = "מנוע המספרים — הגוגל של המספרים · " + SITE_NAME;
    desc = "הקלידו מספר, שם או פסוק — וגלו את עץ הקשרים הנסתר שלו. המנוע מזהה לבד.";
    image = `${SITE}/api/card?w=${encodeURIComponent('מנוע המספרים')}&sub=${encodeURIComponent('הגוגל של המספרים')}&cap=${encodeURIComponent('הקלידו מספר או שם — וגלו את עץ הקשרים')}&sig=gem`;
  } else if (key === '/name' || key === '/שם') {
    // השער הויראלי — "מה השם שלך מסתיר?"
    title = "מה השם שלך מסתיר? · " + SITE_NAME;
    desc = "הקלידו את שמכם וגלו את הסוד הגימטרי שמאחוריו — מה השם שלכם אומר עליכם.";
    image = `${SITE}/api/card?w=${encodeURIComponent('מה השם שלך מסתיר?')}&sub=${encodeURIComponent('הקלידו שם · גלו את הסוד')}&cap=${encodeURIComponent('בדקו את השם שלכם · סוד 1820')}&sig=gem`;
  } else if (key === '/name-lab' || key === '/מעבדת-השם') {
    // 🔬 מעבדת-השם — עמוד-התוצאה שאותו משתפים (?w=<שם>). זו הלולאה הוויראלית:
    //    מישהו מחפש את שמו ומשתף → הצופה רואה «<שם> = <ערך>» + «מה מסתתר בשם שלך?» → מחפש את שלו.
    const w = String((req.query && req.query.w) || '').trim();
    if (w && req.publicReadingRelease !== PUBLIC_READING_PROFILE_ID) {
      const val = ragil(w);
      title = `${w} = ${val} · ${SITE_NAME}`;
      desc = `הסוד שמאחורי השם "${w}" — ${w} = ${val} בגימטריה. מה מסתתר בשם שלך? גלו במעבדת-השם של סוד 1820.`;
      image = `${SITE}/api/card?w=${encodeURIComponent(w)}&sub=${encodeURIComponent(w + ' = ' + val)}&sig=gem`;
    } else {
      title = "מעבדת השם — גלו את הסוד שבשם שלכם · " + SITE_NAME;
      desc = "הקלידו את שמכם וגלו את הסוד הגימטרי שמאחוריו — גשרים, השוואות והקשרים נסתרים.";
      image = `${SITE}/api/card?w=${encodeURIComponent('מעבדת השם')}&sub=${encodeURIComponent('גלו את הסוד שבשם שלכם')}&sig=gem`;
    }
  } else if (key === '/or-geula' && vParam) {
    // 🎬 סרטון ספציפי מאור-הגאולה (deep-link ?v=) — תמונת-התצוגה שלו כ-OG.
    // כך קישור-משותף מציג את פריים-הסרטון → מושך לחיצה חזרה *אל האתר* (לא מפיץ את הקובץ).
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/channel_updates?id=eq.${encodeURIComponent(vParam)}&select=text,image_url,thumb_url,created_at&limit=1`, { headers: ogHeaders });
      const rows = await r.json();
      const c = Array.isArray(rows) && rows[0];
      if (c) {
        const isVid = /\.(mp4|mov|webm|m4v|avi|mkv)($|\?|#)/i.test(c.image_url || '');
        const img = safeVideoThumb(c.thumb_url, !isVid ? c.image_url : null);
        if (img) image = waSafeImage(img);
        else if (STATIC['/or-geula'].card) image = cardUrl(STATIC['/or-geula'].card);   // אין thumb → כרטיס אור-הגאולה הממותג (לא כרטיס-הבית)
        let t = stripHtml(c.text || '').trim();
        if (t === '🎬 עדכון וידאו' || t === '📷 עדכון') t = '';   // כיתובי-ברירת-מחדל → לא ככותרת
        title = composeSeoTitle(t ? t.slice(0, 70) : 'אור הגאולה — סרטון');
        desc = cleanDesc(t || STATIC['/or-geula'].desc, 180) || DEFAULT_DESC;
        type = 'video.other';
        if (isVid) {
          orgeulaVid = { contentUrl: c.image_url, thumb: safeVideoThumb(c.thumb_url, waSafeImage(image)), name: (t ? t.slice(0, 110) : 'אור הגאולה — סרטון'), desc, uploadDate: c.created_at };
          videoCanonical = `${SITE}/or-geula?v=${encodeURIComponent(vParam)}`;
        }
      } else {
        title = STATIC['/or-geula'].title; desc = STATIC['/or-geula'].desc;
        if (STATIC['/or-geula'].card) image = cardUrl(STATIC['/or-geula'].card);
      }
    } catch { title = STATIC['/or-geula'].title; desc = STATIC['/or-geula'].desc; }
  } else if (key.startsWith('/video/')) {
    // 🎬 2029 unified video landing — server metadata from the same asset projection as /video/:assetId.
    const assetId = key.slice('/video/'.length).trim();
    if (/^[0-9a-f]{32}$/i.test(assetId)) {
      try {
        let v;
        if (req.publicReadingRelease === PUBLIC_READING_PROFILE_ID) {
          v = await fetchPublicVideo2029(assetId, { readRows: publicVideoRows(ogHeaders) });
        } else {
          // Legacy metadata retains its existing reader and behavior.
          const r = await fetch(`${SUPABASE_URL}/rest/v1/video_media_assets_v1?public_id=eq.${encodeURIComponent(assetId)}&select=public_id,title,video_kind,media_url,youtube_id,poster_url,thumb_url,topics,google_indexable,first_seen_at,last_seen_at&limit=1`, { headers: ogHeaders });
          const rows = await r.json();
          v = Array.isArray(rows) && rows[0];
        }
        if (v) {
          const nm = stripHtml(v.title || 'וידאו').trim();
          title = composeSeoTitle(nm || 'וידאו');
          const topics = Array.isArray(v.topics) ? v.topics.filter(Boolean).slice(0, 5) : [];
          desc = cleanDesc(topics.length ? `${nm} — ${topics.join(' · ')}` : `${nm} — וידאו באתר ${SITE_NAME}`, 180) || DEFAULT_DESC;
          image = waSafeImage(safeVideoThumb(v.thumb_url, safeVideoThumb(v.poster_url, DEFAULT_IMAGE)));
          type = 'video.other';
          robots = v.google_indexable === true ? 'index, follow' : 'noindex, follow';
          canonical = v.redirectHref ? `${SITE}${v.redirectHref}` : `${SITE}/video/${assetId}`;
          videoCanonical = canonical;
          orgeulaVid = v.media_url ? {
            contentUrl: v.media_url,
            thumb: image,
            name: nm || 'וידאו',
            desc,
            uploadDate: v.first_seen_at || v.last_seen_at,
          } : null;
        } else {
          if (productionReading) documentStatus = 404;
          robots = 'noindex, follow';
        }
      } catch {
        if (productionReading) documentStatus = 503;
        robots = 'noindex, follow';
      }
    } else {
      if (productionReading) documentStatus = 404;
      robots = 'noindex, follow';
    }
  } else if (exactWorldFindingRequest) {
    // Exact public World reader boundary: never use an admin id or look up a
    // private/unpublished finding. Invalid, missing, excluded and failed reads
    // produce the SAME neutral noindex card, without reflecting an identifier.
    robots = 'noindex, nofollow';
    title = 'הממצא המבוקש אינו זמין לציבור · ' + SITE_NAME;
    desc = 'הממצא אינו קיים, אינו פומבי או אינו זמין כרגע. לא יוצג ממצא חלופי.';
    image = cardUrl({ w: 'הממצא אינו זמין', sub: 'העולם · סוד 1820', cap: 'אפשר לחזור לעולם ולגלות תוכן ציבורי' });
    canonical = SITE + '/world';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedFindingId)) {
      try {
        // ZURIEL 12.11.2026: a public candidate is viewable and shareable with its "טרם אומת" label;
        // only approved/canonical findings are indexable (the SEO decision is unchanged).
        const apiUrl = `${SUPABASE_URL}/rest/v1/research_objects?id=eq.${encodeURIComponent(requestedFindingId)}&privacy_scope=eq.public&status=in.(approved,canonical,candidate)&select=id,created_at,statement,kind,source,source_ref,contributor,meta,status,privacy_scope&limit=1`;
        const response = await fetch(apiUrl, { headers: ogHeaders, signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error('public_finding_lookup_failed');
        const rows = await response.json();
        const row = Array.isArray(rows) ? rows[0] : null;
        // CR-X2 (13.11.2026): the card follows the same display policy as the exact finding and the list - over the fields it shows
        // (statement, contributor, the stored Hebrew presentation) - for every status, and a candidate also needs the admission of the
        // finding pages (research role). The card can therefore not show a contact detail the page refuses.
        const excluded = row && (worldPreviewMaterialExclusion(row, 'research_object')
          || row.meta?.ext?.personal_scope?.scope === 'person_only'
          || !researchRowDisplayPolicyOk(row)
          || (row.status === 'candidate' && !await publicResearchPresentationEligible(row)));
        let exactSourceAllowed = true;
        const channelRef = /^channel_updates:([^#]+)(?:#.*)?$/i.exec(String(row?.source_ref || ''));
        if (row && !excluded && channelRef) {
          const sourceUrl = `${SUPABASE_URL}/rest/v1/channel_updates?id=eq.${encodeURIComponent(channelRef[1])}&status=eq.live&select=id,channel,status&limit=1`;
          const sourceResponse = await fetch(sourceUrl, { headers: ogHeaders, signal: AbortSignal.timeout(5000) });
          if (!sourceResponse.ok) throw new Error('public_finding_source_lookup_failed');
          const sourceRows = await sourceResponse.json();
          exactSourceAllowed = Array.isArray(sourceRows) && sourceRows[0]?.id === channelRef[1]
            && String(sourceRows[0]?.channel || '').toLowerCase() !== 'or-geula';
        }
        if (row?.id === requestedFindingId && row.privacy_scope === 'public'
            && ['approved', 'canonical', 'candidate'].includes(row.status) && !excluded && exactSourceAllowed) {
          const unverified = row.status === 'candidate';
          const presented = resolveResearchObjectPresentation(row, { locale: 'he' });
          const preview = worldFindingShareCard({ title: presented.title,
            typeLabel: presented.typeLabel, sourceLabel: presented.sourceLabel,
            attributionLabel: presented.attributionLabel, summary: presented.summary,
            statusLabel: unverified ? 'טרם אומת' : null });
          if (preview) {
            title = composeSeoTitle(preview.title + (unverified ? ' · טרם אומת' : ''));
            desc = preview.description;
            image = preview.image; // existing 1200x630 branded /api/card; no unreviewed source image
            canonical = `${SITE}/world?finding=${encodeURIComponent(row.id)}#finding-${encodeURIComponent(row.id)}`;
            // Not-yet-verified findings stay out of the index, exactly as before.
            robots = unverified ? 'noindex, nofollow' : 'index, follow';
          }
        }
      } catch { /* Fail closed; never substitute admin data or expose the requested id. */ }
    }
  } else if (STATIC[staticKey] && !wpId) {
    if (["/unsubscribe", "/updates", "/login", "/auth/callback"].includes(key)) robots = "noindex, nofollow";
    if (key === "/posts") canonical = SITE + "/post";
    // The Hall's rooms and saved research are query variants of one page: only the bare address is indexed.
    if (productionReading && launchGate?.key === 'lock_heichal' && requestedParams.size) robots = 'noindex, follow';
    if (productionReading && key === '/post') {
      const page = Number(continuityParams.get('page') || 1);
      if (continuityParams.get('q') || continuityParams.get('series')
        || Number.isSafeInteger(page) && page > 1 && page <= 10000) robots = 'noindex, follow';
    }
    title = STATIC[staticKey].title;
    desc = STATIC[staticKey].desc;
    if (STATIC[staticKey].card) image = cardUrl(STATIC[staticKey].card);

    // Public metadata follows the same availability state as native routes.
    if (key === '/code' || key === '/els') {
      if (!routeFlag?.found || routeFlag.enabled) {
        desc = cleanDesc(routeFlag?.message || 'ELS סגור זמנית לציבור לצורך בנייה מחדש.', 180);
      }
    }
  } else if (key.startsWith('/topic/')) {
    // ציר התכנסות — כותרת/תת + תמונה ראשונה מהגלריה
    let slug = key.slice('/topic/'.length);
    try { slug = decodeURIComponent(slug); } catch { /* keep */ }
    try {
      // מודל-הקריאה הציבורי (approved בלבד, בלי מפתחות-פנימיים) — work_log bf236317
      const r = await fetch(`${SUPABASE_URL}/rest/v1/topic_cards_public?slug=eq.${encodeURIComponent(slug)}&select=title,subtitle,image_ids,highlight_numbers&limit=1`, { headers: ogHeaders });
      if (productionReading && !r.ok) throw new Error('topic-source-unavailable');
      const rows = await r.json();
      if (productionReading && !Array.isArray(rows)) throw new Error('topic-source-invalid');
      const c = Array.isArray(rows) && rows[0];
      if (productionReading && !c) { documentStatus = 404; robots = 'noindex, follow'; }
      if (c) {
        title = composeSeoTitle(stripHtml(c.title));
        desc = cleanDesc(c.subtitle || `מרכז ההתכנסות של ${stripHtml(c.title)}${(c.highlight_numbers || []).length ? ' — ' + c.highlight_numbers.join(' · ') : ''}`) || DEFAULT_DESC;
        type = 'website';
        // תמונת שיתוף דינמית: כותרת ההתכנסות גדולה + המספרים.
        const nums = Array.isArray(c.highlight_numbers) ? c.highlight_numbers.filter(x => x != null) : [];
        const ct = stripHtml(c.title);
        image = `${SITE}/api/card?w=${encodeURIComponent(ct)}&sub=${encodeURIComponent(nums.length ? nums.join('  ·  ') : 'מרכז ההתכנסות')}`;
        convergenceLd = { name: ct, description: desc, numbers: nums };
      }
    } catch { if (productionReading) { documentStatus = 503; robots = 'noindex, follow'; } }
  } else if (key.startsWith('/2029/number/')) {
    // Native Number 2029 is still a Golden preview and is intentionally noindex.
    // Match the client applySeo contract; do not project legacy Number semantics here.
    let raw = key.slice('/2029/number/'.length);
    try { raw = decodeURIComponent(raw); } catch { /* keep */ }
    const n = productionReading ? (/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : NaN) : parseInt(raw, 10);
    if (Number.isFinite(n)) {
      title = `${n} · דף המספר · ${SITE_NAME}`;
      desc = 'דף המספר — עולמות, קשרים, מתמטיקה, מקורות ומסע סביב המספר.';
      type = 'website';
      robots = 'noindex, nofollow';
      image = `${SITE}/api/card?n=${n}`;
    } else {
      robots = 'noindex, nofollow';
      title = `דף המספר · ${SITE_NAME}`;
      desc = 'דף המספר אינו זמין לערך הזה.';
    }
  } else if (key.startsWith('/number/')) {
    // עמוד מספר — תמונה מייצגת (primary_value)
    let raw = key.slice('/number/'.length);
    try { raw = decodeURIComponent(raw); } catch { /* keep */ }
    const n = productionReading ? (/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : NaN) : parseInt(raw, 10);
    if (Number.isFinite(n)) {
      title = `${n} — מרכז ההתכנסות · ${SITE_NAME}`;
      desc = `כל מה שמתכנס למספר ${n} בסוד 1820 — גימטריה, גלריות, פוסטים וצירי התכנסות במקום אחד.`;
      type = 'article';
      // ✦ עוגן-המהות (number_anchors) — אם למספר יש מהות מאומתת, מציגים אותה בתצוגת-השיתוף.
      try {
        // The document handler shares its one read of this row with the first words (public-reading-deploy/first-words.js), so a number
        // document reads number_anchors once. Without that hook (every other caller) the read is exactly as before.
        let arows = typeof req.publicReadingNumberAnchor === 'function' ? await req.publicReadingNumberAnchor(n).catch(() => null) : null;
        if (!Array.isArray(arows)) {
          const ar = await fetch(`${SUPABASE_URL}/rest/v1/number_anchors?value=eq.${n}&select=fact,hint&limit=1`, { headers: ogHeaders });
          arows = await ar.json();
        }
        const anc = Array.isArray(arows) && arows[0];
        if (anc && anc.fact) {
          title = `✦ ${stripHtml(anc.fact)} · ${SITE_NAME}`;
          desc = cleanDesc(`${stripHtml(anc.fact)}${anc.hint ? ' — ' + stripHtml(anc.hint) : ''} · פלא מאומת במנוע · סוד 1820`, 180);
        }
      } catch { /* fallback to generic */ }
      // תמונת שיתוף דינמית: המספר ענק + הביטויים השווים לו + כיתוב ויראלי.
      image = `${SITE}/api/card?n=${n}`;
      // A shared finding inside the page (ZURIEL 18.11.2026): /number/N?focus=<expression>&method=<method>. The preview names that finding;
      // "= N" is stated only when this server's regular gematria agrees (regular method or none given). The canonical stays /number/N.
      const fx = String((req.query && req.query.focus) || '').trim().slice(0, 120);
      const fm = String((req.query && req.query.method) || '').trim().slice(0, 40);
      if (fx && fx.toLowerCase() !== 'dna') {
        const fRegular = !fm || fm.replace(/[\s"'״׳’‘\-_/]/g, '') === 'רגיל';
        const fVerified = fRegular && ragil(fx) === n;
        const fMethod = fRegular ? 'גימטריה רגילה' : `שיטה: ${fm}`;
        title = fVerified ? `${fx} = ${n} · דף המספר · ${SITE_NAME}` : `${fx} · דף המספר ${n} · ${SITE_NAME}`;
        desc = cleanDesc(`${fVerified ? `"${fx}" שווה ${n} ב${fMethod}` : `"${fx}" במיקוד בדף המספר ${n} (${fMethod})`}. איזה פסוק שווה למספר שלך? פתחו את הממצא בסוד 1820.`, 180);
        image = fVerified ? cardUrl({ w: fx, n, sub: `${fMethod} · בדף המספר ${n}`, k: 'number' }) : cardUrl({ w: fx, sub: `${fMethod} · בדף המספר ${n}`, k: 'number' });
      }
    } else if (productionReading) {
      title = `${stripHtml(raw).slice(0, 120)} — דף הביטוי · ${SITE_NAME}`;
      desc = 'הביטוי ושיטת החישוב נשמרים בכתובת. החישוב מאומת במנוע הקיים בעת פתיחת הדף.';
      type = 'website'; robots = 'noindex, follow';
      image = cardUrl({ w: stripHtml(raw).slice(0, 120), sub: 'ביטוי · גימטריה' });
    }
  } else if (key.startsWith('/codes/')) {
    // 🔠 עמוד-צופן קנוני (els_records) — כרטיס-שיתוף ממותג עם המונח והדילוג.
    // מקור-התמונה: image_url של הצופן (מנוע-הכרטיס) אם קיים, אחרת כרטיס /api/card ממותג.
    let slug = key.slice('/codes/'.length);
    try { slug = decodeURIComponent(slug); } catch { /* keep */ }
    // Match the browser page and sitemap even when Vercel passes a decoded path.
    canonical = SITE + '/codes/' + encodeURIComponent(slug);
    let publishedCipherFound = false;
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/els_records?slug=eq.${encodeURIComponent(slug)}&or=(status.eq.published,self_published.eq.true)&visibility=eq.public&select=title,search_term,skip_distance,scope,image_url,positions&limit=1`, { headers: ogHeaders });
      if (productionReading && !r.ok) throw new Error('cipher-source-unavailable');
      const rows = await r.json();
      if (productionReading && !Array.isArray(rows)) throw new Error('cipher-source-invalid');
      const c = Array.isArray(rows) && rows[0];
      if (c) {
        publishedCipherFound = true;
        const scopeTxt = c.scope === 'tanakh' ? 'כל התנ״ך' : 'התורה';
        const findings = (c.positions && Array.isArray(c.positions.findings)) ? c.positions.findings.map(f => f && f.t).filter(Boolean) : [];
        title = `הצופן «${stripHtml(c.title || c.search_term)}» — דילוג ${c.skip_distance} · ${SITE_NAME}`;
        desc = cleanDesc(`דילוג-האותיות (ELS) של «${c.search_term}» ב${scopeTxt}, בדילוג ${c.skip_distance}${findings.length ? ' · ' + findings.slice(0, 6).join(' · ') : ''}. עדות — לא ניבוי · סוד 1820.`, 180) || DEFAULT_DESC;
        type = 'article';
        // 🎴 שרשרת-תמונה אוטומטית לכל צופן (חדש/ישן, בלי צעד ידני): כרטיס-מרונדר → צורת-המטריצה
        //    הגולמית (positions.shapeUrl) → כרטיס ממותג /api/card. כך גם צופן ללא image_url מקבל
        //    תצוגת-שיתוף — ועם המטריצה האמיתית אם היא קיימת, בלי תלות ב-/api/card הדינמי (שנוטה
        //    להיכשל בתצוגה-מקדימה של וואטסאפ). sig=els → חתימת «חפש את שמך בתורה» בכרטיס-הגיבוי.
        const shapeUrl = (c.positions && typeof c.positions.shapeUrl === 'string' && c.positions.shapeUrl) ? c.positions.shapeUrl : null;
        image = c.image_url ? waSafeImage(c.image_url)
          : shapeUrl ? waSafeImage(shapeUrl)
          : `${SITE}/api/card?w=${encodeURIComponent(c.search_term)}&sub=${encodeURIComponent('צופן דילוג · דילוג ' + c.skip_distance)}&cap=${encodeURIComponent(findings.length ? findings.slice(0, 3).join(' · ') : 'דילוגי אותיות · סוד 1820')}&sig=els`;
      }
    } catch { if (productionReading) documentStatus = 503; }
    if (!publishedCipherFound) {
      if (productionReading && documentStatus !== 503) documentStatus = 404;
      robots = 'noindex, follow';
      title = 'הצופן לא נמצא · ' + SITE_NAME;
      desc = 'הצופן המבוקש אינו זמין לציבור.';
    }
  } else if (key.startsWith('/book/') || key.startsWith('/books/')) {
    // 📖 Book Hub / 2029 Books — ספר בודד (nodes.type='book'). שדות ציבוריים-בלבד: label/description/metadata
    // (זהות-ספר, לא research_objects) — תואם ל-BOOK PROJECTION EXPERIENCE CONTRACT §11/§16:
    // כותרת/תיאור מגיעים מפרויקציה-ציבורית-מאושרת בלבד, לעולם לא מ-payload מחקר-פרטי.
    const bookPrefix = key.startsWith('/books/') ? '/books/' : '/book/';
    let slug = key.slice(bookPrefix.length);
    try { slug = decodeURIComponent(slug); } catch { /* keep */ }
    if (slug) {
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/nodes?type=eq.book&is_active=eq.true&metadata-%3E%3Eslug=eq.${encodeURIComponent(slug)}&select=label,description,metadata&limit=1`, { headers: ogHeaders });
        if (productionReading && !r.ok) throw new Error('book-source-unavailable');
        const rows = await r.json();
        if (productionReading && !Array.isArray(rows)) throw new Error('book-source-invalid');
        const c = Array.isArray(rows) && rows[0];
        if (productionReading && !c?.label) { documentStatus = 404; robots = 'noindex, follow'; title = 'הספר לא נמצא · ' + SITE_NAME; desc = 'הספר אינו זמין לציבור.'; }
        if (c && c.label) {
          const nm = stripHtml(c.label);
          title = `${nm} — ספר ומקור · ${SITE_NAME}`;
          desc = cleanDesc(c.description || `קריאת ${nm} במקורות הציבוריים של סוד 1820.`, 180) || DEFAULT_DESC;
          type = 'website';
          image = cardUrl({ w: nm, sub: 'ספר ומקור · סוד 1820', cap: 'להיכנס לתוך הספר' });
        }
      } catch { if (productionReading) { documentStatus = 503; robots = 'noindex, follow'; } }
    }
  } else if (key.startsWith('/researcher/')) {
    // Native /researcher/:slug is an admin corpus projection. Never query or
    // expose its corpus server-side to crawlers. Match client noindex semantics.
    robots = 'noindex, nofollow';
    type = 'website';
    title = `קורפוס חוקר · ${SITE_NAME}`;
    desc = `מקורות וממצאים מתוך קורפוס המחקר באתר ${SITE_NAME}`;
    image = cardUrl({ w: 'קורפוס חוקר', sub: SITE_NAME, cap: 'ממשק מחקר פנימי' });
  } else if (key.startsWith('/community/researcher/')) {
    // 👤 דף חוקר קנוני (contributors) — כרטיס-שיתוף ממותג עם שם החוקר ותפקידו.
    // המשטח הציבורי/SEO של האדם (canonical_ui_components_law — כל URL קנוני = ענף OG).
    let slug = key.slice('/community/researcher/'.length);
    try { slug = decodeURIComponent(slug); } catch { /* keep */ }
    if (slug && slug !== 'me') {
      try {
        const publicIdentity = productionReading ? '&active=eq.true&locked=not.is.true&building=not.is.true&or=(dossier_settings->>visibility.is.null,dossier_settings->>visibility.eq.public)' : '';
        const identityFilter = productionReading ? `${/^\d+$/.test(slug) ? 'code' : 'slug'}=eq.${encodeURIComponent(slug)}` : `or=(code.eq.${encodeURIComponent(slug)},slug.eq.${encodeURIComponent(slug)})`;
        const r = await fetch(`${SUPABASE_URL}/rest/v1/contributors?${identityFilter}${publicIdentity}&select=id,display_name,bio,role,avatar_url,media,code,slug,public_avatar:dossier_settings->public_avatar&limit=1`, { headers: ogHeaders });
        if (productionReading && !r.ok) throw new Error('writer-source-unavailable');
        const rows = await r.json();
        if (productionReading && !Array.isArray(rows)) throw new Error('writer-source-invalid');
        const c = Array.isArray(rows) && rows[0];
        if (productionReading && !c?.display_name) { documentStatus = 404; robots = 'noindex, follow'; }
        if (c && c.display_name) {
          const nm = publicSpeakerName(stripHtml(c.display_name));
          const roleTxt = stripHtml(c.role || 'חוקר');
          title = `${nm} — דף חוקר · ${SITE_NAME}`;
          desc = cleanDesc(`הגילויים, האוצרות והרמזים של ${nm} · ${roleTxt} · סוד 1820`, 180) || DEFAULT_DESC;
          type = 'profile';
          if (productionReading) {
            const { contributorHref } = await import("../src/lib/supabase.js");
            canonical = SITE + encodeURI(contributorHref(c));
            title = `${nm} — דף כותב · ${SITE_NAME}`;
            const bio = stripHtml(c.bio || '');
            desc = cleanDesc(bio || `הכתבים, המקורות והממצאים הציבוריים של ${nm}.`, 180);
            if (automaticContributorSlug2029(c.slug)) robots = 'noindex, nofollow';
            if (documentStatus === 200 && typeof req.publicReadingFirstWords === 'function') {
              const { writerFirstWorks2029 } = await import('../src/lib/research/writerFirstWorks2029.js');
              const { FIRST_WORDS_DATA_PAGE_GRACE_MS } = await import('../public-reading-deploy/first-words.js');
              const works = await writerFirstWorks2029(c, { signal: AbortSignal.timeout(FIRST_WORDS_DATA_PAGE_GRACE_MS) });
              req.publicReadingFirstWords({ kind: 'writer', name: nm, bio: bio.slice(0, 720), works });
            }
            if (!automaticContributorSlug2029(c.slug)) writerProfile = writerProfileSchema2029(nm, canonical);
          }
          const firstImg = productionReading && c.public_avatar?.enabled === false ? null
            : productionReading && c.public_avatar?.enabled === true ? c.public_avatar.url : c.avatar_url || (Array.isArray(c.media) ? (c.media.find(e => e && e.url) || {}).url : null);
          image = firstImg ? waSafeImage(firstImg)
            : `${SITE}/api/card?w=${encodeURIComponent(nm)}&sub=${encodeURIComponent('דף חוקר · סוד 1820')}`;
        }
      } catch { if (productionReading) { documentStatus = 503; robots = 'noindex, follow'; } }
    }
  } else { await resolvePostMetadata(); }

  // Reuse the exact indexability readers used by Number2029 and the XML owner.
  // No arithmetic or publication decision is recreated by this adapter.
  if (productionReading && /^\/number\/[^/]+$/.test(key)) {
    const address = decodeURIComponent(key.slice('/number/'.length));
    const numeric = /^\d+$/.test(address);
    // is_number_indexable takes a 32-bit integer and the admitted numbers (sitemap_numbers) are integers, so a larger number can
    // never be admitted. It stays addressable and noindex; asking the RPC made the page answer 503 (e.g. /number/196500000000).
    const beyondAdmittedRange = numeric && Number(address) > 2147483647;
    try {
      if (beyondAdmittedRange) { robots = 'noindex, follow'; throw Object.assign(new Error('number-out-of-admitted-range'), { admittedRangeOnly: true }); }
      // The one decision read, unchanged. For a number it is asked once per call; a crawl (several lookups on one instance within minutes) is answered
      // from the admitted set read from the same owner (sitemap_numbers) in complete pages, never a partial set (src/lib/admittedNumbers2029.js).
      const perKey = async () => {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${numeric ? 'is_number_indexable' : 'is_phrase_indexable'}`, {
          method: 'POST', headers: { ...ogHeaders, 'Content-Type': 'application/json' },
          body: JSON.stringify(numeric ? { p_value: Number(address) } : { p_phrase: address }),
          signal: AbortSignal.timeout(5000),
        });
        if (!r.ok) throw new Error('indexability-source-unavailable');
        const decided = await r.json();
        if (typeof decided !== 'boolean') throw new Error('indexability-source-invalid');
        return decided;
      };
      const indexable = numeric ? await numberIndexable2029(Number(address), { perKey, supabaseUrl: SUPABASE_URL, headers: ogHeaders }) : await perKey();
      robots = indexable ? 'index, follow' : 'noindex, follow';
      if (!numeric) { title = `${address} · ${SITE_NAME}`; desc = `הביטוי ${address} במקורות הציבוריים של סוד 1820.`; }
    } catch (error) { if (!error?.admittedRangeOnly) documentStatus = 503; robots = 'noindex, follow'; }
  }

  // וידוא תמונת שיתוף ידידותית לוואטסאפ (WebP → JPEG דרך render) — לפני בניית המטא וה-JSON-LD.
  image = waSafeImage(image);
  const imgType = ogImageType(image);
  const imgDims = ogImageDims(image);

  // Home identity (verification metas + WebSite/Organization JSON-LD): only the real home document. The production document
  // handler also serves /2029 with this route's metadata; it reports the address that was actually requested so that the alias
  // does not carry the home-only proofs. Post short links (/?p=), non-200 states and every other route are excluded.
  const requestedPath = typeof req.publicRequestedPath === 'string' ? req.publicRequestedPath : path;
  const homeIdentity = key === '/' && (requestedPath.replace(/\/+$/, '') || '/') === '/'
    && !wpId && !post && canonical === SITE && type === 'website' && documentStatus === 200;

  // ── מטא ייעודי למאמרים + JSON-LD ──
  let articleMeta = '';
  let jsonLd = '';
  if (type === 'article' && post) {
    const author = publicCreditName(stripHtml(post.author || '')) || SITE_NAME;
    const section = Array.isArray(post.categories) && post.categories[0] ? esc(post.categories[0]) : '';
    const tagMeta = (Array.isArray(post.tags) ? post.tags : []).slice(0, 8)
      .map(t => `<meta property="article:tag" content="${esc(t)}"/>`).join('');
    articleMeta =
      (post.date ? `<meta property="article:published_time" content="${esc(post.date)}"/>` : '') +
      (post.modified || post.date ? `<meta property="article:modified_time" content="${esc(post.modified || post.date)}"/>` : '') +
      `<meta property="article:author" content="${esc(author)}"/>` +
      (section ? `<meta property="article:section" content="${section}"/>` : '') +
      tagMeta +
      `<meta property="og:image:alt" content="${esc(stripHtml(post.title))}"/>`;
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: stripHtml(post.title).slice(0, 110),
      description: desc,
      image: [image],
      author: { '@type': author === SITE_NAME ? 'Organization' : 'Person', name: author },
      publisher: { '@type': 'Organization', name: SITE_BRAND, logo: { '@type': 'ImageObject', url: SITE + '/logo.png' } },
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      inLanguage: 'he-IL',
    };
    if (post.date) ld.datePublished = post.date;
    ld.dateModified = post.modified || post.date || undefined;
    jsonLd = `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
    // A verified video Post (postVideoObject2029.js): its VideoObject in the first HTML, beside the Article. Every other Post: nothing added.
    const videoLd = documentStatus === 200 ? postVideoObject2029(post, { canonical }) : null;
    if (videoLd) jsonLd += `<script type="application/ld+json" id="sod-post-video-ld">${JSON.stringify(videoLd).replace(/</g, '\\u003c')}</script>`;
  } else if (writerProfile && documentStatus === 200) {
    jsonLd = `<script type="application/ld+json" id="sod-writer-profile-ld">${JSON.stringify(writerProfile).replace(/</g, '\\u003c')}</script>`;
  } else if (convergenceLd) {
    const about = [...new Set((convergenceLd.numbers || []).map(Number).filter(Number.isFinite))]
      .slice(0, 20)
      .map(value => ({ '@type': 'Thing', name: String(value), url: `${SITE}/number/${encodeURIComponent(value)}` }));
    const page = {
      '@type': 'WebPage',
      '@id': canonical,
      url: canonical,
      name: convergenceLd.name,
      description: convergenceLd.description,
      inLanguage: 'he',
      isPartOf: { '@type': 'WebSite', name: SITE_BRAND, alternateName: [SITE_NAME, 'SOD1820'], url: SITE },
      publisher: { '@type': 'Organization', name: SITE_BRAND, logo: { '@type': 'ImageObject', url: SITE + '/logo.png' } },
      breadcrumb: { '@id': canonical + '#breadcrumb' },
      ...(about.length ? { about } : {}),
      ...(image ? { primaryImageOfPage: { '@type': 'ImageObject', url: image } } : {}),
    };
    const breadcrumb = {
      '@type': 'BreadcrumbList',
      '@id': canonical + '#breadcrumb',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE },
        { '@type': 'ListItem', position: 2, name: 'העולם', item: SITE + '/world' },
        { '@type': 'ListItem', position: 3, name: convergenceLd.name, item: canonical },
      ],
    };
    jsonLd = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [page, breadcrumb] }).replace(/</g, '\\u003c')}</script>`;
  } else if (orGeulaLd && documentStatus === 200) {
    jsonLd = `<script type="application/ld+json">${JSON.stringify(orGeulaLd).replace(/</g, '\\u003c')}</script>`;
  } else if (orgeulaVid) {
    // 🎬 VideoObject — סרטון אור-הגאולה ספציפי (?v=) → תוצאת-וידאו בגוגל גם ל-crawler שלא מריץ JS.
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: orgeulaVid.name,
      description: orgeulaVid.desc,
      thumbnailUrl: orgeulaVid.thumb ? [orgeulaVid.thumb] : undefined,
      uploadDate: vidUploadIso(orgeulaVid.uploadDate),
      ...(directVideoMetadataAllowed ? { contentUrl: orgeulaVid.contentUrl } : {}),
      url: videoCanonical || canonical,
      inLanguage: 'he-IL',
      publisher: { '@type': 'Organization', name: SITE_BRAND, logo: { '@type': 'ImageObject', url: SITE + '/logo.png' } },
    };
    jsonLd = `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  } else if (royalBook?.ld && documentStatus === 200) {
    jsonLd = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': royalBook.ld }).replace(/</g, '\\u003c')}</script>`;
  } else if (cipherLd && documentStatus === 200) {
    jsonLd = `<script type="application/ld+json">${JSON.stringify(cipherLd).replace(/</g, '\\u003c')}</script>`;
  } else if (homeIdentity) {
    jsonLd = homeIdentityLd().map(ld => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`).join('');
  }

  const html = `<!doctype html>
<html lang="he" dir="rtl"><head>
<meta charset="utf-8"/>${homeIdentity ? HOME_SITE_VERIFICATION.map(([name, content]) => `<meta name="${name}" content="${esc(content)}"/>`).join('') : ''}
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"/>
<meta name="robots" content="${esc(robotsWithImagePreview(robots))}"/>
<link rel="canonical" href="${esc(canonical)}"/>
<meta property="og:site_name" content="${SITE_BRAND}"/>
<meta property="og:locale" content="he_IL"/>
<meta property="og:type" content="${type}"/>
<meta property="og:title" content="${esc(title)}"/>
<meta property="og:description" content="${esc(desc)}"/>
<meta property="og:url" content="${esc(canonical)}"/>
<meta property="og:image" content="${esc(image)}"/>
<meta property="og:image:secure_url" content="${esc(image)}"/>
<meta property="og:image:type" content="${imgType}"/>
${imgDims ? `<meta property="og:image:width" content="${imgDims.w}"/><meta property="og:image:height" content="${imgDims.h}"/>` : ''}
${orgeulaVid && directVideoMetadataAllowed ? `<meta property="og:video" content="${esc(orgeulaVid.contentUrl)}"/><meta property="og:video:secure_url" content="${esc(orgeulaVid.contentUrl)}"/><meta property="og:video:type" content="${ogVideoType(orgeulaVid.contentUrl)}"/>` : ''}
${articleMeta}
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${esc(title)}"/>
<meta name="twitter:description" content="${esc(desc)}"/>
<meta name="twitter:image" content="${esc(image)}"/>
${jsonLd}
${searchCrawlerDocument ? '' : `<meta http-equiv="refresh" content="0; url=${esc(canonical)}"/>`}
</head><body>
<h1>${esc(title)}</h1>
<p>${esc(desc)}</p>
<p><a href="${esc(canonical)}">המשך לעמוד ←</a></p>
</body></html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', exactWorldFindingRequest || flagState?.failed ? 'no-store' : launchGate ? 'public, max-age=300, s-maxage=300' : 'public, max-age=300, s-maxage=600');
  if (searchCrawlerDocument) {
    res.setHeader('X-Robots-Tag', robotsWithImagePreview(robots));
    res.setHeader('Vary', 'User-Agent');
  }
  res.status(req.publicFoundationPreview === true ? documentStatus : 200).send(html);
}
