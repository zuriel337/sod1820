// PA3 (ZURIEL, 2.12.2026): the personal-area buttons are the Royal family, with no behaviour change (Design V2 §14, button-family guard).
// Measured at 390px (iPhone 13, Pixel 5): 12 swatches named only by a hex string, 18 identical ↑/↓ buttons and 9 identical «מוצג» toggles in the page editor,
// «שמירה» / «התנתקות» / «או הדבק קישור (URL)» outside the family, «שמירת הפנקס» on wp-btn only, emoji tabs, a 99px conversation row.
// Static checks on the sources, plus the real PageEditor / MessagesHub pieces rendered on the server (esbuild, with the Supabase-bound modules stubbed).
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { cssDeviations, jsxDeviations, scanButtonFamily } from "../scripts/lib/buttonFamilyScan2029.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const FILES = {
  profile: "src/components/ProfileSettings.jsx",
  notes: "src/components/userCenter/PersonalNotes2029.jsx",
  messages: "src/features/personalPanels/MessagesHub.jsx",
  editor: "src/features/personalPanels/PageEditor.jsx",
};
const PERSONAL_JSX = [...Object.values(FILES), "src/components/contributor2029/WriterPersonalViews2029.jsx", "src/pages/WriterPersonal2029Page.jsx"];
const PANELS_CSS = "src/features/personalPanels/personalPanels2029.css";

// The opening tag of every <button ...>, found by brace depth (an arrow function inside an attribute holds a ">" of its own).
function buttonTags(source) {
  const tags = [];
  for (const match of source.matchAll(/<button\b/g)) {
    let depth = 0, quote = "", i = match.index + 7;
    for (; i < source.length; i++) {
      const ch = source[i];
      if (quote) { if (ch === quote && source[i - 1] !== "\\") quote = ""; continue; }
      if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) break;
    }
    tags.push(source.slice(match.index, i + 1));
  }
  return tags;
}
const unescape = (value) => value.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
// <button ...>inner</button> of a rendered string → { attrs, text }
function renderedButtons(html) {
  return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => {
    const attrs = {};
    for (const a of m[1].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) attrs[a[1]] = a[2] === undefined ? "" : unescape(a[2]);
    return { attrs, text: unescape(m[2].replace(/<[^>]*>/g, "")).trim(), inner: m[2] };
  });
}

// Supabase / auth / network bound modules are replaced by inert stubs: only the markup matters here.
const STUBS = {
  "lib/AuthContext.jsx": "export const useAuth = () => ({ user: null });",
  "lib/supabase.js": "export const supabase = {};",
  "lib/userCenter/writerPersonal2029.js": "export const loadOwnWriterIdentity = async () => ({}); export const personalMessagesReturnHref = (v) => v; export const writerPersonalHref = () => '';",
  "lib/avatar.js": "export const genAvatar = () => '';",
  "lib/notifications.js": "export const markDmNotificationsRead = async () => {}; export const PERSONAL_ATTENTION_REFRESH_EVENT = 'x';",
  "lib/commandCenter.js": "export const dmInbox = async () => []; export const dmThread = async () => []; export const dmSend = async () => ({}); export const repliesToMe = async () => []; export const myContributions = async () => [];",
  "lib/relativeTime2029.js": "export const bilingualDateLabel = () => '';",
  "lib/publicReadingRelease2029.js": "export const PUBLIC_READING_RELEASE = false;",
};
const stubPlugin = { name: "stubs", setup(b) {
  b.onResolve({ filter: /\.\.\/\.\.\/lib\// }, (args) => ({ path: args.path.replace(/^(\.\.\/)+/, ""), namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (args) => {
    assert.ok(STUBS[args.path], `unexpected import ${args.path}`);
    return { contents: STUBS[args.path], loader: "js" };
  });
} };
async function load() {
  const { outputFiles } = await build({
    stdin: {
      contents: `import React from 'react';import { renderToStaticMarkup } from 'react-dom/server';
import MessagesHub, { MESSAGE_TABS } from './src/features/personalPanels/MessagesHub.jsx';
import PageEditor, { PE_ACCENTS, PE_ACCENT_NAMES, PE_SECTIONS, PageEditorAccentPicker, PageEditorSectionRow, accentLabel, sectionTitle, moveLabel, visibilityLabel, removeLinkLabel } from './src/features/personalPanels/PageEditor.jsx';
export const render = (el) => renderToStaticMarkup(el);
export { React, MessagesHub, MESSAGE_TABS, PageEditor, PE_ACCENTS, PE_ACCENT_NAMES, PE_SECTIONS, PageEditorAccentPicker, PageEditorSectionRow, accentLabel, sectionTitle, moveLabel, visibilityLabel, removeLinkLabel };`,
      resolveDir: process.cwd(), loader: "jsx",
    },
    bundle: true, write: false, platform: "node", format: "cjs", external: ["react", "react-dom/server"], plugins: [stubPlugin],
    loader: { ".js": "jsx", ".css": "empty" }, define: { "import.meta.env": "{}" },
  });
  const module = { exports: {} };
  vm.runInNewContext(outputFiles[0].text, { module, exports: module.exports, require: createRequire(new URL("../package.json", import.meta.url)), console, window: undefined, document: undefined }, { timeout: 5000 });
  // Plain data crosses the vm realm as copies, so deepEqual compares values and not prototypes.
  const exported = module.exports, plain = (value) => JSON.parse(JSON.stringify(value));
  return { ...exported, PE_ACCENTS: plain(exported.PE_ACCENTS), PE_ACCENT_NAMES: plain(exported.PE_ACCENT_NAMES), PE_SECTIONS: plain(exported.PE_SECTIONS), MESSAGE_TABS: plain(exported.MESSAGE_TABS) };
}
const T = { bg: "#fff", line: "#ccc", ink: "#111", sub: "#555", acc: "#123", accSoft: "#eef" };

