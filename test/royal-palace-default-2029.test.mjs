import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assertRoyalPalaceDocument2029, isRoyalPalaceDocument2029, royalBackdropDocument2029, royalFirstFrameStyle2029, royalPalaceDocument2029 } from "../scripts/lib/royal-backdrop-document.mjs";
import { PALACE_DOCUMENT_MARK, runCanary } from "../scripts/post-deploy-canary.mjs";

// The palace is the only official build (ZURIEL, 23.12.2026, journal 53c696ac). It used to depend on an environment variable, so a deploy that
// forgot it returned the previous design with every gate green (finding 1 of the 22.12.2026 audit).
const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const resolved = async (env = {}) => {
  const before = { ...process.env };
  try {
    delete process.env.VITE_ROYAL_FOUNDATION_PREVIEW;
    Object.assign(process.env, env);
    return (await import(`../vite.config.js?palace=${encodeURIComponent(JSON.stringify(env))}`)).default;
  } finally { process.env = before; }
};
const documentOf = config => config.plugins.flat(Infinity).filter(plugin => /^royal-.*-document-2029$/.test(plugin?.name || ""))
  .reduce((html, plugin) => plugin.transformIndexHtml(html), read("2029.html"));

test("a build with no variable, or with the variable switched off, is the palace", async () => {
  for (const env of [{}, { VITE_ROYAL_FOUNDATION_PREVIEW: "false" }, { VITE_ROYAL_FOUNDATION_PREVIEW: "" }]) {
    const config = await resolved(env);
    assert.equal(config.define["import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW"], '"true"');
    assert.ok(isRoyalPalaceDocument2029(documentOf(config)), JSON.stringify(env));
  }
  assert.doesNotMatch(read("vite.config.js"), /process\.env\.VITE_ROYAL_FOUNDATION_PREVIEW/);
});

test("the published build script and the workflows cannot switch the palace off", () => {
  assert.doesNotMatch(read("scripts/build-public-reading-production.mjs"), /VITE_ROYAL_FOUNDATION_PREVIEW/, "the script inherits the fixed value");
});

test("a document without the mark fails the build", () => {
  const palace = royalPalaceDocument2029(royalBackdropDocument2029(read("2029.html")));
  assert.doesNotThrow(() => assertRoyalPalaceDocument2029(palace));
  assert.throws(() => assertRoyalPalaceDocument2029(palace.replace("data-royal-first-frame", "data-other")), /royal_palace_document_missing/);
  assert.throws(() => assertRoyalPalaceDocument2029(royalBackdropDocument2029(read("2029.html"))), /royal_palace_document_missing/, "the previous document");
  assert.match(read("vite.config.js"), /writeBundle\(\{ dir \}\) \{\s*if \(!dir\) return[\s\S]{0,260}assertRoyalPalaceDocument2029\(readFileSync\(resolve\(dir, '2029\.html'\), 'utf8'\)\)/,
    "the emitted file is checked, before any early return");
});

test("the canary refuses a deployment that does not serve the palace", async () => {
  assert.match(royalFirstFrameStyle2029(), PALACE_DOCUMENT_MARK, "the canary and the build read one mark");
  const site = head => async url => {
    const path = new URL(url).pathname;
    const text = path === "/" ? `${head}<div id="root"></div><script src="/assets/index-abc.js"></script>` : path === "/sitemap.xml" ? "<urlset></urlset>" : "x".repeat(2000);
    return { status: 200, text: async () => text, headers: new Headers() };
  };
  const verdict = async head => { const { ok, checks } = await runCanary("https://e.test", { fetchImpl: site(head) }); return { ok, palace: checks.find(check => check.name === "home_is_palace")?.ok }; };
  assert.deepEqual(await verdict("<style data-royal-first-frame></style>"), { ok: true, palace: true });
  assert.deepEqual(await verdict(""), { ok: false, palace: false });
});
