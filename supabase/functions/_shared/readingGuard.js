// Truth guard for AI reading prose, shared by any AI surface (number page today; Raziel may reuse it). Pure: no I/O.
// It removes what a model may not assert on its own: a claim about a verse or a source, a quotation that is not in the supplied material, and a digit sum
// it worked out in words. What the server supplied (canonical verses, research definitions) stays quotable.
const RG_BARE = (v) => String(v ?? "").normalize("NFD").replace(/[\u0591-\u05C7]/g, "").replace(/[^\u05D0-\u05EA0-9]+/g, " ").trim();
const RG_SOURCE = /(?<![\u05D0-\u05EA])[ובשהלמכ]{0,3}(?:פסוק|פסוקים|הכתוב|שנאמר|מדרש|גמרא|תלמוד|זוהר|חז["״]ל|רז["״]ל)(?![\u05D0-\u05EA])|(?<![\u05D0-\u05EA])(?:נאמר|כתוב) ב(?=[\u05D0-\u05EA"״])/u;
const RG_QUOTED = /["״“]([^"״“”]{2,200})["״”]/gu;
const RG_MARK = /\{([א-ה])\}/g;
const RG_DIGIT = "(?:אחת|אחד|שתיים|שניים|שלוש|שלושה|ארבע|ארבעה|חמש|חמישה|שש|שישה|שבע|שבעה|שמונה|תשע|תשעה)";
const RG_PAIR = new RegExp(`(?<![\\u05D0-\\u05EA])${RG_DIGIT}\\s+ועוד\\s+${RG_DIGIT}(?![\\u05D0-\\u05EA])`, "gu");
const RG_SUM_NAME = /(?:חיבור|סכום|צירוף)\s+(?:ה)?ספרות/u;

// `verses`: the supplied verses ({mark, text}). `known`: the rest of the supplied material. A sentence about a source stays only when it cites a supplied
// verse by its mark, or quotes at least three words of it. Any quotation of three words or more must appear in the supplied material.
export function unsupportedSourceClaim(sentence, verses = [], known = "") {
  const text = String(sentence ?? "");
  const marks = [...text.matchAll(RG_MARK)].map((m) => m[1]);
  if (marks.some((mark) => !verses.some((v) => v.mark === mark))) return true;
  const quotes = [...text.matchAll(RG_QUOTED)].map((m) => RG_BARE(m[1])).filter((q) => q.split(" ").length >= 3);
  const within = (pool, q) => pool.some((p) => ` ${RG_BARE(p)} `.includes(` ${q} `));
  if (quotes.some((q) => !within([...verses.map((v) => v.text), known], q))) return true;
  if (!RG_SOURCE.test(text)) return false;
  return !marks.length && !quotes.some((q) => within(verses.map((v) => v.text), q));
}

export function computedSumClaim(sentence, known = "") {
  const text = String(sentence ?? ""), pool = ` ${RG_BARE(known)} `;
  const pairs = [...text.matchAll(RG_PAIR)].map((m) => RG_BARE(m[0]));
  if (pairs.length) return pairs.some((p) => !pool.includes(` ${p} `));
  return RG_SUM_NAME.test(text) && !/\d\s*\+\s*\d/.test(String(known)) && !String(known).match(RG_PAIR);
}
