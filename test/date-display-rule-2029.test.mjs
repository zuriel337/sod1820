// Date law v5: full dates on content surfaces. ZURIEL 1.12.2026 keeps the existing Now sheet's relative display.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { recordTimeLabel } from "../src/lib/relativeTime2029.js";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIRS = ["src/components/experience2029", "src/components/research", "src/components/number2029", "src/components/gematria2029", "src/pages"];
const EXEMPT_FILES = new Map([
  ["src/pages/ControlPlane2029Page.jsx", "admin control plane, operational timestamps"],
  ["src/pages/HomePreview2029Page.jsx", "frozen reference preview kept as comparison evidence"],
]);
const DATE_FORMAT = /toLocaleDateString|toLocaleTimeString|new Date\([^)]*\)\.toLocaleString/;

function files(dir) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(rel);
    return /\.(jsx|js)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [rel] : [];
  });
}

test("2029 UI uses the shared record-time formatters instead of direct locale formatting", () => {
  const offenders = [];
  for (const dir of DIRS) {
    for (const file of files(dir)) {
      const is2029 = dir !== "src/pages" || /2029/.test(file);
      if (!is2029 || EXEMPT_FILES.has(file)) continue;
      fs.readFileSync(path.join(ROOT, file), "utf8").split("\n").forEach((line, index) => {
        if (DATE_FORMAT.test(line) && !line.includes("date-rule-exempt")) offenders.push(`${file}:${index + 1}`);
      });
    }
  }
  assert.deepEqual(offenders, [], "use recordTimeLabel or fullContentCardDateLabel, or identify the operational/event exception");
});

test("only the Now sheet uses its existing relative-only display", () => {
  const directFormatters = [], relativeOnly = [];
  for (const dir of DIRS) {
    for (const file of files(dir)) {
      const is2029 = dir !== "src/pages" || /2029/.test(file);
      if (!is2029 || EXEMPT_FILES.has(file)) continue;
      const source = fs.readFileSync(path.join(ROOT, file), "utf8");
      if (/\btimeAgoHe\b/.test(source)) directFormatters.push(file);
      if (/\brelativeTimeLabel\b/.test(source)) relativeOnly.push(file);
    }
  }
  assert.deepEqual(directFormatters, [], "UI always goes through the shared record-time module");
  assert.deepEqual(relativeOnly.sort(), [
    "src/components/experience2029/NowPublications2029.jsx",
    "src/components/experience2029/NowPulseLine2029.jsx",
    // The Now sheet's own source circles say how long ago each source last published.
    "src/components/experience2029/NowRoyalCenter2029.jsx",
  ]);
  const frameFile = name => fs.readFileSync(path.join(ROOT, "src/components/experience2029", name), "utf8");
  assert.match(frameFile("NowPublications2029.jsx"), /<NowPulseLineSlot2029 onOpen=\{onOpen\} \/>/);
  assert.match(frameFile("NowPulseLine2029.jsx"), /fullDates \? recordTimeLabel\(model\.latestAt, "relative"\) : relativeTimeLabel\(model\.latestAt\)/);
  assert.match(frameFile("HomeComposition2029.jsx"), /<RoyalGaugeSlot2029 screen="home" \/>/);
});

test("shared surfaces preserve both calendars and their intended relative time policy", () => {
  const sourceArrivals = fs.readFileSync(path.join(ROOT, "src/components/research/SourceArrivalList2029.jsx"), "utf8");
  const flightStory = fs.readFileSync(path.join(ROOT, "src/components/research/WorldFlightStory2029.jsx"), "utf8");
  const systemFrame = fs.readFileSync(path.join(ROOT, "src/components/experience2029/SystemFrame2029.jsx"), "utf8");
  const world = fs.readFileSync(path.join(ROOT, "src/pages/World2029Page.jsx"), "utf8");
  assert.match(sourceArrivals, /surface === 'home' \? 'relative' : 'bilingual'/);
  assert.match(flightStory, /home \? 'relative' : 'bilingual'/);
  assert.match(systemFrame, /surface === "home" \? "relative" : "bilingual"/);
  assert.match(world, /function researchAddedDate\(value\) \{[\s\S]*?return bilingualDateLabel\(value/);
});


test("Home/Post/River dates have Hebrew and Gregorian years and correct relative units", t => {
  const date = new Date("2026-12-01T22:40:00Z");
  t.mock.method(Date, "now", () => date.getTime());
  const expected = [
    ["2026-12-01T21:39:00Z", "01.12.2026", "לפני שעה"],
    ["2026-12-01T20:39:00Z", "01.12.2026", "לפני שעתיים"],
    ["2026-12-01T10:00:00Z", "01.12.2026", "לפני 12 שעות"],
    ["2026-11-30T22:39:00Z", "01.12.2026", "לפני יום"],
    ["2026-11-25", "25.11.2026", "לפני שבוע"],
    ["2026-12-02", "02.12.2026", "היום"],
  ];
  for (const [value, gregorian, relative] of expected) {
    const label = recordTimeLabel(value, "relative").split(" · ");
    assert.match(label[0], /[א-ת״׳]+ ב[א-ת ]+ ה׳תשפ״ז$/);
    assert.deepEqual(label.slice(1), [gregorian, relative]);
  }
  assert.equal(recordTimeLabel("2026-02-31", "relative", "חסר"), "חסר");
  assert.equal(recordTimeLabel("2026-12-02T00:00:00Z", "relative").split(" · ").length, 2, "an actual future instant has no elapsed label");
});
