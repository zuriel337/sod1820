// Exercise the expressions and event handler in the shipped components. The fixtures
// supply only their inputs, never a replacement implementation of a product gate.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";

const load = file => readFileSync(new URL("../src/" + file, import.meta.url), "utf8");
const native = load("components/experience2029/ElsNativeClassic2029.jsx");
const page = load("pages/Els2029Page.jsx");

function binding(source, name) {
  const match = source.match(new RegExp("const " + name + " = ([^;]+);"));
  assert.ok(match, name);
  return match[1];
}

function checkJourneys(source) {
  const target = Function("user", "matrix", "draftRestore", "researchLoad",
    "const restoredDraft = " + binding(source, "restoredDraft") + "; return " + binding(source, "journeyTarget"));
  const user = { id: "reader" }, matrix = { id: 42 }, item = { draft: 1 };
  const draft = { owner: user.id, record: matrix.id, item };
  for (const load of [null, { researchCommand: true }, { saved: 1 }, { researchCommand: false }]) {
    assert.equal(target(user, matrix, draft, load), item);
    for (const invalid of [null, { ...draft, item: null }, { ...draft, owner: "other" }, { ...draft, record: 41 }]) {
      assert.equal(target(user, matrix, invalid, load), load?.researchCommand ? null : load);
    }
    assert.equal(target({ ...user, is_anonymous: true }, matrix, draft, load), load?.researchCommand ? null : load);
  }
}

function checkCross(source) {
  const open = Function("researchProfile", "crossOpen", "return " + binding(source, "crossSearchOpen"));
  const control = source.match(/\{([^{}\n]+) \? <><button[^\n]+\n\s*<button[^\n]+aria-label="הצלבה בין צירים"[^\n]+\n\s*onClick=\{(\(\) => \{[^}]+\})\}/);
  assert.ok(control);
  const visible = Function("researchProfile", "unifiedWorkspace", "return " + control[1]);
  const click = Function("unifiedWorkspace", "onResearchProfileChange", "setAdvancedSelected", "setAdvancedOpen",
    "setCrossOpen", "return (" + control[2] + ")()");
  assert.match(source, /const searchForm = <div id="els29-query"[^>]+hidden=\{guidedProfile\}>/);
  for (const unified of [false, true]) for (const research of [false, true]) {
    assert.equal(visible(research, unified), research || unified);
    assert.equal(open(research, true), research);
    assert.equal(open(research, false), false);
    if (!visible(research, unified)) continue;
    const actions = [];
    const record = name => value => actions.push([name, value]);
    click(unified, record("research"), record("selected"), record("advanced"), record("cross"));
    assert.deepEqual(actions, [
      ...(unified ? [["research", true]] : []), ["selected", false], ["advanced", false], ["cross", true],
    ]);
  }
}

function checkAdvanced(source, outer) {
  const open = Function("advancedSearch", "researchProfile", "guidedProfile", "advancedOpen",
    "return " + binding(source, "advancedSearchOpen"));
  for (let bits = 0; bits < 16; bits++) {
    const [provided, research, guided, requested] = [1, 2, 4, 8].map(bit => Boolean(bits & bit));
    assert.equal(open(provided ? {} : null, research, guided, requested), provided && research && !guided && requested);
  }
  // Compile the actual JSX branch. Distinguish the guest projection from the
  // registered component, and verify the admin component is unreachable for both.
  const expression = outer.match(/\badvancedSearch=\{([\s\S]*?)\}\s+formsPreviewRequest=/);
  assert.ok(expression);
  const { code } = transformSync("const render = () => (" + expression[1] + ")", { loader: "jsx", jsxFactory: "element" });
  const render = Function("verified", "user", "isAdmin", "unifiedWorkspace", `
    const registeredAdvanced = ${binding(outer, "registeredAdvanced")};
    const ElsRegisteredAdvanced2029 = "reader", ElsAdvancedSearch2029 = "admin";
    const replayMatched = false, exactStatus = null, requestExactSkip = null;
    const deriveCanonicalForms = null, setAutomaticSummary = null;
    const element = (type, props) => [type, props.publicSearch];
    ${code}
    return render();
  `);
  for (const admin of [false, true]) for (const unified of [false, true]) {
    for (const [verified, user, registered] of [
      [false, null, false], [true, null, false], [false, { id: "r" }, false],
      [true, { id: "r", is_anonymous: true }, false], [true, { id: "r", is_anonymous: false }, true],
    ]) {
      assert.deepEqual(render(verified, user, admin, unified),
        admin ? ["admin", undefined] : registered ? ["reader", false] : unified ? ["reader", true] : null);
    }
  }
}

test("journey loads require the matching draft owner and record and exclude raw commands", () => checkJourneys(native));
test("only research owns the cross action, including the unified switch", () => checkCross(native));
test("advanced search preserves guided exclusion, role and public-only guest gates", () => checkAdvanced(native, page));

test("product checks reject deliberate regressions in the source under test", () => {
  const mutate = (text, before, after, check) => {
    assert.ok(text.includes(before));
    assert.throws(() => check(text.replace(before, after)), assert.AssertionError);
  };
  mutate(native, "researchLoad?.researchCommand === true", "false", checkJourneys);
  mutate(native, "restoredDraft?.item ??", "null ??", checkJourneys);
  mutate(native, "crossSearchOpen = researchProfile", "crossSearchOpen = true", checkCross);
  mutate(native, "if (unifiedWorkspace) onResearchProfileChange?.(true);", "", checkCross);
  mutate(native, "!guidedProfile && advancedOpen", "advancedOpen", text => checkAdvanced(text, page));
  mutate(page, "!isAdmin ? null : <ElsAdvancedSearch2029", "false ? null : <ElsAdvancedSearch2029",
    text => checkAdvanced(native, text));
  mutate(page, "publicSearch={!registeredAdvanced}", "publicSearch={false}", text => checkAdvanced(native, text));
});