test("page editor swatches: every colour has a Hebrew accessible name (never the hex), the chosen one is aria-pressed with a visible mark", async () => {
  const { render, React, PageEditorAccentPicker, PE_ACCENTS, PE_ACCENT_NAMES, accentLabel } = await load();
  assert.equal(PE_ACCENTS.length, 12);
  const names = PE_ACCENTS.map((hex, i) => accentLabel(hex, i));
  assert.equal(new Set(names).size, 12, "twelve distinct names");
  for (const [i, name] of names.entries()) {
    assert.match(name, /^צבע [֐-׿ ]+$/, `${PE_ACCENTS[i]}: a Hebrew colour name`);
    assert.ok(!name.includes("#") && !name.includes(PE_ACCENTS[i]), "never the hex string");
  }
  assert.deepEqual(Object.keys(PE_ACCENT_NAMES).sort(), [...PE_ACCENTS].sort(), "the map names exactly the 12 swatches");
  assert.equal(accentLabel("#123456", 4), "צבע 5", "an unknown hex falls back to «צבע N»");
  assert.equal(accentLabel(undefined, 0), "צבע 1");

  const buttons = renderedButtons(render(React.createElement(PageEditorAccentPicker, { accent: PE_ACCENTS[2], onPick() {} })));
  assert.equal(buttons.length, 12);
  assert.deepEqual(buttons.map((b) => b.attrs["aria-label"]), names, "the rendered name is the pure function's name");
  assert.deepEqual(buttons.map((b) => b.attrs["aria-pressed"]), PE_ACCENTS.map((_, i) => i === 2 ? "true" : "false"), "aria-pressed marks only the chosen colour");
  for (const b of buttons) {
    assert.match(b.attrs.class, /\br29-chip\b/, "a choice is the Royal chip");
    assert.equal(b.attrs.type, "button");
    assert.ok(b.text === "" || b.text === "✓", "the swatch itself carries no text but the check mark");
  }
  assert.equal(buttons.filter((b) => b.text === "✓").length, 1, "the chosen swatch shows a check mark (state is not colour alone)");
  assert.equal(buttons[2].text, "✓");
  assert.match(buttons[0].attrs.style, /--r29-hue:\s*#9c7a1e/, "the chip is lit in the swatch colour");
});

test("page editor sections: every ↑ / ↓ / visibility control names its section, names are unique, ends stay disabled", async () => {
  const { render, React, PageEditorSectionRow, PE_SECTIONS, sectionTitle, moveLabel, visibilityLabel } = await load();
  assert.equal(sectionTitle("⭐ מובחרים (בראש)"), "מובחרים (בראש)");
  assert.equal(sectionTitle("🖼️ גלריה מוצגת"), "גלריה מוצגת");
  assert.equal(sectionTitle("ללא סמל"), "ללא סמל");
  assert.equal(moveLabel(-1, "הפוסטים שלי"), "הזז למעלה: הפוסטים שלי");
  assert.equal(moveLabel(1, "הפוסטים שלי"), "הזז למטה: הפוסטים שלי");
  assert.equal(visibilityLabel("הפוסטים שלי", true), "הפוסטים שלי: מוצג");
  assert.equal(visibilityLabel("הפוסטים שלי", false), "הפוסטים שלי: מוסתר");

  assert.equal(PE_SECTIONS.length, 9);
  const rows = PE_SECTIONS.map((section, index) => ({ section, index, visible: index % 3 !== 0 }));
  const html = rows.map(({ section, index, visible }) => render(React.createElement(PageEditorSectionRow,
    { T, label: section.label, visible, index, count: rows.length, onMove() {}, onToggle() {} })));
  const all = [];
  for (const [i, row] of html.entries()) {
    const { section, visible } = rows[i];
    const title = sectionTitle(section.label);
    assert.ok(title.length > 2 && !/^[^\p{L}\p{N}]/u.test(title), `${section.id}: a plain title`);
    const [up, down, toggle] = renderedButtons(row);
    assert.equal(up.attrs["aria-label"], `הזז למעלה: ${title}`);
    assert.equal(down.attrs["aria-label"], `הזז למטה: ${title}`);
    assert.equal(toggle.attrs["aria-label"], `${title}: ${visible ? "מוצג" : "מוסתר"}`);
    assert.equal(toggle.text, visible ? "מוצג" : "מוסתר", "the visible text stays");
    assert.ok(toggle.attrs["aria-label"].includes(toggle.text), "label in name: the visible text is part of the accessible name");
    assert.equal(toggle.attrs["aria-pressed"], visible ? "true" : "false");
    assert.match(up.attrs.class, /\br29-btn\b.*\bis-quiet\b.*\bis-icon\b/);
    assert.match(down.attrs.class, /\br29-btn\b.*\bis-quiet\b.*\bis-icon\b/);
    assert.match(toggle.attrs.class, /\br29-chip\b/);
    assert.ok(up.text === "↑" && down.text === "↓", "the arrows keep their glyphs");
    assert.equal("disabled" in up.attrs, i === 0, "the first section cannot move up");
    assert.equal("disabled" in down.attrs, i === rows.length - 1, "the last section cannot move down");
    assert.ok(!("disabled" in toggle.attrs));
    for (const control of [up, down, toggle]) assert.ok(control.attrs["aria-label"].includes(title), `${section.id}: the name carries the section title`);
    all.push(up, down, toggle);
  }
  assert.equal(all.length, 27);
  assert.equal(new Set(all.map((b) => b.attrs["aria-label"])).size, 27, "no two controls share an accessible name");
});

test("page editor: every button in the source is the Royal family, typed, with no local look; the data flow is untouched", () => {
  const source = read(FILES.editor);
  const tags = buttonTags(source);
  assert.ok(tags.length >= 8, `found ${tags.length} buttons`);
  for (const tag of tags) {
    assert.match(tag, /\btype="button"/, tag.slice(0, 70));
    assert.match(tag, /className="[^"]*\br29-(btn|chip)\b/, tag.slice(0, 70));
    assert.doesNotMatch(tag, /borderRadius/, tag.slice(0, 70));
  }
  assert.match(source, /r29-btn is-primary is-block/, "the one primary action");
  assert.match(source, /💾 שמור את הדף שלי/, "the save text is kept (browser tests find it by name)");
  assert.match(source, /supabase\.rpc\("update_my_page_config", \{ p_config \}\)/, "the RPC call is unchanged");
  assert.match(source, /sections,\n\s+highlights,\n\s+links:/, "the payload shape is unchanged");
  assert.doesNotMatch(source, /const chip = /, "no local chip look is left");
  // every ✕ / arrow is icon-only and named
  assert.match(source, /aria-label=\{removeLinkLabel\(l, i\)\}/);
  assert.match(source, /aria-label=\{moveLabel\(-1, title\)\}/);
  assert.match(source, /aria-label=\{moveLabel\(1, title\)\}/);
  assert.match(source, /aria-label=\{visibilityLabel\(title, visible\)\}/);
  assert.match(source, /aria-label=\{accentLabel\(hex, i\)\}/);
});

