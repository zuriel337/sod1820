// Two books that open and close apart, in the BUILT public product against a local fixture: the shelf, the entrance, the reader at a part, the search of
// the site, and a book that is closed while a reader stands inside it. The four states are the rows of site_flags, as the product reads them.
//   ONLY=housed     only the lock of all the books, with the Home
//   node test/book-opening-337.browser.mjs          BOOK_FILES=<folder with <slug>.pdf> also opens a page of each open book
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pageDoor } from "../src/data/bookIntake.js";
import { getBookReaderManifest } from "../src/data/bookReader2029.js";
import { BOOK_ACCEPTANCE } from "../src/data/bookAcceptance2029.js";
import { bookFlag } from "../src/data/bookRegistrations2029.js";
import { frameAction } from "../scripts/lib/frameActions2029.mjs";
import { siteAction } from "../scripts/lib/pageActions2029.mjs";
import { pathToFileURL } from "node:url";
import { allowedBookFileQuery, createBookFileHandler } from "../public-reading-deploy/book-files.js";
import { publicReadingAdminApi } from "../public-reading-deploy/read-only-api.js";
import { verifyReadingAdmin } from "../public-reading-deploy/admin-request.js";
import { dist, startFixture } from "./helpers/authBrowserFixture.mjs";
import { approvedInBuild } from "./helpers/bookApprovals337.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const SLUGS = ["ahavat-torah", "daat-tevunot"], WAITING = "sefer-raziel-hamalach", BOOKS = SLUGS.map(getBookReaderManifest), FILES = process.env.BOOK_FILES, LOOK = process.env.BOOK_LOOK;
const row = book => ({ id: `row-${book.slug}`, type: "book", label: book.title, description: book.introduction, identity_key: `book:${book.slug}`, is_active: true, created_at: "2026-09-10T00:00:00Z", book_slug: book.slug, source_ref_prefixes: [`book:${book.slug}`], identity_tiers: { digital_object: { mime: "application/pdf", url: book.pdfUrl } } });
const pdf = path => { const book = BOOKS.find(item => new URL(item.pdfUrl).pathname === path), file = book && FILES && `${FILES}/${book.slug}.pdf`; return book ? file && existsSync(file) ? readFileSync(file) : Buffer.from("%PDF-1.4") : null; };
// The answers of the database for one visitor: `open` is what the flags of the two books say now.
// `approved`: the owner's approval of Daat Tevunot is given or taken away in the one file of the built product that holds the acceptance records, whatever its real
// record says; `null` leaves the records as they are. WAITING is a book that has no approval, and its files are asked for as they really stand.
assert.equal(BOOK_ACCEPTANCE[WAITING]?.approval, undefined, `${WAITING} has an approval now: choose a book that is still waiting`);
const RECORDS = readdirSync(`${dist}/assets`).filter(name => name.endsWith(".js")).map(name => [name, ...[true, false].map(given => approvedInBuild(readFileSync(`${dist}/assets/${name}`, "utf8"), SLUGS[1], given))]).filter(([, code]) => code);
assert.equal(RECORDS.length, 1, "the acceptance records stand in one built file");
// The files of the books without an approval: the build took them out of the public output, and the real function gives them to a verified admin only.
const CLOSED = `${dist}/../.generated/closed-books`, KEPT = JSON.parse(readFileSync(`${CLOSED}/files.json`, "utf8"));
async function bookFile({ url, method, headers, auth }, role) {
  if (url.pathname !== "/api/book-file") return null;
  const answer = { headers: {}, setHeader(name, value) { this.headers[name.toLowerCase()] = value; }, status(code) { this.status_ = code; return this; }, json(body) { this.body = JSON.stringify(body); return this; }, send(body) { this.body = body; return this; } };
  const verify = input => verifyReadingAdmin({ ...input, fetchImpl: async (address, options) => { const { redirect, ...rest } = options, request = new Request(address, rest); return address.includes("/auth/v1/") ? auth.handle(request) : Response.json([{ id: new URL(address).searchParams.get("id").slice(3), role }]); } });
  await publicReadingAdminApi(createBookFileHandler(pathToFileURL(`${CLOSED}/`)), { authorized: () => true, originOf: () => "https://sod1820.co.il", allowQuery: allowedBookFileQuery, verify })({ url: url.pathname + url.search, method, headers }, answer);
  return { status: answer.status_, type: answer.headers["content-type"], body: answer.body };
}
async function visit(browserType, state, { width, admin = false, member = false, approved = true }) {
  // An approved book has its files on the site: where its approval is simulated, they are too.
  const staticAsset = ({ path }) => approved && path.startsWith(`/book-data/${SLUGS[1]}`) && KEPT.includes(path.slice(11)) ? { type: "application/json", body: readFileSync(`${CLOSED}/${path.slice(11)}`) } : null;
  const files = [], asked = [], site = await startFixture({ staticAsset, api: async request => { const answer = await bookFile(request, admin ? "admin" : "user"); if (answer) files.push(`${answer.status} ${request.url.searchParams.get("name")}`); return answer; }, supabase: ({ url, method }) => {
    const field = name => url.searchParams.get(name), file = pdf(url.pathname);
    if (file) { asked.push(`${method} ${url.pathname}`); return { type: "application/pdf", body: file }; }
    if (url.pathname === "/rest/v1/site_flags") return { body: [{ key: "lock_books", enabled: Boolean(state.house), mode: "all" }, ...SLUGS.map(slug => ({ key: bookFlag(slug), enabled: !state.open.includes(slug), mode: "all" }))].filter(item => (field("key") || item.key).includes(item.key)) };
    if (url.pathname === "/rest/v1/nodes" && /book/.test(field("type") || "")) return { body: [...BOOKS, getBookReaderManifest(WAITING)].map(row).filter(item => !field("metadata->>slug") || field("metadata->>slug") === `eq.${item.book_slug}`) };
    if (admin && url.pathname === "/rest/v1/users") return { body: [{ id: user.id, role: "admin", display_name: "מנהל", username: "admin" }] };
    if (member && url.pathname === "/rest/v1/users") return { body: [{ id: user.id, role: "user", display_name: "קורא", username: "reader" }] };
    return null;
  } });
  const user = admin || member ? site.auth.newUser("admin@example.invalid", true, "fixture-password") : null;
  const browser = await browserType.launch({ args: site.chromiumArgs, env: site.browserEnv }), phone = width < 700;
  const context = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone, reducedMotion: "reduce", serviceWorkers: "allow" }), page = await context.newPage(), errors = [];
  let simulated = 0; if (approved !== null) await context.route(`**/assets/${RECORDS[0][0]}`, route => { simulated += 1; return route.fulfill({ contentType: "text/javascript", body: RECORDS[0][approved ? 1 : 2] }); });
  page.setDefaultTimeout(20000); page.on("pageerror", error => errors.push(error.message));
  if (user) await signIn(context, site, user);
  return { asked, files, site, page, errors, end: async () => { await browser.close(); await site.close(); assert.equal(simulated > 0, approved !== null, "the simulated approval reached the product, and only where it was asked for"); } };
}
async function signIn(context, site, user) {
  const request = new Request("https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) });
  await context.addInitScript(session => localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(session)), await (await site.auth.handle(request)).json());
}
const at = page => page.evaluate(() => location.pathname + location.search), until = async (read, wanted, why) => { let seen; for (let n = 0; n < 150; n += 1) { seen = await read(); if (seen === wanted) return; await new Promise(done => setTimeout(done, 100)); } assert.equal(seen, wanted, why); };
const shot = async (page, name) => { if (LOOK) await page.screenshot({ path: `${LOOK}/${name}.png` }); };

