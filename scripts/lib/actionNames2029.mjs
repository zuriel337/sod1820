// Judging accessible names, apart from finding actions (package 15). Pure: a browser check reads the controls, this decides.
// A finding is written by identities and never by wording, so rewording a control cannot turn a recorded finding into a new one.
//   { state, kind: 'missing' | 'repeated', controls: { '<action id or unlisted>': how many }, name }
// `name` is today's repeated name, for whoever reads the failure. The recorded list does not compare it.
const clean = (name) => String(name || '').replace(/\s+/g, ' ').trim();
const tally = (controls) => {
  const out = {};
  for (const control of controls) { const key = control.id || 'unlisted'; out[key] = (out[key] || 0) + 1; }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
};

export function nameFindings(state, controls) {
  const named = new Map(), missing = [];
  for (const control of controls) {
    const name = clean(control.name);
    if (!/[\p{L}\p{N}]/u.test(name)) missing.push(control);
    else named.set(name, [...(named.get(name) || []), control]);
  }
  const out = missing.length ? [{ state, kind: 'missing', controls: tally(missing) }] : [];
  for (const [name, group] of named) if (group.length > 1) out.push({ state, kind: 'repeated', controls: tally(group), name });
  return out;
}

/** The findings that the recorded list does not cover. Each recorded entry covers one finding, of its own size or smaller. */
export function beyondKnown(findings, known) {
  const left = [...known], size = (finding) => Object.values(finding.controls).reduce((sum, count) => sum + count, 0);
  const covers = (entry, finding) => entry.state === finding.state && entry.kind === finding.kind
    && Object.entries(finding.controls).every(([id, count]) => (entry.controls[id] || 0) >= count);
  return [...findings].sort((a, b) => size(b) - size(a)).filter((finding) => {
    const at = left.findIndex((entry) => covers(entry, finding));
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}
