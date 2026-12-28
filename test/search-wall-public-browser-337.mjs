// End to end, on this machine only: the built site in a real browser → the proposed SQL on an isolated real PostgreSQL → the public wall. Nothing leaves the machine.
// Build first with the wall open: VITE_PUBLIC_SEARCH_WALL=1 node scripts/build-public-reading-production.mjs ; then: node test/search-wall-public-browser-337.mjs [screenshot-dir]
// It proves both sides (ZURIEL 26.12.2026): a public search IS written and reaches the wall; a private one leaves no word, number or cipher anywhere but the engine that must compute it.
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1"; // the site layer (the service worker) is part of the proof: its own requests are seen and answered here
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { mkdtempSync, chmodSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = fileURLToPath(new URL("..", import.meta.url)), P = `${ROOT}supabase/proposed`, BIN = process.env.PG_BIN || "/usr/lib/postgresql/16/bin", PORT = "54396", shots = process.argv[2];
const tmp = mkdtempSync("/tmp/wall-"); chmodSync(tmp, 0o755);
const root = process.getuid() === 0; if (root) execFileSync("chown", ["postgres", tmp]);
const pg = cmd => root ? execFileSync("su", ["postgres", "-s", "/bin/bash", "-c", cmd]) : execFileSync("bash", ["-c", cmd]);
const sql = (...a) => execFileSync(`${BIN}/psql`, ["-h", tmp, "-p", PORT, "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-qtAX", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const lit = v => v == null ? "null" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`;
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url"), uid = "00000000-0000-4000-8000-000000000337", exp = Math.floor(Date.now() / 1000) + 3600;
const MEMBER = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: uid, exp, role: "authenticated", aud: "authenticated" })}.x`, refresh_token: "x", token_type: "bearer", expires_in: 3600, expires_at: exp,
  user: { id: uid, aud: "authenticated", role: "authenticated", email: "member@example.invalid", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" } };
let n = 0, browser; const ok = (yes, name, more = "") => { if (!yes) throw new Error(`FAIL ${name} ${more}`); n += 1; console.log(`PASS ${name}`); };
try {
  pg(`${BIN}/initdb -D ${tmp}/d -A trust -U postgres >/dev/null; ${BIN}/pg_ctl -D ${tmp}/d -o '-k ${tmp} -p ${PORT} -c listen_addresses=' -l ${tmp}/log -w start >/dev/null`);
  for (const f of [`${ROOT}test/search-wall-public-fixture-337.sql`, `${P}/search-wall-20261121/search_wall.after.sql`]) sql("-f", f);
  sql("-c", "insert into public.search_log(term, value, source) values ('חיפוש היסטורי', 905, 'gematria')");
  sql("-f", `${P}/search-wall-reality-pulse-337-20261226/search_wall_public.after.sql`);

  const dist = `${ROOT}public-reading-deploy/dist`, shell = await readFile(`${ROOT}public-reading-deploy/.generated/2029.html`);
  const type = { js: "text/javascript", css: "text/css", woff2: "font/woff2", svg: "image/svg+xml", webp: "image/webp", png: "image/png", json: "application/json" };
  // The site layer writes only from the address of the site, so this closed copy carries that name. Every file is answered from the build here, and the only way out is a proxy that does not
  // exist: a request that nobody answered fails, it never reaches the live site.
  const site = "https://www.sod1820.co.il";
  const file = async path => { const p = decodeURIComponent(path), known = /\.\w+$/.test(p); try { return { status: 200, contentType: known ? type[p.split(".").pop()] || "application/octet-stream" : "text/html; charset=utf-8", body: known ? await readFile(dist + p) : shell }; } catch { return { status: 404, body: "" }; } };
  browser = await chromium.launch({ proxy: { server: "http://127.0.0.1:9", bypass: "<-loopback>" }, args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"], env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k))) });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  await context.addCookies([{ name: "vb", value: "browser", url: site }]);
  const sent = [], headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-expose-headers": "*", "content-range": "0-0/0" };
  const values = { "משיח": 358, "פלוני אלמוני": 313, "סוד פרטי": 369, "ברא אלהים את": 690 };
  await context.route("**/*", async route => {
    const q = route.request(), u = q.url(), body = q.postData() || "";
    if (u.startsWith(site) && !/\/(rest|functions)\/v1/.test(u)) return route.fulfill(await file(new URL(u).pathname));
    if (q.method() === "OPTIONS") return route.fulfill({ status: 200, headers });
    if (u.includes("/auth/v1/user")) return route.fulfill({ json: MEMBER.user, headers });
    if (/\/rest\/v1\/users\b/.test(u)) return route.fulfill({ json: /object/.test(q.headers().accept || "") ? { id: MEMBER.user.id, role: "user", display_name: "חבר" } : [{ id: MEMBER.user.id, role: "user", display_name: "חבר" }], headers });
    let a = {}; try { a = JSON.parse(body); } catch { /* not a call */ }
    if (u.includes("/rpc/log_search_2029")) { sql("-c", `set role anon; select public.log_search_2029(${lit(a.p_term)}, ${lit(a.p_value)}, ${lit(a.p_source)}, ${lit(a.p_notice)}::smallint)`); return route.fulfill({ status: 204, headers }); }
    if (u.includes("/rpc/public_search_wall_v1")) return route.fulfill({ json: JSON.parse(sql("-c", "set role anon; select public.public_search_wall_v1()")), headers });
    if (u.includes("/rpc/fn_method_profile")) return route.fulfill({ json: [{ method_key: "ragil", display_label: "רגיל", category: "core", lifecycle_active: true, computed_value: values[a.p_phrase] ?? 1, definition_version: 1 }], headers });
    if (u.includes("/gematria_methods")) return route.fulfill({ json: [{ method_key: "ragil", db_column: "ragil", display_label: "רגיל", category: "core", sort_order: 1 }], headers });
    return /supabase/.test(u) ? route.fulfill({ json: [], headers }) : route.abort();
  });
  // What the page itself asked for, before any layer refused or passed it on.
  context.on("request", q => { const u = q.url(); if (q.method() !== "OPTIONS" && (!u.startsWith(site) || q.resourceType() === "document" || /\/v1\//.test(u))) sent.push([u, q.postData() || ""]); });
  const probe = await context.newPage(); await context.route("https://www.sod1820.co.il/__out", r => r.continue()); ok(await probe.goto(`${site}/__out`).then(() => false, () => true), "the copy is closed: a request that is let out does not reach the live site"); await probe.close();
  const page = await context.newPage(), rows = () => sql("-c", "select coalesce(string_agg(concat_ws('|', term, value, source, notice_version), ';' order by id), '') from public.search_log where notice_version is not null");
  const type1 = async (sel, text) => { const f = page.locator(sel).first(); await f.fill(""); await f.pressSequentially(text, { delay: 25 }); };
  const wall = async () => { await page.goto(`${site}/stats#wall`); await page.locator("#wall .sw337-word, #wall [role=status]").first().waitFor({ timeout: 20000 }); return (await page.locator("#wall").innerText()).replace(/\s+/g, " "); };
  const holding = (term, value) => sent.filter(([u, b]) => { const all = (() => { try { return decodeURIComponent(u); } catch { return u; } })() + b; return all.includes(term) || new RegExp(`(?<![0-9a-f-])${value}(?![0-9a-f-])`).test(all.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "")); })
    .map(([u]) => new URL(u).pathname.replace(/^.*\/v1\//, ""));
  const CALC = "#calculator-pro-input", ELS = "input[type=search], .els29-native input[type=text], form input";
  const SWITCH = ".private337 [role=switch]";

  await page.goto(`${site}/gematria`); await page.locator(CALC).waitFor(); await page.locator(SWITCH).first().waitFor(); await page.waitForTimeout(1500);
  await type1(CALC, "משיח"); await page.waitForTimeout(3500);
  // The site writes nothing for a browser that declares itself automated (27.12.2026). First the guard itself, then, only in this closed copy, the same browser plays the visitor.
  ok(rows() === "" && !sent.some(([u]) => /log_search_2029/.test(u)), "calculator: a browser that declares itself automated writes no search", rows());
  await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
  await page.reload(); await page.locator(CALC).waitFor(); await page.locator(SWITCH).first().waitFor(); await page.waitForTimeout(1500);
  await type1(CALC, "משיח"); await page.waitForTimeout(3500);
  if (process.env.DEBUG) console.log(rows(), sent.map(x => x[0].replace(/^.*v1/, "").slice(0, 60) + " " + x[1].slice(0, 60)).join("\n"), await page.locator(CALC).inputValue());
  ok(rows() === "משיח|358|gematria|1", "calculator, public: one search is written, with the notice", rows());
  await type1(CALC, "פלוני אלמוני"); await page.waitForTimeout(3500);
  const before = rows(); ok(/פלוני אלמוני\|313\|gematria\|1$/.test(before), "calculator, public: an unknown expression is written too", before);
  await page.locator(SWITCH).first().click(); ok(await page.locator(SWITCH).first().getAttribute("aria-checked") === "true", "calculator: the switch is on private");
  sent.length = 0; await type1(CALC, "סוד פרטי"); await page.waitForTimeout(4000);
  ok(holding("סוד פרטי", 369).length > 0, "calculator, private: the calculation itself really ran");
  console.log("     requests that carried it:", [...new Set(holding("סוד פרטי", 369))].join(", "));
  ok(!sent.some(([u]) => /log_search_2029/.test(u)) && rows() === before, "calculator, private: nothing is written");
  const leaks = where => where.filter(p => /ingest_event|track_visit|log_|record_|contributions|raziel|ai-|collect|\/tr/.test(p));
  ok(leaks(holding("סוד פרטי", 369)).length === 0, "calculator, private: no event, visit, trend, community or Raziel request carries the expression or its value", leaks(holding("סוד פרטי", 369)).join());
  if (shots) await page.screenshot({ path: `${shots}/wall-calc-private.png` });

  // The search of the cipher is open to signed-in members only: a made-up member of this closed copy.
  await page.evaluate(s => { for (const store of [localStorage, sessionStorage]) for (const key of ["sb-linswmnnkjxvweumprav-auth-token", "sod-public-reading-account"]) store.setItem(key, JSON.stringify(s)); }, MEMBER);
  await page.goto(`${site}/code`); await page.locator(SWITCH).first().waitFor({ timeout: 25000 }); await page.waitForTimeout(2500);
  ok(await page.locator(".els29-sign-in").count() === 0, "cipher: the made-up member may search");
  ok(await page.locator(SWITCH).first().getAttribute("aria-checked") === "true", "cipher: the private choice came along from the calculator");
  const field = page.locator("form:has(input)").filter({ has: page.locator("button[type=submit]") }).locator("input").first();
  sent.length = 0; await field.fill("צופןפרטי"); await field.press("Enter"); await page.waitForTimeout(4000);
  ok(rows() === before && !sent.some(([u]) => /log_search_2029/.test(u)), "cipher, private: nothing is written");
  ok(leaks(holding("צופןפרטי", 525)).length === 0, "cipher, private: no event, visit, trend, community or Raziel request carries it", leaks(holding("צופןפרטי", 525)).join());
  console.log("     requests that carried it:", [...new Set(holding("צופןפרטי", 525))].join(", ") || "none (the engine ran in the browser)");
  sent.length = 0; await page.goto(`${site}/number/787`); await page.waitForTimeout(6000);
  const told = sent.filter(([u]) => /ingest_event|track_visit/.test(u)); ok(told.length > 0 && !told.some(([, b]) => /(?<![0-9a-f-])787(?![0-9a-f-])/.test(b)), "number page, private: the visit is counted and the number is not in it", JSON.stringify(told).slice(0, 600));
  ok(rows() === before, "number page, private: nothing is written to the searches");
  await page.goto(`${site}/code`); await page.locator(SWITCH).first().waitFor({ timeout: 25000 }); await page.waitForTimeout(2000);
  await page.locator(SWITCH).first().click(); await field.fill("משיח"); await field.press("Enter"); await page.waitForTimeout(3500);
  ok(rows() === `${before};משיח|358|els|1`, "cipher, public again: the search is written, and the private one is not sent after the fact", rows());

  const text = await wall();
  ok(/משיח/.test(text) && /חישוב חדש/.test(text) && /313/.test(text), "the public wall shows the expression, and the unknown one as a new calculation with its value", text);
  ok(!/פלוני|סוד פרטי|צופןפרטי|369|חיפוש היסטורי|905/.test(text), "the public wall shows no unknown words, no private search and no historical search", text);
  ok(!/לדוגמה/.test(text), "and it is the real reader, not the examples");
  await page.locator("#wall").scrollIntoViewIfNeeded(); if (shots) await page.locator("#wall").screenshot({ path: `${shots}/wall-public.png` });
  ok(!/פלוני|סוד פרטי|צופןפרטי|היסטורי/.test(sql("-c", "set role anon; select public.public_search_wall_v1()")), "the answer of the server itself holds none of them");
  console.log(`PUBLIC AND PRIVATE SEARCH, END TO END: ${n} checks PASS (isolated)`);
} finally { await browser?.close(); try { pg(`${BIN}/pg_ctl -D ${tmp}/d -m immediate stop >/dev/null`); } catch { /* not started */ } rmSync(tmp, { recursive: true, force: true }); }