/** `open` = the books that must be open; `flagged` = the books whose flag is open. They differ only for a book without an approval. */
async function walk(name, open, width, { flagged = open, approved = true } = {}) {
  const state = { open: flagged }, { site, page, errors, asked, end } = await visit(chromium, state, { width, approved }), say = why => `${name}, ${width}: ${why}`;
  try {
    for (const book of BOOKS) {
      const is = open.includes(book.slug), part = book.chapters[2], shelf = `/books?shelf=${book.slug}`;
      await page.goto(`${site.origin}${shelf}`); const stage = page.locator(".arh29-stage"); await stage.waitFor();
      await until(() => stage.locator(".arh29-door").count(), is ? 1 : 0, say(`the door of ${book.slug} on the shelf`)); assert.equal(await stage.locator(".arh29-soon").count(), is ? 0 : 1, say("a closed book says that it is being prepared")); await shot(page, `${name}-${book.slug}-shelf-${width}`);
      await page.goto(`${site.origin}/book/${book.slug}`);
      if (is) { await page.locator(".arb29-actions a.is-primary").first().waitFor(); assert.ok((await page.locator("h1").first().innerText()).includes(book.title), say(book.slug)); await shot(page, `${name}-${book.slug}-entrance-${width}`); }
      else await until(() => at(page), shelf, say(`the entrance of ${book.slug} leads to its shelf`));
      // A part has an address; a page has an address. In a closed book both lead to the shelf, and its file is not asked for.
      for (const path of [...(book.slug === "ahavat-torah" ? [] : [`/book/${book.slug}/${part.id}`]), `/book/${book.slug}?page=${part.from}`]) {
        asked.length = 0; await page.goto(`${site.origin}${path}`);
        if (is) { await until(() => at(page), book.intake?.parts ? path : `/book/${book.slug}?page=${part.from}`, say(path)); await page.locator(book.slug === "ahavat-torah" ? "#ahavat29-source" : book.intake?.parts ? ".bkp-block" : "[data-book-pdf-frame]").first().waitFor(); await until(async () => (await page.getByText("הספר בהכנה").count()) + (await page.getByText("מחפש את").count()), 0, say("the reader"));
          // What the tab says about an open book after its reader was loaded: a public page of the book, in the words of the book.
          const said = await page.evaluate(() => ({ robots: document.querySelector('meta[name="robots"]')?.content || "", description: document.querySelector('meta[name="description"]')?.content || "", canonical: new URL(document.querySelector('link[rel="canonical"]').href).pathname, measured: document.querySelector("title").dataset.analyticsPublic }));
          assert.doesNotMatch(said.robots, /noindex|nofollow/, say(path)); assert.doesNotMatch(said.description, /Preview|מוגנת/, say(path)); assert.ok(said.description.length > 30, say(path)); assert.equal(said.canonical, book.intake?.parts ? `/book/${book.slug}/${part.id}` : `/book/${book.slug}`, say(path)); assert.equal(said.measured, "true", say(path)); }
        else { await until(() => at(page), shelf, say(path)); assert.deepEqual(asked, [], say("the file of a closed book is not asked for")); }
      }
      if (is) await shot(page, `${name}-${book.slug}-page-${width}`);
    }
    // A page of an open book is drawn from its own file, and only when the file is the one that is registered (its size and its fingerprint).
    if (FILES) for (const book of BOOKS.filter(item => open.includes(item.slug))) { await page.goto(`${site.origin}/book/${book.slug}${book.slug === "ahavat-torah" ? "/bereshit" : ""}`); await page.getByRole("button", { name: pageDoor(book), exact: true }).first().click(); await page.locator("dialog[open] canvas").waitFor(); await until(() => page.locator("dialog[open] canvas").evaluate(node => node.width > 200), true, say("the page of the print")); await page.waitForTimeout(700); await shot(page, `${name}-${book.slug}-scan-${width}`); }
    // The search of the site offers an open book by its name, and a closed one not at all.
    await page.goto(`${site.origin}/books`); await frameAction(page, "more.open").waitFor();
    if (width < 800) { await frameAction(page, "more.open").click(); await frameAction(page, "more.search").click(); } else await frameAction(page, "search.open").click();
    for (const book of BOOKS) { const hit = page.locator(`a[href="/book/${book.slug}"][data-action-id="search.result"]`); await siteAction(page, "search.query").fill(book.title); await page.waitForTimeout(2500); assert.equal(await hit.count(), open.includes(book.slug) ? 1 : 0, say(`${book.slug} in the search`)); await shot(page, `${name}-${book.slug}-search-${width}`); }
    assert.deepEqual(errors, [], name); console.log(`ok ${name} ${width}`);
  } finally { await end(); }
}

