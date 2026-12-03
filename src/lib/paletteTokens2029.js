// SOD1820 2029 palette tokens: DESIGN_CONTRACT_V2 roles, research-lab variant and the shared icon/surface treatment.
// PURE DATA/FUNCTIONS: no React, no theme store, no route table, no side effects. Moved VERBATIM from src/lib/palette.js.
// Owned by 2029. src/lib/palette.js (Legacy) re-exports these names unchanged so its existing importers keep working.

// ELS identification colors, not success/danger/status roles. Bright fills use their
// own dark ink in every preset; the matrix surface follows the site's one theme tree.
const MATRIX_HIGHLIGHTS = Object.freeze({
  axis: "#FFE04F", onMark: "#201521",
  findings: Object.freeze([
    { color: "#FF5D6C", label: "אדום" },
    { color: "#4CDEF5", label: "תכלת" },
    { color: "#68E69D", label: "ירוק" },
    { color: "#BB9AFF", label: "סגול" },
    { color: "#FFAC57", label: "כתום" },
    { color: "#FF86CD", label: "ורוד" },
    { color: "#7DACFF", label: "כחול" },
    { color: "#63E6D0", label: "טורקיז" },
    { color: "#C5EC64", label: "ליים" },
    { color: "#F9B5A0", label: "אפרסק" },
    { color: "#E5A0F7", label: "סחלב" },
    { color: "#F2CA75", label: "זהב" },
  ].map(Object.freeze)),
});

// Royal projection: same semantic roles in Day, Parchment and Night.
export const DESIGN_V2_PALETTES = Object.freeze({
  light: Object.freeze({
    preset: "light", mode: "light",
    matrix: Object.freeze({ ...MATRIX_HIGHLIGHTS, surface: "#FFFEF9", ink: "#263252", frame: "#996813" }),
    successText: "#236D49",
    dangerText: "#B52B3C",
    pageBg: "#F4F7FC",
    card: "#FFFFFF",
    cardSoft: "#EAF0F9",
    cardRaised: "#FFFFFF",
    cardGrad: "linear-gradient(145deg, #FFFFFF, #EAF0F9)",
    border: "rgba(42,62,87,0.18)",
    borderStrong: "rgba(42,62,87,0.34)",
    ink: "#172B46",
    inkSoft: "#526580",
    accent: "#315DD5",
    accentText: "#2454B8",
    accentSecondary: "#7249A5",
    accentDiscovery: "#086C70",
    accentDim: "#647797",
    heroNum: "#2454B8",
    accentBtn: "linear-gradient(135deg, #315DD5, #2454B8)",
    onAccent: "#FFFFFF",
    glow: "rgba(49,93,213,0.10)",
    focusRing: "#086C70",
    warmAccent: "#80601D",
    brandSapphire: "#1957D9",
    brandGold: "#875E13",
    brandGlow: "rgba(25,87,217,0.12)",
  }),
  parchment: Object.freeze({
    preset: "parchment", mode: "light",
    matrix: Object.freeze({ ...MATRIX_HIGHLIGHTS, surface: "#FFF4D4", ink: "#49331D", frame: "#9F7025" }),
    successText: "#316740",
    dangerText: "#A52D36",
    pageBg: "#F4EDDE",
    card: "#FFF9EE",
    cardSoft: "#EEE3CF",
    cardRaised: "#FFFCF5",
    cardGrad: "linear-gradient(145deg, #FFFCF5, #EEE3CF)",
    border: "rgba(89,70,39,0.20)",
    borderStrong: "rgba(89,70,39,0.38)",
    ink: "#312B23",
    inkSoft: "#706252",
    accent: "#315DD5",
    accentText: "#284E9F",
    accentSecondary: "#764B87",
    accentDiscovery: "#176965",
    accentDim: "#76694F",
    heroNum: "#284E9F",
    accentBtn: "linear-gradient(135deg, #315DD5, #284E9F)",
    onAccent: "#FFFFFF",
    glow: "rgba(40,78,159,0.10)",
    focusRing: "#176965",
    warmAccent: "#80601D",
    brandSapphire: "#1957D9",
    brandGold: "#80570E",
    brandGlow: "rgba(128,87,14,0.12)",
  }),
  dark: Object.freeze({
    preset: "dark", mode: "dark",
    matrix: Object.freeze({ ...MATRIX_HIGHLIGHTS, surface: "#17120E", ink: "#F5EBDD", frame: "#D4AF37" }),
    successText: "#81DDB0",
    dangerText: "#FF9AA6",
    pageBg: "#0B0907",
    card: "#17120E",
    cardSoft: "#211A13",
    cardRaised: "#211A13",
    cardGrad: "linear-gradient(145deg, #211A13, #17120E)",
    // ZURIEL 19.11.2026 (Design V2 §14.9, option 5): the Night FRAME (top bar, side rails, bottom bar, its panels, drawer) is a deep, quiet blue
    // charcoal; pages and posts keep the warm surfaces above. Day and Parchment have no frame tone: the frame uses their card surfaces.
    frame: "#10141D",
    frameSoft: "#171C28",
    border: "rgba(212,175,55,0.18)",
    borderStrong: "rgba(212,175,55,0.38)",
    ink: "#F5F5F0",
    inkSoft: "#C6C6C1",
    // Semantic roles follow Design V2 Night: royal blue action, violet depth, cyan discovery/focus.
    // The warm black-brown surfaces, gold-tinted borders and Brand gold are the approved identity atmosphere.
    accent: "#315DD5",
    accentText: "#A8C7FF",
    accentSecondary: "#C2A8FA",
    accentDiscovery: "#69DED7",
    accentDim: "#BCA57F",
    heroNum: "#F6E27A",
    accentBtn: "linear-gradient(135deg, #3A6BEE, #2858DE)",  // ZURIEL 19.11.2026 (Design V2 §14.2, §14.9): a stronger royal blue for primary actions at Night; white text >= 4.5:1 on both stops
    onAccent: "#FFFFFF",
    glow: "rgba(49,93,213,0.28)",
    focusRing: "#69DED7",
    warmAccent: "#DEBD77",
    brandSapphire: "#1957D9",
    brandGold: "#F9BA3F",
    brandGlow: "rgba(212,175,55,0.18)",
  }),
});

