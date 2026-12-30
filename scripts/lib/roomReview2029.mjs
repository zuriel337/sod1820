// The independent review of the experience before a room is accepted (ZURIEL, 30.12.2026, journal a601d13d; Design V2 §12.1.2). It is a field of
// every room in the acceptance matrix and a part of its one guard (palaceMatrix2029.mjs), not a list or a gate of its own.
//
//   "review": { "state": "waiting" }                                    the room was not reviewed; `again` says why a review was reopened
//   "review": { "state": "reviewed", "version", "versionDate", "makers": [..],    the exact commit of the room, its day, and who designed and built it
//               "reviews": { "experience": R, "function": R },                    two people, neither of them a maker
//               "advice": [{ "kind", "ability", "why", "where", "steps", "outcome" }] }
//      R = { "by", "journal", "at", "version", "answers": { one for each of the eight criteria } }
//   "review": { "state": "accepted", ..., "decisionId" }                also: ZURIEL's decision for this room and this version, and what was done with every advice
//
// Each review stands alone: its own reviewer, its own journal row that nothing else uses, the same exact version, a day that is not before that
// version, and eight answers about this room. An answer that is repeated, or that would fit any room, is not an answer.
// An advice proposes and changes nothing. What leaves the first view or goes deeper says where it is and in how many steps, and stays an ability.
export const CRITERIA = { "visual-load": "עומס חזותי", "action-load": "עומס פעולות", clarity: "בהירות", hierarchy: "היררכיה", simplicity: "פשטות", beauty: "יופי", usability: "שימושיות", accessibility: "נגישות" };
export const ADVICE = { keep: "להשאיר", "off-first-view": "להסיר מהתצוגה הראשית", deeper: "להעביר לשכבת העמקה", add: "להוסיף" };
export const REVIEW_STATES = { waiting: "לפני ביקורת", reviewed: "נבדק, ממתין לקבלה", accepted: "התקבל" };
const REVIEWERS = { experience: "חוויה ומראה", function: "שימור התפקוד" };
const words = (value) => String(value || "").trim();
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, DAY = /^\d{4}-\d\d-\d\d$/, exact = (version) => /^[0-9a-f]{40}$/.test(version || "") && !/^(.)\1{39}$/.test(version);
// Words that fit any room. What is left of an answer without them, and without the name of its own question, is what it says about this one.
const EMPTY = new Set("נבדק נבדקה נבדקו בדקתי נמצא נמצאה תקין תקינה תקינים טוב טובה טובים מצוין יפה ברור ברורה בסדר עובר עברה עבר אין הערות הערה הכול הכל כל את של על עם גם לא כן זה זו הוא היא מאוד לגמרי בחדר החדר חדר ok good fine pass passed checked clear nothing to add all is was the and no issues found".split(" "));
const own = (answer, label) => { const name = new Set(label.split(/\s+/)); return [...new Set(words(answer).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((word) => word && !EMPTY.has(word) && !name.has(word)))]; };

/** `ruled(target, actions, { id, version })`: whether a registered decision of ZURIEL does this to this place (palaceMatrix2029.mjs).
 *  `dateOf(version)`: the day of a commit, where this copy of the repository holds it. */
