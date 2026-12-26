import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROYAL_ART_KITS_2029, dressRoyalFrame2029, royalArtVars2029, withArt } from "../src/lib/royalArtKit2029.js";
const root = fileURLToPath(new URL("..", import.meta.url)), read = file => readFileSync(join(root, file), "utf8"), slots = JSON.parse(read("scripts/royal-art/slots.json"));
const files = (dir, out = []) => { for (const name of readdirSync(join(root, dir))) { const at = `${dir}/${name}`; if (statSync(join(root, at)).isDirectory()) files(at, out); else if (/\.(css|jsx?|mjs)$/.test(name)) out.push(at); } return out; };
const source = files("src"), KIT = "src/lib/royalArtKit2029.js", [royal, plain] = ROYAL_ART_KITS_2029;

// Size and transparency from the header of a WebP file.
function webp(file) {
  const b = readFileSync(join(root, "public/royal337", file)), kind = b.toString("latin1", 12, 16), kb = b.length / 1024;
  if (kind === "VP8X") return { kb, alpha: Boolean(b[20] & 16), w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === "VP8L") { const n = b.readUInt32LE(21); return { kb, alpha: true, w: 1 + (n & 0x3fff), h: 1 + ((n >> 14) & 0x3fff) }; }
  return { kb, alpha: false, w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}

test("the pictures of the palace are named in one file, so the art can be replaced without touching a part or a page", () => {
  // The Hall and the books build their own rooms from the Hall picture (their owner's files); the story samples of the library are content, not the palace.
  const OWN = new Set([KIT, "src/components/books2029/royal/walk/hallArt.js", "src/pages/Heichal2029Page.jsx", "src/components/foundation2029/RoyalStoryRoom2029.jsx"]);
  const named = source.filter(file => !OWN.has(file) && /royal337\/[\w/-]+\.(webp|avif|png|jpe?g|svg)/.test(read(file)));
  assert.deepEqual(named, [], "a part takes a slot (var(--art-…)), never a file");
});

test("every slot the site reads is given by the kit or falls back to a drawn material, and nothing the kit gives is left unread", () => {
  const css = source.filter(file => file.endsWith(".css") || file.includes("foundation2029/")).map(read).join("\n") + read("src/components/experience2029/RoyalMotion2029.jsx");
  const given = new Set(Object.keys(ROYAL_ART_KITS_2029.reduce((all, kit) => ({ ...all, ...royalArtVars2029(kit, "heichal"), ...royalArtVars2029(kit) }), {}))), missing = new Set();
  for (const [, name, fallback] of css.matchAll(/var\((--art-[\w-]+)([),])/g)) if (!given.has(name) && fallback !== ",") missing.add(name);
  assert.deepEqual([...missing], []);
  // The names of the scenes and of the stones are open: a room may ask for any of them.
  const unread = [...given].filter(name => name.startsWith("--art-") && !/^--art-(scene|ring|rule|sky)/.test(name) && !css.includes(`var(${name}`) && !css.includes(`var(${name},`));
  assert.deepEqual(unread, []);
});

test("every picture of a kit exists, has the size and the transparency of its slot and keeps its weight", () => {
  const own = slots.grandfathered;
  for (const kit of ROYAL_ART_KITS_2029) {
    for (const [id, stone] of Object.entries(kit.stones)) {
      for (const slot of ["ring", "ringGrand"]) if (stone[slot]) { const it = webp(stone[slot]), spec = slots.medal.ring; assert.deepEqual([it.w, it.h, it.alpha], [spec.sizes[slot], spec.sizes[slot], true], `${id} ${slot}`); assert.ok(it.kb <= spec.kb[slot], `${stone[slot]} weighs ${it.kb}`); }
      if (stone.rule) { const it = webp(stone.rule); assert.ok(it.alpha && Math.abs(it.w / it.h / slots.rule.ratio - 1) < .15, `${stone.rule} is ${it.w}x${it.h}`); assert.ok(it.kb <= slots.rule.kb.rule); }
    }
    if (kit.medal.active) { const it = webp(kit.medal.active), spec = slots.medal.active; assert.deepEqual([it.w, it.h, it.alpha], [spec.sizes.active, spec.sizes.active, true]); assert.ok(it.kb <= spec.kb.active); }
    for (const [id, file] of Object.entries(kit.faces)) if (file) assert.ok(webp(file).kb <= slots.face.kb.face, id);
    for (const [id, scene] of Object.entries(kit.scenes)) for (const [key, file] of Object.entries(scene)) {
      assert.ok(existsSync(join(root, "public/royal337", file)), file);
      assert.ok(webp(file).kb <= (own[file] || slots.scene[key.startsWith("tall") ? "tall" : "wide"].kb), `${id} ${key} weighs ${webp(file).kb}`);
    }
  }
});

test("every room has a scene that exists and a light of three colours; only Home stands at the gate", () => {
  for (const kit of ROYAL_ART_KITS_2029) for (const [room, at] of Object.entries(kit.rooms)) {
    assert.ok(kit.scenes[at.scene], `${room} asks for ${at.scene}`); for (const key of ["light", "deep", "air"]) assert.match(at[key], /^#[0-9a-f]{6}$/i, `${room} ${key}`);
    assert.equal(at.scene === "gate", room === "home", "architecture stands at the entrance of Home only (ZURIEL 26.12.2026)"); assert.ok((at.tint || 0) <= 1);
  }
  const used = new Set(source.flatMap(file => [...read(file).matchAll(/palace(?:-tall|-community(?:-tall)?)?\.webp/g)].map(() => file)));
  assert.deepEqual([...used], ["src/components/foundation2029/RoyalStoryRoom2029.jsx"], "the towers are no room's background");
});

test("a kit without pictures still gives a whole palace, and a kit names only what it changes", () => {
  const vars = royalArtVars2029(plain, "els"), full = royalArtVars2029(royal, "els");
  assert.equal(vars["--art-ring-ruby"], "none"); assert.equal(vars["--art-rule-ruby"], undefined, "the thread of gold drawn in CSS speaks"); assert.equal(vars["--s29-enamel-ruby"], full["--s29-enamel-ruby"]); assert.equal(vars["--art-sky"], full["--art-sky"]);
  const other = withArt(royal, { name: "x", stones: { ruby: { ring: "art/x/ring-ruby-144.webp" } }, scenes: { gate: { wide: "art/x/scene-gate-wide.webp" } } });
  assert.equal(royalArtVars2029(other, "home")["--art-scene-gate"], 'url("/royal337/art/x/scene-gate-wide.webp")'); assert.equal(royalArtVars2029(other)["--art-ring-teal"], full["--art-ring-teal"]); assert.equal(royal.stones.ruby.ring, "art/ring-ruby-144.webp", "the first kit is not changed");
});

test("dressing the frame leaves nothing of the kit or the room before it", () => {
  const props = new Map(), style = { setProperty: (k, v) => props.set(k, v), removeProperty: k => props.delete(k), [Symbol.iterator]: () => [...props.keys()][Symbol.iterator]() }, frame = { style, dataset: {} };
  props.set("--mine", "1"); const own = withArt(royal, { name: "own", scenes: { waves: { wideDay: "x.webp" } } });
  dressRoyalFrame2029(frame, "study", own); assert.equal(frame.dataset.artDay, "own"); assert.equal(props.get("--art-sky-day"), 'url("/royal337/x.webp")');
  dressRoyalFrame2029(frame, "els"); assert.equal(frame.dataset.artDay, "toned"); assert.equal(props.has("--art-sky-day"), false); assert.equal(frame.dataset.artScene, "horizon"); assert.equal(props.get("--mine"), "1");
  dressRoyalFrame2029(null, "els");
});
