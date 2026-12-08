// Bounded HTML-entity decoding for display text (titles, captions). No imports: it is shared by the client SEO projection, the server
// document (api/og.js) and the content-title helpers, so one decoder serves all of them. Never used to build HTML: output is plain text.
const NAMED_ENTITIES = Object.freeze({
  amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ",
  hellip: "…", ndash: "–", mdash: "—", lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"',
});

function decodeEntitiesOnce(value) {
  return String(value || "").replace(/&(?:#(\d{1,6})|#[xX]([0-9a-fA-F]{1,6})|([a-zA-Z]{2,8}));/g, (match, dec, hex, name) => {
    if (name) return NAMED_ENTITIES[name] ?? match;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    try { return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match; } catch { return match; }
  });
}

/** Decodes repeated / double-encoded HTML entities (&amp;quot; -> &quot; -> ") with a bounded pass count. */
export function decodePublicEntities(value, passes = 4) {
  let text = String(value ?? "");
  for (let i = 0; i < passes; i += 1) {
    const next = decodeEntitiesOnce(text);
    if (next === text) break;
    text = next;
  }
  return text;
}
