// Truth guard for AI reading prose, shared by any AI surface (number page today; Raziel may reuse it). Pure: no I/O.
// It removes what a model may not assert on its own: a claim about a verse or a source, a quotation that is not in the supplied material, and a digit sum
// it worked out in words. What the server supplied (canonical verses, research definitions) stays quotable.
const RG_BARE = (v) => String(v ?? "").normalize("NFD").replace(/[\u0591-\u05C7]/g, "").replace(/[^\u05D0-\u05EA0-9]+/g, " ").trim();
const RG_SOURCE = /(?<![\u05D0-\u05EA])[ובשהלמכ]{0,3}(?:פסוק|פסוקים|הכתוב(?!\s+ב(?:ביטוי|משולש|תוך)(?![\u05D0-\u05EA]))|שנאמר|מדרש|גמרא|תלמוד|זוהר|חז["״]ל|רז["״]ל)(?![\u05D0-\u05EA])|(?<![\u05D0-\u05EA])(?:נאמר|כתוב) ב(?!(?:ה|ו|הם|הן|תוכה|תוכו|תוך|ביטוי|משולש)(?![\u05D0-\u05EA]))(?=[\u05D0-\u05EA"״])/u;
// Every pair is matched, a one-letter term included, so the next pair starts where it should. Gershayim inside an abbreviation are not a quotation mark.
const RG_QUOTED = /["״“]([^"״“”]{1,200})["״”]/gu;
const RG_GERSHAYIM = /(?<=[\u05D0-\u05EA])["״](?=[\u05D0-\u05EA](?![\u05D0-\u05EA"״]))/gu;
// When the answer cites verses, two mentions without a mark stay: a lead-in that ends with a colon, and the cited verses in the plural (their exact text is
// on screen). "The verse says ..." about one verse still needs its mark, and an attribution (נאמר, מדרש, a named book) always does.
const RG_PLURAL = /(?<![\u05D0-\u05EA])[ובשהלמכ]{0,3}פסוקים(?![\u05D0-\u05EA])/u;
const RG_ATTRIBUTION = /שנאמר|הכתוב(?!\s+ב(?:ביטוי|משולש|תוך)(?![\u05D0-\u05EA]))|מדרש|גמרא|תלמוד|זוהר|חז["״]ל|רז["״]ל|(?:נאמר|כתוב) ב(?!(?:ה|ו|הם|הן|תוכה|תוכו|תוך|ביטוי|משולש)(?![\u05D0-\u05EA]))|(?<![\u05D0-\u05EA])[ובשמ]{0,2}(?:בראשית|ויקרא|במדבר|דברים|יהושע|שופטים|שמואל|מלכים|ישעיה|ישעיהו|ירמיה|ירמיהו|יחזקאל|הושע|יואל|עמוס|עובדיה|יונה|מיכה|נחום|חבקוק|צפניה|חגי|זכריה|מלאכי|תהלים|תהילים|משלי|איוב|קהלת|איכה|אסתר|דניאל|עזרא|נחמיה)(?![\u05D0-\u05EA])/u;
// "every verse" of the cited ones, as long as it does not widen to the whole book.
const RG_EACH = /(?<![\u05D0-\u05EA])[ובשהלמכ]{0,3}כל\s+פסוק(?![\u05D0-\u05EA])(?!\s+(?:ב(?:תורה|תנ|מקרא)|שב))/u;
const RG_SAGES = /שנאמר|מדרש|גמרא|תלמוד|זוהר|חז["״]ל|רז["״]ל|מסורת/u;
const RG_MARK = /\{([א-ה])\}/g;
// "the verse" the reader has already been shown, as opposed to some other verse.
const RG_BACK = /(?<![\u05D0-\u05EA])(?:ו|ש|כש|וכש)?(?:ה|ב|ל|מה|שב|וב)פסוק(?:ים)?(?![\u05D0-\u05EA])(?!\s+(?:אחר|נוסף|אחרים|נוספים|שלישי)(?![\u05D0-\u05EA]))/u;
const RG_DIGIT = "(?:אחת|אחד|שתיים|שניים|שלוש|שלושה|ארבע|ארבעה|חמש|חמישה|שש|שישה|שבע|שבעה|שמונה|תשע|תשעה)";
const RG_PAIR = new RegExp(`(?<![\\u05D0-\\u05EA])${RG_DIGIT}\\s+ועוד\\s+${RG_DIGIT}(?![\\u05D0-\\u05EA])`, "gu");
const RG_SUM_NAME = /(?:חיבור|סכום|צירוף)\s+(?:ה)?ספרות/u;

