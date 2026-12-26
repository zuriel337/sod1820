// ROYAL FOUNDATION · words stay readable over any scenery (ZURIEL 26.12.2026). Run: node --test test/royal-legibility-337.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { COLOR_ROLES } from "../src/components/experience2029/royalFoundationRegistry2029.js";
import { resolve2029Palette } from "../src/lib/paletteTokens2029.js";
import { contrast, hexToRgb, luminance, over, veilNeeded } from "../scripts/lib/legibility2029.mjs";

const css = readFileSync(new URL("../src/components/experience2029/royalArt2029.css", import.meta.url), "utf8");
const strength = (preset, name) => Number(css.split("\n").filter(line => line.includes(`--veil-${name}:`)).find(line => preset === "dark" ? !line.includes("theme-preset") : line.includes(`theme-preset=${preset}]`))?.match(new RegExp(`--veil-${name}:([\\d.]+)`))[1]);

for (const preset of ["dark", "light", "parchment"]) test(`${preset}: the shared veil keeps every text role at 4.5:1 over any pixel, white or black`, () => {
  for (const environment of [null, "research_lab"]) {
    const palette = resolve2029Palette(preset, environment), ground = hexToRgb(palette.pageBg);
    const need = Object.fromEntries(COLOR_ROLES.filter(role => role.text).map(role => [role.key, veilNeeded(hexToRgb(palette[role.key]), ground)]));
    assert.ok(strength(preset, "all") >= Math.max(...Object.values(need)), `--veil-all ${strength(preset, "all")} < ${JSON.stringify(need)}`);
    assert.ok(strength(preset, "ink") >= need.ink, `--veil-ink ${strength(preset, "ink")} < ${need.ink}`);
  }
});

test("the needed strength is exact: one step less is not enough, and every pixel between white and black is easier", () => {
  const palette = resolve2029Palette("dark"), ground = hexToRgb(palette.pageBg), ink = hexToRgb(palette.inkSoft), need = veilNeeded(ink, ground);
  for (let v = 0; v <= 255; v += 5) assert.ok(contrast(luminance(ink), luminance(over(ground, need, [v, v, v]))) >= 4.5, `pixel ${v}`);
  assert.ok(contrast(luminance(ink), luminance(over(ground, need - .01, [255, 255, 255]))) < 4.5);
});

test("a visitor who asked for contrast or less transparency gets a full ground, and forced colours keep the system ground", () => {
  const layer = css.slice(css.indexOf("/* SCENERY AND LEGIBILITY"), css.indexOf("/* ---- LOADING"));
  assert.match(layer, /\[data-s29-contrast\],\[data-s29-opaque\]/); assert.match(layer, /prefers-contrast:more/); assert.match(layer, /prefers-reduced-transparency:reduce/); assert.match(css.slice(css.indexOf("forced-colors:active")), /\[data-veil\]\{background:Canvas/);
  assert.match(layer, /pointer-events:none/); assert.doesNotMatch(css, /#[\da-f]{6}\b/i, "the layer brings no colour of its own");
});
