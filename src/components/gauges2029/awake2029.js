// The two answers that ZURIEL parted on 26.12.2026 (337). Pure functions, no network.
// "Awake": a number that came up in reality, on different days and in public material: an event that was documented, a cipher that was published, a finding that was calculated and checked.
// It never knows how many people searched for the number. "The wall": what people search now, also when only one person did. It says nothing about meaning.
// One event or source is counted once: a gallery on one day is one documentation, whatever number of pictures; a finding is counted on its first day, whoever repeats it; several findings of
// one message about one number are one source; a cipher is its text, skip and place, also when it was saved twice. The reader does it; here a repeated mark of the same day is one day.
const DAY = /^\d{4}-\d\d-\d\d$/, MARK = /^(\d\d)(\d\d)([dcf])(\d+)(?:a(\d+))?$/, MS = 864e5;
const whole = n => (Number.isSafeInteger(n) && n >= 0 ? n : null), he = n => Number(n).toLocaleString("he-IL"), day = iso => Date.parse(iso + "T00:00:00Z");
export const AWAKE_DAYS = 90, AWAKE_FLOOR = 3, AWAKE_MONTH = 30, AWAKE_MONTH_FLOOR = 2, QUIET_MONTHS = 6;
export const KINDS = Object.freeze({ d: ["תיעוד", "תיעודים"], c: ["צופן", "צפנים"], f: ["מחקר", "מחקרים"] });

/** The rule of ZURIEL, 26.12.2026: three different days of documentation in ninety, or two in the last thirty, and in one of them at least the number is the centre. Only the day of the event
    counts: no search, no mention, no day of an update and no skip of a cipher. What came up by the same measure in findings and ciphers alone is `rising`: a layer beside the pulse, never in it. */
