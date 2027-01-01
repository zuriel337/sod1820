// Fixed identity for the actions of the palace frame and the research row (package 15, first scope). The actions of the pages are in
// pageActions2029.mjs, in the same shape (second scope).
//
// One action, five separate fields:
//   id      - never changes when a word, an icon or a colour changes
//   shown   - what the visitor reads on the control today
//   name    - what a screen reader says today
//   textKey - the key a translation will use (no translation layer reads it yet)
//   owner   - the component that draws the control
// `hook` is how a check finds the control. It uses the mark the component already carries (its icon, tile or destination), never its wording, so
// nothing is added to what a visitor downloads. A check asks for the id: frameAction(page, 'gematria.open').
//
// `closed: true` - the public build shows it closed on purpose. `closed: 'release'` - a release flag decides, so a check only looks for it.
//
// This is not a second list of actions: scripts/map-site-actions-2029.mjs writes it into docs/site-action-map-2029.json, the one action map.

const FRAME = 'src/components/experience2029/SystemFrame2029.jsx';
const TOPBAR = 'src/components/experience2029/RoyalShellBar2029.jsx';
const RESEARCH = 'src/components/experience2029/ResearchActions2029.jsx';
const PLACE = 'src/components/palaceNav2029/PalaceThread2029.jsx';
const MORE = 'src/components/experience2029/MorePanel2029.jsx';
const bar = '.sod29-command-island';
const nav = '.sod29-sidebar .sod29-nav';
const icon = (scope, name, tag = 'button') => `${scope} ${tag}:has([data-icon-name="${name}"])`;
export const action = (id, shown, name, owner, hook, more = {}) => Object.freeze({ id, shown, name, textKey: `action.${id}`, owner, on: 'both', opens: null, inside: null, ...more, hook });

