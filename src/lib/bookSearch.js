// The search inside the words of one book, for the reader of the sources and for the reading page alike.
export function normalizeSearch(value) {
  return String(value || "").normalize("NFKC").replace(/[\u0591-\u05c7]/g, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("he");
}
/** Pages whose words can be looked in: read from a scan by a machine, or taken from the author's own file. */
const READ = new Set(["machine_candidate", "author_file"]);
export const searchablePages = pageText => (pageText?.pages || []).filter(item => READ.has(item.extraction_status)).map(item => ({ ...item, normalizedText: normalizeSearch(item.text) }));
/** The pages of the scan in which the words stand, in the order of the book. */
export const findInBook = (pages, words) => { const wanted = normalizeSearch(words); return wanted.length < 2 ? [] : pages.filter(item => item.normalizedText.includes(wanted)).map(item => Number(item.pdf_page)); };
