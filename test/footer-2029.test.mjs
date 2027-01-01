// Smart Footer 2029: every link from SITE_LINK_REGISTRY_V1, presentation state from the same router the pages use,
// closed routes shown as "בבנייה", Legacy WhatsApp/social links preserved, grounded suggestions (max 3).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { build } from "esbuild";
import { SITE_LINKS, SITE_LINK_EXTERNAL } from "../supabase/functions/_shared/siteLinkRegistry.js";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const ROOT = path.resolve(".");

// Bundle the real component; only the account hook, tracking and the signup form are stubbed (they need a backend).
async function loadFooter(adminFlag = false) {
  const stub = (filter, code) => ({ name: "stub-" + code.slice(0, 8), setup(b) { b.onLoad({ filter }, () => ({ contents: code, loader: "jsx" })); } });
  const out = await build({
    entryPoints: [path.join(ROOT, "src/components/experience2029/Footer2029.jsx")],
    bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic",
    external: ["react", "react/jsx-runtime", "react-router-dom", "react-dom"],
    loader: { ".css": "empty" },
    define: {
      "import.meta.env": JSON.stringify({ VITE_PUBLIC_READING_RELEASE: "public-reading-20261101" }),
      __SOD_2029_BUILD__: "true", __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__: "true",
    },
    plugins: [
      stub(/lib[\\/]AuthContext\.jsx$/, `export const useAuth = () => ({ isAdmin: ${adminFlag} });`),
      stub(/lib[\\/]tracking\.js$/, "export const trackWhatsappJoin = () => {};"),
      // the "מימד חמש" row loads on approach with its own reader (ZURIEL 29.11.2026); its own test covers it
      stub(/experience2029[\\/]DimensionFiveRow2029\.jsx$/, "export default function DimensionFiveRow2029() { return null; }"),
      // the menu's own hues; the module itself brings the whole skin with its pictures
      stub(/experience2029[\\/]RoyalMotion2029\.jsx$/, "export const hues = new Proxy({}, { get: (_, room) => `hue-${String(room)}` });"),
      stub(/components[\\/]StayUpdatedCTA\.jsx$/, "export function NewsletterSignup2029({ variant, children }) { return <div data-newsletter-signup=\"existing\" data-variant={variant}>{children}</div>; }"),
    ],
  });
  // Written inside node_modules/.cache so the bundle resolves react exactly like the repository does.
  const dir = path.join(ROOT, "node_modules/.cache/footer-2029-test");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `Footer2029-${adminFlag ? "admin" : "public"}.mjs`);
  writeFileSync(file, out.outputFiles[0].text);
  return import(file + "?v=" + Math.random());
}

const render = (module, pathname) => renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [pathname] }, React.createElement(module.default)));
const hrefs = (html) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));

test("public footer links come from the registry and external links keep their verified URLs and safe attributes", async () => {
  const footer = await loadFooter(false);
  const html = render(footer, "/2029/posts");
  assert.match(html, /<footer[^>]*data-footer-2029="smart"/);
  for (const url of Object.values(SITE_LINK_EXTERNAL)) assert.ok(html.includes(`href="${url}"`), url);
  for (const match of html.matchAll(/<a [^>]*href="https:[^"]+"[^>]*>/g)) {
    assert.match(match[0], /target="_blank"/);
    assert.match(match[0], /rel="noopener noreferrer"/);
  }
  const allowed = new Set(SITE_LINKS.map((item) => item.href));
  for (const href of hrefs(html)) assert.ok(allowed.has(href), `footer link ${href} is not in the registry`);
  for (const href of ["/post", "/category/מימד-חמש", "/or-geula", "/community/chat", "/category/סוד-החשמל", "/world", "/number", "/codes", "/archive", "/findings", "/2029/me/profile", "/2029/me/notifications", "/community", "/contact", "/privacy", "/map"]) {
    assert.ok(hrefs(html).includes(href), `${href} is missing from the footer`);
  }
});

