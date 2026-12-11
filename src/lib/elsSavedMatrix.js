import { elsOccurrenceId, elsStateAxisOccurrenceId, parseElsOccurrenceId, sameElsOccurrence } from "./research/elsOccurrenceIdentity.js";
export function elsAxisReadingMatches(state, label) {
  const occurrence = parseElsOccurrenceId(elsStateAxisOccurrenceId(state));
  return Boolean(occurrence && elsOccurrenceId({ ...occurrence, term: label }) === occurrence.occurrenceId);
}

// Translate the old display direction only when the saved engine proof
// independently names the same occurrence with its signed direction.
export function savedMatrixDirection(row, proof = row?.engine_detail) {
  if (row?.direction === "fwd" || row?.direction === "back") return row.direction;
  const sign = row?.direction === "down" ? 1 : row?.direction === "up" ? -1 : 0;
  if (!sign || proof?.engine !== "fn_els_search" || ![0, "0"].includes(proof.position_base)
    || Number(proof.dir) !== sign || proof.start_index == null || proof.start_index === "") return null;
  const saved = elsOccurrenceId({ corpusId: row.corpus_id, term: row.search_term, skip: row.skip_distance, dir: sign, start: row.start_index });
  const verified = elsOccurrenceId({ corpusId: proof.corpus_id, term: proof.term, skip: proof.skip, dir: proof.dir, start: Number(proof.start_index) });
  return saved && saved === verified ? sign === 1 ? "fwd" : "back" : null;
}

// Presentation/replay adapter for the existing els_records identity.
export function hasExactSavedMatrix(row, direction = savedMatrixDirection(row)) {
  return Number.isInteger(row?.start_index) && row.start_index >= 0
    && Number.isInteger(row?.skip_distance) && row.skip_distance >= 2
    && ["fwd", "back"].includes(direction) && Boolean(row?.corpus_id);
}

export function savedMatrixToItem(row) {
  if (!row) return null;
  const direction = savedMatrixDirection(row);
  return {
    id: row.id || null, slug: row.slug || "", name: row.title || row.search_term,
    term: row.search_term, skip: Math.abs(row.skip_distance || 0), scope: row.scope || "torah",
    start: Number.isInteger(row.start_index) ? row.start_index : null,
    dir: direction === "back" ? -1 : direction === "fwd" ? 1 : null,
    corpusId: row.corpus_id || null,
    // The exact occurrence with its corpus (the engine's occurrence_id); a record without exact coordinates opens as before.
    ...(hasExactSavedMatrix(row, direction) ? { occurrenceId: savedMatrixOccurrenceId(row) } : {}),
    words: Array.isArray(row.positions?.findings) ? row.positions.findings : [],
    searchWindow: row.positions?.searchWindow || null, view: row.positions?.view || null,
    hideMain: !!row.positions?.hideMain,
    postUrl: row.positions?.postUrl || "", postTitle: row.positions?.postTitle || "",
    desc: row.description || "", image: row.image_url || "", author: row.author_name || "",
  };
}

export function elsMatrixLoadKey(row, journey) {
  if (journey) return JSON.stringify(journey);
  return row ? JSON.stringify([row.id, row.search_term, row.skip_distance, row.scope, row.start_index, savedMatrixDirection(row), row.corpus_id]) : null;
}

export function savedMatrixOccurrenceId(row) {
  const direction = savedMatrixDirection(row);
  return hasExactSavedMatrix(row, direction) ? elsOccurrenceId({ corpusId: row.corpus_id, term: row.search_term, skip: row.skip_distance,
    dir: direction === "back" ? -1 : 1, start: row.start_index }) : null;
}

// The open matrix is the saved one only when it is the same exact occurrence in the same corpus (the occurrence_id).
export function savedMatrixMatchesAxis(row, state) {
  if (!hasExactSavedMatrix(row) || state?.verification?.state !== "MATCH") return false;
  return (row.scope || "torah") === state.scope && sameElsOccurrence(savedMatrixOccurrenceId(row), elsStateAxisOccurrenceId(state));
}

export function savedMatrixWorkspaceHref(row, mode) {
  const href = row?.slug ? `/code?cipher=${encodeURIComponent(row.slug)}`
    : row?.id ? `/code?record=${encodeURIComponent(row.id)}` : "/code";
  return href !== "/code" && (mode === "research" || mode === "classic") ? `${href}&mode=${mode}` : href;
}

// Three separate states of one cipher (ZURIEL 26.11.2026): private / on my page (open to everyone) / in the central library.
// Page-only and pending remain readable for historical submissions.
export function cipherTier(row) {
  if (row.status === "hidden" && row.visibility === "private") return { key: "hidden", label: "מוסתר מהציבור" };
  if (row.status === "published" && row.visibility === "public") return { key: "library", label: "בספרייה המרכזית" };
  if (row.visibility === "public" && row.self_published && row.status === "pending") return { key: "requested", label: "בדף שלי · ממתין לאישור הספרייה" };
  if (row.visibility === "public" && row.self_published) return { key: "page", label: "בדף שלי (ציבורי)" };
  return { key: "private", label: "פרטי" };
}

export function cipherAnchorNumber(value) {
  return /^\d{1,10}$/.test(String(value)) && Number(value) > 0 && Number(value) <= 2147483647 ? Number(value) : null;
}
