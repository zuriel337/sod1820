// THE ART KIT OF THE PALACE (ZURIEL 26.12.2026). The one place that names what the new art is made of: its metal, its stones, the ring round a medallion, the mark of the active one, the
// ornamental rule, the faces of the controls, and the scene and light behind every room. It is ready for the pictures of Product Design.
//
// The site does not wear it yet. src/lib/royalArtRooms2029.js says where it is worn, one room at a time, after ZURIEL approved that room; until then every room keeps the look it has today.
//
// To bring new art: put the pictures in public/royal337/art/<kit>/ (scripts/royal-art/intake-royal-art.py checks and cuts them) and name them in a kit below. Nothing else changes: no component, no
// page and no rule of behaviour reads a picture by its name, and test/royal-art-kit-337.test.mjs keeps it so. A slot that is left out falls back to the material drawn in CSS, so a kit may bring
// one picture or all of them. Taking a kit away brings back exactly what was there.
//
// It is part of the one colour owner (src/lib/paletteTokens2029.js) and stands apart only because it loads with the art and not with the entry.
// Metal, steel and stones are matter, not a theme: they are the same in Day, Parchment and Night. Text never takes its colour from here.

const royal = {
  name: "royal", title: "זהב, אבנים וזכוכית",
  metal: { hi: "#FFF1C9", lit: "#F2C868", base: "#C28A2B", deep: "#6A420F" },
  steel: { base: "#A9B4C6", deep: "#3A4456" },
  night: "#030817", // the dark behind enamel and glass
  // A stone is the enamel of the disc, its ring at two sizes, and the rule that carries it.
  stones: {
    azure: { enamel: "#1B55C4", ring: "art/ring-azure-144.webp", ringGrand: "art/ring-azure-384.webp", rule: "art/divider-azure.webp" },
    teal: { enamel: "#0B7C88", ring: "art/ring-teal-144.webp", ringGrand: "art/ring-teal-384.webp" },
    ruby: { enamel: "#8F1B40", ring: "art/ring-ruby-144.webp", ringGrand: "art/ring-ruby-384.webp", rule: "art/divider-ruby.webp" },
    amethyst: { enamel: "#6233B8", ring: "art/ring-amethyst-144.webp", ringGrand: "art/ring-amethyst-384.webp", rule: "art/divider-amethyst.webp" },
    steel: { enamel: "#3A4456", ring: "art/ring-steel-144.webp", ringGrand: "art/ring-steel-384.webp" }, // locked
  },
  // How the pictures sit on the disc: the picture may reach outside it, the disc keeps its size.
  medal: { reach: "19%", ring: "91.2%", active: "art/laurel-384.webp", activeSize: "100%", sign: "54%", signStroke: "1.55" },
  rule: { block: "44px", inline: "350px" },
  // Optional picture laid over the face of a control, under its words (transparent, tileable or stretched).
  faces: { primary: null, glass: null, sheet: null },
  // The drawing at the entrance of Home. null = the drawing that stands there today. The entrance of the Hall has its own owner: slots.json, "owned".
  entrance: null,
  // Scenes: the pictures that stand behind the rooms TODAY, by name. wide and tall (up to 980px) are needed; Day and Parchment may have their own, otherwise the frame tones the night picture.
  scenes: {
    palace: { wide: "palace.webp", tall: "palace-tall.webp" },
    hall: { wide: "hall.webp", tall: "hall-tall.webp" },
    waves: { wide: "soul.webp", tall: "soul-tall.webp" },
    horizon: { wide: "atlas.webp", tall: "atlas-tall.webp" },
    chat: { wide: "horizon-community.webp", tall: "horizon-community-tall.webp" },
  },
  // The scene and the light of every room, exactly as royalShell2029.css has them today (the test compares), so connecting a room to its scene moves nothing until a kit brings another picture.
  // near light, deep light, and the air between them. tint = how far the scene takes the room's own hue (0 = the picture as it was made); dim = how far it steps back into the night.
  rooms: {
    home: { scene: "palace", light: "#82baff", deep: "#285bc9", air: "#9e83ff" },
    heichal: { scene: "hall", light: "#d9baff", deep: "#5433a9", air: "#efab7a" },
    community: { scene: "waves", light: "#70c1ff", deep: "#145691", air: "#b391f0" },
    study: { scene: "waves", light: "#f8d59c", deep: "#554972", air: "#b391f0" },
    books: { scene: "waves", light: "#f8d59c", deep: "#554972", air: "#b391f0" },
    number: { scene: "horizon", light: "#98baff", deep: "#1648a0", air: "#64f2ec" },
    calculator: { scene: "horizon", light: "#84caff", deep: "#1c4c89", air: "#76b5ff" },
    els: { scene: "horizon", light: "#f5baad", deep: "#88284f", air: "#76b5ff" },
    journey: { scene: "horizon", light: "#c6b0ff", deep: "#50349c", air: "#ea886b" },
    open: { scene: "horizon", light: "#68edf7", deep: "#0b698f", air: "#76b5ff" }, // every other room: the spaces of knowledge
  },
};

