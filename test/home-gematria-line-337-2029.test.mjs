import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { METHODS } from "../src/lib/gematria.js";
import { HOME_GEMATRIA_LINE_2029 as LINE } from "../src/lib/research/homeGematriaLine2029.js";

// The Home gematria line (ZURIEL 2.12.2026): the stored phrase must equal its number in the canonical registry, byte for byte as stored.
test("the phrase is exactly the stored spelling and the canonical registry gives its number", () => {
  const regular = METHODS.find(method => method.key === LINE.method);
  assert.ok(regular, "the method exists in the canonical registry");
  assert.equal(regular.fn(LINE.phrase), LINE.value);
  assert.equal(LINE.value, 1237);
  assert.equal(LINE.phrase, "גדעון איזנקוט ראש הממשלה");
  assert.equal(regular.fn("גדעון אייזנקוט ראש הממשלה"), 1247, "the other spelling is another number, so the stored spelling is never silently corrected");
  assert.equal(LINE.source, "יצחק שחר קנדרו");
  assert.match(LINE.recordId, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
});

test("the line sits in the Home opening above the search, makes no request and is shown only as a gematria value", () => {
  const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  const opening = home.slice(home.indexOf("function HomeOpening"), home.indexOf("// Entrances (ZURIEL"));
  assert.ok(opening.indexOf("<HomeGematriaLine2029 />") > 0 && opening.indexOf("<HomeGematriaLine2029 />") < opening.indexOf("<HomeSearch2029"));
  const view = readFileSync(new URL("../src/components/experience2029/HomeGematriaLine2029.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(view, /supabase|fetch\(|useEffect|import\(/, "no I/O on the Home entry (Speed Law)");
  assert.match(view, /numberExpressionFocusHref\(LINE\.value/);
  assert.match(view, /r29-coin/);
});
