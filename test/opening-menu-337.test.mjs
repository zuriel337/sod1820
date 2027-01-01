// The document's menu has one source: the application's own, put into the document by the build (public-reading-deploy/opening-menu.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { OPENING_MENU_PLACE, openingMenuFragment, withOpeningMenu2029 } from '../public-reading-deploy/opening-menu.js';
import { slimMenu } from '../scripts/lib/opening-menu-render.mjs';

const { JSDOM } = createRequire(import.meta.url)('jsdom'), page = readFileSync(new URL('../2029.html', import.meta.url), 'utf8');
const menu = '<div class="sod29-root" style="--a:var(--b);--b:red;--c:url(x;y);color:var(--a)" data-ro-by=\'[["light","style","--b:blue;--c:1"]]\'><aside data-discover="true" data-icon-name="home"><a href="/">בית</a></aside></div>';

test('the source document keeps a place for the menu and nothing of a second one', () => {
  assert.equal(page.split(OPENING_MENU_PLACE).length, 2);
  assert.doesNotMatch(page.slice(page.indexOf('sod29-opening-actions')), /<nav|<form|<a /);
});
test('the build puts the menu in that place, and refuses a document without one place or a menu that breaks out of it', () => {
  const fragment = openingMenuFragment({ css: 'a{}', html: menu, script: 'open()' }), done = withOpeningMenu2029(page, fragment);
  assert.match(done, /<summary aria-label="פתח ניווט">[\s\S]*<div class="ff-menu"><template shadowrootmode="open">[\s\S]*<\/template><\/div><\/details><\/div><script>open\(\)<\/script>/);
  assert.equal(done.includes(OPENING_MENU_PLACE), false); assert.equal(done.split('</details>').length, 2);
  assert.throws(() => withOpeningMenu2029(done, fragment), /opening_menu_place/); assert.throws(() => withOpeningMenu2029(page + OPENING_MENU_PLACE, fragment), /opening_menu_place/);
  for (const broken of [{ css: '</style>', html: menu, script: 'a' }, { css: '', html: '<template></template>', script: 'a' }, { css: '', html: menu, script: '</script>' }, { css: '', html: menu }]) assert.throws(() => openingMenuFragment(broken), /opening_menu_markup/);
});
test('the menu carries only the values it asks for', () => {
  const slim = slimMenu(menu, '.x[data-icon-name]{}', JSDOM);
  assert.match(slim, /style="--a:var\(--b\);--b:red;color:var\(--a\)"/); assert.match(slim, /--b:blue/); assert.doesNotMatch(slim, /--c|data-discover/); assert.match(slim, /data-icon-name/);
});