export function awakeFacts(answer) {
  if (answer?.version !== 1 || !DAY.test(answer.through || "") || !(answer.days > 0) || !Array.isArray(answer.numbers)) return null;
  const end = day(answer.through), year = Number(answer.through.slice(0, 4)), rivers = new Set(answer.rivers || []);
  const list = answer.numbers.map(row => {
    if (!(whole(row?.n) > 0)) return null;
    const every = String(row.marks || "").split(" ").map(text => { const m = MARK.exec(text); if (!m) return null;
      let at = day(`${year}-${m[1]}-${m[2]}`); if (at > end) at = day(`${year - 1}-${m[1]}-${m[2]}`);
      const ago = Math.round((end - at) / MS); return ago < answer.days ? { ago, at, kind: m[3], n: Number(m[4]), approved: Number(m[5] || 0) } : null; }).filter(Boolean);
    const seen = every.filter(m => m.kind === "d"), seenDays = new Set(seen.map(m => m.ago)).size, seenMonth = new Set(seen.filter(m => m.ago < AWAKE_MONTH).map(m => m.ago)).size;
    const awake = (seenDays >= AWAKE_FLOOR || seenMonth >= AWAKE_MONTH_FLOOR) && seen.some(m => m.approved);   // on a documentation `a` says in how many the number is the centre
    const marks = awake ? every : every.filter(m => m.kind !== "d");   // the layer of research counts only findings and ciphers
    const days = new Set(marks.map(m => m.ago)).size, month = new Set(marks.filter(m => m.ago < AWAKE_MONTH).map(m => m.ago)).size;
    if (!awake && days < AWAKE_FLOOR && month < AWAKE_MONTH_FLOOR) return null;
    const of = awake ? seen : marks, sum = kind => marks.filter(m => m.kind === kind).reduce((s, m) => s + m.n, 0), start = Math.max(...of.map(m => m.ago)), last = Math.min(...of.map(m => m.ago));
    const gap = DAY.test(row.prev || "") ? Math.floor((end - start * MS - day(row.prev)) / (30.44 * MS)) : null;
    return { n: row.n, awake, marks, days: awake ? seenDays : days, month: awake ? seenMonth : month, last, d: sum("d"), c: sum("c"), f: sum("f"), approved: marks.filter(m => m.kind === "f").reduce((s, m) => s + m.approved, 0), all: whole(row.all) || days, isNew: !row.prev, back: gap >= QUIET_MONTHS ? gap : null,
      river: rivers.has(row.n), topics: whole(row.topics) || 0, tree: whole(row.tree) || 0 };
  }).filter(Boolean).sort((a, b) => (b.month > 0) - (a.month > 0) || (a.month && b.month ? a.last - b.last : 0) || b.days - a.days || a.last - b.last);
  const up = list.filter(x => x.awake);
  return up.length ? { through: answer.through, span: answer.days, list: up, rising: list.filter(x => !x.awake) } : null;
}
export const awakeOf = (facts, value) => facts?.list.concat(facts.rising).find(x => String(x.n) === String(value)) || null;
const many = (n, [one, more]) => (n === 1 ? `${one} אחד` : `${he(n)} ${more}`), span = m => (m >= 24 ? `${he(Math.floor(m / 12))} שנים` : m >= 12 ? `שנה${m > 12 ? ` ו־${he(m - 12)} חודשים` : ""}` : `${he(m)} חודשים`);
/** What came up, by its source. */
export const awakeSources = x => [x.d && many(x.d, KINDS.d), x.c && many(x.c, KINDS.c), x.f && many(x.f, KINDS.f) + (x.approved ? (x.approved === x.f ? ", כולם אושרו" : `, מהם ${he(x.approved)} אושרו`) : "")].filter(Boolean).join(" · ");
/** Why it stands here: the one thing that is true of it and not of its neighbours. */
export const awakeWhy = x => (x.back ? `חזר אחרי ${span(x.back)} של שקט` : x.isNew ? "הופיע לראשונה" : x.month ? "ממשיך להופיע החודש" : `${he(x.days)} ימים שונים`);
/** Where it is rooted. It has no date, so it never moves a number up the list. */
export const awakeRoots = x => [x.river && "יש לו נהר", x.topics && many(x.topics, ["נושא", "נושאים"]), x.tree && "מחובר לעץ"].filter(Boolean).join(" · ");
export const awakeSentence = f => { const x = f.ownAwake || f.awake.list[0]; return `${he(x.n)}: ${awakeWhy(x)}. ${x.days === x.month ? `${he(x.days)} ימים שונים בחודש האחרון` : `${he(x.days)} ימים שונים ב־${he(f.awake.span)} הימים האחרונים`}`; };
export const AWAKE_NOTE = "מספר מתעורר במציאות כשתועד בשלושה ימי אירוע שונים ב־90 יום, או בשניים ב־30 יום, ולפחות באחד מהם הוא במרכז. אירוע נספר פעם אחת. חיפושים ואזכורים אינם נספרים, וההתעוררות אינה הוכחה.";
export const RISING_NOTE = "אותה ספירת ימים, במחקרים שחישובם אומת ובצפנים שפורסמו. זו התעוררות במחקר, ולא אירוע במציאות. מספר שמתעורר גם במציאות מופיע רק למעלה, עם מחקריו.";

// The wall. `source` is where it was searched and `kind` is what it is; a row that is not a verse, a public expression or a number has only a value.
export const WALL_ICONS = Object.freeze({ verse: "books", phrase: "letters", number: "number", new: "calculator" });
export const WALL_NEW = "חישוב חדש";
export const WALL_FILTERS = Object.freeze([["all", "הכול", () => true], ["calc", "מחשבון", r => r.source === "calc"], ["cipher", "צופן", r => r.source === "cipher"], ["verse", "פסוקים", r => r.kind === "verse"], ["phrase", "ביטויים", r => r.kind === "phrase"], ["number", "מספרים", r => r.kind === "number"]]);
export const WALL_WHEN = Object.freeze({ now: "עכשיו", hour: "בשעה האחרונה", day: "היום" });
export function wallFacts(answer) {
  if (answer?.version !== 1 || !Array.isArray(answer.rows)) return null;
  const rows = answer.rows.filter(r => WALL_ICONS[r?.kind] && WALL_WHEN[r.when] && ["calc", "cipher"].includes(r.source)).map(r => {
    const known = r.kind === "verse" || r.kind === "phrase"; // words of any other kind are dropped here too, whatever the answer says
    return { kind: r.kind, source: r.source, when: r.when, term: (known && String(r.term || "").trim()) || null, value: whole(r.value) };
  }).filter(r => r.term || r.value !== null);
  return { sample: Boolean(answer.sample), rows };
}