test("closed routes are shown as under construction, never as active links (public viewer)", async () => {
  const footer = await loadFooter(false);
  const html = render(footer, "/2029/posts");
  for (const label of ["היכל", "פעולות מחקר"]) {
    assert.match(html, new RegExp(`<li class="f29-closed"><span>${label}</span><small>בבנייה</small><i class="f29-mark"[^>]*>.*?</i></li>`), label);
  }
  for (const closedHref of ["/heichal", "/research"]) assert.ok(!hrefs(html).includes(closedHref), closedHref);
  assert.ok(hrefs(html).includes("/start"), "\"כאן מתחילים\" is public again (ZURIEL 25.11.2026): a working link");
  // ZURIEL opened the Bible code (Classic) to the public on 5.11.2026: the footer takes its state from the same router as the pages, so it is a
  // working link for the public and no longer "בבנייה" (the registry's own defaultState is not what the footer shows).
  assert.ok(hrefs(html).includes("/code"), "the Bible code is an active link for the public");
  assert.doesNotMatch(html, /<li class="f29-closed"><span>דילוגי אותיות<\/span>/, "the Bible code is not shown as under construction");
});

test("the public release never offers an unfinished Heichal or research workspace to an administrator", async () => {
  const footer = await loadFooter(true);
  const html = render(footer, "/2029/posts");
  assert.ok(!hrefs(html).includes("/research"));
  assert.ok(hrefs(html).includes("/2029/me/research"));
  assert.ok(hrefs(html).includes("/code"));
  assert.doesNotMatch(html, /href="\/heichal"|href="\/research"/);
  assert.ok(hrefs(html).includes("/archive"), "the archive opens for both guests and admins");
});

test("no 'להמשיך מכאן' suggestion row in the footer (ZURIEL 19.11.2026)", async () => {
  const footer = await loadFooter(false);
  for (const pathname of ["/2029", "/2029/posts", "/number", "/world", "/privacy"]) {
    const html = render(footer, pathname);
    assert.doesNotMatch(html, /f29-suggest|f29-chip|להמשיך מכאן/, pathname);
  }
});

test("the footer carries the existing signup once on every page", async () => {
  const footer = await loadFooter(false);
  assert.equal((render(footer, "/2029/posts").match(/data-action-id="updates\.join"/g) || []).length, 1);
  assert.equal((render(footer, "/2029").match(/data-action-id="updates\.join"/g) || []).length, 1);
  assert.equal((render(footer, "/").match(/data-action-id="updates\.join"/g) || []).length, 1);
});

test("the footer is part of the page end: mounted once in the frame, never fixed, no hardcoded hrefs", () => {
  const frame = read("src/components/experience2029/SystemFrame2029.jsx");
  assert.equal((frame.match(/<Footer2029 \/>/g) || []).length, 1);
  const css = read("src/components/experience2029/footer2029.css");
  assert.doesNotMatch(css, /position:\s*(?:fixed|sticky)/);
  const source = read("src/components/experience2029/Footer2029.jsx");
  assert.doesNotMatch(source, /href="[^{]|to="\//, "links must come from the registry, not literals");
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /min-height:44px/);
});

test("the gematria calculator and Beit Midrash are footer destinations; Beit Midrash is an open link for everyone", async () => {
  const publicHtml = render(await loadFooter(false), "/2029/posts");
  assert.ok(hrefs(publicHtml).includes("/gematria"), "מחשבון גימטריה must be a footer link");
  assert.ok(hrefs(publicHtml).includes("/beit-midrash"), "Beit Midrash is a working public footer link");
  assert.doesNotMatch(publicHtml, /<li class="f29-closed"><span>בית המדרש<\/span>/);
  const adminHtml = render(await loadFooter(true), "/2029/posts");
  assert.ok(hrefs(adminHtml).includes("/beit-midrash"), "admin sees Beit Midrash as a working link");
});

