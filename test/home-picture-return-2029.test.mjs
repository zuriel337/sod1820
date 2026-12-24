import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Home keeps the place of the picture the reader left, through the existing return mechanism only", () => {
  const hook = read("src/lib/homePictureReturn2029.js"), home = read("src/pages/Home2029Page.jsx");
  assert.match(home, /useHomePictureReturn2029\(targetImageId\)/u);
  assert.match(hook, /import \{ holdPlace \} from "\.\/historyEntryMemory2029\.js"/u);
  assert.match(hook, /kind !== "POP"/u); // קישור ישיר או כניסה חדשה אינם זזים
  assert.doesNotMatch(hook, /scrollTo|localStorage|addEventListener\("scroll"/u);
});
