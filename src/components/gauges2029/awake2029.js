// The two answers that ZURIEL parted on 26.12.2026 (337). Pure functions, no network.
// "Awake": a number that came up in reality, on different days and in public material: an event that was documented, a cipher that was published, a finding that was calculated and checked.
// It never knows how many people searched for the number. "The wall": what people search now, also when only one person did. It says nothing about meaning.
// One event or source is counted once: a gallery on one day is one documentation, whatever number of pictures; a finding is counted on its first day, whoever repeats it; several findings of
// one message about one number are one source; a cipher is its text, skip and place, also when it was saved twice. The reader does it; here a repeated mark of the same day is one day.
const DAY = /^\d{4}-\d\d-\d\d$/, MARK = /^(\d\d)(\d\d)([dcfg])(\d+)(?:a(\d+))?$/, MS = 864e5;
const whole = n => (Number.isSafeInteger(n) && n >= 0 ? n : null), he = n => Number(n).toLocaleString("he-IL"), day = iso => Date.parse(iso + "T00:00:00Z");
export const AWAKE_DAYS = 90, AWAKE_FLOOR = 3, AWAKE_MONTH = 30, AWAKE_MONTH_FLOOR = 2, QUIET_MONTHS = 6;
export const KINDS = Object.freeze({ d: ["תיעוד", "תיעודים"], c: ["צופן", "צפנים"], f: ["ממצא", "ממצאים"], g: ["גימטריה מאומתת", "גימטריות מאומתות", "אחת"] });
/** Three layers, one rule: reality, research, and the two together. */
export const LAYERS = Object.freeze({ reality: ["d"], research: ["f", "c", "g"], joined: ["d", "f", "c", "g"] });

/** The rule of ZURIEL, 26.12.2026: three different days in ninety, or two in the last thirty, and in one of them at least the number is the centre. Reality is days of documentation; research is findings,
    published ciphers and gematrias that the engine confirmed, of which each is the centre by its nature. Joined: the days of both together, where one day is one day. A number stands in every layer in which
    it wakes, and `both` says that it wakes in reality alone and in research alone. No search, no mention, no day of an update and no skip of a cipher.
    The World holds the same rule in awakeLayers2029 (recordNumbers2029.js); when that is on main this reads it. */