/** A book that is closed while it is being read: the tab that comes back asks the flags again, and the reader is led to the shelf. The other book stays open. */
async function closing(width) {
  const state = { open: [...SLUGS] }, { site, page, errors, end } = await visit(chromium, state, { width });
  try {
    for (const slug of SLUGS) {
      const other = SLUGS.find(item => item !== slug); state.open = [...SLUGS];
      await page.goto(`${site.origin}/book/${slug}?page=12`); await until(() => at(page), `/book/${slug}?page=12`, `reading ${slug}`); await page.locator("[data-footer-2029]").waitFor({ state: "attached" }); await page.waitForTimeout(800);
      state.open = [other]; await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 120000; document.dispatchEvent(new Event("visibilitychange")); });
      await until(() => at(page), `/books?shelf=${slug}`, `${width}: ${slug} closes under its reader`); await page.locator(".arh29-soon").waitFor(); await shot(page, `closing-${slug}-${width}`);
      await page.goto(`${site.origin}/book/${other}`); await page.locator(".arb29-actions a.is-primary").first().waitFor(); assert.equal(await at(page), `/book/${other}`);
    }
    assert.deepEqual(errors, []); console.log(`ok closing ${width}`);
  } finally { await end(); }
}
/** An admin meets an open book as every visitor meets it, and a closed one on its desk. */
async function managing(width) {
  const state = { open: [SLUGS[1]] }, { site, page, errors, end } = await visit(chromium, state, { width, admin: true });
  try {
    for (const open of [[SLUGS[1]], [SLUGS[0]]]) { state.open = open; for (const slug of SLUGS) {
      await page.goto(`${site.origin}/book/${slug}`); const door = page.locator(".arb29-actions a.is-primary"), desk = page.locator(".sod29-shell, main").filter({ hasNot: page.locator(".arg29-main") });
      if (open.includes(slug)) await door.first().waitFor(); else { await desk.first().waitFor(); await page.waitForTimeout(2500); assert.equal(await door.count(), 0, `${slug} is on its desk`); } assert.equal(await at(page), `/book/${slug}`); await shot(page, `admin-${open}-${slug}-${width}`);
    } }
    assert.deepEqual(errors, []); console.log(`ok managing ${width}`);
  } finally { await end(); }
}
/** The files themselves, with no approval but the recorded ones: an address of a closed book gives nothing to a guest or to a member, and the admin still reads it. */
async function closedFiles(width) {
  const name = `${WAITING}.page-text.json`, look = async (page, path, token) => page.evaluate(async ([to, bearer]) => { const answer = await fetch(to, bearer ? { headers: { Authorization: `Bearer ${bearer}` } } : {}); return [answer.status, (await answer.text()).includes("source_identity")]; }, [path, token]);
  const token = page => page.evaluate(() => JSON.parse(localStorage.getItem("sb-linswmnnkjxvweumprav-auth-token") || "null")?.access_token || null);
  for (const who of ["guest", "member", "admin"]) {
    const { site, page, files, errors, end } = await visit(chromium, { open: [] }, { width, approved: null, member: who === "member", admin: who === "admin" });
    try {
      await page.goto(`${site.origin}/books?shelf=${WAITING}`); await page.locator(".arh29-stage").waitFor(); const bearer = await token(page); assert.equal(Boolean(bearer), who !== "guest");
      for (const file of KEPT) assert.deepEqual((await look(page, `/book-data/${file}`)).slice(1), [false], `${who}: ${file} is not on the site`); assert.equal((await look(page, `/book-data/${name}`))[0], 404);
      assert.deepEqual(await look(page, `/api/book-file?name=${name}`, bearer), who === "admin" ? [200, true] : [403, false], who);
      if (who === "admin") {
        files.length = 0; await page.goto(`${site.origin}/book/${WAITING}?view=desk&page=12`); await until(async () => files.filter(line => line.startsWith("200 ")).length > 1, true, `the desk reads its files: ${files}`);
        await page.locator(".book-reader29-commentary, .book-reader29-search").first().waitFor(); assert.ok(files.every(line => line.startsWith("200 ")), files.join()); await shot(page, `files-desk-${width}`);
      }
      assert.deepEqual(errors, []);
    } finally { await end(); }
  }
  console.log(`ok closed-files ${width}`);
}
/** The Home and the places that speak of a book there (ZURIEL 2.1.2027): its news, its row, its line in the running bar. They follow the lock of the Books and the
 *  lock of the book itself, also while the Home stands open, and the closed Books close the address, the map and the search. */