// `verses`: the supplied verses ({mark, text}). `known`: the rest of the supplied material. A sentence about a source stays only when it cites a supplied
// verse by its mark, or quotes at least three words of it. Any quotation of three words or more must appear in the supplied material.
// "the verse says that…" or "promises" puts new content in its mouth: that still needs the words themselves.
const RG_SAYS = /(?<![\u05D0-\u05EA])[וש]?(?:(?:אומר|מלמד|קובע|מגלה|מעיד|רומז|מכריז)(?:ת|ים|ות)?\s+(?:לנו\s+)?(?:ש|כי(?![\u05D0-\u05EA]))|(?:מבטיח|מנבא)(?:ה|ים|ות)?(?![\u05D0-\u05EA]))/u;
export function unsupportedSourceClaim(sentence, verses = [], known = "", cited = false, intro = false, shown = false) {
  const text = String(sentence ?? "");
  const marks = [...text.matchAll(RG_MARK)].map((m) => m[1]);
  if (marks.some((mark) => !verses.some((v) => v.mark === mark))) return true;
  const quotes = [...text.replace(RG_GERSHAYIM, "").matchAll(RG_QUOTED)].map((m) => RG_BARE(m[1])).filter((q) => q.split(" ").length >= 3);
  const within = (pool, q) => pool.some((p) => ` ${RG_BARE(p)} `.includes(` ${q} `));
  if (quotes.some((q) => !within([...verses.map((v) => v.text), known], q))) return true;
  if (!RG_SOURCE.test(text)) return false;
  if (intro && !quotes.length && !RG_SAGES.test(text)) return false;
  // Commentary on a verse already on the reader's screen: the exact words are there to check it against. Quotes were checked above.
  if (shown && RG_BACK.test(text) && !RG_ATTRIBUTION.test(text) && !RG_SAYS.test(text)) return false;
  // Naming the book of a verse that stands in the answer ("שבספר במדבר") attributes nothing new.
  const books = [...new Set(verses.map((v) => String(v.ref ?? "").split(" ")[0]).filter((b) => /^[\u05D0-\u05EA]+$/.test(b)))];
  const attributed = books.reduce((t, book) => t.replace(new RegExp(`(?<![\\u05D0-\\u05EA])(?:ו|ש)?(?:שב|ב)?(?:ספר\\s+)?${book}(?![\\u05D0-\\u05EA])`, "gu"), " "), text);
  if (cited && !quotes.length && !RG_ATTRIBUTION.test(attributed) && (/:\s*$/.test(text) || RG_PLURAL.test(text) || RG_EACH.test(text))) return false;
  return !marks.length && !quotes.some((q) => within(verses.map((v) => v.text), q));
}

export function computedSumClaim(sentence, known = "") {
  const text = String(sentence ?? ""), pool = ` ${RG_BARE(known)} `;
  const pairs = [...text.matchAll(RG_PAIR)].map((m) => RG_BARE(m[0]));
  if (pairs.length) return pairs.some((p) => !pool.includes(` ${p} `));
  return RG_SUM_NAME.test(text) && !/\d\s*\+\s*\d/.test(String(known)) && !String(known).match(RG_PAIR);
}
