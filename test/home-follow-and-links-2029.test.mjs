import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Home follows and dead ends (ZURIEL 18.11.2026): "פתוח לכולם, גם לאורחים" for the follow buttons on Home, and
// "מפת הזמינות בלי קישורים סגורים, ארכיון ליעד פעיל, מסע החיים פעם אחת".
const watch = readFileSync(new URL("../src/components/WatchButton.jsx", import.meta.url), "utf8");
const stream = readFileSync(new URL("../src/components/research/RealityStreamFollow2029.jsx", import.meta.url), "utf8");
const bell = readFileSync(new URL("../src/components/experience2029/SeriesBell2029.jsx", import.meta.url), "utf8");
const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");

test("the reality-stream follow opens in the public reading release; nothing else does", () => {
  assert.match(watch, /const publicFollow = props\.publicFollow === true && \(props\.topic === "stream:reality" \|\| \/\^series:\[\^\\s:\]\{1,80\}\$\/\.test\(props\.topic \|\| ""\)\);/);
  // The lock still closes everything for the public; the only openings are the stream follow, the community thread and the Post panel's own topics (cat:, author:, series: through postPanelFollowAllowed).
  assert.match(watch, /const actionsLocked = publicReadingActionsLocked\(auth\.isAdmin\) && !communityThread && !publicFollow && !postPanelFollowAllowed\(props\.source, props\.topic\);/);
  assert.match(stream, /<WatchButton topic="stream:reality" source=\{source\} variant="2029" compact noPush publicFollow/);
  // The series bells follow the Post follow switch (ZURIEL 29.11.2026, after the series migration made canonical_follow_subject name the five series): they are no longer tied to the raw
  // public lock, and a SUB-series ("מעבר לכוכבים", 2.12.2026) stays closed until the database names it too.
  assert.match(bell, /const locked = postFollowLocked\(isAdmin\) \|\| Boolean\(sub && sub\.followState !== "ready"\);/);
  assert.doesNotMatch(bell, /const locked = publicReadingActionsLocked\(isAdmin\);/);
  const store = readFileSync(new URL("../src/lib/research/postFollowOpenStore2029.js", import.meta.url), "utf8");
  assert.match(store, /export const postFollowLocked = \(isAdmin\) => publicReadingActionsLocked\(isAdmin\) && !POST_FOLLOW_PUBLIC_2029;/);
  assert.match(store, /series:\(\?=\.\{1,120\}\$\)\[a-z0-9\]\+/, "a series topic is a plain key, nothing else");
  // No other follow callsite opts in.
  for (const file of ["../src/components/PostFollowBox.jsx", "../src/pages/World2029Page.jsx", "../src/components/contributor2029/ContributorActionsController2029.jsx"])
    assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), "utf8"), /publicFollow/);
});

test("the archive tile leads to the open posts page and closed areas are named, not linked", () => {
  assert.doesNotMatch(home, /href="\/archive"/);
  assert.match(home, /<Link className="h29-portion k29-rv" to="\/2029\/posts" data-home-archive="posts">/);
  assert.match(home, /\{open \? <Link to=\{href\}>\{label\}<\/Link> : <span className="h29-availability-name">\{label\}<\/span>\}/);
});