// The same material with no picture at all. It proves that a picture is never needed for a page to work, and it is what a reader sees while a picture is on its way.
const plain = { name: "plain", title: "בלי תמונות", stones: Object.fromEntries(Object.keys(royal.stones).map(id => [id, { ring: null, ringGrand: null, rule: null }])), medal: { active: null } };

// A proposal, shown nowhere until it is approved room by room: one picture takes the hue of its room, burgundy for the cipher and the journeys (a99a5132).
const hues = { name: "hues", title: "הצעה: גוון לכל חדר", rooms: {
  els: { deep: "#7a1f40", air: "#c08a5a", tint: 0.92, dim: 0.42 }, journey: { light: "#f4b6ae", deep: "#74203f", tint: 0.92, dim: 0.42 }, calculator: { tint: 0.6 },
} };

// ROYAL ESSENCE (ZURIEL 26.12.2026, journal cff63044): the art of Product Design that was approved, with the sign of the journeys. Its pictures are the approved files themselves (public/royal337/art/essence).
// It names no scene: the pictures behind the rooms stay as they are. cut / cutSteel = the light on the cut rim that is drawn where the ring is too small for a picture.
const E = "art/essence/", jewel = (id, enamel, rule) => ({ enamel, ring: `${E}ring-${id}-144.webp`, ringGrand: `${E}ring-${id}-384.webp`, ...(rule && { rule: `${E}rule-${id}-700.webp` }) });
const essence = {
  name: "essence", title: "Royal Essence", metal: { hi: "#FFF7DB", lit: "#FFDB88", base: "#CF9133", deep: "#6C3E11" },
  medal: { sign: "48%", signStroke: "1.68", active: `${E}active-384.webp`,
    cut: "conic-gradient(from 15deg,#c17923,#ffdf8a 8%,#fff9da 12%,#c6832d 15%,#84501b 19%,#f2be55 25%,#fff2ad 28%,#b16c22 33%,#ffdd9b 45%,#c78a32 50%,#84450f 57%,#ffc355 66%,#fff5be 70%,#b7792c 74%,#f5be53 78%,#fff8d2 84%,#edb151 89%,#c17923)",
    cutSteel: "conic-gradient(#727986,#eef1f2,#525d71,#bebfcb,#626c7d,#c3d2e1,#727986)" },
  stones: { azure: jewel("azure", "#194AB0", true), teal: jewel("teal", "#006D81"), ruby: jewel("ruby", "#901638", true), amethyst: jewel("amethyst", "#6939C7", true), steel: jewel("steel", "#3A4456") },
  faces: { primary: `${E}face-primary-720.webp`, glass: `${E}face-glass-720.webp`, sheet: `${E}face-sheet-720.webp` },
  control: { weight: "500", ink: "#281507" },
};

// The kits that can be shown. The first is the one a connected room wears unless its line names another; another kit names only what it changes.
export const ROYAL_ART_KITS_2029 = [royal, plain, hues, essence].map((kit, i) => i ? withArt(royal, kit) : kit);

export function withArt(base, over) {
  const out = { ...base };
  for (const [key, value] of Object.entries(over || {})) out[key] = value && typeof value === "object" && base?.[key] && typeof base[key] === "object" ? withArt(base[key], value) : value;
  return out;
}

const picture = file => file ? `url("/royal337/${file}")` : "none";
const SHAPES = [["wide", ""], ["tall", "-tall"], ["wideDay", "-day"], ["tallDay", "-tall-day"], ["wideParchment", "-parchment"], ["tallParchment", "-tall-parchment"]];
const roomOf = (kit, room) => kit.rooms[room] || kit.rooms.open;