test("profile and notes: one primary action, quiet secondary ones, ids / handlers / texts kept", () => {
  const profile = read(FILES.profile);
  const tags = buttonTags(profile);
  for (const tag of tags) assert.match(tag, /className="r29-btn is-(primary|quiet)"/, tag.slice(0, 80));
  assert.equal(tags.length, 4, "save, sign out, paste-URL toggle, remove");
  assert.match(profile, /className="r29-btn is-primary" onClick=\{save\}/);
  assert.match(profile, /className="r29-btn is-quiet" onClick=\{async \(\) => \{ await signOut\(\); \(onSignOut \|\| onDone\)\?\.\(\); \}\}>התנתקות</);
  assert.match(profile, /aria-expanded=\{showUrl\} onClick=\{\(\) => setShowUrl\(v => !v\)\}>\{showUrl \? "הסתר" : "או הדבק קישור \(URL\)"\}/);
  assert.match(profile, /\{busy \? "שומר…" : avatarOnly \? "שמירת התמונה" : "שמירה"\}/, "texts kept");
  assert.match(profile, /htmlFor=\{`\$\{fieldId\}-name`\}/);
  assert.match(profile, /id=\{`\$\{fieldId\}-username`\}/);
  assert.match(profile, /<fieldset className=\{avatarOnly \? "r29" : undefined\} disabled=\{busy \|\| uploading/, "the avatar dialog has no .r29 ancestor: it gets its own scope");
  assert.equal(jsxDeviations(profile).length, 0);

  const notes = read(FILES.notes);
  assert.match(notes, /className="wp-btn wp-primary r29-btn is-primary" type="submit" disabled=\{disabled\|\|pending\.current\|\|!dirty\}>שמירת הפנקס</);
  assert.match(notes, /className="wp-btn r29-btn is-quiet" type="button" onClick=\{\(\)=>setAttempt\(x=>x\+1\)\}>ניסיון קריאה נוסף</);
  assert.doesNotMatch(notes, /localStorage|sod_notes_v1/, "the notes store is unchanged");
});

test("messages: two Royal chip tabs without emoji, state by aria-pressed plus a mark; rows are Royal cards of natural height", async () => {
  const { render, React, MessagesHub, MESSAGE_TABS } = await load();
  assert.deepEqual(MESSAGE_TABS.map(([id, label]) => [id, label]), [["dm", "הודעות"], ["replies", "תגובות אליי"]]);
  for (const [, label] of MESSAGE_TABS) assert.doesNotMatch(label, /\p{Extended_Pictographic}/u, "no emoji in a visible label");
  const html = render(React.createElement(MessagesHub, { T, goto() {} }));
  assert.match(html, /<div class="mh-tabs" role="group" aria-label="סוג ההודעות">/);
  const [dm, replies] = renderedButtons(html);
  assert.equal(dm.text.replace("✓", "").trim(), "הודעות");
  assert.equal(replies.text.replace("✓", "").trim(), "תגובות אליי");
  assert.equal(dm.attrs["aria-pressed"], "true");
  assert.equal(replies.attrs["aria-pressed"], "false");
  for (const tab of [dm, replies]) {
    assert.match(tab.attrs.class, /\br29-chip\b/);
    assert.match(tab.inner, /<span class="mh-tab-mark" aria-hidden="true">✓<\/span>/, "the mark is decoration: it stays out of the accessible name");
  }
  const source = read(FILES.messages);
  for (const tag of buttonTags(source)) {
    assert.match(tag, /\btype="button"/, tag.slice(0, 70));
    assert.match(tag, /className=(\{rowClass\}|"[^"]*\br29-(btn|chip|card)\b)/, tag.slice(0, 70));
    assert.doesNotMatch(tag, /borderRadius/, tag.slice(0, 70));
  }
  assert.match(source, /role="group" aria-label="סוג ההודעות"/);
  assert.doesNotMatch(source, /role="tab"/, "the browser tests find the tabs as buttons");
  assert.match(source, /className="r29-card mh-row" onClick=\{\(\) => openThread\(conv\)\}/, "the conversation row stays a list row (a button), now a Royal card");
  assert.match(source, /const rowClass = "r29-card mh-row mh-reply"/);
  assert.match(source, /className="r29-btn is-primary" onClick=\{send\}/);
  assert.match(source, /className="r29-btn is-quiet mh-more" onClick=\{loadMore\}/);
  assert.match(source, /markDmNotificationsRead\(conv\.counterpart, \{ userId: user\.id \}\)/, "opening a thread still reads its notification");
  assert.doesNotMatch(source, /\b99\b/, "no fixed 99px");
  // The date moved onto the name line; the row height is whatever the text needs, never below 44px.
  const css = read(PANELS_CSS);
  const row = css.match(/\.mh-row\{([^}]*)\}/)[1];
  assert.match(row, /min-block-size:44px/);
  assert.doesNotMatch(row.replace("min-block-size", ""), /(^|;)\s*(block-size|height|max-block-size|max-height)\s*:/, "no fixed or capped height");
  assert.match(css, /\.mh-conv-head\{[^}]*flex-wrap:wrap/);
});

