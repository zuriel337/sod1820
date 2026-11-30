import manifest from "../../tools/els/data/tk-meta.json" with { type: "json" };
import { elsOccurrenceId, elsStateAxisOccurrenceId, parseElsOccurrenceId, sameElsOccurrence } from "./research/elsOccurrenceIdentity.js";

export const canonicalElsCorpusIds = Object.freeze({ torah: manifest.lettersSha256.slice(0, 16), tanakh: manifest.lettersSha256 });
// Presentation/replay adapter for the existing els_records identity. No inferred coordinates.
export function hasExactSavedMatrix(row) {
  return savedMatrixOccurrenceId(row) !== null;
}

export function savedMatrixToItem(row) {
  if (!row) return null;
  const occurrenceId = savedMatrixOccurrenceId(row);
  return {
    id: row.id || null, slug: row.slug || "", name: row.title || row.search_term,
    term: row.search_term, skip: Math.abs(row.skip_distance || 0), scope: row.scope || "torah",
    start: Number.isInteger(row.start_index) ? row.start_index : null,
    dir: row.direction === "back" ? -1 : row.direction === "fwd" ? 1 : null,
    corpusId: row.corpus_id || null,
    // The exact occurrence with its corpus (the engine's occurrence_id); a record without exact coordinates opens as before.
    ...(occurrenceId ? { occurrenceId } : {}),
    words: Array.isArray(row.positions?.findings) ? row.positions.findings : [],
    searchWindow: row.positions?.searchWindow || null, view: row.positions?.view || null,
    hideMain: !!row.positions?.hideMain,
    postUrl: row.positions?.postUrl || "", postTitle: row.positions?.postTitle || "",
    desc: row.description || "", image: row.image_url || "", author: row.author_name || "",
  };
}

export function elsMatrixLoadKey(row, journey) {
  if (journey) return JSON.stringify(journey);
  return row ? JSON.stringify([row.id, row.search_term, row.skip_distance, row.scope, row.start_index, row.direction, row.corpus_id]) : null;
}

export function savedMatrixOccurrenceId(row) {
  if (!Object.hasOwn(canonicalElsCorpusIds, row?.scope) || row.corpus_id !== canonicalElsCorpusIds[row.scope]
    || !Number.isSafeInteger(row.skip_distance) || row.skip_distance < 2
    || typeof row.search_term !== "string" || !["fwd", "back"].includes(row.direction)) return null;
  const occurrence = parseElsOccurrenceId(elsOccurrenceId({ corpusId: row.corpus_id, term: row.search_term, skip: row.skip_distance,
    dir: row.direction === "back" ? -1 : 1, start: row.start_index }));
  if (!occurrence) return null;
  const length = row.scope === "torah" ? manifest.torahLetters : manifest.totalLetters;
  const last = occurrence.start + occurrence.dir * occurrence.skip * (occurrence.term.length - 1);
  return occurrence.start < length && last >= 0 && last < length ? occurrence.occurrenceId : null;
}

// The open matrix is the saved one only when it is the same exact occurrence in the same corpus (the occurrence_id).
export function savedMatrixMatchesAxis(row, state) {
  return state?.verification?.state === "MATCH" && row?.scope === state.scope
    && sameElsOccurrence(savedMatrixOccurrenceId(row), elsStateAxisOccurrenceId(state));
}

export function savedMatrixWorkspaceHref(row, mode) {
  const href = row?.slug ? `/code?cipher=${encodeURIComponent(row.slug)}`
    : row?.id ? `/code?record=${encodeURIComponent(row.id)}` : "/code";
  return href !== "/code" && (mode === "research" || mode === "classic") ? `${href}&mode=${mode}` : href;
}

export function cipherAnchorNumber(value) {
  return /^\d{1,10}$/.test(String(value)) && Number(value) > 0 && Number(value) <= 2147483647 ? Number(value) : null;
}

export function publicCipherAnchorHref(value) {
  const anchor = cipherAnchorNumber(value);
  return anchor == null ? "/codes" : `/codes?anchor=${anchor}`;
}

// Three separate states of one cipher (ZURIEL 26.11.2026): private / on my page (open to everyone) / in the central library.
// Page publication needs no approval; the library needs the administrator's approval, requested through the existing queue.
export const publicCipherVisibility = Object.freeze({ visibility: "public" });
export const centralCipherPublication = Object.freeze({ ...publicCipherVisibility, status: "published" });
export const publicCipherTierFilter = "status.eq.published,self_published.eq.true";

export function cipherPublicationTier(row) {
  if (row?.visibility !== publicCipherVisibility.visibility) return "private";
  if (row.status === centralCipherPublication.status) return "library";
  if (row.self_published !== true) return "private";
  return row.status === "pending" ? "requested" : "page";
}

const tierLabels = {
  library: "בספרייה המרכזית", requested: "בדף שלי · ממתין לאישור הספרייה",
  page: "בדף שלי (ציבורי)", private: "פרטי",
};

export function cipherTier(row) {
  const key = cipherPublicationTier(row);
  return { key, label: tierLabels[key] };
}