test("updates are one button of the same structure on every page, and the place is chosen after it (ZURIEL 29.12.2026)", async () => {
  const footer = await loadFooter(false);
  const row = (path) => /<section class="f29-updates"[\s\S]*?<\/section>/.exec(render(footer, path))?.[0].replace(/(id|aria-controls)="[^"]*"/g, "");
  const first = row("/2029/posts");
  assert.equal(first.match(/<(button|a)\b/g).length, 1);
  assert.match(first, /aria-expanded="false"[^>]*>הרשמה לעדכונים<\/button>/);
  for (const path of ["/", "/2029", "/post/universe-size", "/number/358", "/heichal", "/2029/me/research"]) assert.equal(row(path), first, path);
  // Behind it stand the same two ways as before: the group, counted as a footer join, and the one mail form with its consent.
  const join = read("src/components/experience2029/JoinUpdates2029.jsx");
  assert.match(join, /<NewsletterSignup2029 variant="compact"/);
  assert.match(join, /siteLinkById\("whatsapp"\)/);
  assert.match(join, /trackWhatsappJoin\(surface\)/);
  assert.match(read("src/components/experience2029/Footer2029.jsx"), /<JoinUpdates2029 surface="footer" \/>/);
  const signup = read("src/components/StayUpdatedCTA.jsx"), strip = signup.slice(signup.indexOf("if (compact) {"), signup.indexOf('return <section className="sod29-section'));
  assert.ok(strip.indexOf("{children}") < strip.indexOf(": askButton}"));
  assert.doesNotMatch(strip, /<strong|<h2/);
});

// ZURIEL 27.11.2026: "אור הגאולה" and the community chat are two destinations. The footer pairs each LABEL with its own address, not only the address list.
test("the footer's אור הגאולה link opens /or-geula and the chat link opens /community/chat (label and address, never swapped)", async () => {
  const html = render(await loadFooter(false), "/2029/posts");
  const pair = (label) => [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].filter((m) => m[2].replace(/&#x27;/g, "'").includes(label)).map((m) => m[1]);
  assert.deepEqual(pair("אור הגאולה"), ["/or-geula"]);
  assert.deepEqual(pair("צ'אט הקהילה"), ["/community/chat"]);
});

test("the old footer's \"מימד חמש\" row is back first in the footer on every page but the Home, held in place until it loads (ZURIEL 29.11.2026)", async () => {
  const module = await loadFooter(false);
  const inner = render(module, "/post/universe-size"), home = render(module, "/");
  assert.match(inner, /<div class="f29-wrap"><div class="f29-d5-slot" data-dimension-five-slot="pending"/, "first inside the footer, its place held");
  assert.doesNotMatch(home, /data-dimension-five-slot/, "not on the Home (as in the old footer)");
  const source = read("src/components/experience2029/Footer2029.jsx");
  assert.match(source, /React\.lazy\(\(\) => import\("\.\/DimensionFiveRow2029\.jsx"\)\)/, "loaded on demand, never with the footer");
  assert.doesNotMatch(source, /^import .*DimensionFive/m, "no static import");
});

test("the \"מימד חמש\" row is not on the Home, the Heichal or the Bible code (ZURIEL 29.11.2026)", async () => {
  const module = await loadFooter(false);
  for (const path of ["/", "/2029", "/code", "/els", "/heichal", "/%D7%94%D7%99%D7%9B%D7%9C", "/findings", "/findings/x"]) {
    assert.equal(module.footerDimensionFiveRoute(path), false, path);
    assert.doesNotMatch(render(module, path), /data-dimension-five-slot/, path);
  }
  for (const path of ["/post/a", "/world", "/number/26", "/codes", "/2029/posts"]) assert.equal(module.footerDimensionFiveRoute(path), true, path);
});

test("in the Hall of Books a link to \"מימד חמש\" stands in place of the row (ZURIEL 29.12.2026)", async () => {
  const module = await loadFooter(false);
  for (const path of ["/books", "/books/", "/book/ahavat-torah", "/book/ahavat-torah/museum"]) {
    assert.equal(module.footerDimensionFiveRoute(path), false, path);
    const html = render(module, path), quick = html.slice(html.indexOf("קישורי שירות"));
    assert.doesNotMatch(html, /data-dimension-five-slot/, path); assert.match(quick, />מימד חמש<\/a>/, path);
  }
  const elsewhere = render(module, "/post/a"); assert.doesNotMatch(elsewhere.slice(elsewhere.indexOf("קישורי שירות")), /מימד חמש/);
});