// Environment changes surfaces, not the user-selected control/status family.
const RESEARCH_LAB_V2 = Object.freeze({
  light: Object.freeze({
    pageBg: "#EEF5FF", cardSoft: "#E6F0FC", cardGrad: "linear-gradient(145deg,#F8FBFF,#E8F1FC)",
  }),
  parchment: Object.freeze({
    pageBg: "#F3EEE4", cardSoft: "#E9E7E6", cardGrad: "linear-gradient(145deg,#FFFAF0,#E8EDF5)",
  }),
  dark: Object.freeze({
    pageBg: "#0B0907", cardSoft: "#211A13", cardGrad: "linear-gradient(145deg,#211A13,#17120E)",
  }),
});

// Number surface scope (Design V2 §6.1 "Royal Sapphire", ZURIEL 3.12.2026). Applies ONLY to the Number content area: the number page, the
// phrase/expression page and the number drawer. The system frame, Day and Parchment colours, world colours and verification/status colours
// are not changed (a Number-scoped override, never a fourth theme and never a second palette store).
// Night reference values: #0B1220 sapphire black page · #101D33 deep sapphire surface · #30201C royal reddish-brown accent surface
// (selected/pressed state only) · #D4AF37 royal gold (thin frames, titles) · #F6E27A light gold (numbers) · #254779 royal blue primary action · #E5E7EB pearl text.
// cardSoft / inkSoft are the sRGB mixes #254779 26% over #101D33 and #E5E7EB 76% over #0B1220 (no new hue).
// #254779 is only 2.0:1 against the page and 1.8:1 against the surface, so a primary action carries a solid gold hairline (accentBtnBorder, 8.9:1)
// and a pearl label (7.5:1). Gold text never sits on #254779 (4.43:1). #30201C is a surface, never a boundary or text colour.
export const NUMBER_ROYAL_NIGHT_V2 = Object.freeze({
  pageBg: "#0B1220",
  card: "#101D33",
  cardSoft: "#152845",
  cardRaised: "#152845",
  cardGrad: "linear-gradient(145deg, #152845, #101D33)",
  border: "rgba(212,175,55,0.22)",
  borderStrong: "rgba(212,175,55,0.42)",
  ink: "#E5E7EB",
  inkSoft: "#B1B4BA",
  accent: "#254779",
  accentText: "#E5E7EB",
  accentBtn: "#254779",
  onAccent: "#E5E7EB",
  heroNum: "#F6E27A",
  glow: "rgba(37,71,121,0.38)",
  brandGold: "#D4AF37",
  accentSelected: "#30201C",
  accentBtnBorder: "#D4AF37",
});
// Day and Parchment keep their own palettes; the two extra roles resolve to their existing look.
const NUMBER_FOCUS_V2 = Object.freeze({
  light: Object.freeze({ accentSelected: DESIGN_V2_PALETTES.light.cardSoft, accentBtnBorder: "transparent" }),
  parchment: Object.freeze({ accentSelected: DESIGN_V2_PALETTES.parchment.cardSoft, accentBtnBorder: "transparent" }),
  dark: NUMBER_ROYAL_NIGHT_V2,
});

