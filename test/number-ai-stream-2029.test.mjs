// The number reading shown while it is written (ZURIEL 25.12.2026): the preview rules, the round trip from the server's stream to the client's reader,
// and the public worker passing on the one header that asks for it. The handler itself is driven end to end in number-reading-server-337.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { finishedLength, numberPreview, streamNumberAnswer, wantsNumberStream } from "../supabase/functions/_shared/numberStream.js";
import { readNumberStream } from "../src/lib/numberStream2029.js";
import { buildPublicReadingWorker } from "../public-reading-deploy/transport.js";

test("only finished sentences are ever shown: up to a line break or a sentence end already followed by a space", () => {
  assert.equal(finishedLength("המספר 3.5 נושא"), 0, "a decimal point is not a sentence end");
  assert.equal(finishedLength("משפט ראשון."), 0, "the next piece may still continue it");
  assert.equal(finishedLength("משפט ראשון. משפט"), "משפט ראשון.".length);
  assert.equal(finishedLength("## כותרת\nגוף"), "## כותרת\n".length);
  const preview = numberPreview({ blocked: (s) => s.includes("999") });
  assert.equal(preview.push("המספר פותח "), null);
  assert.deepEqual(preview.push("דלת. הוא רומז "), { add: "המספר פותח דלת." });
  assert.equal(preview.push("ל־999 דברים. והוא "), null, "a blocked sentence is never shown, not even for a moment");
  assert.deepEqual(preview.push("מחבר.\n\nסוף"), { add: " והוא מחבר." });
});

const ask = (accept, method = "POST") => new Request("https://x.test/", { method, headers: accept ? { accept } : {} });
test("streaming is asked for by the header alone", () => {
  assert.equal(wantsNumberStream(ask("text/event-stream")), true);
  for (const accept of [null, "application/json", "*/*"]) assert.equal(wantsNumberStream(ask(accept)), false, String(accept));
  assert.equal(wantsNumberStream(ask("text/event-stream", "OPTIONS")), false);
});

test("round trip: the client reads what the server writes, and only the closing event is the answer", async () => {
  const final = { analysis: "שורה אחת.\nשורה שנייה.", reading_contract: "number-ai-v1" };
  const res = streamNumberAnswer(async (show) => {
    show({ add: "שורה אחת." });
    show({ add: "\nשורה" });
    show({ text: "שורה אחת.\nשורה שנייה." });
    return new Response(JSON.stringify(final, null, 2));
  }, {});
  const shown = [];
  assert.deepEqual(await readNumberStream(res, (text) => shown.push(text)), final);
  assert.deepEqual(shown, ["שורה אחת.", "שורה אחת.\nשורה", "שורה אחת.\nשורה שנייה."]);
  const cut = new Response('event: text\ndata: {"add":"חצי."}\n\n');
  assert.equal(await readNumberStream(cut, () => {}), null, "a stream without its closing event is not a reading");
});

test("a visitor who leaves stops receiving; the handler still runs to its end (budget and quota are settled there)", async () => {
  let release, finished = false;
  const work = [];
  const res = streamNumberAnswer(async (show) => {
    await new Promise((resolve) => { release = resolve; });
    show({ add: "אחרי שעזב." });
    finished = true;
    return new Response("{}");
  }, {}, (promise) => work.push(promise));
  await res.body.cancel();
  release();
  await work[0];
  assert.equal(finished, true);
});

const API = "https://linswmnnkjxvweumprav.supabase.co", SITE = "https://sod1820.co.il";
function worker() {
  let listener; const calls = [];
  const client = { id: "tab", type: "window", url: `${SITE}/number/376` };
  const context = { Request, Response, URL, Set, Map, JSON, atob,
    fetch: async (input, options) => { calls.push(input instanceof Request ? input : new Request(input, options)); return new Response("{}"); },
    self: { location: { origin: SITE }, clients: { get: async () => client }, addEventListener: (type, fn) => { if (type === "fetch") listener = fn; } } };
  vm.runInNewContext(buildPublicReadingWorker("a".repeat(40), { anonKey: "publishable-policy" }), context);
  return { calls, async post(body, headers) {
    let response;
    listener({ clientId: "tab", respondWith(p) { response = p; }, request: new Request(`${API}/functions/v1/ai-analyze`, { method: "POST", body: JSON.stringify(body),
      headers: { Authorization: "Bearer publishable-policy", apikey: "publishable-policy", "Content-Type": "application/json", ...headers } }) });
    return response;
  } };
}
const numberBody = { kind: "number", again: false, contract: "number-ai-v1", subject: "376", surface: "number-page:ai-reading", mode: "regular",
  number_request: { root: 376, methods: [{ key: "רגיל", value: 376 }], parallels: [] } };

test("the public worker passes on the stream header of a number reading, and only that exact value", async () => {
  for (const [accept, expected] of [["text/event-stream", "text/event-stream"], ["text/event-stream, text/html", null], ["application/json", null], [null, null]]) {
    const w = worker();
    await w.post(numberBody, accept ? { Accept: accept, "X-Extra": "1" } : {});
    assert.equal(w.calls.length, 1, String(accept));
    assert.equal(w.calls[0].headers.get("accept"), expected, String(accept));
    assert.equal(w.calls[0].headers.get("x-extra"), null);
  }
});

test("the client asks for the stream on the number reading only", () => {
  const api = readFileSync(new URL("../src/lib/supabaseApi2029.js", import.meta.url), "utf8");
  assert.equal(api.match(/text\/event-stream/g).length, 1);
  assert.match(api.slice(api.indexOf("async function getNumberReading")), /headers: \{ Accept: 'text\/event-stream' \}/);
});