export function reviewProblems(matrix, { ruled, before = null, dateOf = () => null }) {
  const out = [], abilities = new Map((matrix.abilities || []).map((a) => [a.id, a])), rooms = new Map((matrix.rooms || []).map((r) => [r.id, r])), rows = new Set(Object.keys(matrix.decisions || {})), answers = new Map();
  for (const id of matrix.review?.first || []) if (!rooms.has(id)) out.push(`review: the first room ${id} is not a room`);
  if (!matrix.review?.first?.length) out.push("review: no room is named as the first");
  for (const room of rooms.values()) {
    const say = (what) => { out.push(`${room.id} / review: ${what}`); }, r = room.review;
    if (!r || !REVIEW_STATES[r.state]) { say("has no state: waiting, reviewed or accepted"); continue; }
    const old = before?.rooms?.find((x) => x.id === room.id)?.review;
    if (r.state === "waiting") {
      if (Object.keys(r).some((key) => !["state", "again"].includes(key))) say("holds a review and still says that it waits");
      if (old && old.state !== "waiting" && words(r.again).length < 10) say("was reviewed, and does not say why the review was reopened");
      continue;
    }
    const real = exact(r.version) ? dateOf(r.version) : null;
    if (!exact(r.version)) say("does not name the exact version that was reviewed");
    if (!DAY.test(r.versionDate || "")) say("does not say from which day the version is"); else if (real && real !== r.versionDate) say(`the version is from ${real}, and not from ${r.versionDate}`);
    if (!r.makers?.length || r.makers.some((maker) => !words(maker))) say("does not say who designed and built the room");
    const names = Object.keys(REVIEWERS).map((part) => words(r.reviews?.[part]?.by).toLowerCase());
    if (names[0] && names[0] === names[1]) say(`${words(r.reviews.experience.by)} reviewed both parts, and two people are needed`);
    for (const [part, label] of Object.entries(REVIEWERS)) {
      const one = r.reviews?.[part], by = words(one?.by), at = `the review of ${label}`;
      if (!by) { say(`nobody reviewed ${label}`); continue; }
      if (r.makers?.some((maker) => words(maker).toLowerCase() === by.toLowerCase())) say(`${by} made the room and cannot review it`);
      if (!UUID.test(one.journal || "")) say(`${at} names no journal row by its full id`); else if (rows.has(one.journal)) say(`${at} leans on journal row ${one.journal.slice(0, 8)}, which is already used`);
      rows.add(one.journal);
      if (!DAY.test(one.at || "")) say(`${at} has no date`); else if (one.at < words(r.versionDate)) say(`${at} is from ${one.at}, before the version it speaks of (${r.versionDate})`);
      if (one.version !== r.version) say(`${at} is about another version`);
      for (const [id, question] of Object.entries(CRITERIA)) {
        const answer = one.answers?.[id], said = own(answer, question), key = said.slice().sort().join(" ");
        if (!words(answer)) say(`${at} has no answer on ${question}`);
        else if (said.length < 3) say(`${at} answers ${question} with words that fit any room`);
        else if (answers.has(key)) say(`${at} answers ${question} in the words of another answer (${answers.get(key)})`);
        answers.set(key, question);
      }
    }
    if (!Array.isArray(r.advice)) say("has no list of advice");
    for (const item of r.advice || []) {
      const at = `${ADVICE[item.kind] || item.kind} ${item.ability}`, ability = abilities.get(item.ability);
      if (!ADVICE[item.kind]) say(`${at}: an advice is one of ${Object.values(ADVICE).join(", ")}`);
      if (!ability) { say(`${at}: is not an ability of the matrix`); continue; }
      if (words(item.why).length < 10) say(`${at}: does not say why`);
      if (["off-first-view", "deeper"].includes(item.kind) && (!words(item.where) || !(Number.isInteger(item.steps) && item.steps >= 1))) say(`${at}: does not say where it is now, and in how many steps`);
      if (["gone", "closed"].includes(ability.state) && !(ability.decisionId && ruled(`ability/${ability.id}`, ["close"], { id: ability.decisionId }))) say(`${at}: was cancelled, and an ability is cancelled only by a decision of ZURIEL`);
      if (r.state === "accepted" && !words(item.outcome)) say(`${at}: accepted without saying what was done`);
    }
    if (r.state === "accepted" && !(r.decisionId && ruled(`review/${room.id}`, ["accept"], { id: r.decisionId, version: r.version }))) say("is accepted without a decision of ZURIEL to accept this room in this exact version");
  }
  return out;
}

export function reviewSection(matrix) {
  const by = Object.keys(REVIEW_STATES).map((state) => [state, matrix.rooms.filter((r) => r.review?.state === state)]).filter(([, rooms]) => rooms.length);
  const line = (v) => words(v).replace(/\s+/g, " ").replaceAll("|", "/"), name = (id) => matrix.rooms.find((r) => r.id === id)?.label || id;
  const out = ["## ביקורת חוויה עצמאית לפני קבלת חדר", "", `תנאי לקבלת כל חדר (חוזה העיצוב §12.1.2). ${by.map(([state, rooms]) => `${REVIEW_STATES[state]}: ${rooms.length}`).join(" · ")}. ההתחלה: ${matrix.review.first.map(name).join(", ")}.`, "",
    `שמונה שאלות: ${Object.values(CRITERIA).join(", ")}. ארבע המלצות: ${Object.values(ADVICE).join(", ")}. יכולת אינה מתבטלת בלי אישור של צוריאל.`, ""];
  for (const room of matrix.rooms.filter((r) => r.review && r.review.state !== "waiting")) {
    const r = room.review; out.push(`### ${room.label}: ${REVIEW_STATES[r.state]}`, "", `גרסה \`${r.version}\` מ־${r.versionDate} · עיצבו ובנו: ${r.makers.map(line).join(", ")} · בדקו: ${Object.keys(REVIEWERS).map((k) => `${REVIEWERS[k]}, ${line(r.reviews[k].by)} (${r.reviews[k].at}, יומן \`${r.reviews[k].journal}\`)`).join("; ")}`, "",
      `| שאלה | ${Object.values(REVIEWERS).join(" | ")} |`, "|---|---|---|", ...Object.entries(CRITERIA).map(([id, label]) => `| ${label} | ${Object.keys(REVIEWERS).map((k) => line(r.reviews[k].answers[id])).join(" | ")} |`), "");
    if (r.advice.length) out.push("| המלצה | יכולת | למה | איפה נמצאת | מה נעשה |", "|---|---|---|---|---|", ...r.advice.map((a) => `| ${ADVICE[a.kind]} | ${a.ability} | ${line(a.why)} | ${a.where ? `${line(a.where)}, ${a.steps === 1 ? "צעד אחד" : `${a.steps} צעדים`}` : ""} | ${line(a.outcome)} |`), "");
  }
  return out;
}
