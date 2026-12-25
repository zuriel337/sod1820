// The colours of the rooms of the Hall, for the document of the laboratories: it stands in its own frame, so nothing of the page's style reaches it.
// The ground and the gold are the shared ones of the site (--royal-*); ink, soft and line are those of the rooms (methods.css, held together by a test).
export const ROOM = { dark: { ink: "#fff1d0", soft: "#cdd1f3", line: "#6e70b8" }, parchment: { ink: "#38210f", soft: "#5d4023", line: "#a98754" }, light: { ink: "#14235c", soft: "#3f4a74", line: "#8b99c4" } };
export function roomColours(element, light) {
  const style = getComputedStyle(element), of = name => style.getPropertyValue(name).trim();
  return { ...ROOM[light], ground: of("--royal-ground"), gold: of("--royal-gold"), "on-gold": of("--royal-on-gold"), pick: of("--hall-pick"), "on-pick": of("--hall-pick-ink") };
}
