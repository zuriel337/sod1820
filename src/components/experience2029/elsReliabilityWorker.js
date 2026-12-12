// Keep the existing test oracle off the presentation thread. Never invoke a live RPC.
import letters from "../../../tools/els/data/tk-letters.txt?raw";
import meta from "../../../tools/els/data/tk-meta.json";
import { verify } from "../../../test/fixtures/els-browser-oracle.js";

const digest = crypto.subtle.digest("SHA-256", new TextEncoder().encode(letters))
  .then(buffer => Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join(""));
self.onmessage = async ({ data: { id, op, payload } }) => {
  const corpus = await digest;
  if (corpus !== "0b022e8eef6f9c16a20c3836c11e652e5cac45469016766f7f4fc670c9f84e1b")
    throw new Error("fixture_corpus_mismatch");
  const result = verify({ op, payload }, letters, meta.torahLetters, corpus.slice(0, 16));
  self.postMessage({ id, result });
};
