import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DESIGN_V2_PALETTES, royalRoomVars } from "../src/lib/palette2029.js";
import { findingColorChoices, projectFindingColor } from "../src/components/experience2029/elsFindingColors2029.js";

// Design V2 §4: the same semantic roles in Day, Parchment and Night.
const SPEC = {
  light: { accent: "#315DD5", accentText: "#2454B8", accentSecondary: "#7249A5", accentDiscovery: "#086C70", ink: "#172B46" },
  parchment: { accent: "#315DD5", accentText: "#284E9F", accentSecondary: "#764B87", accentDiscovery: "#176965", ink: "#312B23" },
  dark: { accent: "#315DD5", accentText: "#A8C7FF", accentSecondary: "#C2A8FA", accentDiscovery: "#69DED7", ink: "#F5F5F0" },
};
for (const [preset, roles] of Object.entries(SPEC)) {
  for (const [role, value] of Object.entries(roles)) assert.equal(DESIGN_V2_PALETTES[preset][role].toUpperCase(), value, `${preset}.${role}`);
}
const night = DESIGN_V2_PALETTES.dark;
assert.equal(night.focusRing.toUpperCase(), night.accentDiscovery.toUpperCase(), "focus follows the discovery role in every preset");
assert.equal(DESIGN_V2_PALETTES.light.focusRing.toUpperCase(), DESIGN_V2_PALETTES.light.accentDiscovery.toUpperCase());
assert.equal(night.onAccent.toUpperCase(), "#FFFFFF");
// Night is dark sapphire on every surface (Design V2 §14.18, 24.12.2026); the Crown gold identity is untouched.
assert.equal(night.pageBg, "#050B1D");
assert.equal(night.card, "#0A1530");
for (const role of ["pageBg", "card", "cardSoft", "cardRaised", "frame", "frameSoft"]) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(night[role].slice(i, i + 2), 16));
  assert.ok(b > g && g > r, `${role} is a blue surface, never a brown one`);
}
assert.equal(night.brandGold, "#F9BA3F");
assert.equal(night.brandSapphire, "#1957D9");
assert.match(night.border, /212,175,55/);

// WCAG contrast of the Night text roles on the Night card (relative luminance).
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const role of ["accentText", "accentSecondary", "accentDiscovery", "ink", "inkSoft"]) assert.ok(ratio(night[role], night.card) >= 4.5, `${role} on Night card`);
assert.ok(ratio(night.onAccent, "#315DD5") >= 4.5, "white on the royal blue of a chosen state");

// The main action (ZURIEL 24.12.2026, Design V2 §14.18): one gold fill and one dark ink in every preset; a chosen state stays royal blue.
for (const [preset, p] of Object.entries(DESIGN_V2_PALETTES)) {
  assert.equal(p.accentBtn, night.accentBtn, `${preset}: one action fill`); assert.equal(p.onAccentBtn, night.onAccentBtn, `${preset}: one action ink`);
  for (const stop of p.accentBtn.match(/#[0-9A-F]{6}/gi)) assert.ok(ratio(p.onAccentBtn, stop) >= 4.5, `${preset}: action text on ${stop}`);
}
const styles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? styles(`${dir}/${e.name}`) : e.name.endsWith(".css") ? [`${dir}/${e.name}`] : []);
for (const file of styles(new URL("../src", import.meta.url).pathname)) for (const [, body] of readFileSync(file, "utf8").matchAll(/\{([^{}]*)\}/g)) {
  if (/background(?:-color)?:[^;]*--s29-accent-btn/.test(body)) assert.doesNotMatch(body, /--s29-on-accent(?!-btn)/, `${file}: white text on the gold action fill`);
}

// The royal room roles (ZURIEL 23.12.2026): the books' night blue and lamp gold, one value per preset, readable as text in all three.
const ROOM = { light: ["#EEF2F9", "#955600", "#FFFFFF"], parchment: ["#F0E0BD", "#8D4F00", "#FFF8E8"], dark: ["#0D1546", "#F2C868", "#1A1440"] };
for (const [preset, [ground, gold, onGold]] of Object.entries(ROOM)) {
  const p = DESIGN_V2_PALETTES[preset]; assert.deepEqual([p.royalGround, p.royalGold, p.onRoyalGold], [ground, gold, onGold], preset);
  assert.deepEqual(royalRoomVars(p), { "--royal-ground": ground, "--royal-gold": gold, "--royal-on-gold": onGold });
  assert.ok(ratio(gold, ground) >= 4.5, `${preset}: gold on the royal ground`); assert.ok(ratio(onGold, gold) >= 4.5, `${preset}: text on the royal gold`);
  for (const role of ["ink", "inkSoft", "accentText", "accentDiscovery", "focusRing"]) assert.ok(ratio(p[role], ground) >= 4.5, `${preset}: ${role} on the royal ground`);
}

// Finding colors saved with the former Night role values keep exactly the slots they had.
const choices = findingColorChoices(night);
assert.equal(projectFindingColor("#D4AF37", night), choices[0].color);
assert.equal(projectFindingColor("#d3b88e", night), choices[1].color);
assert.equal(projectFindingColor("#E3B77D", night), choices[2].color);
assert.equal(projectFindingColor("#F9BA3F", night), choices[3].color, "Brand gold still maps to its slot");
console.log("design v2 palette roles: PASS");
