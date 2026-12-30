// The independent review of the experience before a room is accepted (ZURIEL, 30.12.2026, journal a601d13d; Design V2 §12.1.2). It is a field of
// every room in the acceptance matrix and a part of its one guard (palaceMatrix2029.mjs), not a list or a gate of its own.
//
//   "review": { "state": "waiting" }                                    the room was not reviewed; `again` says why a review was reopened
//   "review": { "state": "reviewed", "version", "on", "journal",        the exact commit, the day and the journal row of the review
//               "madeBy": [..], "reviewedBy": { "experience", "function" },   two reviewers, none of whom designed or built the room
//               "answers": { one for each of the eight criteria },
//               "advice": [{ "kind", "ability", "why", "where", "steps", "outcome" }] }
//   "review": { "state": "accepted", ..., "decisionId" }                also: ZURIEL's decision, and what was done with every advice
//
// An advice proposes and changes nothing. What leaves the first view or goes deeper says where it is and in how many steps, and stays an ability.
export const CRITERIA = { "visual-load": "עומס חזותי", "action-load": "עומס פעולות", clarity: "בהירות", hierarchy: "היררכיה", simplicity: "פשטות", beauty: "יופי", usability: "שימושיות", accessibility: "נגישות" };
export const ADVICE = { keep: "להשאיר", "off-first-view": "להסיר מהתצוגה הראשית", deeper: "להעביר לשכבת העמקה", add: "להוסיף" };
export const REVIEW_STATES = { waiting: "לפני ביקורת", reviewed: "נבדק, ממתין לקבלה", accepted: "התקבל" };
const REVIEWERS = { experience: "חוויה ומראה", function: "שימור התפקוד" };
const words = (value) => String(value || "").trim();

/** `recorded(id)`: whether the main plan records this decision. */
export function reviewProblems(matrix, { recorded, before = null }) {
  const out = [], abilities = new Map((matrix.abilities || []).map((a) => [a.id, a])), rooms = new Map((matrix.rooms || []).map((r) => [r.id, r]));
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
    if (!/^[0-9a-f]{40}$/.test(r.version || "") || /^(.)\1{39}$/.test(r.version)) say("does not name the exact version that was reviewed");
    if (!/^\d{4}-\d\d-\d\d$/.test(r.on || "")) say("has no date");
    if (!/^[0-9a-f]{8}$/.test(r.journal || "")) say("names no journal row");
    if (!r.madeBy?.length) say("does not say who designed and built the room");
    for (const [part, label] of Object.entries(REVIEWERS)) {
      const by = words(r.reviewedBy?.[part]);
      if (!by) say(`nobody reviewed ${label}`); else if (r.madeBy?.some((maker) => words(maker) === by)) say(`${by} made the room and cannot review it`);
    }
    for (const [id, label] of Object.entries(CRITERIA)) if (words(r.answers?.[id]).length < 10) say(`has no answer on ${label}`);
    if (!Array.isArray(r.advice)) say("has no list of advice");
    for (const item of r.advice || []) {
      const at = `${ADVICE[item.kind] || item.kind} ${item.ability}`, ability = abilities.get(item.ability);
      if (!ADVICE[item.kind]) say(`${at}: an advice is one of ${Object.values(ADVICE).join(", ")}`);
      if (!ability) { say(`${at}: is not an ability of the matrix`); continue; }
      if (words(item.why).length < 10) say(`${at}: does not say why`);
      if (["off-first-view", "deeper"].includes(item.kind) && (!words(item.where) || !(Number.isInteger(item.steps) && item.steps >= 1))) say(`${at}: does not say where it is now, and in how many steps`);
      if (["gone", "closed"].includes(ability.state) && !recorded(ability.decisionId)) say(`${at}: was cancelled, and an ability is cancelled only by a decision of ZURIEL`);
      if (r.state === "accepted" && !words(item.outcome)) say(`${at}: accepted without saying what was done`);
    }
    if (r.state === "accepted" && !recorded(r.decisionId)) say("is accepted without a decision of ZURIEL that the main plan records");
  }
  return out;
}

export function reviewSection(matrix) {
  const by = Object.keys(REVIEW_STATES).map((state) => [state, matrix.rooms.filter((r) => r.review?.state === state)]).filter(([, rooms]) => rooms.length);
  const line = (v) => words(v).replace(/\s+/g, " ").replaceAll("|", "/"), name = (id) => matrix.rooms.find((r) => r.id === id)?.label || id;
  const out = ["## ביקורת חוויה עצמאית לפני קבלת חדר", "", `תנאי לקבלת כל חדר (חוזה העיצוב §12.1.2). ${by.map(([state, rooms]) => `${REVIEW_STATES[state]}: ${rooms.length}`).join(" · ")}. ההתחלה: ${matrix.review.first.map(name).join(", ")}.`, "",
    `שמונה שאלות: ${Object.values(CRITERIA).join(", ")}. ארבע המלצות: ${Object.values(ADVICE).join(", ")}. יכולת אינה מתבטלת בלי אישור של צוריאל.`, ""];
  for (const room of matrix.rooms.filter((r) => r.review && r.review.state !== "waiting")) {
    const r = room.review; out.push(`### ${room.label}: ${REVIEW_STATES[r.state]}`, "", `גרסה \`${r.version.slice(0, 10)}\` · ${r.on} · יומן \`${r.journal}\` · עיצבו ובנו: ${r.madeBy.map(line).join(", ")} · בדקו: ${Object.keys(REVIEWERS).map((k) => `${REVIEWERS[k]}, ${line(r.reviewedBy[k])}`).join("; ")}`, "",
      "| שאלה | תשובה |", "|---|---|", ...Object.entries(CRITERIA).map(([id, label]) => `| ${label} | ${line(r.answers[id])} |`), "");
    if (r.advice.length) out.push("| המלצה | יכולת | למה | איפה נמצאת | מה נעשה |", "|---|---|---|---|---|", ...r.advice.map((a) => `| ${ADVICE[a.kind]} | ${a.ability} | ${line(a.why)} | ${a.where ? `${line(a.where)}, ${a.steps === 1 ? "צעד אחד" : `${a.steps} צעדים`}` : ""} | ${line(a.outcome)} |`), "");
  }
  return out;
}
