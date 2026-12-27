import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

// The place of "מה זה?" (ZURIEL 27.12.2026): a "?" in a thin gold ring, always beside the name of the room, on its left. One mark, one owner, no second help button.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const frame = read("src/components/experience2029/SystemFrame2029.jsx");
const mark = read("src/components/experience2029/LearnMark2029.jsx");
const css = read("src/components/experience2029/learnMark2029.css");

const SEATS = {
  posts: ["src/pages/Posts2029Page.jsx", "{title}"],
  gallery: ["src/pages/Gallery2029Page.jsx", "{GALLERY_CATALOG_INTRO.heading}"],
  archive: ["src/pages/PublicArchive2029Page.jsx", "{title}"],
  map: ["src/pages/PublicServices2029Page.jsx", "מפת האתר"],
  books: ["src/pages/RoyalLibrary2029Page.jsx", "היכל הספרים"],
  community: ["src/components/community2029/CommunityLive2029.jsx", "צ'אט הקהילה"],
  calculator: ["src/components/gematria2029/CalculatorRoyalFront2029.jsx", "<Crown />מחשבון גימטריה מקצועי"],
  number: ["src/components/number2029/FusionNumberStage2029.jsx", "{root}"],
};

test("every room gives the help its seat around its own name, and nowhere else", () => {
  for (const [room, [file, name]] of Object.entries(SEATS)) {
    const seats = [...read(file).matchAll(/<RoomTitle help="([a-z-]+)"><h1([^\n]*)<\/h1><\/RoomTitle>/g)];
    assert.deepEqual(seats.map(seat => seat[1]), [room], file);
    assert.ok(seats[0][2].endsWith(`>${name}`), `${file}: the seat is around the name itself`);
  }
  assert.match(read("src/pages/PublicContinuity2029Page.jsx"), /<RoomTitle help=\{\{ "\/or-geula": "or-geula", "\/name": "name" \}\[location\.pathname\]\}><h1>\{title\}<\/h1><\/RoomTitle>/, "the two rooms, never the title of one item");
  assert.match(read("src/pages/Stats2029Page.jsx"), /help="stats"/);
  assert.equal(read("src/pages/Els2029Page.jsx").match(/help="els"/g).length, 3, "the cipher room in each of its states");
});

test("the frame draws ONE mark: in the page's seat, or beside the name the frame itself draws; the World and a single Post stay as they were", () => {
  assert.equal(frame.match(/<LearnMark2029 ring /g).length, 1, "one ring, written once");
  assert.match(frame, /orientationHost \? createPortal\(orientationHost\.dataset\.roomHelp \? roomHelp\(orientationHost\.dataset\.roomHelp\)/);
  assert.match(frame, /const helpAtName = contentHeading \? Boolean\(orientationHost\) : !\/\^\\\/\(2029\\\/\)\?world/, "the World keeps its own opening");
  assert.match(frame, /hasRoyalIntro && !helpAtName && /, "never two help buttons on one page");
  assert.doesNotMatch(frame, /sod29-entry-orientation-slot"/, "the empty row above the page is gone");
  assert.match(frame, /sod29-entry-orientation-slot is-in-header/, "a single Post keeps its corner");
  assert.match(frame, /const RoomHelp = React\.lazy\(\(\) => import\("\.\.\/RoomHelp\.jsx"\)\)/, "the words load on the first press");
});

test("the seat takes no room, stays 44px to press, and looks the same in every room", () => {
  assert.match(frame, /export function RoomTitle\(\{ help, children \}\)[\s\S]{0,260}className="room-help-seat" data-room-help=\{help\} ref=\{registerOrientationHost\}/, "the seat is one component of the frame");
  assert.match(css, /\.room-help-seat\{position:absolute;inset-block-start:50%;inset-inline-start:calc\(100% \+ 4px\);translate:0 -50%\}/);
  assert.match(css, /\.is-ring \.sod29-learn-mark-trigger\{inline-size:44px/);
  assert.match(css, /\.sod29-learn-mark-symbol\{inline-size:28px;block-size:28px;[^}]*border-radius:50%;color:var\(--s29-brand-gold\)/);
  assert.match(mark, /popover=\{ring && HTMLElement\.prototype\.showPopover \? "manual" : undefined\}/, "drawn above the page, so no opening cuts it");
  assert.match(mark, /const accessibleLabel = \(ring \|\| showLabel\) && visibleLabel/, "the spoken name still opens with the words");
});

test("the words: two short lines for each room, in the voice of the site", async () => {
  const bundle = await build({ entryPoints: [new URL("../src/components/RoomHelp.jsx", import.meta.url).pathname], bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic", loader: { ".css": "empty" }, external: ["react", "react/*", "react-router-dom"], define: { "import.meta.env": "{}" }, logLevel: "silent" });
  const source = read("src/components/RoomHelp.jsx");
  assert.ok(bundle.outputFiles[0].text.includes("ROOM_HELP"), "the module builds on its own");
  const words = new Function(`return ${source.match(/Object\.freeze\((\{[\s\S]*?\n\})\)/)[1]}`)();
  for (const room of [...Object.keys(SEATS), "els", "codes", "stats", "name", "or-geula"]) assert.ok(words[room], room);
  for (const [room, [here, act, learn]] of Object.entries(words)) {
    for (const line of [here, act]) assert.ok(line.length > 15 && line.length < 100 && line.endsWith("."), `${room}: ${line}`);
    assert.doesNotMatch(here + act, /בעלים|אנחנו|2029|—/, room);
    assert.equal(learn, ["number", "calculator"].includes(room) ? "learn" : undefined, `${room}: the way to the methods only where methods are the subject`);
  }
});