test("target sizes and state: the Royal family itself guarantees 44px and the panel stylesheet never shrinks it", () => {
  const royal = read("src/components/experience2029/royal2029.css");
  assert.match(royal, /\.r29-btn\{[^}]*min-block-size:44px/);
  assert.match(royal, /\.r29-btn\.is-icon\{inline-size:44px;padding:0\}/);
  assert.match(royal, /\.r29-btn\.is-block\{inline-size:100%;min-block-size:48px/);
  assert.match(royal, /\.r29-chip\{[^}]*min-block-size:46px/);
  assert.match(royal, /\.r29-chip\[aria-pressed="true"\]/, "a pressed chip is lit by the family");
  const css = read(PANELS_CSS);
  assert.deepEqual(cssDeviations(css), [], "the panel stylesheet lays out only: no button look");
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = rule;
    if (!/pe-swatch(?!-dot)|pe-emblem|pe-visibility|mh-tab\b|mh-row/.test(selector)) continue;
    assert.doesNotMatch(body, /(^|;)\s*(max-)?(block-size|height|inline-size|width|max-inline-size|max-width)\s*:\s*([0-3]?\d|4[0-3])px/, `${selector.trim()}: never a target under 44px`);
  }
  assert.match(css, /\.r29-chip\.pe-swatch\{[^}]*min-inline-size:46px/);
  assert.match(css, /\.r29-chip\.pe-emblem\{[^}]*min-inline-size:46px/);
  assert.match(css, /\.pe-emblem\[aria-pressed="true"\]::after\{content:"✓"/, "a chosen emblem shows a mark, not only a colour");
});

test("no wp-btn without the Royal family in the personal-area components", () => {
  for (const file of PERSONAL_JSX) {
    for (const match of read(file).matchAll(/className="([^"]*)"/g)) {
      const tokens = match[1].split(/\s+/);
      if (tokens.includes("wp-btn")) assert.ok(tokens.includes("r29-btn"), `${file}: className="${match[1]}" has wp-btn but no r29-btn`);
    }
  }
  assert.equal([...read(FILES.notes).matchAll(/className="[^"]*\bwp-btn\b[^"]*\br29-btn\b[^"]*"/g)].length, 2, "both notes buttons carry the family");
});

test("the button-family baseline went down for the cleaned files and the scan agrees", () => {
  const baseline = JSON.parse(read("scripts/button-family-baseline-2029.json"));
  const before = { "src/components/ProfileSettings.jsx": 1, "src/features/personalPanels/MessagesHub.jsx": 2, "src/features/personalPanels/PageEditor.jsx": 1 };
  const scan = scanButtonFamily();
  for (const [file, was] of Object.entries(before)) {
    const now = baseline.files[file] ?? 0;
    assert.ok(now < was, `${file}: baseline ${was} -> ${now}`);
    assert.equal((scan[file] || []).length, 0, `${file}: no button look outside the family`);
  }
  assert.equal(scan["src/components/userCenter/PersonalNotes2029.jsx"], undefined);
  assert.equal(scan[PANELS_CSS], undefined);
  assert.equal(baseline.total, Object.values(baseline.files).reduce((a, b) => a + b, 0), "the total is the sum of the files");
  assert.ok(baseline.total <= 309, `total ${baseline.total} (was 313)`);
  for (const file of Object.values(FILES)) assert.equal(jsxDeviations(read(file)).length, 0, file);
});
