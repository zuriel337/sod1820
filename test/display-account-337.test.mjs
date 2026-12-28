// Foundation 21 (ZURIEL 337): the display choices follow the account. The two display stores stay the only owners; src/lib/displayAccount.js carries them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readingPersonalResponse } from "../public-reading-deploy/personal-request.js";

// The stores read the browser once, when they load; so each device is its own copy of the module with its own storage.
const store = (seed = {}) => { const map = new Map(Object.entries(seed)); return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), map }; };
const rest = (ms = 5) => new Promise(done => setTimeout(done, ms));
let copies = 0;
async function device(local = store(), session = store()) {
  const attrs = {};
  Object.assign(globalThis, { localStorage: local, sessionStorage: session, document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: k => { delete attrs[k]; } } } });
  const n = ++copies;
  const react = import.meta.resolve("react"), url = code => `data:text/javascript;base64,${Buffer.from(code + `\n// ${n}`).toString("base64")}`;
  const source = path => readFileSync(new URL(path, import.meta.url), "utf8").replace('from "react"', `from "${react}"`).replaceAll("import.meta.env?.", "undefined?.");
  const themeUrl = url(source("../src/lib/themePreset2029.js")), displayUrl = url(source("../src/lib/experiencePreset2029.js"));
  const theme = await import(themeUrl), display = await import(displayUrl);
  const account = await import(url(source("../src/lib/displayAccount.js").replace("./themePreset2029.js", themeUrl).replace("./experiencePreset2029.js", displayUrl)));
  return { local, session, theme, display, account, attrs, now: () => ({ theme: theme.storedTheme(), ...display.storedDisplay() }) };
}
function server(rows = {}) {
  const calls = [], state = { rows, down: false, calls };
  state.for = user => ({
    read: async () => { calls.push(["read", user]); if (state.down) throw new Error("down"); return { ...(state.rows[user] || {}) }; },
    write: async changed => { calls.push(["write", user, changed]); if (state.down) throw new Error("down"); state.rows[user] = { ...(state.rows[user] || {}), ...changed }; return { ...state.rows[user] }; },
    wait: 1,
  });
  return state;
}

test("a choice made on the phone is there on the computer, and only what was changed is sent", async () => {
  const db = server(), phone = await device();
  phone.account.followAccount("anna", db.for("anna")); await rest();
  assert.deepEqual(db.calls, [["read", "anna"]], "a person who chose nothing sends nothing");
  phone.theme.setThemePreset("parchment"); phone.display.setDisplayPreference("text", "large");
  assert.equal(phone.account.displayAccountStatus(), "saving"); await rest(20); assert.equal(phone.account.displayAccountStatus(), "saved");
  assert.deepEqual(db.rows.anna, { theme: "parchment", text: "large" });
  const computer = await device();
  computer.account.followAccount("anna", db.for("anna")); await rest();
  assert.equal(computer.now().theme, "parchment"); assert.equal(computer.now().text, "large");
  assert.equal(computer.local.getItem("sod2029:theme-preset"), "parchment", "and the next page opens with it from the first frame");
  assert.equal(db.calls.filter(c => c[0] === "write").length, 1, "taking the account's choices is not a new choice");
});

test("the first device gives its choices to an account that has none; what depends on the device stays on it", async () => {
  const db = server(), old = await device(store({ "sod2029:theme-preset": "light", "sod2029:display": JSON.stringify({ contrast: true, layout: "focus", pinned: true, quality: "fast" }) }));
  old.account.followAccount("anna", db.for("anna")); await rest(20);
  assert.deepEqual(db.rows.anna, { theme: "light", contrast: true });
});

test("the account's choices win on a new device, and a shared device never hands one person's choices to another", async () => {
  const db = server({ anna: { theme: "parchment" } }), shared = await device(store({ "sod2029:theme-preset": "light" }));
  const stop = shared.account.followAccount("anna", db.for("anna")); await rest();
  assert.equal(shared.now().theme, "parchment"); stop();
  shared.account.followAccount("ben", db.for("ben")); await rest(20);
  assert.equal(db.rows.ben, undefined, "Ben chose nothing");
  shared.theme.setThemePreset("dark"); await rest(20);
  assert.deepEqual([db.rows.ben, db.rows.anna], [{ theme: "dark" }, { theme: "parchment" }]);
});

