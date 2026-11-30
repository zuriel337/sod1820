export const GUIDANCE_PARAM = "raziel-guide";

export const GUIDANCE = {
  gematria: {
    title: "חישוב גימטריה",
    entry: "/gematria",
    capability: "gematria",
    contracts: ["gematria_engine_law"],
    steps: [
      { title: "מילה הופכת למספר", detail: "זהו המחשבון המקצועי. הקלידו „שלום” בשדה כדי לראות את הערך בשיטה הרגילה.", target: "#calculator-pro-input", ready: "regular-result" },
      { title: "פותחים את החישוב", detail: "קראו את ערכי האותיות ואת הסכום בשיטה הרגילה. אפשר לבחור שיטה אחרת ולהשוות.", target: "[aria-label='ערכי האותיות מהמנוע'], [aria-label='התוצאה הפעילה']", ready: "calculation" },
      { title: "החישוב בידיכם", detail: "התוצאה של „שלום” בשיטה הרגילה היא 376. אפשר להחליף שיטה או לחשב ביטוי אחר.", target: "[aria-label='התוצאה הפעילה']" },
    ],
  },
  cipher: {
    title: "חיפוש ושמירת צופן",
    entry: "/code?mode=classic",
    capability: "els",
    contracts: ["els_research_layer_law", "els_single_engine_law"],
    steps: [
      { title: "מחפשים בתורה", detail: "בשדה „מונח” הקלידו „משיח” ולחצו „חפש”. המערכת תחפש רצף אותיות בדילוג קבוע.", target: "#els29-query input", ready: "matrix" },
      { title: "קוראים את המטריצה", detail: "התווים המסומנים הם המופע שנבחר. אפשר לשנות מופע ולבדוק את הכיוון ואת הדילוג. מכאן נתרגל שמירה פרטית.", target: "[aria-label^='מטריצת ELS עבור']" },
      { title: "מתרגלים שמירה פרטית", detail: "הוסיפו תיאור קצר. התרגול נשמר בזיכרון הלשונית בלבד ואפשר לפתוח אותו שוב עד רענון או יציאה מהמסלול." },
    ],
  },
  world: {
    title: "העולם, הממצא והמקור",
    entry: "/world",
    capability: "world",
    contracts: ["reality_graph_law", "research_intake_foundation_contract_law"],
    steps: [
      { title: "מתמצאים בעולם", detail: "בעולם מוצגים קשרים בין נושאים, אנשים ומקורות. פתחו את „ממצאים שפורסמו” כדי לבחור דבר אחד לקרוא.", target: ".sod29-world-entry a[href='/findings']", route: true },
      { title: "בוחרים ממצא", detail: "כל כרטיס מציג קטע וייחוס. פתחו תקציר של ממצא שמקושר למקור.", target: ".zvi-research__card:has(.zvi-research__action) .zvi-research__excerpt", route: true },
      { title: "חוזרים למקור", detail: "כאן מוצגים הממצא ומצב הבדיקה שלו. „פתח מקור” מוביל אל החומר שממנו הגיע הממצא.", target: ".sod29-world-source-locator a[target='_blank']", source: true },
      { title: "המקור נפתח", detail: "אפשר לחזור ללשונית של הממצא ולהמשיך לקרוא בעולם." },
    ],
  },
};

export function guidanceHref(href, id, index) {
  const url = new URL(href, "https://sod1820.co.il");
  url.searchParams.set(GUIDANCE_PARAM, id + "." + index);
  return url.pathname + url.search + url.hash;
}

export function readGuidance(search, pathname) {
  const value = new URLSearchParams(search).get(GUIDANCE_PARAM);
  const match = /^(gematria|cipher|world)\.([0-3])$/.exec(value || "");
  if (!match) return null;
  const [, id, raw] = match;
  const index = Number(raw);
  const guide = GUIDANCE[id];
  const expected = id === "world" && index === 1 ? "/findings" : guide.entry.split("?")[0];
  return pathname === expected && guide.steps[index] ? { id, index, guide } : null;
}
