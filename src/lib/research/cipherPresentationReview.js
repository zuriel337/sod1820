import { calcGem } from "../gematriaCore.js";
import { hasExactSavedMatrix } from "../elsSavedMatrix.js";
import { elsOccurrenceId, parseElsOccurrenceId } from "./elsOccurrenceIdentity.js";
import { analyzeNumberMath } from "./numberMathProfile.js";
import { projectCipherMeaning } from "./cipherMeaningPresentation.js";

// Public occurrences verified in the isolated S5 replay. Use the coordinates
// only while the saved row still agrees, then let the existing engine verify
// the occurrence again. This supplies a read-only pilot while repairs await approval.
const reviewedOccurrences = {
  "ed87c3f7-69a3-4ce9-9b93-a1f1985143a9": "els:0b022e8eef6f9c16:משיחטבתעשירי:1820:1:15170",
  "b34e3340-1629-4e96-a996-76d598f0dfcb": "els:0b022e8eef6f9c16:מגלתאסתר:424:1:226523",
  "f9ebda77-93db-46d3-9bbd-19abcf53ee04": "els:0b022e8eef6f9c16:יוממשיחבא:583:-1:239480",
};

export function reviewedCipherMatrix(row) {
  if (import.meta.env?.VITE_ELS_TORAH_KEDOSHA_REVIEW === "true"
    && row?.id === "efe4a200-8794-43df-81f7-36fb4df3dd24" && row.visibility === "public" && row.status === "published"
    && row.scope === "torah" && row.start_index === 50890 && row.skip_distance === 10065 && row.corpus_id === "0b022e8eef6f9c16"
    && row.direction === "down" && row.positions?.findings?.length === 2
    && row.positions.findings[0]?.t === "התורה" && row.positions.findings[1]?.t === "אמיתית") {
    return { ...row, direction: "fwd", reviewReadOnly: true, positions: { ...row.positions, findings: [
      { ...row.positions.findings[0], sh: ["20132_-1_131400"] },
      { ...row.positions.findings[1], sh: ["10066_-1_111271"] },
      { t: "בריתאור", color: "#e0851b", sh: ["2_1_60935"] },
    ] } };
  }
  if (!row || hasExactSavedMatrix(row) || row.visibility !== "public" || row.status !== "published") return row;
  const hit = parseElsOccurrenceId(reviewedOccurrences[row.id]);
  if (!hit || row.scope !== "torah" || row.direction !== "down" || row.skip_distance !== hit.skip
    || (row.start_index != null && row.start_index !== hit.start) || (row.corpus_id != null && row.corpus_id !== hit.corpusId)
    || elsOccurrenceId({ ...hit, term: row.search_term }) !== hit.occurrenceId) return row;
  return { ...row, start_index: hit.start, corpus_id: hit.corpusId, direction: hit.dir === 1 ? "fwd" : "back" };
}

// Display terms approved for this view. Values are supplied by the canonical
// gematria calculator; a displayed term still needs evidence in this record.
const masterExpressions = [
  { expression: "משיח בן דוד" },
  { expression: "שכינה" },
  { expression: "מספר שמות יהוה בכל התורה", meaning: "עוגן־העל · סוד הוי״ה" },
];
const definitions = masterExpressions.map(term => ({
  ...term, value: calcGem(term.expression), verified: true, method: "רגיל",
}));

const yearToken = /^תש[א-ת]{1,2}$/u;

export function projectSavedCipherMeaning(row, findings) {
  const description = row.description || "";
  const mirror = /\b(\d+) שזה בהיפוך (\d+)\s*=\s*שכינה/u.exec(description);
  const skip = row.skip_distance;
  const sourceRelations = mirror && Number(mirror[1]) === skip ? [{
    recordId: row.id, input: skip, value: Number(mirror[2]), transform: "digit_reverse", excerpt: mirror[0],
    canonicalResult: analyzeNumberMath(skip).digit_structure?.reversed,
  }] : [];
  const tokens = description.replace(/[״"׳']/g, "").split(/[^א-ת]+/u).filter(word => yearToken.test(word));
  const yearMentions = findings.flatMap(({ label: term }) => {
    const year = yearToken.test(term) ? term : tokens.find(token => term.endsWith(token));
    return year ? [{
      recordId: row.id, proof: "verified_saved_finding", year: 5000 + calcGem(year),
      label: year.slice(0, -1) + "״" + year.slice(-1),
    }] : [];
  });
  return projectCipherMeaning({ ...row, skip, yearMentions }, { definitions, sourceRelations });
}
