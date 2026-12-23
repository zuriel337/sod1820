// The Torah text as the royal reading room counts it. One public, immutable projection of the existing corpus
// (scripts/build-ahavat-census-2029.mjs); this module never edits a letter, a reading of the book or a canonical record.
export const ALPHABET = "אבגדהוזחטיךכלםמןנסעףפץצקרשת";
export const BOOKS = Object.freeze(["בראשית", "שמות", "ויקרא", "במדבר", "דברים"]);
export const number = value => Number(value || 0).toLocaleString("he-IL");
const UNITS = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"], TENS = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
export function numeral(value) {
  const hundred = value >= 100 ? "ק" : "", n = value % 100;
  return hundred + (n === 15 ? "טו" : n === 16 ? "טז" : TENS[Math.floor(n / 10)] + UNITS[n % 10]);
}
export const isName = word => /^[ובלכמשה]*יהוה$/.test(word);
// The author prints the Name as ידו״ד; so does this room.
export const printed = word => (isName(word) ? word.replace(/יהוה$/, "ידו״ד") : word);

export function openTorah(text, census) {
  const verses = text.split("\n").map(line => line.split(" ").map(word => [...word].map(c => ALPHABET[c.charCodeAt(0) - 97]).join("")));
  const refs = census.chapters.flatMap((book, b) => book.flatMap((n, c) => Array.from({ length: n }, (_, v) => [b, c + 1, v + 1])));
  if (refs.length !== verses.length) throw new Error("torah_room_refs");
  const starts = new Int32Array(verses.length + 1), names = [], parashaOf = new Uint8Array(verses.length);
  let parasha = 0, at = 0;
  const letters = [];
  verses.forEach((words, v) => {
    while (parasha + 1 < census.parashot.length && census.parashot[parasha + 1].from <= v) parasha++;
    parashaOf[v] = parasha; starts[v] = at;
    let order = 0;
    for (const word of words) {
      if (isName(word)) names.push({ parasha, verse: v, at: at + word.length - 4, order: order++ });
      at += word.length; letters.push(word);
    }
  });
  starts[verses.length] = at;
  const stream = letters.join("");
  if (stream.length !== at || names.length !== census.parashot.reduce((sum, p) => sum + p.names, 0)) throw new Error("torah_room_census");
  // Which ש is read as שׂ: one bit for each, in the order of the text.
  const bits = atob(census.sins), sin = new Uint8Array(at);
  for (let i = stream.indexOf("ש"), n = 0; i >= 0; i = stream.indexOf("ש", i + 1), n++) sin[i] = bits.charCodeAt(n >> 3) >> (n & 7) & 1;
  return Object.freeze({ verses, refs, starts, parashaOf, names, sin, letters: stream, census, parashot: census.parashot, forms: census.forms });
}

let pending;
export function loadTorahRoom() {
  pending ??= Promise.all(["torah-words.txt", "census.json"].map(async (file, index) => {
    const response = await fetch(`/book-data/ahavat-torah.${file}`, { credentials: "same-origin" });
    if (!response.ok) throw new Error(`torah_room_${response.status}`);
    return index ? response.json() : response.text();
  })).then(([text, census]) => openTorah(text, census)).catch(error => { pending = undefined; throw error; });
  return pending;
}

export function verseAt(room, letter) {
  let low = 0, high = room.verses.length - 1;
  while (low < high) { const middle = (low + high + 1) >> 1; if (room.starts[middle] <= letter) low = middle; else high = middle - 1; }
  return low;
}
export const reference = (room, verse) => { const [b, c, v] = room.refs[verse]; return `${BOOKS[b]} ${numeral(c)}, ${numeral(v)}`; };

// The author's counting contract, stated before counting: which written forms belong to the word.
export const COUNT_RULES = Object.freeze([
  { id: "prefixed", label: "עם אותיות השימוש", hint: "המילה עצמה, וגם אחרי אותיות משה וכלב. כך נמנה השם ל־1,820." },
  { id: "exact", label: "המילה לבדה", hint: "רק הצורה שנכתבה, בלי אות נוספת." },
  { id: "inside", label: "גם בתוך מילה", hint: "כל תיבה שרצף האותיות מופיע בה, גם אם המשמעות אחרת." },
]);
export function countWord(room, term, rule = "prefixed") {
  const wanted = String(term || "").replace(/[^א-ת]/g, "");
  if (!wanted) return null;
  const test = rule === "exact" ? word => word === wanted
    : rule === "inside" ? word => word.includes(wanted)
      : (pattern => word => pattern.test(word))(new RegExp(`^[משהוכלב]*${wanted}$`));
  const perParasha = room.parashot.map(() => 0), forms = new Map(), hits = [];
  room.verses.forEach((words, verse) => words.forEach((word, index) => {
    if (!test(word)) return;
    perParasha[room.parashaOf[verse]]++; forms.set(word, (forms.get(word) || 0) + 1); hits.push({ verse, index });
  }));
  return { wanted, rule, total: hits.length, perParasha, forms: [...forms].sort((a, b) => b[1] - a[1]), hits };
}

// Longest stretches of the Torah without the Name, in letters.
export function nameSilences(room, limit = 5) {
  return room.names.slice(1).map((name, i) => ({ after: i, letters: name.at - room.names[i].at - 4 })).sort((a, b) => b.letters - a.letters).slice(0, limit);
}

// The silent second shin of יששכר: how many cells of the author's שׁ/שׂ census agree when it is read as שׁ, and when it is read as שׂ.
export function yissacharRule(room, readings) {
  const perParasha = room.parashot.map(() => 0);
  room.verses.forEach((words, verse) => words.forEach(word => { if (word.includes("יששכר")) perParasha[room.parashaOf[verse]]++; }));
  const right = room.forms.indexOf("שׁ"), left = room.forms.indexOf("שׂ");
  const agree = shift => room.parashot.reduce((sum, p, i) => sum + (readings[i][right] === p.counts[right] - shift * perParasha[i]) + (readings[i][left] === p.counts[left] + shift * perParasha[i]), 0);
  return { perParasha, total: perParasha.reduce((a, b) => a + b, 0), asRight: agree(0), asLeft: agree(1), cells: readings.reduce((sum, row) => sum + (row[right] != null) + (row[left] != null), 0) };
}

// Which letter marks each portion: standardized residual against the letter's share of the whole Torah. A description, not a claim.
export function letterSignatures(room) {
  const total = room.forms.map((_, f) => room.parashot.reduce((sum, p) => sum + p.counts[f], 0)), all = room.letters.length, rows = [];
  room.parashot.forEach((p, index) => room.forms.forEach((form, f) => {
    const expected = p.letters * total[f] / all;
    rows.push({ parasha: index, form, count: p.counts[f], expected, z: (p.counts[f] - expected) / Math.sqrt(expected * (1 - total[f] / all) * (1 - p.letters / all)) });
  }));
  return rows;
}