test("a save that failed is kept, is not called saved, and goes with the next visit", async () => {
  const db = server(), local = store(), first = await device(local);
  first.account.followAccount("anna", db.for("anna")); await rest();
  db.down = true; first.display.setDisplayPreference("motion", true); await rest(20);
  assert.equal(db.rows.anna, undefined); assert.deepEqual(JSON.parse(local.getItem("sod2029:display-account")).pending, ["motion"]);
  db.down = false; db.rows.anna = { theme: "light", motion: false };
  const later = await device(local);
  later.account.followAccount("anna", db.for("anna")); await rest(20);
  assert.deepEqual(db.rows.anna, { theme: "light", motion: true }, "the unsent choice wins, the rest comes from the account");
  assert.equal(later.now().theme, "light");
});

test("what arrived with the answer to a save is not mistaken later for a new choice here", async () => {
  const db = server({ anna: { theme: "dark" } }), local = store(), one = await device(local);
  one.account.followAccount("anna", db.for("anna")); await rest();
  db.rows.anna.theme = "light"; one.display.setDisplayPreference("text", "larger"); await rest(20);
  assert.equal(one.now().theme, "light"); db.rows.anna.theme = "parchment";
  const again = await device(local); again.account.followAccount("anna", db.for("anna")); await rest(20);
  assert.deepEqual([again.now().theme, db.rows.anna.theme], ["parchment", "parchment"]);
});

test("two devices that change two different things both keep theirs; a choice made while a save is on its way is sent too", async () => {
  const db = server(), phone = await device(); phone.account.followAccount("anna", db.for("anna")); await rest();
  const slow = db.for("anna"), computer = await device();
  computer.account.followAccount("anna", { ...slow, write: async c => { await rest(15); return slow.write(c); } }); await rest();
  phone.display.setCrownPlacement(2); computer.theme.setThemePreset("light"); await rest(8); computer.theme.setThemePreset("parchment"); await rest(70);
  assert.deepEqual(db.rows.anna, { crown: 2, theme: "parchment" });
});

test("an account that cannot keep choices yet changes nothing for the person, and a damaged value is not used", async () => {
  const db = server(), one = await device(); db.down = true;
  one.account.followAccount("anna", db.for("anna")); await rest();
  one.theme.setThemePreset("light"); await rest(20);
  assert.equal(one.now().theme, "light"); assert.equal(db.calls.filter(c => c[0] === "write").length, 0);
  const early = await device(), missing = server().for("anna"), calls = [];   // the page is newer than the database: set_my_display_v1 is not there
  early.account.followAccount("anna", { ...missing, write: async c => { calls.push(c); throw Object.assign(new Error("no function"), { code: "PGRST202" }); } }); await rest();
  early.theme.setThemePreset("light"); await rest(20); early.theme.setThemePreset("parchment"); await rest(20);
  assert.deepEqual([early.now().theme, early.account.displayAccountStatus(), calls.length], ["parchment", "device", 1], "asked once, and never called saved");
  const two = await device(), bad = server({ anna: { theme: "<b>", experience: 7, crown: 9, text: "huge", contrast: "yes", other: true } });
  const before = two.now(); two.account.followAccount("anna", bad.for("anna")); await rest(20);
  assert.deepEqual(two.now(), before);
});

const API = "https://linswmnnkjxvweumprav.supabase.co", uid = "11111111-1111-4111-8111-111111111111";
async function worker(body, method = "POST", path = "/rest/v1/rpc/set_my_display_v1") {
  const sent = [];
  const answer = await readingPersonalResponse(new Request(API + path, { method, headers: { Authorization: "Bearer a.b.c", "Content-Type": "application/json" }, ...(method === "GET" ? {} : { body: JSON.stringify(body) }) }),
    { apiKey: "k", clientOrigin: "https://sod1820.co.il", verify: async () => uid, fetchImpl: async req => { sent.push(req); return new Response("{}"); } });
  return [answer?.status, sent.length];
}
test("the site's worker passes only the known choices, and only the person's own row is read", async () => {
  assert.deepEqual(await worker({ p_display: { theme: "light", crown: 2, motion: true } }), [200, 1]);
  for (const body of [{}, { p_display: {} }, { p_display: { role: "admin" } }, { p_display: { theme: "a b" } }, { p_display: { theme: { a: 1 } } }, { p_display: { theme: "light" }, p_user: uid }, { p_display: ["light"] }, { p_display: { crown: 1.5 } }]) assert.deepEqual(await worker(body), [403, 0], JSON.stringify(body));
  assert.deepEqual(await worker(null, "GET", `/rest/v1/profiles?select=display&user_id=eq.${uid}`), [200, 1]);
  assert.deepEqual(await worker(null, "GET", "/rest/v1/profiles?select=display&user_id=eq.22222222-2222-4222-8222-222222222222"), [403, 0]);
});
