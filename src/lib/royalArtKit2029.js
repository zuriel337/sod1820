// THE ART KIT OF THE PALACE (ZURIEL 26.12.2026). The one place that names what the palace is made of: its metal, its stones, the ring round a medallion, the mark of the
// active one, the ornamental rule, the faces of the controls, and the scene and light of every room.
//
// To change the look: put the new pictures in public/royal337/art/<kit>/ (scripts/royal-art/intake-royal-art.py cuts them to size) and name them here. Nothing else changes: no
// component, no page and no rule of behaviour reads a picture by its name, and test/royal-art-kit-337.test.mjs keeps it so. A slot that is left out falls back to the
// material drawn in CSS, so a kit may bring one picture or all of them.
//
// It is part of the one colour owner (src/lib/paletteTokens2029.js) and stands apart only because it loads with the palace skin and not with the entry.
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
  faces: { primary: null, glass: null, sheet: null, bar: null },
  // Scenes. wide and tall (up to 980px) are needed; Day and Parchment may have their own, otherwise the frame tones the night picture.
  // gate is the one architectural picture of the palace and is shown at the entrance of the Home page only. Until it is delivered the entrance keeps its own drapery.
  scenes: {
    gate: {},
    hall: { wide: "hall.webp", tall: "hall-tall.webp" },
    waves: { wide: "soul.webp", tall: "soul-tall.webp" },
    horizon: { wide: "atlas.webp", tall: "atlas-tall.webp" },
    chat: { wide: "horizon-community.webp", tall: "horizon-community-tall.webp" },
  },
  // A room chooses a scene and its light: near light, deep light, and the air between them. tint = how far the scene takes the room's own hue (0 = the picture as it was made),
  // so one picture serves the turquoise of knowledge, the burgundy of the cipher and the journeys, and the purple of Raziel. dim = how far it steps back into the night.
  rooms: {
    home: { scene: "gate", light: "#82baff", deep: "#285bc9", air: "#9e83ff" },
    heichal: { scene: "hall", light: "#9cc2ff", deep: "#234c9e", air: "#efab7a" },
    community: { scene: "waves", light: "#70c1ff", deep: "#145691", air: "#b391f0" },
    study: { scene: "waves", light: "#f8d59c", deep: "#554972", air: "#b391f0" },
    books: { scene: "waves", light: "#f8d59c", deep: "#554972", air: "#b391f0" },
    number: { scene: "horizon", light: "#98baff", deep: "#1648a0", air: "#64f2ec" },
    calculator: { scene: "horizon", light: "#84caff", deep: "#1c4c89", air: "#76b5ff", tint: 0.6 },
    els: { scene: "horizon", light: "#f5baad", deep: "#7a1f40", air: "#c08a5a", tint: 0.92, dim: 0.42 },
    journey: { scene: "horizon", light: "#f4b6ae", deep: "#74203f", air: "#ea886b", tint: 0.92, dim: 0.42 },
    raziel: { scene: "horizon", light: "#d5a3ff", deep: "#5b2a94", air: "#ffbf6e", tint: 0.86, dim: 0.34 },
    open: { scene: "horizon", light: "#68edf7", deep: "#0b698f", air: "#76b5ff" }, // every other room: the spaces of knowledge
  },
};

// The same palace with no picture at all. It proves that a picture is never needed for the page to work, and it is what a reader sees while a picture is on its way.
const plain = { name: "plain", title: "בלי תמונות", stones: Object.fromEntries(Object.keys(royal.stones).map(id => [id, { ring: null, ringGrand: null, rule: null }])), medal: { active: null } };

// The kits that can be shown. The first is the palace; a kit names only what it changes.
export const ROYAL_ART_KITS_2029 = [royal, plain].map((kit, i) => i ? withArt(royal, kit) : kit);

export function withArt(base, over) {
  const out = { ...base };
  for (const [key, value] of Object.entries(over || {})) out[key] = value && typeof value === "object" && base?.[key] && typeof base[key] === "object" ? withArt(base[key], value) : value;
  return out;
}

const picture = file => file ? `url("/royal337/${file}")` : "none";
const SHAPES = [["wide", ""], ["tall", "-tall"], ["wideDay", "-day"], ["tallDay", "-tall-day"], ["wideParchment", "-parchment"], ["tallParchment", "-tall-parchment"]];
const roomOf = (kit, room) => kit.rooms[room] || kit.rooms.open;

/** The custom properties a kit gives to the frame, for the room it stands in. A property that has no picture is left out on purpose, so its CSS fallback speaks. */
export function royalArtVars2029(kit = ROYAL_ART_KITS_2029[0], room = "open") {
  const at = roomOf(kit, room), vars = {
    "--s29-metal-hi": kit.metal.hi, "--s29-metal-lit": kit.metal.lit, "--s29-metal": kit.metal.base, "--s29-metal-deep": kit.metal.deep,
    "--s29-steel": kit.steel.base, "--s29-steel-deep": kit.steel.deep, "--s29-enamel-night": kit.night,
    "--art-medal-reach": `-${kit.medal.reach}`, "--art-ring-size": kit.medal.ring, "--art-active": picture(kit.medal.active), "--art-active-size": kit.medal.activeSize,
    "--art-sign": kit.medal.sign, "--art-sign-stroke": kit.medal.signStroke, "--art-rule-block": kit.rule.block, "--art-rule-inline": kit.rule.inline,
    "--art-light": at.light, "--art-deep": at.deep, "--art-air": at.air, "--art-tint": String(at.tint || 0), "--art-dim": String(1 - (at.dim || 0)),
    "--art-raziel-light": kit.rooms.raziel.light, "--art-raziel-deep": kit.rooms.raziel.deep, "--art-raziel-air": kit.rooms.raziel.air,
  };
  for (const [id, stone] of Object.entries(kit.stones)) {
    vars[`--s29-enamel-${id}`] = stone.enamel; vars[`--art-ring-${id}`] = picture(stone.ring); vars[`--art-ring-${id}-grand`] = picture(stone.ringGrand || stone.ring);
    if (stone.rule) vars[`--art-rule-${id}`] = picture(stone.rule);
  }
  for (const [id, file] of Object.entries(kit.faces)) vars[`--art-face-${id}`] = picture(file);
  for (const [id, scene] of Object.entries(kit.scenes)) for (const [key, tail] of SHAPES) {
    if (!scene[key]) continue;
    vars[`--art-scene-${id}${tail}`] = picture(scene[key]);
    if (id === at.scene) vars[`--art-sky${tail}`] = picture(scene[key]);
  }
  return vars;
}

/** Dress the frame. Properties of an earlier kit or room that this one does not name are taken away, so nothing is left behind. */
export function dressRoyalFrame2029(root, room, kit = ROYAL_ART_KITS_2029[0]) {
  if (!root) return;
  const vars = royalArtVars2029(kit, room), at = roomOf(kit, room), own = kit.scenes[at.scene] || {};
  for (const name of [...root.style]) if (name.startsWith("--art-") && !(name in vars)) root.style.removeProperty(name);
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  root.dataset.artKit = kit.name; root.dataset.artScene = at.scene;
  root.dataset.artDay = own.wideDay || own.wideParchment ? "own" : "toned";
}
