import { publicStorageMedia } from "../mediaEgressGuard.js";
import { channelUpdateOccurrenceId } from "./worldContributorSourceLocator.js";
import evidence from "./zviMediaDuplicateEvidence2029.json" with { type: "json" };

// Receipt 5bf5f5ea, rechecked 30.11. Membership also requires the exact
// already-admitted public asset path. Replacements and unrelated uses stay separate.
export async function zviMediaCards(items) {
  const groups = new Map();
  const admitted = await Promise.all(items.map(async item => {
    const id = channelUpdateOccurrenceId(item.sourceRef);
    const media = publicStorageMedia(item.mediaUrl);
    if (!id || item.type !== "sources" || !media || !["image", "video", "audio"].includes(media.kind)) return null;
    let key = item.sourceRef;
    if (media.kind === "image" && media.bucket === "media" && globalThis.crypto?.subtle) {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id + "\n" + media.path));
      const fingerprint = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
      key = evidence[fingerprint] || key;
    }
    return { key, item, media };
  }));
  for (const row of admitted) {
    if (!row) continue;
    const { key, item, media } = row;
    const group = groups.get(key) || { key, mediaKind: media.kind, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  return [...groups.values()];
}
