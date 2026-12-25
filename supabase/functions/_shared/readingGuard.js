// Truth guard for AI reading prose, shared by any AI surface (number page today; Raziel may reuse it). Pure: no I/O.
// It removes what a model may not assert on its own: a claim about a verse or a source, and a sum it worked out in words.
const RG_BARE = (v) => String(v ?? "").normalize("NFD").replace(/[\u0591-\u05C7]/g, "").replace(/[^\u05D0-\u05EA0-9]+/g, " ").trim();
const RG_SOURCE = /(?<![\u05D0-\u05EA])[ובשהלמכ]{0,3}(?:פסוק|פסוקים|הכתוב|שנאמר|מדרש|גמרא|תלמוד|זוהר|חז["״]ל|רז["״]ל)(?![\u05D0-\u05EA])|(?<![\u05D0-\u05EA])(?:נאמר|כתוב) ב(?=[\u05D0-\u05EA"״])/u;
const RG_QUOTED = /["״“]([^"״“”]{2,200})["״”]/gu;
const RG_DIGIT = "(?:אחת|אחד|שתיים|שניים|שלוש|שלושה|ארבע|ארבעה|חמש|חמישה|שש|שישה|שבע|שבעה|שמונה|תשע|תשעה)";
const RG_SUM = new RegExp(`(?:חיבור|סכום|צירוף)\\s+(?:ה)?ספרות|(?<![\\u05D0-\\u05EA])${RG_DIGIT}\\s+ועוד\\s+${RG_DIGIT}(?![\\u05D0-\\u05EA])`, "u");

// A sentence about a source stays only when it quotes words that appear, as written, in a verse the server took from the canonical text. An expression
// from the request is not a verse, so with no supplied verses every such sentence goes.
export function unsupportedSourceClaim(sentence, verses = []) {
  const text = String(sentence ?? "");
  if (!RG_SOURCE.test(text)) return false;
  const pool = verses.map((v) => ` ${RG_BARE(v)} `);
  const quotes = [...text.matchAll(RG_QUOTED)].map((m) => RG_BARE(m[1])).filter((q) => q.split(" ").length >= 3); // two words are a phrase, not a quotation
  return !quotes.length || !quotes.every((q) => pool.some((v) => v.includes(` ${q} `)));
}
export const computedSumClaim = (sentence) => RG_SUM.test(String(sentence ?? ""));