export function resolve2029Palette(preset = "dark", environmentRole = null) {
  const key = DESIGN_V2_PALETTES[preset] ? preset : "dark";
  const base = DESIGN_V2_PALETTES[key];
  if (environmentRole === "number_focus") return Object.freeze({ ...base, ...NUMBER_FOCUS_V2[key], environmentRole: "number_focus" });
  if (environmentRole !== "research_lab") return base;
  return Object.freeze({ ...base, ...RESEARCH_LAB_V2[key], environmentRole: "research_lab" });
}

// ── Shared icon / tile / surface treatment (Design V2 "Shared icon and surface color resolution", 25.10.2026) ──
// A caller supplies the authorized semantic PURPOSE and STATE; this one resolver returns the preset's
// foreground, surface, border and line roles. Glyph geometry (NavigationIcon2029) never decides colour, and a
// subject kind (writer, category, number…) is not a purpose. Unavailable/disabled always wins over an active accent.
export const TREATMENT_PURPOSES = Object.freeze(["ordinary", "action", "discovery", "secondary", "identity"]);
export const TREATMENT_STATES = Object.freeze(["active", "unavailable", "disabled", "loading", "unknown"]);
const MUTED_STATES = new Set(["unavailable", "disabled", "loading", "unknown"]);
// The only place the reusable tint/mix scale lives.
export const TREATMENT_MIX = Object.freeze({ tile: 12, selected: 11, border: 62, glow: 28 });
const mix = (color, percent, into = "transparent") => `color-mix(in srgb, ${color} ${percent}%, ${into})`;

export function resolveTreatment(palette, { purpose = "ordinary", state = "active" } = {}) {
  const p = TREATMENT_PURPOSES.includes(purpose) ? purpose : "ordinary";
  const s = TREATMENT_STATES.includes(state) ? state : "unknown";
  if (MUTED_STATES.has(s)) {
    return { purpose: p, state: s, muted: true, fg: palette.inkSoft, bg: "transparent", border: palette.border, line: palette.borderStrong,
      selected: "transparent", glow: "none" };
  }
  const role = {
    ordinary: { fg: palette.ink, accent: palette.borderStrong },
    action: { fg: palette.accentText, accent: palette.accent },
    discovery: { fg: palette.accentDiscovery, accent: palette.accentDiscovery },
    secondary: { fg: palette.accentSecondary, accent: palette.accentSecondary },
    identity: { fg: palette.accentText, accent: palette.brandGold },
  }[p];
  const bg = p === "identity"
    ? `linear-gradient(135deg, ${mix(palette.brandSapphire, TREATMENT_MIX.tile * 2, palette.cardSoft)}, ${mix(palette.brandGold, TREATMENT_MIX.tile * 1.6, palette.cardSoft)})`
    : p === "ordinary" ? "transparent" : mix(role.accent, TREATMENT_MIX.tile);
  return { purpose: p, state: s, muted: false, fg: role.fg, bg, border: mix(role.accent, TREATMENT_MIX.border), line: role.accent,
    selected: mix(role.accent, TREATMENT_MIX.selected, palette.cardSoft), glow: p === "identity" ? `0 0 22px ${mix(palette.brandSapphire, TREATMENT_MIX.glow)}` : "none" };
}

// CSS custom properties for a consumer to spread on an element; surface CSS only reads these.
export function treatmentVars(palette, spec) {
  const t = resolveTreatment(palette, spec);
  return { "--tr-fg": t.fg, "--tr-bg": t.bg, "--tr-border": t.border, "--tr-line": t.line, "--tr-selected": t.selected, "--tr-glow": t.glow };
}
