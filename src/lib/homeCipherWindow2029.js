// The Home's rolling cipher window (ZURIEL 2.12.2026: "במקום בראשית תשים את הצפנים האחרונים שלנו ... שלושה צפנים שמתגלגלים בתוך חלונית"): the three NEWEST public saved ciphers
// roll in the window beside the map; the shelf lower on the Home continues with the ones after them, so a cipher is never shown twice on the Home. Anything already shown in
// "עדכונים אחרונים" (by id or by the occurrence it stands for) is left out of both. Pure: the one latest-ciphers read is shared (latestCiphersShared2029.js).
export const HOME_CIPHER_WINDOW = 3;
const refsOf = value => [value?.id, value?.sourceRef, value?.href, value?.item?.sourceRef, ...(value?.item?.sourceRefs || []), value?.item?.href].filter(Boolean).map(String);

export function homeCipherSplit(items, exclude = [], { windowSize = HOME_CIPHER_WINDOW } = {}) {
  const taken = new Set((Array.isArray(exclude) ? exclude : []).flatMap(refsOf));
  const free = (Array.isArray(items) ? items : []).filter(item => item && !refsOf(item).some(ref => taken.has(ref)));
  return { window: free.slice(0, windowSize), rest: free.slice(windowSize) };
}
