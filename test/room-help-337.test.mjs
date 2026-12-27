import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

// The place of "מה זה?" (ZURIEL 27.12.2026): a "?" in a thin gold ring, always beside the name of the room, on its left. One mark, one owner, no second help button.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const frame = read("src/components/experience2029/SystemFrame2029.jsx");
const mark = read("src/components/experience2029/LearnMark2029.jsx");
const css = read("src/components/roomHelp.css"), frameCss = read("src/components/experience2029/learnMark2029.css");
const thread = read("src/components/palaceNav2029/PalaceThread2029.jsx"), help = read("src/components/RoomHelp.jsx");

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
  assert.equal(help.match(/<LearnMark2029 /g).length, 1, "one ring, written once");
  assert.match(thread, /seat\?\.dataset\.roomHelp && createPortal\(<RoomHelp room=\{seat\.dataset\.roomHelp\} \{\.\.\.help\} \/>, seat\)/, "drawn by the golden thread into the page's seat");
  assert.match(frame, /orientationHost && !orientationHost\.dataset\.roomHelp && /, "a room's seat is never filled twice");
  assert.match(frame, /const helpAtName = help \|\| !\/world\|control\|journey\|topic\/\.test\(surface\);/, "the World, the life journey, a topic and the control room keep their own opening");
  assert.doesNotMatch(read("src/pages/World2029Page.jsx"), /help=/);
  assert.match(frame, /hasRoyalIntro && !helpAtName && /, "never two help buttons on one page");
  assert.doesNotMatch(frame, /sod29-entry-orientation-slot"/, "the empty row above the page is gone");
  assert.match(frame, /sod29-entry-orientation-slot is-in-header/, "a single Post keeps its corner");
  assert.doesNotMatch(frame, /RoomHelp\.jsx"/, "the frame does not carry the ring or its words (Speed Law §1)");
});

test("the seat takes no room, stays 44px to press, and looks the same in every room", () => {
  assert.match(frame, /export function RoomTitle\(\{ help, children \}\)[\s\S]{0,260}<span data-room-help=\{help\} ref=\{registerOrientationHost\}/, "the seat is one component of the frame");
  assert.match(frameCss, /\.room-title\{position:relative;inline-size:fit-content/, "the name keeps its place from the first drawing");
  assert.match(css, /\[data-room-help\]\{position:absolute;inset-block-start:50%;inset-inline-start:calc\(100% \+ 4px\);translate:0 -50%\}/);
  assert.match(css, /\.is-ring \.sod29-learn-mark-trigger\{inline-size:44px/);
  assert.match(css, /\.sod29-learn-mark-symbol\{inline-size:28px;block-size:28px;[^}]*border-radius:50%;color:var\(--s29-brand-gold\)/);
  assert.match(help, /if \(!node\.showPopover\) return undefined;\n  node\.popover = "manual";/, "drawn above the page, so no opening cuts it; an old browser keeps the plain box");
  assert.match(css, /\.is-ring \.sod29-learn-mark-label\{display:none\}/, "only the sign is drawn; the spoken name still opens with the words (tests\/page-help-behavior-2029.spec.cjs)");
});

test("the words: two short lines for each room, in the voice of the site", async () => {
  const bundle = await build({ entryPoints: [new URL("../src/components/RoomHelp.jsx", import.meta.url).pathname], bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic", loader: { ".css": "empty" }, external: ["react", "react/*", "react-router-dom"], define: { "import.meta.env": "{}" }, logLevel: "silent" });
  const source = read("src/components/RoomHelp.jsx");
  assert.ok(bundle.outputFiles[0].text.includes("ROOM_HELP"), "the module builds on its own");
  const words = new Function(`return ${source.match(/Object\.freeze\((\{[\s\S]*?\n\})\)/)[1]}`)();
  for (const room of [...Object.keys(SEATS), "els", "codes", "stats", "name", "or-geula", "hall", "book", "video", "start"]) assert.ok(words[room], room);
  for (const [room, [here, act, learn]] of Object.entries(words)) {
    for (const line of [here, act]) assert.ok(line.length > 15 && line.length < 100 && line.endsWith("."), `${room}: ${line}`);
    assert.doesNotMatch(here + act, /בעלים|אנחנו|2029|—/, room);
    assert.equal(learn, ["number", "calculator"].includes(room) ? "learn" : undefined, `${room}: the way to the methods only where methods are the subject`);
  }
});
