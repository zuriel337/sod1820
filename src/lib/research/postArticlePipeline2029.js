// The ONE article pipeline of an imported Post, used by the page (Post2029Page) and by the first document (public-document article-first):
// postReadingHtml2029 (scoping, removal of scripts/stylesheets, WordPress clean-up) -> hardenPassiveMediaHtml -> annotatePostSource (the
// semantic layer, on unless ?proto=0) -> postArticleImages2029 (smaller copies of the Post's own images). The input is the projected content:
// for an ordinary imported Post, markLegacyEqualityLines(raw).
import { postReadingHtml2029, markLegacyEqualityLines, postArticleImages2029 } from "./postArticleCore2029.js";
import { hardenPassiveMediaHtml } from "../mediaEgressGuard.js";
import { annotatePostSource } from "./postSemanticDesign2029.js";
import { postVoiceFor } from "../postVoice2029.js";
import { postSystemAdditionHtml, withPostSystemAddition } from "./postSystemAddition.js";

// A further video of a Post stands in a section that names it (data-video-key): the section gets that name as its address, so a list can open the Post at it.
const videoPlaces = html => html.replace(/<section(?![^>]*\sid=)(?=[^>]*\sdata-video-key="([\w-]+)")/g, '<section id="video-$1"');

// systemAddition: posts.ai_addition, shown once and apart from the source when it is a marked section (postSystemAddition.js).
// videoPosters: { [authored <video> src]: image } of this Post (postVideoFacts2029.json), the same on the page and in the first document.
export function postArticleSourceHtml2029(projectedContent, { postId = null, voice = "unspecified", annotate = true, cover = "", facts = null, videoPosters = null, systemAddition = "" } = {}) {
  projectedContent = videoPlaces(withPostSystemAddition(projectedContent, systemAddition));
  const hardened = hardenPassiveMediaHtml(postReadingHtml2029(projectedContent || "", { videoPosters }));
  return postArticleImages2029(annotate ? annotatePostSource(hardened, { postId, voice }) : hardened, { cover, facts });
}

// The same, from a stored row of an ordinary imported Post (what the projection would project). facts: the real widths of its originals.
export function postArticleSourceHtmlFromRow2029(row, { facts = null, videoPosters = null } = {}) {
  return postArticleSourceHtml2029(markLegacyEqualityLines(row?.content || ""), { postId: row?.id ?? null, voice: postVoiceFor(row).voice, cover: row?.image_url || "", facts, videoPosters, systemAddition: row?.ai_addition });
}

// The identity of the stored source an article was built from: FNV-1a over the raw content, plus its length.
export function postArticleSourceKey2029(content) {
  let hash = 0x811c9dc5; const text = String(content || "");
  for (let index = 0; index < text.length; index += 1) { hash ^= text.charCodeAt(index); hash = Math.imul(hash, 0x01000193) >>> 0; }
  return `${hash.toString(16).padStart(8, "0")}:${text.length}`;
}

// The proof key of a row: the identity of its stored source (with the site's own addition, when one is shown) and of every other row input
// of the pipeline (the voice). The proven list
// (public-reading-deploy/article-first-proven.json) is keyed by it, and is itself bound to the pipeline's code and the server DOM's version
// (scripts/lib/article-first-fingerprint.mjs): a change to either leaves the old proof unused (Codex review, 16.11.2026).
export function postArticleProofKey2029(row) {
  const addition = postSystemAdditionHtml(row?.ai_addition);
  return `${postArticleSourceKey2029(addition ? `${row?.content || ""}\u0000${addition}` : row?.content)}:${postVoiceFor(row).voice}`;
}