export const FRAME_ACTIONS = Object.freeze([
  // the top bar
  action('menu.open', '', 'פתח ניווט', FRAME, '.sod29-header .sod29-mobile-menu-trigger', { on: 'phone', opens: 'panel' }),
  action('home.open', '', 'סוד 1820 כי לה׳ המלוכה · בית', FRAME, '.sod29-header .sod29-header-crown', { opens: 'page' }),
  action('search.open', '', 'חיפוש באתר', FRAME, '.sod29-header .sod29-header-search', { on: 'desktop', opens: 'panel' }),
  action('display.open', 'תצוגה ונגישות', 'תצוגה ונגישות', FRAME, '.sod29-header .rs-display', { opens: 'panel' }),
  action('surprise.open', '', 'הפתיעו אותי', TOPBAR, '.sod29-header .rs-die', { opens: 'page' }),
  action('personal.open', 'התחברות', 'התחברות לאזור האישי', FRAME, '.sod29-header .sod29-header-workspace', { opens: 'panel' }),
  // where I am in the palace: the name opens the map, the lit word of the golden thread opens the small menu of the branch
  action('place.map', '{place}', 'אתם ב{place}. פתיחת מפת הארמון', PLACE, '.sod29-header-leading .kg-namebar', { opens: 'panel' }),
  action('place.menu', '{place}', '{place}, אתם כאן. החדרים שליד', PLACE, '.kg-thread ol button[aria-controls="kg-drop"]', { opens: 'menu' }),
  // the bottom bar
  action('here.open', 'כאן', 'כאן · לחברים רשומים', FRAME, `${bar} .sod29-dock-here`, { opens: 'panel' }),
  action('gematria.open', 'גימטריה', 'גימטריה · מספר, ביטוי ושיטות חישוב', FRAME, `${bar} .sod29-dock-gimatria`, { opens: 'panel' }),
  action('raziel.open', 'רזיאל', 'רזיאל · בבנייה', FRAME, `${bar} .sod29-raziel-orb`, { opens: 'panel', closed: true }),
  action('now.open', 'עכשיו', 'עכשיו', FRAME, icon(bar, 'now'), { opens: 'panel' }),
  action('more.open', 'עוד', 'עוד · פעולות, כלים, חיפוש ואזור אישי', FRAME, icon(bar, 'tools'), { opens: 'panel' }),
  // the side menu of a wide screen
  action('nav.home', 'בית', 'בית', FRAME, icon(nav, 'home', 'a'), { on: 'desktop', opens: 'page' }),
  action('nav.world', 'העולם · בשיפוצים', 'העולם · בשיפוצים', FRAME, icon(nav, 'world'), { on: 'desktop', opens: 'page', closed: true }),
  action('nav.heichal', 'היכל', 'היכל', FRAME, `${nav} :is(a,button):has([data-icon-name="heichal"])`, { on: 'desktop', opens: 'page', closed: 'release' }),
  action('nav.posts', 'פוסטים', 'פוסטים', FRAME, icon(nav, 'posts', 'a'), { on: 'desktop', opens: 'page' }),
  action('nav.community', 'קהילה', 'קהילה', FRAME, icon(nav, 'community', 'a'), { on: 'desktop', opens: 'page' }),
  action('nav.calculator', 'מחשבון גימטריה', 'מחשבון גימטריה', FRAME, icon(nav, 'calculator', 'a'), { on: 'desktop', opens: 'page' }),
  action('nav.books', 'ספרים ומקורות', 'ספרים ומקורות', FRAME, icon(nav, 'books', 'a'), { on: 'desktop', opens: 'page' }),
  action('nav.study', 'בית המדרש', 'בית המדרש', FRAME, icon(nav, 'study', 'a'), { on: 'desktop', opens: 'page' }),
  action('nav.els', 'ELS · הצופן התנ״כי', 'ELS · הצופן התנ״כי', FRAME, icon(nav, 'els', 'a'), { on: 'desktop', opens: 'page' }),
  action('nav.issue', '', 'דווח על בעיה', FRAME, icon('.sod29-sidebar .sod29-rail-utilities', 'issue'), { on: 'desktop', opens: 'panel' }),
  action('nav.personal', '', 'האזור האישי שלי', FRAME, '.sod29-sidebar .sod29-sidebar-workspace', { on: 'desktop', opens: 'panel' }),
  action('nav.all', '', 'פתח את כל מדורי האתר', FRAME, '.sod29-sidebar .sod29-rail-toggle', { on: 'desktop' }),
  // the tiles of "more"
  ...[['share', 'שיתוף מה שמוצג כאן'], ['number', 'גימטריה'], ['search', 'חיפוש בכל האתר'], ['actions', 'פעולות'], ['tools', 'כלים'], ['personal', 'כניסה']]
    .map(([tile, shown]) => action(`more.${tile}`, shown, shown, MORE, `[role=dialog] [data-royal-tile="${tile}"]`, { inside: 'more.open', opens: 'panel' })),
  action('more.display', 'תצוגה ונגישות', 'תצוגה ונגישות', MORE, icon('[role=dialog]', 'settings'), { inside: 'more.open', opens: 'panel' }),
  // the tabs of "now"
  action('now.world', 'בעולם', 'עכשיו · בעולם', FRAME, '[role=dialog] .sod29-now-tab.is-world', { inside: 'now.open' }),
  action('now.mine', 'בשבילי', 'עכשיו · בשבילי', FRAME, '[role=dialog] .sod29-now-tab.is-me', { inside: 'now.open' }),
  action('now.raziel', 'רזיאל · נעול', 'עכשיו · רזיאל · נעול', FRAME, '[role=dialog] .sod29-now-tab.is-rz', { inside: 'now.open', closed: true }),
  // the research row of the number page
  action('research.save', 'שמירה', 'שמירה לאזור האישי', RESEARCH, '.research337 [data-save-action="save"]', { page: '/number/533' }),
  action('research.add', 'למחקר', 'למחקר', RESEARCH, icon('.research337', 'research'), { page: '/number/533' }),
  action('research.pin', 'הצמדה', 'הצמדה', RESEARCH, '.research337 > button[aria-pressed]:not(:has([data-icon-name]))', { page: '/number/533' }),
  action('research.share', 'שיתוף', 'שיתוף', RESEARCH, '.research337 .sod29-finding-share-button', { page: '/number/533', opens: 'panel' }),
  action('research.calculator', 'מחשבון', 'מחשבון', RESEARCH, '.research337 [data-research-calculator]', { page: '/number/533', opens: 'panel' }),
]);

const BY_ID = new Map(FRAME_ACTIONS.map((entry) => [entry.id, entry]));

/** The control of an action on the open page, found by its identity and not by its wording. */
export function frameAction(page, id) {
  const entry = BY_ID.get(id);
  if (!entry) throw new Error(`Unknown frame action: ${id}`);
  return page.locator(entry.hook).filter({ visible: true });
}
