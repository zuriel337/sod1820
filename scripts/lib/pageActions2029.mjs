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

const ticker = from(`${EXPERIENCE}RunningTicker2029.jsx`, { page: '/' });
const footer = from(`${EXPERIENCE}Footer2029.jsx`, { page: '/' });
const G337 = 'src/components/gematria2029/';
const calculator = from(`${G337}CalculatorDiamond2029.jsx`, { page: '/gematria' });
const calculatorRow = from(`${G337}CalculatorTools337.jsx`, { page: '/gematria' });
const calculatorHall = from(`${G337}CalculatorHall337.jsx`, { page: '/gematria' });
const crown = from(`${G337}CalculatorCrown337.jsx`, { page: '/gematria' });
const structure = from('src/components/number2029/NumberStructures2029.jsx', { page: '/gematria' });
const homeNews = from(`${EXPERIENCE}HomeSince.jsx`, { page: '/' });
const homeFront = from(`${EXPERIENCE}HomeFront337.jsx`, { page: '/' });
const homeTrends = from('src/components/gauges2029/HomeTrends337.jsx', { page: '/' });
const library = from('src/pages/PublicLibraryContinuity2029Page.jsx', { page: '/codes' });
const cipher = from('src/pages/PublicLibraryContinuity2029Page.jsx', { page: '/codes/:slug' });
const reading = from('src/pages/PublicContinuity2029Page.jsx', { page: '/or-geula' });
const history = from('src/pages/PublicHistory2029Page.jsx', { page: '/timeline' });
const archive = from('src/pages/PublicArchive2029Page.jsx', { page: '/archive' });
const findings = from('src/pages/PublishedFindings2029Page.jsx', { page: '/findings' });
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
const five = from(`${EXPERIENCE}DimensionFiveEntrance.jsx`, { page: '/2029/posts?series=dimension-five' });
const fiveFilm = from(`${EXPERIENCE}DimensionFiveFilm.jsx`, { inside: 'dimension.film', closed: true });
const fiveRooms = from('src/components/admin2029/AdminDimensionFiveRooms2029.jsx', { page: '/admin?gate=content', closed: true });
const book = from('src/pages/Books2029Page.jsx', { page: '/book/:slug' });
const ties = from('src/components/books2029/royal/library/LibraryRelations.jsx', { page: '/books?view=relations' });
const shelves = from('src/pages/RoyalLibrary2029Page.jsx', { page: '/books' });
const entrance = from('src/pages/BookEntrancePage.jsx', { page: '/book/:slug' });
const part = from('src/pages/BookPartPage.jsx', { page: '/book/:slug' });
const leaf = from('src/components/books2029/royal/PrintLeaf.jsx', { page: '/book/:slug' });
const inBook = from('src/pages/BookReader2029Page.jsx', { page: '/book/:slug' });
const talk = from('src/components/community2029/CommunityLive2029.jsx', { page: '/community' });
const spaces = from('src/components/community2029/CommunitySpacesBar.jsx', { page: '/community?view=stream', closed: true });
const share = from('src/components/ShareActions.jsx', { inside: 'share.open' });
const shareMore = from(`${EXPERIENCE}ShareMore2029.jsx`, { inside: 'share.open' });
const here = from(`${EXPERIENCE}SurfaceContextRail2029.jsx`, { inside: 'here.open', closed: true });
const hereCommunity = from(`${EXPERIENCE}HereCommunity2029.jsx`, { inside: 'here.open', closed: true });

