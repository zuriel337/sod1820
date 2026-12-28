// Fixed identity for the actions of the pages and windows outside the frame (package 15, second scope).
// Same record as the frame's actions (frameActions2029.mjs): id, shown name, accessible name, translation key and owner are five separate
// fields, and scripts/map-site-actions-2029.mjs writes the list into the one action map, docs/site-action-map-2029.json.
//
// These components load with their own page, so each control carries its identity itself: data-action-id="<id>". `hook` is always that mark.
// A check asks for the id: siteAction(page, 'library.search'). A new word, icon, colour or position does not touch it.
//
// `many: true`  - a list draws this action once per item; the item itself is told apart by its address or by the mark it already has.
// `{...}`       - in shown/name, the part that comes from the data (a title, a number).
// `page`        - an address where the action is. `inside` - the action that opens the window it is in.
// `closed: true` - the public build shows it closed, or does not show it to a guest.
//
// shown/name record today's wording for whoever translates or rewrites it. No check fails when they fall behind the page.
import { action, FRAME_ACTIONS } from './frameActions2029.mjs';

const EXPERIENCE = 'src/components/experience2029/';
const from = (owner, common = {}) => (id, shown, name = shown, more = {}) => action(id, shown, name, owner, `[data-action-id="${id}"]`, { ...common, ...more });
const many = { many: true };
const closed = { closed: true };

const G337 = 'src/components/gematria2029/';
const calculator = from(`${G337}CalculatorDiamond2029.jsx`, { page: '/gematria' });
const calculatorRow = from(`${G337}CalculatorTools337.jsx`, { page: '/gematria' });
const calculatorHall = from(`${G337}CalculatorHall337.jsx`, { page: '/gematria' });
const crown = from(`${G337}CalculatorCrown337.jsx`, { page: '/gematria' });
const structure = from('src/components/number2029/NumberStructures2029.jsx', { page: '/gematria' });
const library = from('src/pages/PublicLibraryContinuity2029Page.jsx', { page: '/codes' });
const cipher = from('src/pages/PublicLibraryContinuity2029Page.jsx', { page: '/codes/:slug' });
const reading = from('src/pages/PublicContinuity2029Page.jsx', { page: '/or-geula' });
const history = from('src/pages/PublicHistory2029Page.jsx', { page: '/timeline' });
const archive = from('src/pages/PublicArchive2029Page.jsx', { page: '/archive' });
const findings = from('src/pages/PublishedFindings2029Page.jsx', { page: '/findings' });
const atHallClock = from('src/components/contributor2029/hall/HallClock2029.jsx', { page: '/contributor/:slug' });
const atHallFirmamentRiver = from('src/components/contributor2029/hall/HallFirmamentRiver2029.jsx', { page: '/contributor/:slug' });
const atHallGates = from('src/components/contributor2029/hall/HallGates2029.jsx', { page: '/contributor/:slug' });
const atHallParts = from('src/components/contributor2029/hall/HallParts2029.jsx', { page: '/contributor/:slug' });
const atHallRiver = from('src/components/contributor2029/hall/HallRiver2029.jsx', { page: '/contributor/:slug' });
const atHallScroll = from('src/components/contributor2029/hall/HallScroll2029.jsx', { page: '/contributor/:slug' });
const atHallSky = from('src/components/contributor2029/hall/HallSky2029.jsx', { page: '/contributor/:slug' });
const atHallStone = from('src/components/contributor2029/hall/HallStone2029.jsx', { page: '/contributor/:slug' });
const atWorldSky = from('src/components/contributor2029/hall/WorldSky2029.jsx', { page: '/contributor/:slug' });
const atContributorTree = from('src/components/contributor2029/tree/ContributorTree2029.jsx', { page: '/contributor/:slug' });
const atInsightCompare = from('src/components/research/InsightCompare2029.jsx', { page: '/world' });
const atInsightDesk = from('src/components/research/InsightDesk2029.jsx', { page: '/world' });
const atInsightLife = from('src/components/research/InsightLife2029.jsx', { page: '/world' });
const atInsightTracks = from('src/components/research/InsightTracks2029.jsx', { page: '/world' });
const atInsightTree = from('src/components/research/InsightTree2029.jsx', { page: '/world' });
const atRealityEvents = from('src/components/research/RealityEvents2029.jsx', { page: '/reality' });
const atRealityPalace = from('src/components/research/RealityPalace2029.jsx', { page: '/reality' });
const atRecordContext = from('src/components/research/RecordContext2029.jsx', { page: '/reality' });
const atRevelation = from('src/components/research/Revelation2029.jsx', { page: '/world' });
const atPublicContributorPage = from('src/pages/PublicContributor2029Page.jsx', { page: '/contributor/:slug' });
const worldReader = from('src/components/research/WorldReaderActions2029.jsx', { page: '/world' });
const worldResearch = from('src/components/research/WorldResearchActions2029.jsx', { page: '/world' });
const topicWords = from('src/components/research/TopicNumberResearch2029.jsx', { page: '/topic/:slug' });
const topic = from('src/pages/Topic2029Page.jsx', { page: '/topic/:slug' });
const hall = from('src/components/heichal/royal20/Hall.jsx', { page: '/heichal' });
const palace = from('src/components/heichal/royal20/Palace.jsx', { page: '/heichal' });
const sources = from('src/components/heichal/royal20/Sources.jsx', { page: '/heichal?wing=sources' });
const question = from('src/components/heichal/royal20/Discovery.jsx', { page: '/heichal' });
const research = from('src/pages/Heichal2029Page.jsx', { page: '/heichal?workspace=research' });
const els = from('src/pages/Els2029Page.jsx', { page: '/code' });
const elsEngine = from('src/components/experience2029/ElsNativeClassic2029.jsx', { page: '/code' });
const search = from(`${EXPERIENCE}SiteSearch2029.jsx`, { inside: 'search.open' });
const signin = from('src/components/auth2029/AccountEntry2029.jsx', { page: '/login' });
const callback = from('src/pages/OAuthCallback2029.jsx', { page: '/auth/callback' });
const password = from('src/components/auth2029/NewPassword2029.jsx', { page: '/login' });
const personal = from(`${EXPERIENCE}PersonalHome2029.jsx`, { inside: 'personal.open' });
const offer = from(`${EXPERIENCE}SoftOffer2029.jsx`, { page: '/number/:value' });
const saved = from(`${EXPERIENCE}SavedStrip2029.jsx`, { page: '/number/:value' });
const mine = from('src/components/contributor2029/WriterPersonalViews2029.jsx', { page: '/2029/me/:module' });
const display = from(`${EXPERIENCE}MyPalace2029.jsx`, { inside: 'display.open' });
const save = from('src/components/userCenter/PersonalSaveButton2029.jsx', { page: '/number/:value' });
const post = from(`${EXPERIENCE}PostActionBar2029.jsx`, { page: '/post/:id' });
const unit = from(`${EXPERIENCE}PostReadingActions2029.jsx`, { page: '/post/:id', many: true });
const book = from('src/pages/Books2029Page.jsx', { page: '/book/:slug' });
const talk = from('src/components/community2029/CommunityLive2029.jsx', { page: '/community' });
const share = from('src/components/ShareActions.jsx', { inside: 'share.open' });
const shareMore = from(`${EXPERIENCE}ShareMore2029.jsx`, { inside: 'share.open' });
const here = from(`${EXPERIENCE}SurfaceContextRail2029.jsx`, { inside: 'here.open', closed: true });
const hereCommunity = from(`${EXPERIENCE}HereCommunity2029.jsx`, { inside: 'here.open', closed: true });

