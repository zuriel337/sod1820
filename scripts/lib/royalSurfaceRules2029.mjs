// WHAT THE PALACE DOES NOT ACCEPT ON A SURFACE (ZURIEL 26.12.2026; Design V2 §14.19). Read by the existing design-family scan (designFamilyScan2029.mjs) and by its existing test:
// no second gate. The rules forbid a GENERIC look and a private copy of a shared part. They never forbid an artwork: colour, light, depth, glass, motion and 3D are free, in one of two places:
//   · a named room colour:  --room-<name> / --art-<name>  (declared once, used everywhere in the room);
//   · the scenery itself:   a rule under .r29-scenery or [data-art].
// A box is welcome when it says its role: [data-box="field|choice|sheet|scroll|data|contrast"], or it is a control.

const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\(\s*[\d.]/i;
const NEUTRAL = /^(?:#(?:000|fff|000000|ffffff)(?:[0-9a-f]{1,2})?|rgba?\(\s*(?:0\s*[, ]\s*0\s*[, ]\s*0|255\s*[, ]\s*255\s*[, ]\s*255)\b.*)$/i;
// The stock colours of the common kits: whoever writes them has not looked at the palace. Forbidden even as a room colour.
const STOCK = /#(?:3b82f6|2563eb|1d4ed8|60a5fa|93c5fd|0ea5e9|38bdf8|6366f1|4f46e5|818cf8|8b5cf6|7c3aed|a78bfa|0d6efd|007bff|0070f3|1976d2|2196f3|1e90ff|4285f4|5865f2|f3f4f6|e5e7eb|d1d5db|9ca3af|6b7280|374151|1f2937|111827|f8fafc|e2e8f0|64748b|334155|1e293b|0f172a)\b|\b(?:dodgerblue|cornflowerblue|royalblue|lightgray|lightgrey|whitesmoke)\b/i;
const CONTROL = /(?:^|[\s>+~,(])(?:button|input|select|textarea|summary|label|a|option|dialog)(?=[\s.:#[,)>+~]|$)|\[role=|\[data-box|\[type=|\.r29-(?:btn|input|check|chip|sheet|field)|::(?:-webkit-|-moz-)/;
const ART = /\.r29-scenery|\[data-art\b/;
const OWNERS = /(?:^|\/)(?:royal2029|royalArt2029|sod2029|systemFrame2029|experienceObservatory2029)\.css$/;   // the shared look itself
const SHARED = /\.(?:r29-(?:btn|hall|card|chip|input|field|sheet|status|check|badge|medal)|sod29-(?:section|card|row|state|action|frame-state))(?![\w-])/;

export function cssRules(css) {   // flat list of { selector, body }, nested blocks included, comments and strings set aside
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ""), out = [], stack = [];
  let from = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === "\"" || c === "'") { for (i += 1; i < text.length && text[i] !== c; i += 1) if (text[i] === "\\") i += 1; continue; }
    if (c === "{") {
      const head = text.slice(from, i), cut = head.lastIndexOf(";"), up = stack[stack.length - 1];
      if (up && cut >= 0) up.body += head.slice(0, cut + 1);
      const own = head.slice(cut + 1).trim(), at = own.startsWith("@");
      stack.push({ at: at ? own : up?.at || "", selector: at ? up?.selector || "" : up?.selector ? own.split(",").map(part => part.includes("&") ? part.replaceAll("&", up.selector) : `${up.selector} ${part.trim()}`).join(",") : own, body: "" });
      from = i + 1;
    } else if (c === "}") {
      const rule = stack.pop(); if (rule) { rule.body += text.slice(from, i); if (rule.body.trim()) out.push(rule); }
      from = i + 1;
    }
  }
  return out;
}
const declarations = body => body.split(/;(?![^(]*\))/).map(line => { const at = line.indexOf(":"); return at < 0 ? null : [line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim()]; }).filter(Boolean);
const paints = value => value && !/^(?:none|0|transparent|inherit|unset|initial|revert)\b(?!.*,)/i.test(value);

export function judgeCss(css, rel = "") {
  const found = [], say = (rule, where, what) => found.push({ rule, where: where.replace(/\s+/g, " ").slice(0, 90), what });
  for (const { selector, body, at } of cssRules(css)) {
    if (/^@(?:font-face|property|page)/.test(at)) { if (/^@font-face/.test(at)) say("font", at, "a private font file"); continue; }
    const list = declarations(body), art = ART.test(selector), keyframes = /^@(?:-webkit-)?keyframes/.test(at);
    const get = name => list.find(([key]) => key === name)?.[1] || "";
    for (const [key, value] of list) {
      if (STOCK.test(value)) say("stock colour", selector, `${key}: ${value.match(STOCK)[0]}`);
      else if (COLOR.test(value) && !art && !/^--(?:room|art)-/.test(key) && !/mask/.test(key)) {
        const colours = value.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\([^)]*\)/gi) || [];
        if (colours.some(colour => !(NEUTRAL.test(colour) && /shadow|filter|gradient|color-mix/.test(key + value)))) say("colour outside the palette", selector, `${key}: ${colours[0]}`);
      }
      if (key === "font-family" && !/^(?:var\(|inherit)/.test(value)) say("font", selector, value.slice(0, 40));
      if (key === "font" && /(?:serif|arial|system-ui|roboto|inter|helvetica|courier|georgia)/i.test(value)) say("font", selector, value.slice(0, 40));
    }
    if (keyframes) { if (/(?:spin|spinner|loading|shimmer|skeleton)/i.test(at)) say("own loading", at, "use CanonicalProgress or .r29-status"); continue; }
    const fill = paints(get("background")) || paints(get("background-color")), radius = get("border-radius"), round = parseFloat(radius) >= 6 && !/^(?:\d{3,}px|50%|100%)/.test(radius), // a pill and a medallion are not boxes
       line = paints(get("border")), raised = paints(get("box-shadow"));
    if (fill && round && (line || raised) && !art && !selector.split(/,(?![^(]*\))/).every(part => CONTROL.test(part))) say("box without a role", selector, "open space, or data-box with its role");
    if (!OWNERS.test(rel) && SHARED.test(selector.split(/,(?![^(]*\))/).map(part => part.trim().split(/[\s>+~]+/).pop()).join(",")) && (fill || line || raised || get("border-radius"))) say("private copy of a shared part", selector, "extend royal2029.css instead");
  }
  return found;
}

export function judgeJsx(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1"), found = [], say = (rule, where, what) => found.push({ rule, where: where.replace(/\s+/g, " ").slice(0, 90), what });
  const has = name => new RegExp(`import[^;]*\\b${name}\\b|\\b${name}\\s*=\\s*(?:React\\.)?lazy`).test(text);
  if (!has("RoyalSheet2029")) for (const [hit] of text.matchAll(/<dialog\b[^>]*|<\w+\b[^>]*(?:role=["']dialog["']|aria-modal)[^>]*/g)) if (!/^<RoyalSheet2029/.test(hit)) say("own dialog", hit, "use RoyalSheet2029");
  for (const [hit, tag] of text.matchAll(/<(input|textarea|select)\b(?:[^>{]|\{[^}]*\})*>/g)) if (/className=/.test(hit) && !/r29-/.test(hit) && !/type=["'](?:hidden|range|checkbox|radio|file|color)["']/.test(hit)) say("own field", hit, `<${tag}> with r29-input, or with no class`);
  for (const [hit] of text.matchAll(/<button\b(?:[^>{]|\{(?:[^{}]|\{[^}]*\})*\})*>/g)) if (/className=(?:["'][^"']+["']|\{[^}]*["'`])/.test(hit) && !/r29-|data-art/.test(hit)) say("own button", hit, "r29-btn, r29-chip, or no class");
  if (!has("CanonicalProgress") && !has("FrameState")) for (const [hit] of text.matchAll(/<(\w+)\b[^>]*>\s*(?:טוען|טוענים|נטען|Loading)[^<]*/g)) if (!/r29-status|^<WaitingLine\b/.test(hit)) say("own loading", hit, "CanonicalProgress, WaitingLine, FrameState or r29-status");
  for (const [hit] of text.matchAll(/<\w+\b(?:[^>{]|\{[^}]*\})*role=["']alert["'](?:[^>{]|\{[^}]*\})*>/g)) if (/className=/.test(hit) && !/r29-status/.test(hit)) say("own error", hit, "FrameState or r29-status");
  for (const [hit] of text.matchAll(/\bwindow\.(?:confirm|alert|prompt)\(/g)) say("browser dialog", hit, "use RoyalSheet2029");
  for (const [, style] of text.matchAll(/style=\{\{([\s\S]{0,400}?)\}\}/g)) {
    if (STOCK.test(style)) say("stock colour", `style ${style}`, style.match(STOCK)[0]);
    else if (COLOR.test(style) && !/["']--(?:room|art)-/.test(style)) say("colour outside the palette", `style ${style}`, style.match(COLOR)[0]);
    if (/background/.test(style) && /borderRadius/.test(style) && /border\s*:|boxShadow/.test(style)) say("box without a role", `style ${style}`, "open space, or data-box with its role");
  }
  return found;
}
// Foundation 8 of the plan: a control is known by a fixed identity and not by its wording. It carries data-action-id="<room.action>", listed in scripts/lib/pageActions2029.mjs
// (test/page-action-identity-2029.test.mjs holds the list and the components equal). The buttons of today stay as they are; a new one, or a rebuilt page, brings its identity along.
export function judgeActions(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, blank => blank.replace(/[^\n]/g, " ")), found = [];
  for (const { index } of text.matchAll(/<button\b/g)) {
    let end = index + 7, depth = 0, quote = "";
    for (; end < text.length; end += 1) {
      const c = text[end];
      if (quote) { if (c === "\\") end += 1; else if (c === quote) quote = ""; }
      else if (c === "\"" || c === "'" || c === "`") quote = c;
      else if (c === "{") depth += 1; else if (c === "}") depth -= 1;
      else if (c === ">" && !depth) break;
    }
    const tag = text.slice(index, end + 1);
    if (!/\bdata-action-id\s*=/.test(tag)) found.push({ rule: "action without an identity", where: tag.replace(/\s+/g, " ").slice(0, 90), what: "data-action-id, listed in scripts/lib/pageActions2029.mjs" });
  }
  return found;
}
// The library wall (foundation2029) is a private preview that shows old looks beside new ones; test/royal-foundation-registry-337.test.mjs keeps it out of the product.
export const DESIGN_FILE = /^src\/(?!.*\.test\.)(?!components\/foundation2029\/).*\.(?:css|jsx)$/;
export const judgeSurface = (rel, text) => rel.endsWith(".css") ? judgeCss(text, rel) : /\.jsx$/.test(rel) ? [...judgeJsx(text), ...judgeActions(text)] : [];

// A room whose look ZURIEL has already approved says so at the head of its file:  /* approved-design: <journal id> */ .  Its own colours and containers are then reported and not refused.
// The same id must stand in the "decision" of the DESIGN_2029 line, so it is seen in review. Stock colours, private fonts, dialogs, buttons and loading stay refused.
const APPROVED = /approved-design:\s*([0-9a-f]{8})/i, WAIVED = new Set(["colour outside the palette", "box without a role"]);
export const approvedDesigns = files => [...new Set(files.flatMap(({ after }) => (after || "").slice(0, 900).match(APPROVED)?.[1]?.toLowerCase() || []))];

// files: [{ path, before: text | null, after: text | null }].  A new file is clean; an existing one never grows. There is no baseline file to raise: the base of the change is the measure.
export function judgeChange(files) {
  const refused = [], noted = [];
  for (const { path, before, after } of files) {
    if (after == null || !DESIGN_FILE.test(path)) continue;
    const now = judgeSurface(path, after), old = before == null ? [] : judgeSurface(path, before), approved = APPROVED.test(after.slice(0, 900));
    for (const rule of new Set(now.map(item => item.rule))) {
      const mine = now.filter(item => item.rule === rule), had = old.filter(item => item.rule === rule);
      if (mine.length <= had.length) continue;
      const known = had.map(item => item.where + item.what), fresh = mine.filter(item => { const at = known.indexOf(item.where + item.what); if (at < 0) return true; known.splice(at, 1); return false; });
      (approved && WAIVED.has(rule) ? noted : refused).push({ path, rule, was: before == null ? null : had.length, now: mine.length, items: fresh.slice(0, 5) });
    }
  }
  return { refused, noted };
}
export const describe = list => list.map(({ path, rule, was, now, items }) => `${path} · ${rule} · ${was == null ? `${now} in a new file` : `${was} -> ${now}`}\n${items.map(item => `      ${item.where} · ${item.what}`).join("\n")}`).join("\n");
