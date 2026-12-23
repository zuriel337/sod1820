// Functional identities for guidance. Guidance says WHAT it means (an id); resolve.js finds WHERE it is drawn today.
// Frame and research actions come from the site's one action registry (scripts/lib/frameActions2029.mjs, written into
// docs/site-action-map-2029.json). This file adds only the content controls guidance points at, in the same shape,
// to move into that registry if the amendment is approved. It is not a second action map.
//
// rev goes up when a capability changes meaning, behaviour or permission; a lesson step names the rev it was written for.
// flag is the site_flags key that governs it; availability is read only through the canonical resolver.
// marks are how to recognise the control; [data-action-id="<id>"] is always tried first and survives any redesign.
import { FRAME_ACTIONS } from "../../../scripts/lib/frameActions2029.mjs";

const FRAME_META = {
  "gematria.open": { flag: "lock_number", summary: "פותחת את חלונית המספר והמחשבון" },
  "raziel.open": { flag: "lock_raziel_site" },
  "now.open": { summary: "מראה מה חדש באתר" },
  "more.open": { summary: "פותחת את כל השערים והאזור האישי" },
  "nav.world": { flag: "lock_world" },
  "nav.heichal": { flag: "lock_heichal" },
  "nav.books": { flag: "lock_books" },
  "nav.els": { flag: "lock_els" },
  "research.save": { flag: "lock_number", summary: "שומרת את הפריט באוסף שלכם, אחרי כניסה" },
};

const fromFrame = FRAME_ACTIONS.map(a => ({
  id: a.id, name: a.name, shown: a.shown, owners: [a.owner], marks: [a.hook], closed: a.closed === true,
  flag: null, rev: 1, summary: a.name, fromActionMap: true, ...FRAME_META[a.id],
}));

const content = (id, name, owners, marks, more = {}) =>
  ({ id, name, shown: "", owners, marks, closed: false, flag: null, rev: 1, summary: name, fromActionMap: false, ...more });

const X = "src/components/experience2029";
const P = "src/pages";
const CALC = "src/components/gematria2029/CalculatorDiamond2029.jsx";
const STAGE = "src/components/number2029/FusionNumberStage2029.jsx";
const LIBRARY = `${P}/PublicLibraryContinuity2029Page.jsx`;
const ELS = `${X}/ElsNativeClassic2029.jsx`;
const HALL = "src/components/heichal/royal20/Hall.jsx";
const GATE = "src/components/guide2029/Gate2029.jsx";
const COMMUNITY = "src/components/community2029/CommunityLive2029.jsx";

const CONTENT = [
  content("frame.island", "סרגל הארמון", [`${X}/SystemFrame2029.jsx`], [".sod29-command-island"]),
  content("page.help", "מה זה?", [`${X}/RoyalIntro2029.jsx`, `${X}/LearnMark2029.jsx`, `${X}/SystemFrame2029.jsx`],
    [".r29-palace-help > button", ".sod29-learn-mark-trigger", ".sod29-page-intro > button"], { shown: "מה זה?", summary: "פותח הסבר על החדר" }),
  content("gate.doors", "שערי ההיכרות", [GATE], [".g29-doors"]),
  content("own.save", "לאוסף שלי", [GATE], [".g29-keep button"], { shown: "לאוסף שלי", summary: "שומרת את המילה במכשיר הזה" }),
  content("own.field", "השדה שלכם", [GATE], [".g29-own"]),
  content("calculator.input", "שדה החישוב", [`${P}/CalculatorPro2029Page.jsx`], ["#calculator-pro-input"]),
  content("calculator.method.regular", "שיטת רגיל", [CALC], ["button.chip[data-calc-cp='meth'][data-m='רגיל']"]),
  content("calculator.method.filled", "שיטת מילוי", [CALC], ["button.chip[data-calc-cp='meth'][data-m='מילוי']"]),
  content("number.head", "ראש דף המספר", [`${P}/Number2029Page.jsx`, STAGE], ["#number-now h1", "#number-now", ".sod29-number-page"], { flag: "lock_number" }),
  content("number.methods", "כל שיטות החישוב", [STAGE], ["button.rf-count", ".r29-chip.rf-tile"], { flag: "lock_number" }),
  content("number.equal", "ביטויים שווים", [STAGE], [".rf-around"], { flag: "lock_number" }),
  content("cipher.matrix", "המטריצה", [LIBRARY], [".public-library29-matrix-slot"]),
  content("cipher.rating", "דירוג המנוע", [LIBRARY], [".public-library29-quality"]),
  content("cipher.matrix.enter", "כניסה למטריצה", [LIBRARY], [".public-library29-matrix-entry"], { shown: "כניסה למטריצה" }),
  content("cipher.search.input", "מילה או ביטוי", [ELS], ["#els29-query input"], { flag: "lock_els" }),
  content("cipher.search.run", "חפש בתורה", [ELS], ["#els29-query button[type='submit']"], { shown: "חפש בתורה", flag: "lock_els", summary: "מחפשת את המילה בתורה, בלי לשמור ובלי לפרסם" }),
  content("books.shelf", "מדף הספרים", ["src/components/books2029/BooksLibraryCards2029.jsx", LIBRARY], ["#books29-card-ahavat-title", ".sod29-section"], { flag: "lock_books" }),
  content("books.card.ahavat", "אהבת תורה", ["src/components/books2029/BooksLibraryCards2029.jsx"], ["#books29-card-ahavat-title"], { flag: "lock_books" }),
  content("heichal.wings", "אגפי ההיכל", [HALL], ["#hall21", "[data-wing]"], { flag: "lock_heichal" }),
  content("heichal.search", "חיפוש בהיכל", [HALL], [".find21 input"], { flag: "lock_heichal" }),
  content("community.stories", "סטורי אור הגאולה", [`${X}/OrGeulaSourceShortcut2029.jsx`], [".og29-rail"]),
  content("community.search", "חיפוש בשיחות", [COMMUNITY], [".sod29-community-search"]),
  content("community.sort", "סדר השיחות", [COMMUNITY], [".sod29-community-stream-sort"]),
  content("community.feed", "השיחות", [COMMUNITY], [".sod29-community-feed-controls", ".sod29-community-main"]),
  content("world.findings", "אוצר המלוכה", ["src/components/research/WorldOrbitFindings2029.jsx"], [".sod29-treasury-title"], { flag: "lock_world" }),
];

export const TARGETS = Object.freeze(Object.fromEntries([...fromFrame, ...CONTENT].map(t => [t.id, Object.freeze(t)])));

export function parseRef(value) {
  const match = /^([a-z0-9]+(?:\.[a-z0-9]+)+)@(\d+)$/.exec(value || "");
  return match ? { id: match[1], rev: Number(match[2]) } : null;
}

// Steps written for an older version of their capability. An empty list is the contract.
export function staleRefs(lessons, targets = TARGETS) {
  return Object.entries(lessons).flatMap(([lesson, l]) => l.steps.map((step, i) => {
    if (!step.target) return null;
    const ref = parseRef(step.target);
    const target = ref && targets[ref.id];
    return target && target.rev === ref.rev ? null : { at: `${lesson}.${i + 1}`, ref: step.target, current: target ? `${target.id}@${target.rev}` : null };
  }).filter(Boolean));
}