export const PAGE_ACTIONS = Object.freeze([
  // the calculator: the row of tools above the board, the board itself, and the opened method
  calculatorRow('calculator.write', 'לכתוב חידוש', 'לכתוב חידוש', { ...many, opens: 'page' }),
  calculatorRow('calculator.full', 'מלא', 'מחשבון מלא', { inside: 'gematria.open' }),
  calculatorRow('calculator.window', 'חלונית', 'חלונית המספר {number}', { inside: 'gematria.open', opens: 'panel' }),
  calculatorRow('calculator.send', 'שיתוף', 'שיתוף', { inside: 'gematria.open', opens: 'panel' }),
  calculatorHall('calculator.tool', '{title}', '{title}', { ...many, opens: 'page' }),
  calculatorHall('calculator.hall', 'להמשיך בהיכל', 'להמשיך בהיכל', { opens: 'page' }),
  calculatorHall('calculator.research', 'מחקר בהיכל', 'מחקר בהיכל', { opens: 'page' }),
  calculator('calculator.size', '{title} ⇄', 'גודל התצוגה: {title}'),
  calculator('calculator.share', 'שיתוף', 'שיתוף', { opens: 'panel' }),
  calculator('calculator.methods', 'עוד {number} שיטות'),
  calculator('calculator.classic', '▦ קלאסי'),
  calculator('calculator.number', 'דף המספר {number}', 'דף המספר {number}', { opens: 'page' }),
  calculator('calculator.drawer', 'מחשבון בחלונית', 'מחשבון בחלונית', { opens: 'panel' }),
  calculator('calculator.page', 'דף המספר', 'דף המספר', { opens: 'page' }),
  calculator('calculator.equals', 'שוות'),
  calculator('calculator.space', 'פתח במרחב'),
  calculator('calculator.raziel', 'בינה מלכותית', 'בינה מלכותית', { opens: 'panel' }),
  crown('calculator.close', '×', 'סגירת הפירוט'),
  structure('structure.shape', '{title}', '{title}', many),
  structure('structure.cell', '{title}', '{title}', many),
  structure('structure.row', '{number}', 'שורה {number}', many),
  structure('structure.cut', '{title}', '{title}', many),
  structure('structure.number', 'דף המספר {number}', 'דף המספר {number}', { opens: 'page' }),
  structure('structure.transfer', 'העברה לשורת הקלט · {title}'),
  structure('structure.whole', 'כל הביטוי'),

  // the ciphers library, and books that open through the same reader
  library('library.collection', 'פרסומי מחקר בצפנים'),
  library('library.search', 'חיפוש'),
  library('library.sort', '', 'מיון הספרייה'),
  library('library.open', '{title}', '{title}', { ...many, opens: 'page' }),
  library('library.previous', '→ הקודם'),
  library('library.next', 'הבא ←'),
  library('library.retry', 'ניסיון טעינה נוסף'),
  cipher('library.back', '→ חזרה לספריית הצפנים'),
  cipher('cipher.matrix', 'כניסה למטריצה'),
  cipher('cipher.anchor', 'עוגן {number}', 'עוגן {number}', { opens: 'page' }),
  cipher('cipher.source', 'פרטי המקור ומראה־המקום'),
  cipher('cipher.research', 'פתח למחקר', 'פתח למחקר', { opens: 'page' }),
  cipher('cipher.gematria', 'גימטריה של ציר הצופן', 'גימטריה של ציר הצופן', { opens: 'page' }),
  cipher('cipher.number', 'מספר עוגן {number}', 'מספר עוגן {number}', { ...many, opens: 'page' }),
  cipher('cipher.comment', 'תגובה לצופן'),
  library('book.source', 'פתיחת המקור החיצוני ↗', 'פתיחת המקור החיצוני ↗', { page: '/book/:slug' }),

  // Or HaGeula, the writers and the contact page
  reading('geula.open', '{title}', '{title}', { ...many, opens: 'page' }),
  reading('geula.back', 'לאוסף אור הגאולה', 'לאוסף אור הגאולה', { page: '/or-geula/video/:id' }),
  reading('geula.link', 'קישור לפריט הזה', 'קישור לפריט הזה', { page: '/or-geula/video/:id' }),
  reading('continuity.previous', 'לעמוד הקודם'),
  reading('continuity.next', 'לעמוד הבא'),
  reading('continuity.retry', 'ניסיון נוסף'),
  reading('people.search', 'חיפוש', 'חיפוש', { page: '/community/researchers' }),
  reading('people.open', '{name}', '{name}', { ...many, page: '/community/researchers', opens: 'page' }),
  reading('comments.post', 'לתגובות בפוסט', 'לתגובות בפוסט', { page: '/community/comments' }),
  reading('contact.form', 'פתיחת טופס פנייה', 'פתיחת טופס פנייה', { page: '/contact', opens: 'panel' }),
  reading('contact.email', 'zyz997@gmail.com', 'zyz997@gmail.com', { page: '/contact' }),
  reading('contact.privacy', 'מדיניות הפרטיות', 'מדיניות הפרטיות', { page: '/contact', opens: 'page' }),

  // the timeline and the broadcasts
  history('history.open', '{title}', '{title}', { ...many, opens: 'page' }),
  history('history.previous', 'לעמוד הקודם'),
  history('history.next', 'לעמוד הבא'),
  history('history.retry', 'ניסיון נוסף'),

  // the archive
  archive('archive.year', 'הצגת השנה'),
  archive('archive.years', 'לפי שנה'),
  archive('archive.topics', 'לפי נושא'),
  archive('archive.all', 'לארכיון המלא'),
  archive('archive.images', 'מאגר התמונות'),
  archive('archive.treasures', 'אוצרות הגילוי'),
  archive('archive.gallery', 'לגלריות ולתמונות', 'לגלריות ולתמונות', { opens: 'page' }),
  archive('archive.posts', 'לכל הפוסטים', 'לכל הפוסטים', { opens: 'page' }),
  archive('archive.reality', 'לזרם המציאות', 'לזרם המציאות', { opens: 'page' }),
  archive('archive.open', '{title}', '{title}', { ...many, opens: 'page' }),
  archive('archive.fullyear', 'לכל התיעוד משנת {year}', 'לכל התיעוד משנת {year}', many),
  archive('archive.previous', 'לעמוד הקודם'),
  archive('archive.next', 'לעמוד הבא'),
  archive('archive.retry', 'ניסיון נוסף'),

  // the published findings
  findings('findings.books', 'ספרים ומקורות', 'ספרים ומקורות', { opens: 'page' }),
  findings('findings.codes', 'צפני מחקר שפורסמו', 'צפני מחקר שפורסמו', { opens: 'page' }),

  // the one save button of every room, a post and its units, a book, and the conversation of the community
  save('save.keep', 'שמירה לאזור האישי', 'שמירה לאזור האישי', many),
  save('save.reclaim', 'פינוי ושמירה', 'פינוי ושמירה', closed),
  save('save.resolve', 'סנכרון מחדש ושמירה', 'סנכרון מחדש ושמירה', closed),
  post('post.prayer', 'העתקת נוסח התפילה', 'העתקת נוסח התפילה', closed),
  post('post.share', 'שיתוף', 'שיתוף', { opens: 'panel' }),
  post('post.follow', 'מעקב', 'מעקב', { opens: 'panel' }),
  post('post.research', 'הוסף למחקר', 'הוסף למחקר', closed),
  unit('unit.share', 'שיתוף', 'שיתוף', { opens: 'panel' }),
  unit('unit.research', 'הוסף למחקר', 'הוסף למחקר', closed),
  unit('unit.reply', 'תגובה', 'להגיב ליחידה בקהילה', { opens: 'page' }),
  book('book.save', 'שמור'),
  book('book.reclaim', 'פינוי ושמירה', 'פינוי ושמירה', closed),
  book('book.resolve', 'סנכרון מחדש ושמירה', 'סנכרון מחדש ושמירה', closed),
  book('book.research', 'הוסף למחקר'),
  book('book.raziel', '✦ רזיאל · נעול', '✦ רזיאל · נעול', closed),
  talk('talk.send', 'פרסום'),
  talk('talk.attach', 'צירוף קובץ או סרטון'),
  talk('talk.discard', 'מחיקת טיוטה', 'מחיקת טיוטה', closed),
  talk('talk.reply', 'השב', 'השב', many),
  talk('talk.quote', '', 'ציטוט מההודעה', many),
  talk('talk.expand', 'קריאת ההודעה כולה', 'קריאת ההודעה כולה', many),
  talk('talk.replies', 'תגובות', 'תגובות', many),
  talk('talk.edit', 'עריכה', 'עריכה', { ...many, ...closed }),
  talk('talk.delete', 'מחיקה', 'מחיקה', { ...many, ...closed }),
  talk('talk.tree', 'הכנסה לעץ', 'הכנסה לעץ', { ...many, ...closed }),
  talk('talk.approve', 'אישור', 'אישור', { ...many, ...closed }),
  talk('talk.hide', 'הסתרה', 'הסתרה', { ...many, ...closed }),

  // a topic
  from('src/components/research/WorldEvidence2029.jsx', { page: '/world' })('world.admittedsource', 'בדיקה ופתיחה של נוסח המקור הציבורי', 'בדיקה ופתיחה של נוסח המקור הציבורי', { ...closed, ...many, opens: 'page' }),
  atHallClock('clock.newer', 'לחדש יותר', 'לחדש יותר', { ...many, ...closed }),
  atHallClock('clock.older', 'לישן יותר', 'לישן יותר', { ...many, ...closed }),
  atHallFirmamentRiver('sky.choose', 'בחירת מספר', 'בחירת מספר', { ...many, ...closed }),
  atHallFirmamentRiver('sky.days', 'לכל הימים', 'לכל הימים', { ...many, ...closed }),
  atHallFirmamentRiver('sky.more', 'להמשיך במורד הנהר', 'להמשיך במורד הנהר', { ...many, ...closed }),
  atHallFirmamentRiver('sky.page', 'מעבר בין עמודים', 'מעבר בין עמודים', { ...many, ...closed }),
  atHallFirmamentRiver('sky.river', 'לנהר המספר', 'לנהר המספר', { ...many, ...closed }),
  atHallFirmamentRiver('sky.world', 'לצאת אל שמי העולם', 'לצאת אל שמי העולם', { ...many, ...closed }),
  atHallGates('gates.previous', 'שער אחורה', 'שער אחורה', { ...many, ...closed }),
  atHallGates('gates.enter', 'כניסה לשער', 'כניסה לשער', { ...many, ...closed }),
  atHallParts('hall.expand', 'הרחבת הפריט', 'הרחבת הפריט', { ...many, ...closed }),
  atHallRiver('river.more', 'להמשיך במורד הנהר', 'להמשיך במורד הנהר', { ...many, ...closed }),
  atHallScroll('scroll.start', 'לתחילת המגילה', 'לתחילת המגילה', { ...many, ...closed }),
  atHallScroll('scroll.more', 'לפתוח עוד', 'לפתוח עוד', { ...many, ...closed }),
  atHallSky('sky.leave', 'לצאת אל שמי העולם', 'לצאת אל שמי העולם', { ...many, ...closed }),
  atHallSky('sky.point', 'בחירת כוכב', 'בחירת כוכב', { ...many, ...closed }),
  atHallStone('hall.stone', 'בחירת פריט', 'בחירת פריט', { ...many, ...closed }),
  atWorldSky('sky.back', 'חזרה לחוקר', 'חזרה לחוקר', { ...many, ...closed }),
  atWorldSky('sky.number', 'בחירת מספר בעולם', 'בחירת מספר בעולם', { ...many, ...closed }),
  atWorldSky('sky.return', 'חזרה לשמי החוקר', 'חזרה לשמי החוקר', { ...many, ...closed }),
  atContributorTree('writer.expand', 'פירוט המקור', 'פירוט המקור', many),
  atContributorTree('writer.about', 'על החוקר', 'על החוקר', many),
  atContributorTree('writer.message', 'שליחת הודעה', 'שליחת הודעה', { ...many, ...closed }),
  atContributorTree('writer.search', 'חיפוש בחומרים', 'חיפוש בחומרים', many),
  atContributorTree('writer.details', 'פרטי החוקר', 'פרטי החוקר', many),
  atContributorTree('writer.branch', 'לכל הענף', 'לכל הענף', many),
  atContributorTree('writer.numbers', 'עוד מספרים', 'עוד מספרים', many),
  atContributorTree('writer.history', 'כל היסטוריית המחקר', 'כל היסטוריית המחקר', many),
  atContributorTree('writer.all', 'לכל הכתבים', 'לכל הכתבים', many),
  atContributorTree('writer.latest', 'לחומרים החדשים', 'לחומרים החדשים', many),
  atInsightCompare('insight.compare', 'בחירת תובנה להשוואה', 'בחירת תובנה להשוואה', { ...many, ...closed }),
  atInsightDesk('insight.pick', 'בחירת אפשרות', 'בחירת אפשרות', { ...many, ...closed }),
  atInsightDesk('insight.next', 'המשך', 'המשך', { ...many, ...closed }),
  atInsightDesk('insight.write', 'כתיבת תובנה', 'כתיבת תובנה', { ...many, ...closed }),
  atInsightDesk('insight.return', 'חזרה לתובנה', 'חזרה לתובנה', { ...many, ...closed }),
  atInsightDesk('insight.messages', 'המשך מהודעה שכבר הגיעה', 'המשך מהודעה שכבר הגיעה', { ...many, ...closed }),
  atInsightDesk('insight.message', 'בחירת הודעה', 'בחירת הודעה', { ...many, ...closed }),
  atInsightDesk('insight.step', 'בחירת שלב', 'בחירת שלב', { ...many, ...closed }),
  atInsightLife('insight.words', 'לנוסח', 'לנוסח', { ...many, ...closed }),
  atInsightLife('insight.hide', 'הסתרת ההדגמה', 'הסתרת ההדגמה', { ...many, ...closed }),
  atInsightLife('insight.leave', 'לזרם', 'לזרם', { ...many, ...closed }),
  atInsightLife('insight.edit', 'חזרה לעריכה', 'חזרה לעריכה', { ...many, ...closed }),
  atInsightLife('insight.paths', 'שני המסלולים', 'שני המסלולים', { ...many, ...closed }),
  atInsightLife('insight.reset', 'מחיקת ההדגמה', 'מחיקת ההדגמה', { ...many, ...closed }),
  atInsightTracks('insight.own', 'לתובנה', 'לתובנה', { ...many, ...closed }),
  atInsightTracks('insight.stream', 'המשך לזרם', 'המשך לזרם', { ...many, ...closed }),
  atInsightTree('insight.mark', 'לסימון חיבורים', 'לסימון חיבורים', { ...many, ...closed }),
  atRealityEvents('event.expand', 'הרחבת האירוע', 'הרחבת האירוע', many),
  atRealityEvents('event.day', 'כל התיעודים מאותו יום', 'כל התיעודים מאותו יום', many),
  atRealityEvents('event.latest', 'לזרם מהאירוע האחרון', 'לזרם מהאירוע האחרון', many),
  atRealityEvents('event.more', 'עוד אירועים', 'עוד אירועים', many),
  atRealityPalace('stream.book', 'תצוגת ספר', 'תצוגת ספר', many),
  atRecordContext('record.batch', 'כל התמונות בקבוצה', 'כל התמונות בקבוצה', many),
  atRevelation('axis.reasons', 'הסבר לרישום', 'הסבר לרישום', many),
  atRevelation('axis.entry', 'בחירת רישום', 'בחירת רישום', many),
  atRevelation('axis.expand', 'הצגת רישומים נוספים', 'הצגת רישומים נוספים', many),
  atRevelation('axis.expressions', 'עוד ביטויים בשנה', 'עוד ביטויים בשנה', many),
  atRevelation('axis.evidence', 'קריאה לפי דרגת ראיה', 'קריאה לפי דרגת ראיה', many),
  atRevelation('axis.remaining', 'יתר הרישומים', 'יתר הרישומים', many),
  atRevelation('axis.lens', 'בחירת עדשה', 'בחירת עדשה', many),
  atRevelation('axis.value', 'בחירה בעדשה', 'בחירה בעדשה', many),
  atRevelation('axis.retry', 'ניסיון נוסף', 'ניסיון נוסף', many),
  atRevelation('axis.cut', 'בחירת תצוגה', 'בחירת תצוגה', many),
  atRevelation('axis.remove', 'הסרת בחירה', 'הסרת בחירה', many),
  atRevelation('axis.reset', 'להצגת הכול', 'להצגת הכול', many),
  atRevelation('axis.depth', 'פתיחת העומק', 'פתיחת העומק', many),
  atRevelation('axis.suggested', 'החיבורים שהמערכת מציעה', 'החיבורים שהמערכת מציעה', many),
  atRevelation('axis.related', 'בחירת מפגש נוסף', 'בחירת מפגש נוסף', many),
  atRevelation('axis.center', 'כאן עומדת התובנה שבלב הציר', 'כאן עומדת התובנה שבלב הציר', many),
  atRevelation('axis.layout', 'חלופות להשוואה', 'חלופות להשוואה', { ...many, ...closed }),
  atPublicContributorPage('author.retry', 'ניסיון נוסף לממצאים', 'ניסיון נוסף לממצאים', many),
  atPublicContributorPage('author.more', 'חומרים נוספים', 'חומרים נוספים', many),
  atPublicContributorPage('author.reload', 'ניסיון נוסף', 'ניסיון נוסף', many),
  atPublicContributorPage('author.section', 'בחירת מדור', 'בחירת מדור', many),
  atPublicContributorPage('author.filter', 'בחירת תחום', 'בחירת תחום', many),
  atPublicContributorPage('author.all', 'לכל הכתבים', 'לכל הכתבים', many),
  atPublicContributorPage('author.latest', 'לחומרים החדשים יותר', 'לחומרים החדשים יותר', many),
  atPublicContributorPage('author.details', 'פירוט החומר', 'פירוט החומר', many),
  worldReader('world.readerclose', 'סגירת פעולות הקריאה'),
  worldReader('world.readercalc', 'מחשבון גימטריה', 'מחשבון גימטריה', { opens: 'page' }),
  worldReader('world.readernumber', 'דף המספר {number}', 'דף המספר {number}', { opens: 'page' }),
  worldReader('world.readertools', 'כלי המספר'),
  worldReader('world.readerfind', 'חיפוש בעולם', 'חיפוש בעולם', { opens: 'page' }),
  worldReader('world.readertopics', 'נושאים והתכנסויות', 'נושאים והתכנסויות', { opens: 'page' }),
  worldReader('world.readercipher', 'צופן תנ״כי', 'צופן תנ״כי', { opens: 'page' }),
  worldReader('world.readerbooks', 'ספרים ומקורות', 'ספרים ומקורות', { opens: 'page' }),
  worldReader('world.readercompare', 'השוואה'),
  worldReader('world.readerraziel', 'רזיאל', 'רזיאל', { ...closed }),
  worldReader('world.readeradd', 'הוספה למחקר', 'הוספה למחקר', { ...closed }),
  worldReader('world.readershare', 'שיתוף'),
  from('src/components/research/WorldReadingSelection2029.jsx', { page: '/world' })('world.selection', 'פעולות על {selection}'),
  from('src/components/research/WorldRealm2029.jsx', { page: '/world' })('world.roomsearch', 'חיפוש', 'חיפוש', { opens: 'page' }),
  from('src/components/research/WorldRealm2029.jsx', { page: '/world' })('world.communityresearch', 'מה הקהילה חוקרת', 'מה הקהילה חוקרת', { ...closed }),
  from('src/components/research/Revelation2029.jsx', { page: '/world' })('world.axisload', 'לטעינת עוד ממצאי חוקרים'),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.findingshare', 'שיתוף', 'שיתוף', { ...many }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.findingfollow', 'מעקב', 'מעקב', { ...closed, ...many }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.findingadd', 'הוסף למחקר', 'הוסף למחקר', { ...closed, ...many }),
  from('src/components/research/WorldResearcherReading2029.jsx', { page: '/community/researcher/:slug' })('world.readingretry', 'טעינה חוזרת של הקריאה'),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.topiccard', 'פתיחת כרטיס נושא', 'פתיחת כרטיס נושא', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.storyretry', 'קריאה חוזרת של הסיפור', 'קריאה חוזרת של הסיפור', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.storyexpand', 'הרחבת הסיפור', 'הרחבת הסיפור', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.airplanepost', 'לקריאת פוסט המטוס', 'לקריאת פוסט המטוס', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.indiantopic', 'המשך לציר ההודי', 'המשך לציר ההודי', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.findingreturn', 'חזרה אל מקום הקריאה', 'חזרה אל מקום הקריאה', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.journeyresume', 'המשך המסע', 'המשך המסע', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.journeystart', 'פתיחת 878 ותחילת מסע', 'פתיחת 878 ותחילת מסע', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.search', 'חיפוש בעולם', 'חיפוש בעולם', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.command', 'גימטריה', 'גימטריה', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.entry', 'פתיחת מדור', 'פתיחת מדור', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.extra', 'פתיחת מדור נוסף', 'פתיחת מדור נוסף', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.journeys', 'כניסה למסע', 'כניסה למסע', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.admin', 'ניהול', 'ניהול', { ...many, ...closed }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.findingsearch', 'חיפוש ממצאים', 'חיפוש ממצאים', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.catalogtoggle', 'הצגת כל ההתכנסויות', 'הצגת כל ההתכנסויות', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.catalogmore', 'טעינת עוד התכנסויות', 'טעינת עוד התכנסויות', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.topicclose', 'סגירת הנושא', 'סגירת הנושא', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.topicnumber', 'פתיחת מספר בנושא', 'פתיחת מספר בנושא', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.loadmore', 'טעינת חומר נוסף', 'טעינת חומר נוסף', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.detailclose', 'סגירת ההעמקה', 'סגירת ההעמקה', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.clearfocus', 'הצגה ללא מיקוד', 'הצגה ללא מיקוד', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.back', 'לעיגול העולם', 'לעיגול העולם', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.golden', 'התחלה ב־878', 'התחלה ב־878', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.station', 'תחנה במסע', 'תחנה במסע', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.path', 'שביל המחקר', 'שביל המחקר', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.overview', 'תמונת מצב', 'תמונת מצב', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.numberpage', 'לדף המספר', 'לדף המספר', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.research', 'ניהול המחקר', 'ניהול המחקר', { ...many, ...closed }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.govern', 'ניהול העץ', 'ניהול העץ', { ...many, ...closed }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.attention', 'בחירת מסנן', 'בחירת מסנן', { ...many, ...closed }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.clearfilter', 'איפוס סינון', 'איפוס סינון', { ...many, ...closed }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.allwriters', 'כל החוקרים', 'כל החוקרים', { ...many, ...closed }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.writer', 'בחירת חוקר', 'בחירת חוקר', { ...many, ...closed }),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.sourceretry', 'ניסיון חוזר לקריאת מקור', 'ניסיון חוזר לקריאת מקור', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.primary', 'פתיחת יעד הממצא', 'פתיחת יעד הממצא', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.primarywhy', 'הסבר הקשר לממצא', 'הסבר הקשר לממצא', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.books', 'ספרים ומקורות', 'ספרים ומקורות', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.gallery', 'לתמונה בגלריה', 'לתמונה בגלריה', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.mediainspect', 'בדיקה ושיתוף', 'בדיקה ושיתוף', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.allrelations', 'כל הקשרים', 'כל הקשרים', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.facet', 'בחירת סוג קשר', 'בחירת סוג קשר', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.relationwhy', 'הסבר הקשר', 'הסבר הקשר', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.edge', 'פתיחת יעד הקשר', 'פתיחת יעד הקשר', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.deepen', 'העמקה בקשר', 'העמקה בקשר', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.itemnumber', 'בחירת מספר הפריט', 'בחירת מספר הפריט', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.viewnumber', 'בחירת מספר התצוגה', 'בחירת מספר התצוגה', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.topicfinding', 'לכרטיס הנושא', 'לכרטיס הנושא', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.evidence', 'לממצא ולראיות', 'לממצא ולראיות', many),
  from('src/pages/World2029Page.jsx', { page: '/world' })('world.inspect', 'עיון בקשר', 'עיון בקשר', many),
  from('src/components/research/WorldEvidence2029.jsx', { page: '/world' })('world.studyjump', 'מעבר לראיה', 'מעבר לראיה', many),
  from('src/components/research/WorldEvidence2029.jsx', { page: '/world' })('world.studytools', 'פעולות המחקר', 'פעולות המחקר', many),
  from('src/components/research/WorldEvidence2029.jsx', { page: '/world' })('world.lensretry', 'ניסיון נוסף לקריאת ממצאים', 'ניסיון נוסף לקריאת ממצאים', many),
  from('src/components/research/WorldEvidence2029.jsx', { page: '/world' })('world.contextretry', 'ניסיון נוסף לקריאת הקשרים', 'ניסיון נוסף לקריאת הקשרים', many),
  from('src/components/research/WorldEvidence2029.jsx', { page: '/world' })('world.claimretry', 'ניסיון נוסף לבירור מקור', 'ניסיון נוסף לבירור מקור', many),
  from('src/components/research/WorldEvidence2029.jsx', { page: '/world' })('world.studyretry', 'ניסיון קריאה נוסף', 'ניסיון קריאה נוסף', many),
  from('src/components/research/WorldSourceDepth.jsx', { page: '/world' })('world.depthretry', 'ניסיון נוסף לקריאת המקורות', 'ניסיון נוסף לקריאת המקורות', many),
  from('src/components/research/WorldSourceDepth.jsx', { page: '/world' })('world.depthmore', 'עוד מקורות', 'עוד מקורות', many),
  from('src/components/research/WorldSourceDepth.jsx', { page: '/world' })('world.category', 'בחירת קטגוריה', 'בחירת קטגוריה', many),
  from('src/components/research/WorldSourceCorpus.jsx', { page: '/world' })('world.corpusretry', 'טעינה חוזרת של הספרייה', 'טעינה חוזרת של הספרייה', many),
  from('src/components/research/WorldSourceCorpus.jsx', { page: '/world' })('world.corpusmore', 'עוד מקורות', 'עוד מקורות', many),
  from('src/components/research/WorldStructuredFinding2029.jsx', { page: '/world' })('world.structureretry', 'נסו שוב', 'טעינה חוזרת של פרטי הממצא', many),
  from('src/components/research/WorldChannelOccurrence2029.jsx', { page: '/world' })('world.occurrenceretry', 'נסה שוב', 'קריאה חוזרת של הודעת המקור', many),
  worldReader('world.readerretry', 'טעינה חוזרת של המדורים'),
  worldReader('world.openfamily', '{family}', '{family}', { ...many, opens: 'page' }),
  worldReader('world.exactsource', 'מקור מדויק', 'מקור מדויק', { opens: 'page' }),
  worldReader('world.externalsource', 'פתיחת המקור באתר חיצוני', 'פתיחת המקור באתר חיצוני', { opens: 'page' }),
  worldReader('world.languagesearch', 'חיפוש בגשרי שפה', 'חיפוש בגשרי שפה', { opens: 'page' }),
  worldReader('world.openreader', '{reader}', '{reader}', { ...many, opens: 'page' }),
  worldReader('world.openseries', '{series}', '{series}', { ...many, opens: 'page' }),
  worldResearch('world.addstation', 'הוספת תחנה למסע', 'הוספת תחנה למסע', { ...many, ...closed }),

  topicWords('topic.word', '{expression}', '{expression}', { ...many, opens: 'panel' }),
  topicWords('topic.wordvalue', '{number}', '{number}', { ...many, opens: 'panel' }),
  topic('topic.number', '{number}', '{number}', { opens: 'page' }),
  topic('topic.raziel', '✦ רזיאל · נעול', '✦ רזיאל · נעול', closed),
  topic('topic.anchor', '{number}', '{number} חיבור נוסף', { ...many, opens: 'page' }),
  topic('topic.section', '{section}', '{section}', many),
  topic('topic.phrase', '{expression}', '{expression}', { ...many, opens: 'panel' }),
  topic('topic.equation', '{expression}', '{expression}', { ...many, opens: 'panel' }),
  topic('topic.value', '{number}', '{number}', { ...many, opens: 'panel' }),
  topic('topic.axis', '{number}', '{number}', { ...many, opens: 'page' }),
  topic('topic.connection', '{title}', '{title}', { ...many, opens: 'page' }),
  topic('topic.previous', 'המקור הקודם בציר'),
  topic('topic.next', 'המקור הבא בציר'),
  topic('topic.post', '{title}', '{title}', { ...many, opens: 'page' }),
  topic('topic.related', '{title}', '{title}', { ...many, opens: 'page' }),
  topic('topic.world', 'בעולם', 'בעולם', { opens: 'page' }),
  topic('topic.lead', 'דף המספר {number}', 'דף המספר {number}', { opens: 'page' }),
  topic('topic.timeline', 'בציר ההתגלות', 'בציר ההתגלות', { opens: 'page' }),
  topic('topic.step', 'מה כדאי לבדוק עכשיו? · נעול', 'מה כדאי לבדוק עכשיו? · נעול', closed),

  // the entrance of the hall and its rooms
  hall('hall.search', '', 'חיפוש בהיכל'),
  question('hall.ask', 'לחקור', 'לחקור', { opens: 'page' }),
  question('hall.walk', 'להיכנס להיכל כמסע ←', 'להיכנס להיכל כמסע ←', { opens: 'page' }),
  question('hall.try', '{example}', '{example}', { ...many, opens: 'page' }),
  palace('hall.tool', '{tool}', '{tool}', { ...many, opens: 'page' }),
  palace('hall.tools', 'מה עושים בכל {tool}', 'מה עושים בכל {tool}', many),
  hall('hall.wing', '{wing}', '{wing}', many),
  hall('hall.journey', 'האזור האישי', 'האזור האישי', { opens: 'panel' }),
  hall('hall.home', 'דף הבית', 'דף הבית', { opens: 'page' }),
  hall('hall.workspace', 'סביבת המחקר', 'סביבת המחקר', closed),
  hall('hall.crumb', 'היכל המחקר', 'היכל המחקר', { page: '/heichal?wing=labs' }),
  sources('hall.book', '{book}', '{book}', { ...many, opens: 'page' }),
  sources('hall.library', 'לכל היכל הספרים', 'לכל היכל הספרים, עם מה שכבר מוכן בכל ספר', { opens: 'page' }),
  hall('hall.room', '{room}', '{room}', { ...many, page: '/heichal?wing=labs' }),
  hall('hall.all', 'כל שערי ההיכל', 'כל שערי ההיכל', { page: '/heichal?wing=labs' }),
  hall('hall.enter', '{action} ←', '{action} ←', { page: '/heichal?room=:id', opens: 'page' }),
  hall('hall.return', 'חזרה אל {wing}', 'חזרה אל {wing}', { page: '/heichal?room=:id' }),
  research('hall.start', 'קבע עוגן מחקר'),
  research('hall.gates', 'לשערי ההיכל'),

  // the shell of the Bible code page (the engine's own controls are not listed yet)
  els('els.context', 'הקשר מחקר פעיל'),
  els('els.clear', 'נקה הקשר'),
  els('els.keep', 'השאר את ההקשר'),
  els('els.confirm', 'כן, נקה הקשר'),
  els('els.new', 'חיפוש חדש'),
  els('els.mine', 'הצפנים שלי'),
  elsEngine('els.signin', 'התחברו או הירשמו, חינם', 'התחברו או הירשמו, חינם', { opens: 'page' }),
  els('els.publication', 'חזרה לפרטי הצופן', 'חזרה לפרטי הצופן', { opens: 'page' }),
  els('els.layout', 'השוואה לתצוגה הרגילה'),
  els('els.raziel', '✦ רזיאל · נעול', '✦ רזיאל · נעול', closed),
  from(`${EXPERIENCE}ElsMatrixProfileSwitch.jsx`, { page: '/code' })('els.mode', '{mode}', '{mode}', many),

  // the search window
  search('search.query', '', 'מה מחפשים?'),
  search('search.clear', '×', 'ניקוי החיפוש'),
  search('search.submit', 'חפש'),
  search('search.filter', '{group}', '{group}', many),
  search('search.series', '{series}', '{series}', { ...many, opens: 'page' }),
  search('search.result', '{title}', '{title}', { ...many, opens: 'page' }),
  search('search.posts', 'עוד פוסטים', 'עוד פוסטים', { opens: 'page' }),
  search('search.world', 'המשך חיפוש בעולם', 'המשך חיפוש בעולם', { opens: 'page' }),
  search('search.retry', 'ניסיון נוסף'),

  // signing in, on its page and inside the personal area
  signin('signin.email', '', 'כתובת מייל'),
  signin('signin.password', '', 'סיסמה'),
  signin('signin.code', '', 'קוד כניסה מהמייל'),
  signin('signin.submit', 'שלחו לי קוד כניסה'),
  signin('signin.havecode', 'כבר קיבלתי קוד'),
  signin('signin.switch', 'כניסה עם סיסמה'),
  signin('signin.forgot', 'שכחתי סיסמה?'),
  signin('signin.provider', 'המשך עם {provider}', 'המשך עם {provider}', many),
  signin('signin.reveal', 'הצגת סיסמה'),
  signin('signin.recover', 'שכחתי סיסמה: שלחו לי קישור לבחירת סיסמה'),
  signin('signin.resend', 'שליחה חוזרת או שינוי כתובת'),
  signin('signin.bycode', 'כניסה עם קוד למייל'),
  signin('signin.retry', 'נסו שוב'),
  signin('signin.refresh', 'רענון האתר'),
  from('src/pages/Auth2029Page.jsx', { page: '/login' })('signin.leave', 'חזרה לגלישה ←'),
  callback('signin.newlink', 'בקשת קישור חדש לשחזור סיסמה'),
  callback('signin.return', 'חזרה לכניסה'),
  signin('account.continue', 'להמשך הגלישה ←'),
  signin('account.personal', 'האזור האישי שלי', 'האזור האישי שלי', { opens: 'page' }),
  signin('account.password', 'הגדרת סיסמה לאתר'),
  signin('account.leave', 'כניסה עם חשבון אחר'),
  password('password.new', '', 'סיסמה חדשה'),
  password('password.confirm', '', 'אימות הסיסמה'),
  password('password.reveal', 'הצגת הסיסמה'),
  password('password.save', 'שמירת הסיסמה ←'),
  password('password.link', 'שלחו לי קישור למייל'),
  password('password.newlink', 'בקשת קישור חדש'),
  password('password.refresh', 'רענון האתר'),
  password('password.personal', 'לאזור האישי שלי ←', 'לאזור האישי שלי ←', { opens: 'page' }),
  password('password.continue', 'להמשך הגלישה', 'להמשך הגלישה', { opens: 'page' }),

  // the one offer to save, the account card after the second item, and the strip of what this browser keeps
  offer('offer.save', 'שמירה'),
  offer('offer.participate', 'לכתוב בקהילה', 'לכתוב בקהילה', { opens: 'page' }),
  offer('offer.later', 'לא עכשיו'),
  offer('offer.off', 'בלי הצעות כאלה'),
  offer('offer.google', 'המשך עם Google', 'המשך עם Google', { opens: 'page' }),
  offer('offer.email', 'המשך עם המייל שלי', 'המשך עם המייל שלי', { opens: 'page' }),
  saved('saved.open', '{title}', '{title}', { ...many, opens: 'page' }),
  saved('saved.all', 'לכל {number} השמורים', 'לכל {number} השמורים', { opens: 'page' }),
  // the personal area: its window, and its own pages
  personal('personal.primary', '{action}'),
  personal('personal.settings', 'הגדרות'),
  personal('personal.palace', 'הארמון שלי', 'הארמון שלי תצוגה ונגישות', { opens: 'panel' }),
  personal('personal.report', 'נתקלתם בתקלה? דווחו כאן ←', 'נתקלתם בתקלה? דווחו כאן ←', { opens: 'panel' }),
  personal('personal.guest', 'מה יש באזור האישי', 'מה יש באזור האישי אחרי כניסה: פרופיל, דף, שמורים, הודעות ועוד'),
  personal('personal.card', '{card}', '{card}', many),
  personal('personal.section', '{section}', '{section}', many),
  mine('personal.back', 'חזרה מדויקת'),
  mine('personal.window', 'האזור האישי', 'האזור האישי', { opens: 'panel' }),
  mine('personal.visitor', 'איך זה נראה לאורחים', 'איך זה נראה לאורחים', { opens: 'page' }),
  mine('personal.module', '{module}', '{module}', { ...many, opens: 'page' }),

  // display and accessibility
  display('display.light', '{light}', '{light}', many),
  display('display.experience', '{experience}', '{experience}', many),
  display('display.choice', '{choice}', '{choice}', many),
  display('display.access', '{setting}', '{setting}', many),
  display('display.advanced', 'הגדרות מתקדמות'),
  display('display.topbar', 'הצמדת הסרגל העליון בנייד'),
  display('display.rail', 'הצמדת תפריט הניווט במחשב'),
  display('display.crown', '{place}', '{place}', many),
  display('display.reset', 'איפוס התצוגה והנגישות'),
  display('display.contact', 'פנייה בנושא נגישות', 'פנייה בנושא נגישות', { opens: 'page' }),

  // sharing: the entry on a page, and the one share window
  share('share.open', 'שיתוף', 'שיתוף {subject}', { ...many, inside: null, page: '/codes/:slug', opens: 'panel' }),
  share('share.direct', '', 'שיתוף {subject}', { ...many, inside: null }),
  share('share.native', 'שיתוף'),
  share('share.copy', 'העתקת הקישור'),
  share('share.channel', '{channel}', '{channel}', many),
  share('share.image', 'תמונה', 'שתף כתמונה'),
  share('share.enlarge', '', 'הגדלת תמונת השיתוף', { opens: 'panel' }),
  shareMore('share.community', 'שתפו בקהילה', 'שתפו בקהילה', { opens: 'page' }),
  shareMore('share.qr', 'קוד QR'),
  from(`${EXPERIENCE}FindingShareSheet2029.jsx`, { inside: 'share.open' })('share.close', '×', 'סגירה'),

  // the window of the bottom bar's "here" button: registered members (a guest gets the sign-in)
  here('here.tab', '{tab}', '{tab}', many),
  here('here.page', 'פתיחת דף {number}', 'פתיחת דף {number}', { opens: 'page' }),
  here('here.number', 'חלונית מספר · {number}', 'חלונית מספר · {number}', { opens: 'panel' }),
  here('here.section', '{section}', '{section}', many),
  here('here.return', '{return}', '{return}', many),
  here('here.station', 'מעבר אל {station}', 'מעבר אל {station}', many),
  here('here.step', '{number} · {station}', '{number} · {station}', many),
  here('here.inspect', 'פתח לעומק', 'פתח לעומק', { opens: 'panel' }),
  here('here.workspace', 'מרחב העבודה שלי', 'מרחב העבודה שלי', { opens: 'panel' }),
  here('here.hint', 'הדרך חזרה לחתך בהיכל'),
  here('here.dismiss', '{choice}', '{choice}', many),
  hereCommunity('here.kind', '{kind}', '{kind}', many),
  hereCommunity('here.send', 'פרסום התגובה'),
]);

const HOOKS = new Map([...FRAME_ACTIONS, ...PAGE_ACTIONS].map((entry) => [entry.id, entry.hook]));

/** Any registered action on the open page (or inside a locator), found by its identity and not by its wording. A `many` action returns all its items. */
export function siteAction(scope, id) {
  const hook = HOOKS.get(id);
  if (!hook) throw new Error(`Unknown site action: ${id}`);
  return scope.locator(hook).filter({ visible: true });
}