async function housed(width) {
  const state = { open: [...SLUGS] }, { site, page, errors, end } = await visit(chromium, state, { width }), slug = SLUGS[0], say = why => `the lock of the Books, ${width}: ${why}`;
  const seen = async () => ({ news: await page.locator(`[data-home-update-item="book:${slug}"]`).count(), row: await page.locator("#ahavat-torah").count(), bar: Math.sign(await page.locator(".r16-promo").count()) });
  const turn = next => { Object.assign(state, next); return page.evaluate(() => { const now = Date.now; Date.now = () => now() + 120000; document.dispatchEvent(new Event("visibilitychange")); }); };
  const all = n => JSON.stringify({ news: n, row: n, bar: n }), home = async wanted => until(async () => JSON.stringify(await seen()), all(wanted), say(`the Home says ${wanted ? "the book" : "nothing of the book"}`));
  try {
    await page.clock.install({ time: new Date("2026-12-28T10:00:00Z") });   // in the week of its opening the book is in the news by itself; later it waits in the open list
    await page.goto(`${site.origin}/`); await home(1); await shot(page, `home-open-${width}`);
    for (const shut of [{ house: true }, { open: [SLUGS[1]] }]) { await turn(shut); await home(0); await shot(page, `home-${shut.house ? "house" : "book"}-${width}`); await turn({ house: false, open: [...SLUGS] }); await home(1); }
    state.house = true;
    for (const path of ["/books", `/book/${slug}`, `/book/${SLUGS[1]}`, `/book/${slug}?page=12`]) { await page.goto(`${site.origin}${path}`); await until(() => page.locator(".arh29-door, .arb29-actions, [data-book-pdf-frame], #ahavat29-source").count(), 0, say(path)); }
    await page.goto(`${site.origin}/map`); await page.locator("h1").first().waitFor(); await page.waitForTimeout(1500); for (const one of SLUGS) assert.equal(await page.locator(`main a[href^="/book/${one}"]`).count(), 0, say(`${one} on the map`));
    if (width < 800) { await frameAction(page, "more.open").click(); await frameAction(page, "more.search").click(); } else await frameAction(page, "search.open").click();
    for (const book of BOOKS) { await siteAction(page, "search.query").fill(book.title); await page.waitForTimeout(2500); assert.equal(await page.locator(`a[href="/book/${book.slug}"]`).count(), 0, say(`${book.slug} in the search`)); }
    assert.deepEqual(errors, []); console.log(`ok housed ${width}`);
  } finally { await end(); }
}
const STATES = [["both", SLUGS], ["ahavat", [SLUGS[0]]], ["daat", [SLUGS[1]]], ["none", []]];
for (const width of [390, 1440]) { if (process.env.ONLY === "housed") { await housed(width); continue; } await Promise.all(STATES.slice(0, 2).map(([name, open]) => walk(name, open, width))); await Promise.all([...STATES.slice(2).map(([name, open]) => walk(name, open, width)), closing(width)]); await housed(width); await Promise.all([managing(width), walk("no-approval", [SLUGS[0]], width, { flagged: SLUGS, approved: false }), closedFiles(width)]); }
