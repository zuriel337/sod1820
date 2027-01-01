// Words typed while the account was still being recognised return only to the account whose session the device held at every keystroke
// (independent review 039d6f21 of #1936). The real module in a DOM; only the client that answers "what is stored now" is replaced.
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { JSDOM } from "jsdom";

globalThis.__stored = null;
const out = await build({
  entryPoints: [new URL("../src/lib/keepTyping2029.js", import.meta.url).pathname], bundle: true, format: "esm", write: false, platform: "browser", logLevel: "silent",
  plugins: [{ name: "stub", setup(b) { b.onLoad({ filter: /supabase\.js$/ }, () => ({ contents: "export const supabase = { auth: { stored: () => globalThis.__stored } };", loader: "js" })); } }],
});
const { restoreTyping } = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
const session = (id, token = "t") => JSON.stringify({ access_token: token, user: { id } });
const A = session("a"), B = session("b");

function page() {
  const dom = new JSDOM('<!doctype html><body><input name="q"></body>', { url: "https://sod1820.co.il/post" }), doc = dom.window.document;
  const fresh = () => { doc.body.innerHTML = '<input name="q">'; return doc.querySelector("input"); };
  return { doc, fresh, field: () => doc.querySelector("input"), dom };
}
// Types under the sessions given, rebuilds the page, and tells the module who was confirmed and what the device holds by then.
function after(sessions, account, now, p = page()) {
  const old = p.field(); old.value = "שיר";
  const typed = sessions.map(held => [old, held]);
  globalThis.__stored = now; p.fresh();
  restoreTyping(typed, account && { id: account }, p.doc)();
  return { value: p.field().value, typed, p };
}

test("the words return to the account that typed them, also when its token was renewed meanwhile, and to a guest who stayed one", () => {
  assert.equal(after([A, A], "a", A).value, "שיר");
  assert.equal(after([A], "a", session("a", "renewed")).value, "שיר");
  assert.equal(after([null], undefined, null).value, "שיר");
});
test("no other ending gives them back", () => {
  for (const [name, sessions, account, now] of [
    ["the session is over", [A], undefined, null], ["another account", [A], "b", B], ["not confirmed", [A], undefined, A],
    ["a guest, and then an account", [null], "b", B], ["the confirmed account left before the words were put back", [A], "a", null],
    ["a guest's page, and an account signed in before the words were put back", [null], undefined, B],
    ["the session changed while typing", [A, B], "b", B], ["and changed back", [A, B, A], "a", A], ["the session ended while typing", [A, null], undefined, null],
    ["a stored session that cannot be read", ["{"], undefined, null],
  ]) assert.equal(after(sessions, account, now).value, "", name);
});
test("words of an account that was not confirmed wait for it on the same page, and for nobody else", () => {
  let held = after([A], undefined, A);
  restoreTyping(held.typed, { id: "a" }, held.p.doc)();
  assert.equal(held.p.field().value, "שיר", "the same account, confirmed later");
  held = after([A], undefined, A); globalThis.__stored = B;
  restoreTyping(held.typed, { id: "b" }, held.p.doc)();
  assert.equal(held.p.field().value, ""); assert.equal(held.typed.length, 0, "and they are forgotten");
  held = after([A], undefined, A); held.p.field().dispatchEvent(new held.p.dom.window.Event("input", { bubbles: true }));
  restoreTyping(held.typed, { id: "a" }, held.p.doc)();
  assert.equal(held.p.field().value, "", "something newer was typed");
  held = after([A], undefined, A); held.p.dom.window.history.pushState(null, "", "/gematria");
  restoreTyping(held.typed, { id: "a" }, held.p.doc)();
  assert.equal(held.p.field().value, "", "another page");
  // A second check is waiting: what is typed meanwhile is new, and only the older words are forgotten. What was kept on one page says nothing about the next.
  held = after([A], undefined, A); const later = held.p.field(); later.value = "חדש"; held.typed.push([later, A]);
  later.dispatchEvent(new held.p.dom.window.Event("input", { bubbles: true }));
  assert.equal(held.typed.length, 1);
  held.p.dom.window.history.pushState(null, "", "/gematria"); held.p.fresh();
  restoreTyping(held.typed, { id: "a" }, held.p.doc)();
  assert.equal(held.p.field().value, "חדש");
});
