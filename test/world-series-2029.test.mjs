import test from "node:test";
import assert from "node:assert/strict";
import { realmSeries2029, seriesMember2029, readRealmSeries2029 } from "../src/lib/research/worldRealm2029.js";

const rows = realmSeries2029([
  { id: "one", name: "סובב עולם", numbers: [216, 224, 776, 878] },
  { id: "two", name: "ירידת החומר", numbers: [44, 214, 224, 314] },
  { id: "other", name: "הכפלה", numbers: [256, 512, 1024] },
]);

test("a World series member belongs to an exact row, even when two rows contain 224", () => {
  for (const [id, index, other] of [["one", 1, "two"], ["two", 2, "one"]]) {
    const match = seriesMember2029(rows, id, 224);
    assert.equal(match.series.id, id);
    assert.equal(match.index, index);
    assert.deepEqual(match.also.map(s => s.id), [other]);
  }
  assert.equal(seriesMember2029(rows, "two", 878), null);
  assert.equal(seriesMember2029(rows, "unknown", 224), null);
  assert.equal(seriesMember2029(rows, "one", "224"), null);
  assert.equal(seriesMember2029([], "one", 224), null);
});

test("the series room and direct reader share the same public projection and preserve order", async () => {
  const calls = [];
  const client = { from(name) {
    assert.equal(name, "number_series");
    return new Proxy({}, { get: (_, key, self) => key === "then"
      ? async resolve => resolve({ data: [{ id: "a", name: "הכפלה — פירוש", numbers: [512, 256], narrative: "טיוטה" }] })
      : (...args) => { calls.push([key, ...args]); return self; } });
  } };
  assert.deepEqual(await readRealmSeries2029(client), [{ id: "a", name: "הכפלה", numbers: [512, 256] }]);
  assert.deepEqual(calls.slice(0, 2), [["select", "id,name,numbers"], ["eq", "is_active", true]]);
});
