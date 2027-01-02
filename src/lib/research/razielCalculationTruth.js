// One calculation truth for a Raziel turn.
//
// The numeric guard only asks whether a number was supplied at all, so a model could still give a supplied number to the wrong
// word, or to another method than the one it came from. This reads the verified values of the turn (the engine profiles and the
// admitted findings of the same Result Bundle) and checks every "word = number" claim against them, by expression, method and
// method version. It never calculates. A sentence that contradicts the verified value is removed, never rewritten.

const REGULAR = "רגיל";
const STANDARD_METHODS = ["רגיל", "מסתתר", "אתבש", "אלבם", "מילוי", "סידורי", "קטן", "גדול", "ריבוע", "קדמי", "מוספר", "אתבח", "איקבכר", "הכולל"];
const MAX_WORDS = 6;

const list = (value) => Array.isArray(value) ? value : [];
const clean = (value) => String(value ?? "")
  .normalize("NFKC")
  .replace(/[\u05be־–—]/gu, " ")
  .replace(/[\u0591-\u05c7"'״׳`*_]/gu, "")
  .replace(/[^\S\n]+/gu, " ");
const key = (value) => clean(value).replace(/[\s-]+/gu, "").toLowerCase();
const methodKey = (value) => {
  const k = key(value);
  if (k === "ragil" || k === "regular") return REGULAR;
  return k.startsWith("ה") && k.length > 2 && k !== "הכולל" ? k.slice(1) : k;
};
const integer = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
};

function entryFor(truth, expression) {
  const k = key(expression);
  if (!k || !/[א-ת]/u.test(k)) return null;
  if (!truth.expressions.has(k)) truth.expressions.set(k, { label: clean(expression).trim(), methods: new Map() });
  return truth.expressions.get(k);
}

// A method the engine reported once is not overwritten by another report; two versions of a method are two methods.
function addMethod(truth, expression, method, value, version = null, label = null) {
  const number = integer(value);
  const name = methodKey(method);
  if (number == null || !name || name.startsWith("fn_")) return;
  const entry = entryFor(truth, expression);
  if (!entry) return;
  truth.methodNames.add(name);
  if (!entry.methods.has(name)) entry.methods.set(name, { label: clean(label || method).trim(), value: number, version: version ?? null });
}

function addPair(truth, expression, value) {
  const k = key(expression);
  const number = integer(value);
  if (k && /[א-ת]/u.test(k) && number != null) truth.pairs.add(`${k}=${number}`);
}

function addProfile(truth, expression, projection) {
  const named = list(projection?.model_input?.calculation_expressions).map(key);
  if (!expression || (named.length && !named.includes(key(expression)))) return;
  for (const row of list(projection?.model_input?.calculation_profile)) {
    const version = integer(row?.method_version);
    addMethod(truth, expression, row?.method_key, row?.value, version, row?.method_label);
    addMethod(truth, expression, row?.method_label, row?.value, version, row?.method_label);
    addPair(truth, expression, row?.value);
  }
}

function addFinding(truth, finding) {
  if (!finding || finding.stage === "interpretation") return;
  const verification = finding.verification || {};
  const result = verification.engine_result;
  const label = finding.subject?.label || verification.claimed_expression;
  addPair(truth, finding.subject?.label, finding.subject?.value);
  for (const fact of list(finding.evidence?.facts)) addPair(truth, fact?.label || fact?.expression, fact?.value);
  if (verification.state === "match" && result && typeof result === "object" && result.expression && result.partner) {
    addMethod(truth, result.expression, result.expression_method, result.value);
    addMethod(truth, result.partner, result.partner_method, result.value);
    addPair(truth, result.expression, result.value);
    addPair(truth, result.partner, result.value);
    return;
  }
  const value = integer(result?.value ?? (typeof result === "object" ? null : result));
  const method = verification.engine_method_tested || finding.source?.method;
  if (label && value != null) {
    addPair(truth, label, value);
    if (method) addMethod(truth, label, method, value);
  }
  for (const item of list(result?.methods)) {
    addMethod(truth, label, item?.method, item?.value);
    addPair(truth, label, item?.value);
  }
}

// `reads` are the canonical Bundle reads of this turn; `materials` is plain text that was also supplied (site facts, page facts).
/**
 * @param {{ reads?: any[], materials?: any[], asked?: any }} [input]
 */
export function buildRazielCalculationTruth({ reads = [], materials = [], asked = null } = {}) {
  const truth = { expressions: new Map(), pairs: new Set(), lines: [], methodNames: new Set(STANDARD_METHODS.map(methodKey)), asked: null };
  for (const read of list(reads)) {
    if (!read) continue;
    addProfile(truth, read.expression, read.projection);
    addProfile(truth, read.relatedExpression, read.relatedProjection);
    for (const projection of [read.projection, read.relatedProjection]) {
      for (const finding of list(projection?.model_input?.findings)) addFinding(truth, finding);
    }
  }
  for (const text of list(materials)) {
    for (const line of clean(text).split(/\n|•|[{}]/u)) if (/\d/u.test(line) && /[א-ת]/u.test(line)) truth.lines.push(line);
  }
  if (asked?.expression) {
    truth.asked = { key: key(asked.expression), expression: clean(asked.expression).trim(),
      method: asked.requestedMethod ? methodKey(asked.requestedMethod) : null, methodLabel: asked.requestedMethod || null };
  }
  return truth;
}

const CONNECTOR = /(=|שווה\s+ל-?\s?|עולה\s+(?:בגימטרי[הא]\s+)?(?:ל|כ)-?\s?|(?:(?:הוא|היא)\s+)?בגימטרי[הא]\s*(?:(?:הוא|היא)\s+)?|ערכ[והם]\s+(?:(?:הוא|היא)\s+)?)\s*(\d{1,9})(?![\d,])/gu;
const NUMBER_FIRST = /(?<![\d,+\-×*/])(\d{1,9})\s*=\s*([א-ת][א-ת ]{0,60})/gu;
const BOUNDARY = /[.!?;:,•()[\]|]|\s-\s/gu;

function methodMention(truth, segment) {
  const named = /(?:ב|לפי\s+)?(?:שיטת|חשבון|שיטה של)\s+ה?([א-ת]+(?:\s+[א-ת]+)?)/u.exec(segment);
  if (named) {
    const words = named[1].split(" ");
    const two = methodKey(words.join(""));
    const name = truth.methodNames.has(two) ? two : methodKey(words[0]);
    const text = truth.methodNames.has(two) ? named[0] : named[0].slice(0, named[0].length - (words[1] ? words[1].length + 1 : 0));
    return { name, text };
  }
  for (const word of segment.split(" ")) {
    const bare = /^ו?ב(ה?[א-ת]{2,})$/u.exec(word)?.[1];
    if (bare && truth.methodNames.has(methodKey(bare))) return { name: methodKey(bare), text: word };
  }
  return null;
}

// The longest run of words, ending at the claim, that names an expression the turn has verified values for.
function suffixes(words) {
  const found = [];
  for (let size = Math.min(MAX_WORDS, words.length); size >= 1; size -= 1) {
    const slice = words.slice(-size);
    found.push(slice.join(" "));
    const stripped = /^(?:ו|ה|ש|וה|וש|של|ל|ב|מ|כ)([א-ת]{2,})$/u.exec(slice[0]);
    if (stripped) found.push([stripped[1], ...slice.slice(1)].join(" "));
  }
  return found;
}

function judge(truth, words, value, method) {
  const candidates = suffixes(words);
  const name = candidates.find((candidate) => truth.expressions.has(key(candidate)));
  if (name) {
    const entry = truth.expressions.get(key(name));
    if (method) {
      const row = entry.methods.get(method);
      return row ? row.value === value : false;
    }
    // A number with no method named is the asked method for the asked word, and the regular value otherwise.
    const wanted = truth.asked?.key === key(name) ? entry.methods.get(truth.asked.method || "") : null;
    if (wanted) return wanted.value === value;
    const regular = entry.methods.get(REGULAR);
    return regular ? regular.value === value : truth.pairs.has(`${key(name)}=${value}`);
  }
  if (candidates.some((candidate) => truth.pairs.has(`${key(candidate)}=${value}`))) return true;
  const number = new RegExp(`(?<![\\d,])${value}(?![\\d,])`, "u");
  const last = words[words.length - 1];
  const bare = /^[והשלבמכ]([א-ת]{2,})$/u.exec(last)?.[1];
  return truth.lines.some((line) => number.test(line.replace(/(\d),(?=\d{3})/gu, "$1")) && (line.includes(last) || (bare && line.includes(bare))));
}

// The claims of one sentence that the verified values do not support.
function violations(truth, sentence) {
  const text = clean(sentence).replace(/(\d),(?=\d{3})/gu, "$1");
  const bad = [];
  for (const match of text.matchAll(CONNECTOR)) {
    const value = Number(match[2]);
    const before = text.slice(0, match.index);
    let start = 0;
    for (const boundary of before.matchAll(BOUNDARY)) start = boundary.index + boundary[0].length;
    const after = text.slice(match.index + match[0].length).split(/[.!?;,•|=]|\s-\s/u)[0].slice(0, 40);
    const parts = before.slice(start).split("=");
    const tail = methodMention(truth, after.replace(/[()]/gu, " "));
    for (let index = parts.length - 1; index >= 0; index -= 1) {
      let segment = parts[index];
      const head = methodMention(truth, segment);
      if (head) segment = segment.replace(head.text, " ");
      const words = segment.split(" ").filter(Boolean);
      while (words.length && /^(?:הוא|היא|גם|כן|אכן|עצמו|עצמה|בדיוק)$/u.test(words[words.length - 1])) words.pop();
      // A method written alone ("בשיטת מסתתר = 708") belongs to the expression before it, or to the asked one.
      if (!words.length && head && truth.asked) words.push(...truth.asked.expression.split(" "));
      if (!words.length || !/[א-ת]/u.test(words[words.length - 1])) continue;
      // A method named after the number covers the whole chain ("א = ב = 207 ברגיל").
      const method = head?.name || tail?.name || null;
      if (!judge(truth, words, value, method)) bad.push({ words: words.slice(-MAX_WORDS).join(" "), value, method });
    }
  }
  for (const match of text.matchAll(NUMBER_FIRST)) {
    const words = match[2].trim().split(" ");
    for (let size = Math.min(MAX_WORDS, words.length); size >= 1; size -= 1) {
      const name = words.slice(0, size);
      if (!truth.expressions.has(key(name.join(" ")))) continue;
      const method = methodMention(truth, words.slice(size).join(" "))?.name || null;
      if (!judge(truth, name, Number(match[1]), method)) bad.push({ words: name.join(" "), value: Number(match[1]), method });
      break;
    }
  }
  return bad;
}

const sentences = (line) => line.split(/(?<=[.!?])\s+/u).filter((part) => part.trim());

function keepSupported(truth, value, removed) {
  return String(value || "").split("\n").map((line) => sentences(line).filter((sentence) => {
    const bad = violations(truth, sentence);
    removed.push(...bad);
    return !bad.length;
  }).join(" ")).join("\n").replace(/\n{3,}/gu, "\n\n").trim();
}

// The verified line for what was asked: the requested method, or the regular value.
export function razielVerifiedAskedLine(truth) {
  const asked = truth?.asked;
  const entry = asked ? truth.expressions.get(asked.key) : null;
  if (!entry) return "";
  const row = entry.methods.get(asked.method || REGULAR);
  return row ? `${asked.expression} בשיטת ${row.label} = ${row.value} (חישוב מאומת).` : "";
}

function statesAsked(truth, text) {
  const asked = truth.asked;
  const row = asked?.method ? truth.expressions.get(asked.key)?.methods.get(asked.method) : null;
  if (!row) return true;
  const number = new RegExp(`(?<![\\d,])${row.value}(?![\\d,])`, "u");
  return clean(text).replace(/(\d),(?=\d{3})/gu, "$1").split(/(?<=[.!?])\s+|\n+/u)
    .some((part) => number.test(part) && (key(part).includes(asked.method) || key(part).includes(asked.key)));
}

// The answer and the model's own facts, held to the verified values. Returns the same shape it was given.
export function enforceRazielCalculationTruth(contract, truth) {
  const removed = [];
  const source = contract && typeof contract === "object" ? contract : { answer: String(contract || "") };
  const result = { ...source };
  result.answer = keepSupported(truth, source.answer, removed);
  if (source.follow_up_question && violations(truth, source.follow_up_question).length) result.follow_up_question = null;
  if (Array.isArray(source.facts)) {
    result.facts = source.facts.filter((fact) => {
      const label = clean(fact?.label);
      const value = clean(fact?.value).trim();
      const bad = /^\d{1,9}$/u.test(value.replace(/,/gu, ""))
        ? violations(truth, `${label.replace(/\s*[·|]\s*/gu, " בשיטת ").replace(/בשיטת בשיטת/gu, "בשיטת")} = ${value}`)
        : violations(truth, `${label} ${value}`);
      removed.push(...bad);
      return !bad.length;
    });
  }
  const verified = razielVerifiedAskedLine(truth);
  // A requested method is answered in that method: when the prose left it out, the verified line opens the answer.
  if (verified && (!result.answer || !statesAsked(truth, result.answer))) result.answer = [verified, result.answer].filter(Boolean).join("\n\n");
  return { contract: result, removed, emptied: !result.answer };
}
