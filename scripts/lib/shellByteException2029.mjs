// A recorded, PR-scoped allowance for the byte comparison against the exact base (ZURIEL, 18.12.2026). It adds NO new authority:
// the approval itself is the existing recorded exception ("חריגה מאושרת: work_log <id>", bound to this PR, its exact head and files, with an
// expiry; verified at `closure-gate --merge-check`). This only lets the CI comparison read the cap the owner approved from the PR body.
// CI cannot read the work log, so it checks the FORM and the hard ceiling; the approval row is checked at the approval gate, which also
// requires the row's quote to name at least this many bytes. File counts, the absolute budget, the baseline ratchet and the history are never affected.
export const SHELL_EXCEPTION_MAX_BYTES = 64;
const LINE = /(?:^|\n)\s*[-*>]?\s*(?:חריגה מאושרת|approved exception)\s*:\s*(?:work_log\s*)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})[^\n]*?(?:עד|up to)\s*(\d{1,3})\s*(?:בתים|bytes)/i;

// -> { ref, bytes } or null. A cap above the ceiling is ignored entirely (the declaration is invalid, not clamped).
export function shellByteException(body) {
  const m = LINE.exec(String(body || ""));
  if (!m) return null;
  const bytes = Number(m[2]);
  return Number.isSafeInteger(bytes) && bytes > 0 && bytes <= SHELL_EXCEPTION_MAX_BYTES ? { ref: m[1].toLowerCase(), bytes } : null;
}

// The cap an approval row's quote grants ("... עד 20 בתים ..."), or 0.
export function approvedShellBytes(quote) {
  const m = /(?:עד|up to)\s*(\d{1,3})\s*(?:בתים|bytes)/i.exec(String(quote || ""));
  return m ? Number(m[1]) : 0;
}