export const PAGE_ACTIONS = Object.freeze([
  homeTrends('trends.all', 'לכל המגמות'),
  homeTrends('trends.open', '{מספר} {ביטוי}', '{מספר} {ביטוי}', many),
  homeTrends('trends.number', 'לדף המספר {מספר}', 'לדף המספר {מספר}', { inside: 'trends.open' }),
  homeTrends('trends.close', 'סגירה', 'סגירה', { inside: 'trends.open' }),
  homeTrends('trends.retry', 'לנסות שוב', 'לנסות שוב', { inside: 'trends.open', closed: true }),
  homeTrends('trends.lead', '{ביטוי}', '{ביטוי}', { inside: 'trends.open', many: true, closed: true }),
  homeNews('updates.together', '{פריטים מאותו סוג}', '{פריטים מאותו סוג}', many),
  homeNews('updates.all', 'פתח עוד'),
  homeFront('updates.unit', 'הצג עוד'),
  homeNews('updates.resume', 'להמשיך', 'להמשיך מהמקום האחרון'),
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
  // the running bar of every page (ZURIEL 28.12.2026): a press holds the line so it can be read
  ticker('ticker.hold', '', 'עצירת הפס הרץ'),
  // the footer of every page: the four groups, and the full list of the open one
  footer('footer.group', '{group}', '{group}', many),
  footer('footer.more', '{list}', '{list}', many),
  // one button for updates (ZURIEL 29.12.2026): in the footer of every page and in the notice on the Home
  from(`${EXPERIENCE}JoinUpdates2029.jsx`, { page: '/' })('updates.join', 'הרשמה לעדכונים', 'הרשמה לעדכונים', { opens: 'panel', many: true }),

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
  spaces('talk.space', '{מרחב}', 'מרחב {שם}', many),
  spaces('talk.spaces', 'מרחבי הקהילה'),
  from('src/components/community2029/RoyalT6Front2029.jsx', { page: '/community?view=stream', closed: true })('talk.clock', 'שעון הפעילות'),
  shelves('books.shelves', 'הספרים'),
  shelves('books.relations', 'קשרים וגילויים'),
  shelves('books.lead', 'על הספר', 'על הספר', { opens: 'panel' }),
  shelves('books.search', 'לחפש'),
  shelves('books.book', '{book}', '{book}', { ...many, opens: 'panel' }),
  ties('books.subject', '{subject}', '{subject}', many),
  ties('books.map', '{book}', '{book}', many),
  ties('books.printed', '{book}', '{subject} בצילום של {book}, עמוד {page}', { ...many, closed: true, opens: 'panel' }),
  ties('books.lines', 'כל {number} השורות', 'כל {number} השורות', closed),
  ties('books.waiting', '{page}', '{book}, עמוד {page}', { ...many, closed: true, opens: 'panel' }),
  ties('books.cited', '{book}, {page}', '{book}, {page}', { ...many, opens: 'panel' }),
  shelves('books.manage', 'תצוגת ניהול', 'תצוגת ניהול', closed),
  entrance('book.read', 'להתחיל לקרוא'),
  entrance('book.rooms', 'לחדרי המחקר'),
  entrance('book.journey', 'למסע שיוצא מן הספר'),
  entrance('book.scan', 'לראות את הדפוס', 'לראות את הדפוס', { opens: 'panel' }),
  entrance('book.part', '{שם החלק}', '{שם החלק}', many),
  entrance('book.back', 'להיכל הספרים'),
  part('book.print', 'לראות את הדפוס', 'לראות את הדפוס', { opens: 'panel' }),
  part('book.find', '', 'חיפוש בתוך {הספר}'),
  part('book.deep', 'להעמיק בסעיף', 'להעמיק בסעיף', many),
  part('book.readings', 'הבדלי נוסח בסעיף', 'הבדלי נוסח בסעיף', many),
  leaf('book.leaf', 'להגדיל', 'עמוד {page}, לפתוח בגדול', { ...many, opens: 'panel' }),
  part('book.retry', 'לנסות שוב', 'לנסות שוב', { ...many, ...closed }),
  part('book.page', 'עמוד {page}', 'עמוד {page}', { ...many, opens: 'panel' }),
  part('book.compare', 'להשוות לעמוד {page}', 'להשוות לעמוד {page} במהדורה', { ...many, ...closed }),
  part('book.found', '{page}', 'עמוד {page}', { ...many, ...closed }),
  inBook('book.contents', 'לתוכן הספר'),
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

  // "מימד חמש": the gate (on its page, on the Home shelf and in its Posts), the newest video, the latest ones and the five rooms
  five('dimension.newest', '{title}', '{title}', { opens: 'page' }),
  five('dimension.item', '{title}', '{title}', { ...many, opens: 'page' }),
  five('dimension.entrance', 'לראות את המשיח שבתוכך. להחיות אותו.', 'לראות את המשיח שבתוכך. להחיות אותו.', { page: '/', opens: 'page' }),
  five('dimension.room', '{letter} {room}', '{room}', { ...many, opens: 'page' }),
  five('dimension.all', 'הסרטונים האחרונים', 'הסרטונים האחרונים', { opens: 'page' }),
  five('dimension.chapters', 'מעבר לכוכבים: הפרקים לפי הסדר', 'מעבר לכוכבים: הפרקים לפי הסדר', { opens: 'page' }),
  five('dimension.retry', 'לנסות שוב', 'לנסות שוב', closed),
  five('dimension.film', 'לצפייה בסרט הפתיחה', 'לצפייה בסרט הפתיחה', { ...closed, opens: 'panel' }),
  fiveFilm('dimension.close', 'חזרה'),
  fiveFilm('dimension.filmroom', '{letter} {room}', '{room}', { ...many, opens: 'page' }),
  fiveRooms('dimension.assign', 'שמירה', 'שמירה', many),
]);

const HOOKS = new Map([...FRAME_ACTIONS, ...PAGE_ACTIONS].map((entry) => [entry.id, entry.hook]));

/** Any registered action on the open page (or inside a locator), found by its identity and not by its wording. A `many` action returns all its items. */
export function siteAction(scope, id) {
  const hook = HOOKS.get(id);
  if (!hook) throw new Error(`Unknown site action: ${id}`);
  return scope.locator(hook).filter({ visible: true });
}