/** The custom properties a kit gives to a room. A property that has no picture is left out on purpose, so its CSS fallback speaks. */
export function royalArtVars2029(kit = ROYAL_ART_KITS_2029[0], room = "open", parts = "material loading scene") {
  const at = roomOf(kit, room), vars = {
    "--s29-metal-hi": kit.metal.hi, "--s29-metal-lit": kit.metal.lit, "--s29-metal": kit.metal.base, "--s29-metal-deep": kit.metal.deep,
    "--s29-steel": kit.steel.base, "--s29-steel-deep": kit.steel.deep, "--s29-enamel-night": kit.night,
    "--art-medal-reach": `-${kit.medal.reach}`, "--art-ring-size": kit.medal.ring, "--art-active": picture(kit.medal.active), "--art-active-size": kit.medal.activeSize,
    "--art-sign": kit.medal.sign, "--art-sign-stroke": kit.medal.signStroke, "--art-rule-block": kit.rule.block, "--art-rule-inline": kit.rule.inline,
  };
  for (const [id, stone] of Object.entries(kit.stones)) {
    vars[`--s29-enamel-${id}`] = stone.enamel; vars[`--art-ring-${id}`] = picture(stone.ring); vars[`--art-ring-${id}-grand`] = picture(stone.ringGrand || stone.ring);
    if (stone.rule) vars[`--art-rule-${id}`] = picture(stone.rule);
  }
  for (const [id, file] of Object.entries(kit.faces)) vars[`--art-face-${id}`] = picture(file);
  for (const [name, value] of [["--art-cut", kit.medal.cut], ["--art-cut-steel", kit.medal.cutSteel], ["--art-control-weight", kit.control?.weight], ["--art-primary-ink", kit.control?.ink]]) if (value) vars[name] = value;
  if (!parts.includes("scene")) return vars;
  Object.assign(vars, { "--art-light": at.light, "--art-deep": at.deep, "--art-air": at.air, "--art-tint": String(at.tint || 0), "--art-dim": String(1 - (at.dim || 0)) });
  for (const [key, tail] of SHAPES) {
    if (kit.scenes[at.scene]?.[key]) vars[`--art-sky${tail}`] = picture(kit.scenes[at.scene][key]);
    if (room === "community" && kit.scenes.chat[key]) vars[`--art-scene-chat${tail}`] = picture(kit.scenes.chat[key]);
  }
  return vars;
}

/** Every scene by its name (--art-scene-<name>[-tall]), for a page that shows several of them side by side: the living library. */
export const royalScenes2029 = (kit = ROYAL_ART_KITS_2029[0]) => Object.fromEntries(Object.entries(kit.scenes).flatMap(([name, at]) => [[`--art-scene-${name}`, picture(at.wide)], [`--art-scene-${name}-tall`, picture(at.tall)]]));

const OWN = /^--(art-|s29-(metal|steel|enamel))/, SIGN = "royal-art-sign";

/** Dress a room, or undress it (parts = ""). Whatever an earlier kit or room gave and this one does not name is taken away, so nothing is left behind. */
export function dressRoyalFrame2029(root, room, kit = ROYAL_ART_KITS_2029[0], parts = "material loading scene") {
  if (!root) return;
  const vars = parts ? royalArtVars2029(kit, room, parts) : {}, at = roomOf(kit, room), scene = parts.includes("scene"), own = kit.scenes[at.scene] || {}, page = root.ownerDocument;
  for (const name of [...root.style]) if (OWN.test(name) && !(name in vars)) root.style.removeProperty(name);
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  const mark = (key, value) => { if (value) root.dataset[key] = value; else delete root.dataset[key]; };
  mark("royalArt", parts); mark("artKit", parts && kit.name); mark("artScene", scene && at.scene); mark("artDay", scene && (own.wideDay || own.wideParchment ? "own" : "toned"));
  if (!page) return;
  // The drawing at the entrance of Home stands on the document, before the frame.
  if (scene && room === "home" && kit.entrance) page.documentElement.style.setProperty("--pc-art", picture(kit.entrance)); else page.documentElement.style.removeProperty("--pc-art");
  // One gold for every sign that stands in a medallion. The units are the 24×24 grid of the signs, so a straight line is painted too.
  page.getElementById(SIGN)?.remove();
  if (parts) page.body.insertAdjacentHTML("beforeend", `<svg id="${SIGN}" width="0" height="0" aria-hidden="true" style="position:absolute"><linearGradient id="r29-metal" gradientUnits="userSpaceOnUse" x1="4" y1="1" x2="9" y2="23">${[[kit.metal.hi, 0.12], [kit.metal.lit, 0.45], [kit.metal.base, 0.78], [kit.metal.lit, 1]].map(([color, stop]) => `<stop offset="${stop}" stop-color="${color}"/>`).join("")}</linearGradient></svg>`);
}