export function awakeFacts(answer) {
  if (answer?.version !== 1 || !DAY.test(answer.through || "") || !(answer.days > 0) || !Array.isArray(answer.numbers)) return null;
  const end = day(answer.through), year = Number(answer.through.slice(0, 4)), rivers = new Set(answer.rivers || []), out = { reality: [], research: [], joined: [] };
  for (const row of answer.numbers) {
    if (!(whole(row?.n) > 0)) continue;
    const every = String(row.marks || "").split(" ").map(text => { const m = MARK.exec(text); if (!m) return null;
      let at = day(`${year}-${m[1]}-${m[2]}`); if (at > end) at = day(`${year - 1}-${m[1]}-${m[2]}`);
      const ago = Math.round((end - at) / MS); return ago < answer.days ? { ago, kind: m[3], n: Number(m[4]), approved: Number(m[5] || 0) } : null; }).filter(Boolean);
    const gap = start => (DAY.test(row.prev || "") ? Math.floor((end - start * MS - day(row.prev)) / (30.44 * MS)) : null);
    const layer = kinds => {
      const marks = every.filter(m => kinds.includes(m.kind)), days = new Set(marks.map(m => m.ago)).size, near = marks.filter(m => m.ago < AWAKE_MONTH), month = new Set(near.map(m => m.ago)).size;
      const centre = list => list.some(m => m.kind !== "d" || m.approved);   // on a documentation `a` says in how many the number is the centre
      if (!(days >= AWAKE_FLOOR && centre(marks)) && !(month >= AWAKE_MONTH_FLOOR && centre(near))) return null;
      const sum = kind => marks.filter(m => m.kind === kind).reduce((s, m) => s + m.n, 0), back = gap(Math.max(...marks.map(m => m.ago)));
      return { n: row.n, marks, days, month, last: Math.min(...marks.map(m => m.ago)), d: sum("d"), c: sum("c"), f: sum("f"), g: sum("g"), approved: marks.filter(m => m.kind === "f").reduce((s, m) => s + m.approved, 0),
        isNew: !row.prev, back: back >= QUIET_MONTHS ? back : null, river: rivers.has(row.n), topics: whole(row.topics) || 0, tree: whole(row.tree) || 0 };
    };
    const reality = layer(LAYERS.reality), research = layer(LAYERS.research), joined = layer(LAYERS.joined), is = { awake: Boolean(reality), studied: Boolean(research), both: Boolean(reality && research) };
    if (reality) out.reality.push({ ...reality, ...is });
    if (research) out.research.push({ ...research, ...is });
    if (joined?.d && joined.c + joined.f + joined.g) out.joined.push({ ...joined, ...is });   // together only when each side gave a day
  }
  for (const list of Object.values(out)) list.sort((a, b) => (b.month > 0) - (a.month > 0) || (a.month && b.month ? a.last - b.last : 0) || b.days - a.days || a.last - b.last);
  return out.reality.length ? { through: answer.through, span: answer.days, list: out.reality, ...out } : null;
}
/** One number, in the widest layer in which it wakes. */
export const awakeOf = (facts, value) => { const is = x => String(x.n) === String(value); return facts ? facts.joined.find(is) || facts.reality.find(is) || facts.research.find(is) || null : null; };
export const awakeWhere = x => (x.both ? "מתעורר במציאות ובמחקר" : x.awake ? (x.c + x.f + x.g ? "מתעורר במציאות ונוגע במחקר" : "מתעורר במציאות") : x.studied ? (x.d ? "מתעורר במחקר ונוגע במציאות" : "מתעורר במחקר") : "מתעורר בשילוב של מציאות ומחקר");
const many = (n, [one, more, single = "אחד"]) => (n === 1 ? `${one} ${single}` : `${he(n)} ${more}`), span = m => (m >= 24 ? `${he(Math.floor(m / 12))} שנים` : m >= 12 ? `שנה${m > 12 ? ` ו־${he(m - 12)} חודשים` : ""}` : `${he(m)} חודשים`);
/** What came up, by its source. */
export const awakeSources = x => [x.d && many(x.d, KINDS.d), x.c && many(x.c, KINDS.c), x.f && many(x.f, KINDS.f) + (x.approved ? (x.approved === x.f ? (x.f === 1 ? ", אושר" : ", כולם אושרו") : (x.approved === 1 ? ", מהם אחד אושר" : `, מהם ${he(x.approved)} אושרו`)) : ""), x.g && many(x.g, KINDS.g)].filter(Boolean).join(" · ");
/** Why it stands here: the one thing that is true of it and not of its neighbours. */
export const awakeWhy = x => (x.back ? `חזר אחרי ${span(x.back)} של שקט` : x.isNew ? "הופיע לראשונה" : x.month ? "ממשיך להופיע החודש" : `${he(x.days)} ימים שונים`);
/** Where it is rooted. It has no date, so it never moves a number up the list. */
export const awakeRoots = x => [x.river && "יש לו נהר", x.topics && many(x.topics, ["נושא", "נושאים"]), x.tree && "מחובר לעץ"].filter(Boolean).join(" · ");
export const awakeSentence = f => { const x = f.ownAwake || f.awake.list[0]; return `${he(x.n)}: ${awakeWhy(x)}. ${x.days === x.month ? `${he(x.days)} ימים שונים בחודש האחרון` : `${he(x.days)} ימים שונים ב־${he(f.awake.span)} הימים האחרונים`}`; };
export const NOTES = Object.freeze({
  reality: "מספר מתעורר במציאות כשתועד בשלושה ימי אירוע שונים ב־90 יום, או בשניים ב־30 יום, ולפחות באחד מהם הוא במרכז. אירוע נספר פעם אחת. חיפושים ואזכורים אינם נספרים, וההתעוררות אינה הוכחה.",
  research: "אותה ספירת ימים, בממצאים, בצפנים שפורסמו ובגימטריות שהמנוע אימת. גימטריה מאומתת עוד לא אושרה כממצא, ולכן יש לה סימן משלה. חזרה על אותו חישוב אינה נספרת שוב.",
  joined: "ימי המציאות וימי המחקר יחד, כשיש יום אחד לפחות מכל צד. יום שמופיע בשניהם נספר פעם אחת.",
});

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
