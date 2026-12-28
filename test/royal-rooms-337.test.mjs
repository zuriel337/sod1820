// The shared royal room (337, 25.12.2026): one template for the page of a subject, the inner rooms of the World and the wings of a researcher.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { gateTitle2029 } from "../src/components/royalRoom2029/gateTitle2029.js";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const ROOM = "src/components/royalRoom2029/RoyalRoom2029.jsx", CSS = "src/components/royalRoom2029/royalRoom2029.css";
const topic = read("src/pages/Topic2029Page.jsx"), world = read("src/pages/World2029Page.jsx"), researcher = read("src/components/contributor2029/tree/ContributorTree2029.jsx");

test("the template is a shape only: it reads nothing, scores nothing and stays light", () => {
  const room = read(ROOM);
  assert.doesNotMatch(room, /supabase|fetch\(|useEffect|localStorage|sessionStorage|meterScore|quality/);
  assert.doesNotMatch(room + read(CSS), /https?:\/\/(?!www\.w3\.org)|from "(three|gsap|d3)/);
  assert.doesNotMatch(read(CSS), /#[0-9a-f]{3,8}\b(?=[;\s,)}])/i, "colours come from the page's roles only");
  const size = [ROOM, CSS].reduce((sum, file) => sum + gzipSync(read(file)).length, 0);
  assert.ok(size < 8000, `the room is ${size} bytes`);
});

test("the subject, the World and the researcher stand on the same room", () => {
  for (const [name, source] of Object.entries({ topic, world, researcher })) assert.match(source, /royalRoom2029\/RoyalRoom2029\.jsx/, name);
  assert.match(world, /rr29-gates/);
  assert.match(researcher, /rr29-gates/);
  assert.doesNotMatch(topic + world + read("src/components/research/WorldRealm2029.jsx"), /\bshow\.get\(|get\("(tree|scroll)"\)/);
});

test("a subject keeps its capabilities: findings, sources, connections, the calculator and the way on", () => {
  for (const part of ["TopicSurroundings", "StoryTreeSequence2029", "TopicNumberResearch2029", "ConvergenceRatings2029"]) assert.ok(topic.includes(part), part);
  assert.match(topic, /\/timeline\?number=/, "the revelation axis opens on the number of the subject");
});

test("a subject shows people and not working notes", () => {
  assert.match(topic, /publicAuthorName/, "the credit goes through the public identity");
  assert.doesNotMatch(topic, /admin-hunt/);
});

test("a gate of the World keeps the dates, the ratings and the researcher of every subject", () => {
  const gate = world.slice(world.indexOf("const renderCatalogCards"), world.indexOf("const discoveryItems = Array.isArray"));
  for (const part of ["data-world-topic", "to={card.href}", "card.approvedAt", "card.createdAt", "card.occurredAt", "card.sub", "ConvergenceRatings2029", "publicCreator(card.creator)"]) assert.ok(gate.includes(part), part);
  assert.match(world, /data-inner=\{\(!onStart && !onRealityMap\) \|\| undefined\}/, "the entry of the World keeps its wheel; only the inner rooms turn it into one line");
});

test("the number in the medal is not said again in the name, and a name is never emptied", () => {
  assert.equal(gateTitle2029("1032 — רחום וחנון", 1032), "רחום וחנון");
  assert.equal(gateTitle2029("אליהו הנביא — 120", 120), "אליהו הנביא");
  assert.equal(gateTitle2029("ציר המצור → 2212", 2212), "ציר המצור → 2212");
  assert.equal(gateTitle2029("1032 — ", 1032), "1032 — ");
  assert.equal(gateTitle2029("עכּוב", undefined), "עכּוב");
});
