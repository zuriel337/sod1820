// One card for each method: what it is, where the book does it, what goes in, the steps one by one, what comes out, how chance is measured, and the
// limit. Written so that someone who never saw the code can run it by hand or write it again (that was tried: see METHODS_LAB_PHASE2).
// A card is a candidate and nothing more: candidateOf() is the record it would become after the owner's approval, and nothing writes it.
import { VERSION } from "./model.js";
import { METHODS, STATES } from "./study.js";
export const SOURCE = "book:hebrewbooks:5635", KEY = id => `ahavat-torah:${id}`;
const REST = {
  sieve: ["מניין של מילה לפי כלל כתוב, עם רשימה גלויה של מה שהוצא.", ["בוחרים מילה, טקסט וכלל: צורה מדויקת, או גם עם תחיליות ו׳ ב׳ כ׳ ל׳ מ׳ ה׳ ש׳.", "אוספים כל מקום שהכלל תופס.", "מוציאים צורה או מקום, וכותבים כל הוצאה.", "סופרים מה שנשאר, ומחשבים כמה מניינים שונים אפשר לקבל אם ההוצאות חופשיות."], "כמה מניינים שונים אפשר לקבל בהוצאות אחרות.", "count_with_rule"],
  column: ["היחידה שבה מילה או אות מרוכזת יותר מן הרגיל.", ["מחלקים את הטקסט ליחידות: פרשות, פרקים או עמודים.", "סופרים בכל יחידה.", "מחשבים כמה היה צפוי לפי אורך היחידה.", "מדווחים על היחידה עם היחס הגבוה, ועל היחידות שבהן אין אף מופע."], "מופעים מפוזרים באקראי לפי אורך היחידות.", "distribution"],
  vocabulary: ["כמה מילים שונות יש בקטע, ביחס לאורכו.", ["לוקחים קטע רצוף.", "סופרים כל צורה כתובה פעם אחת.", "משווים לקטעים אחרים באותו מספר מילים, באותו טקסט."], "קטעים אחרים באותו אורך.", "count_distinct"],
  nth: ["מה עומד במקום ה־N, כשסופרים מן ההתחלה.", ["בוחרים מה סופרים: שמות ה׳, פסוקים או מילים.", "סופרים מתחילת הטקסט ועוצרים ב־N.", "מביאים את מה שעומד שם."], "אותו מספר בטקסט שסדרו עורבב.", "address"],
  centre: ["הפריט שעומד באמצע.", ["בוחרים מה מונים: אותיות, מילים, פסוקים או מילים כפולות.", "כותבים את כל הפריטים לפי הסדר.", "לוקחים את האמצעי; כשהמניין זוגי, את שני האמצעיים."], "אין. תמיד יש אמצע.", "median"],
  absence: ["אילו אותיות אינן בקטע, וכמה זה נדיר.", ["לוקחים קטע רצוף.", "סופרים את 22 האותיות, אות סופית עם הרגילה.", "לכל אות חסרה: כמה היה צפוי לפי שכיחותה בספר.", "מוצאים את הקטע הארוך ביותר בספר בלי האות הזאת.", "בודקים בכמה קטעים באותו אורך היא חסרה."], "כל הקטעים באותו אורך; ולקטע הארוך: אותם פסוקים בסדר מעורבב.", "missing_symbol"],
  silence: ["הקטע הארוך ביותר שבו מילה אינה נאמרת.", ["אוספים את מקומות המילה.", "מודדים את המרחק באותיות בין כל שני מופעים סמוכים.", "לוקחים את הארוך ביותר.", "משווים ליחס של שאר המילים השכיחות."], "שאר המילים השכיחות באותו טקסט.", "longest_gap"],
  formula: ["הפריט ברשימה שנאמר אחרת.", ["לוקחים קטע שחוזר על נוסח, או מילים שפותחות כל פריט.", "חותכים לפריטים.", "מוצאים מילים שחוזרות ברוב הפריטים.", "מסמנים באיזה פריט כל אחת מהן חסרה.", "בסריקה של ספר שלם: לכל נוסח של 2–4 מילים שבא 12 פעמים ומעלה, מה המילה הבאה הרגילה, ואיפה באה אחרת."], "כמה מילים חוזרות בקטעים אחרים באותו אורך; ולמקום החריג: החלפת סדר הפריטים.", "odd_one_out"],
  compare: ["ההבדלים בין שתי הופעות של אותו דבר.", ["לוקחים שני קטעים.", "מיישרים מילה מול מילה כך שמספר השינויים הקטן ביותר.", "מפרידים: אותו כתיב, חסר ויתר, מילה אחרת, מילה שנוספה.", "בסדרה של מקבילות: סופרים כל חילוף בכל כיוון."], "שני קטעים מקריים באותו טקסט; ולכיוון החילוף: הטלת מטבע בכל מקום.", "alignment"],
  census: ["האם החלקים עולים לסכום שכתוב.", ["קוראים את המספרים שכתובים במילים.", "מוציאים גילאים (מספר שאחריו ״שנה״).", "מחברים.", "משווים לסכום שהכתוב אומר, ורושמים פער."], "אותם מספרים, מעורבבים בין המקומות באותו ספר.", "stated_total"],
  voices: ["כמה מילים אומר כל דובר.", ["מזהים כותרות דיבור: ״ויען… ויאמר״.", "כל מילה הולכת לדובר אחד.", "מחברים לכל דובר, ובודקים שהכול נסגר למניין הספר."], "אין. זו חלוקה שלמה.", "partition"],
  steps: ["מילה שחוזרת במרחקים שווים.", ["אוספים את מקומות המילה.", "מודדים מרחק במילים בין מופע למופע.", "מוצאים את הרצף הארוך ביותר של אותו מרחק."], "אותם מרחקים בסדר מעורבב; ובסריקת פרקים: פסוקי הפרק בסדר מעורבב.", "equal_interval"],
  edges: ["יחידות שנפתחות ונסגרות באותה מילה.", ["מחלקים לפסוקים או לפרקים.", "משווים מילה ראשונה לאחרונה.", "מביאים את כל המקומות."], "אותן התחלות עם סופים מעורבבים.", "ring"],
  span: ["כמה פסוקים, מילים ואותיות יש בקטע.", ["לוקחים קטע רצוף.", "סופרים פסוקים, מילים ואותיות.", "מחפשים בקטע מילה שזה הערך שלה."], "אותו מניין מול פרקים אחרים.", "count_span"],
  layers: ["חילוק מניין במספר.", ["לוקחים מניין ומספר.", "מחלקים, ורושמים קומות שלמות ושארית."], "אחת לכל N מספרים מתחלקת גם סתם.", "numeric_op"],
  building: ["קטעים שנבחרו ומתחברים למספר.", ["בוחרים יחידות ויעד.", "מחברים.", "סופרים כמה בחירות מגיעות ליעד ולשכניו."], "מספר הבחירות שמגיעות ליעד הסמוך.", "target_sum"],
};
export function cardOf(method) {
  const [define, steps, control, family] = REST[method.id];
  return { key: KEY(method.id), version: Number(VERSION), title: method.title, question: method.ask, define, family, kind: method.kind, state: method.state, verdict: STATES[method.state], source: { ref: `${SOURCE}#p${method.sheet}`, pages: method.page, did: method.did }, input: method.needs, steps, output: method.gives, control, limit: method.limit, parallel: method.parallel, examples: { book: method.book, fresh: method.fresh }, home: method.home };
}
export const CARDS = METHODS.map(cardOf);
/** The observation a true method would become, after approval (Research Intake §6.8, §8). Arithmetic and target sums have none. */
export function candidateOf(card) {
  if (["numeric_op", "target_sum"].includes(card.family)) return null;
  return { kind: "observation", status: "candidate", engine_verified: false, statement: `שיטת מחקר בספר אהבת תורה: ${card.title}. ${card.define}`, source: "book", source_ref: card.source.ref, privacy_scope: "private", meta: { ext: { procedure: { key: card.key, version: card.version, family: card.family, steps: card.steps, input: card.input, output: card.output, control: card.control, limit: card.limit } } } };
}
