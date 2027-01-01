// The one marked addition of the site to a Post (posts.ai_addition), shown once inside the article and always apart from the source and its
// translation (publishing_conventions: a system addition is labelled as one). Only a single section that names its own origin is shown:
//   <section data-origin="system-interpretation | system-editorial | system-verification"> … </section>
// Anything else kept in that column (an internal note, unmarked HTML) stays unseen. The stored Post is never changed or copied into its body.
const MARKED = /^\s*<section\b[^>]*\bdata-origin="(system-(?:interpretation|editorial|verification))"[^>]*>([\s\S]*)<\/section>\s*$/i;
const NAMED = /^\s*(?:<[^>]+>\s*)*(?:הערת|תוספת) המערכת/;
// Words of our own approval process ("כפופים למקור ולאישור") are not for a reader: such an addition stays unseen until its text is rewritten.
const INTERNAL = /(?:^|[^א-ת])ו?ל(?:ה)?אישור(?:[^א-ת]|$)/;
const ONWARD = /<h([2-4])\b[^>]*>\s*(?:<[^>]+>\s*)*(?:ראו גם|להמשך הקריאה)(?:\s|:|<)/gi;

export function postSystemAdditionHtml(value) {
  const found = MARKED.exec(String(value || ""));
  if (!found || /<\/?section\b/i.test(found[2]) || !found[2].replace(/<[^>]+>/g, "").trim() || INTERNAL.test(found[2].replace(/<[^>]+>/g, " "))) return "";
  const origin = found[1].toLowerCase();
  return `<section dir="rtl" class="post-system-addition" data-origin="${origin}">${NAMED.test(found[2]) ? "" : '<p class="post-system-addition-name">תוספת המערכת</p>'}${found[2]}</section>`;
}

// Its place: before the article's closing "ראו גם" / "להמשך הקריאה"; without one, at the end. A body that already holds it stays as it is.
export function withPostSystemAddition(html, value) {
  const body = String(html || ""), addition = postSystemAdditionHtml(value);
  if (!addition || body.includes(MARKED.exec(String(value))[2].trim())) return body;
  let at = -1; for (const match of body.matchAll(ONWARD)) at = match.index;
  return at < 0 ? body + addition : body.slice(0, at) + addition + body.slice(at);
}
