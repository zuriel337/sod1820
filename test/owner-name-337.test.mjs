// ZURIEL 24.12.2026: the owner's name is never shown in the public site - not in search results, under posts, or as an automatic credit.
// The law is project_codex 4 §6 (the royal post standard); its one mechanism is src/lib/publicIdentity.js. Three guards:
//  1. the resolver itself: the owner is never named, every other writer stays, a stored row is never changed;
//  2. the shared public readers: rows that carry the owner's name in every name field come out without it;
//  3. the source: no public code writes the name, and a file that reads a stored name passes it through the resolver.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

import { SYSTEM_BYLINE, isOwnerName, publicAuthorName, publicCreditName, publicLabelText, publicPostCredit, publicSpeakerName } from "../src/lib/publicIdentity.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const OWNER = "צוריאל", SPELLINGS = [OWNER, "ZURIEL", " Zuriel ", "@zuriel337", "צ֫וּריאל", "\u200fצוריאל\u200e", "\"צוריאל\""];
const OTHERS = ["יניב לוי", "ציון סיבוני", "צבי (OPOC)", "יוסי", "SOD1820", "הרב משה צוריאל", "ליאור שיטרית · חיים שטרית", "Esther26"];
const NAMED = /צוריאל|zuriel/i;
// The family name may not be written in the site or in its public code (zuriel_surname_privacy_law), so here it is only encoded.
const FAMILY = Buffer.from("16TXldec15nXmdeh", "base64").toString("utf8");

test("the resolver never names the owner and leaves every other credit as it is stored", () => {
  for (const name of SPELLINGS) {
    assert.equal(isOwnerName(name), true, name);
    assert.equal(publicCreditName(name), "", name);
    assert.equal(publicSpeakerName(name), SYSTEM_BYLINE, name);
    assert.equal(publicAuthorName(name), SYSTEM_BYLINE, name);
  }
  for (const name of OTHERS) {
    assert.equal(isOwnerName(name), false, name);
    assert.equal(publicCreditName(name), name);
    assert.equal(publicSpeakerName(name), name);
  }
  assert.equal(publicCreditName(`${OWNER} · יניב לוי`), "יניב לוי");
  assert.equal(publicCreditName(`הרב זיגדון/${OWNER}`), "הרב זיגדון");
  assert.equal(publicAuthorName(`${OWNER}, יניב לוי`), "יניב לוי");
  for (const empty of ["", "  ", null, undefined]) { assert.equal(publicCreditName(empty), ""); assert.equal(publicSpeakerName(empty), ""); }
  assert.equal(publicLabelText(`מחקר בהכוונת ${OWNER}`), "מחקר בהכוונת המערכת");
  assert.equal(publicLabelText(`נמסר ל${OWNER}`), "נמסר למערכת");
  assert.equal(publicLabelText("הרב משה צוריאל"), "הרב משה צוריאל");
  const full = `${OWNER} ${FAMILY}`;
  assert.deepEqual([full, ` ${full} `, `${full}, סוד 1820, 2026`].map(publicCreditName), ["", "", ""]);
  assert.equal(publicCreditName(`${full} · יניב לוי`), "יניב לוי");
  assert.equal(publicLabelText(`מחקר בהכוונת ${full} וצוות`), "מחקר בהכוונת המערכת וצוות");
  assert.equal(publicLabelText(`${OWNER} כתב`), "המערכת כתב");
  // The old archive profile the owner confirmed as their own is the same person; a bare first name stays another person's.
  for (const alias of ["eW9zaSB2aW5lcg==", "15nXldeh15kg15XXmdeg16g="].map(code => Buffer.from(code, "base64").toString("utf8"))) {
    assert.equal(publicSpeakerName(alias), SYSTEM_BYLINE);
    assert.equal(publicSpeakerName(alias.toUpperCase()), SYSTEM_BYLINE);
    assert.equal(publicSpeakerName(alias.split(" ")[0]), alias.split(" ")[0]);
  }
  const post = Object.freeze({ author: OWNER, authors: Object.freeze([OWNER, "יניב לוי"]) });
  assert.deepEqual(publicPostCredit(post), { author: null, authors: ["יניב לוי"] });
  assert.equal(post.author, OWNER, "the stored ownership is untouched");
});

// Every string a reader hands to a surface, wherever it sits.
const strings = value => typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
const nameless = (label, value) => assert.deepEqual(strings(value).filter(text => NAMED.test(text)), [], label);

test("the shared public readers give rows of the owner without a name, and rows of others with theirs", async () => {
  const [{ normalizeCommunityRow }, { normalizeCommunityPresence }, { discoveryModel }, { buildMediaProvenance }, { postClassification2029 },
    { normalizePostCommunityComment }, { postArticleByline2029 }, { postFollowCandidates2029 }] = await Promise.all([
    import("../src/lib/community/communityArchive.js"), import("../src/lib/community/communityPresence.js"), import("../src/lib/research/discoveryCenter2029.js"),
    import("../src/lib/research/galleryMediaEnvelope.js"), import("../src/lib/research/postClassification2029.js"), import("../src/components/experience2029/postComments2029.js"),
    import("../src/lib/research/postArticleDocument2029.js"), import("../src/lib/research/postsCatalog2029Projection.js")]);
  const id = "a0000000-0000-4000-8000-000000000001", at = "2026-12-24T10:00:00Z";
  const finding = name => ({ id, phrase: "אמת", value: 441, created_at: at, credit_name: name, credit_slug: "writer" });
  const read = name => ({
    community: normalizeCommunityRow({ id, author_name: name, body: "הודעה", created_at: at }).authorName,
    presence: normalizeCommunityPresence([{ id, display_name: name }]).map(row => row.name),
    discoveries: discoveryModel({ featured: finding(name), latest_discoveries: [finding(name)],
      latest_contributions: [{ id, excerpt: "תרומה", author_name: name, author_slug: "writer" }], active_writers: [{ slug: "w", display_name: name }] }),
    gallery: buildMediaProvenance({ id, ocr_meta: { author: name, publication: "מעריב" } }),
    post: postClassification2029({ id: 7, slug: "p", title: "פוסט", author: name, categories: [], tags: [] }).credit,
    byline: postArticleByline2029({ id: 7, slug: "p", title: "פוסט", author: name, date: at, categories: [], tags: [] }).credit,
    comment: normalizePostCommunityComment({ id, body: "תגובה", author_name: name, created_at: at, status: "approved" }).author,
    follow: postFollowCandidates2029({ post: { id: 7, slug: "p", title: "פוסט", author: name, categories: [], tags: [] } }).map(row => row.label),
  });
  for (const name of [OWNER, "ZURIEL"]) for (const [surface, value] of Object.entries(read(name))) nameless(`${surface} · ${name}`, value);
  assert.equal(read(OWNER).community, SYSTEM_BYLINE);
  assert.equal(read(OWNER).discoveries.featured.creditSlug, null, "no link leads from the system's finding to a person");
  for (const [surface, value] of Object.entries(read("יניב לוי"))) assert.ok(strings(value).some(text => text.includes("יניב לוי")), `${surface} keeps the writer's credit`);
});

test("the site search shows no name of the owner under a result", async () => {
  const source = readFileSync(`${root}src/lib/research/siteSearch2029.js`, "utf8");
  assert.match(source, /publicPostHref\(row\), publicCreditName\(row\.author\)\)/);
  assert.doesNotMatch(source, /row\.author \|\|/);
});

const walk = dir => readdirSync(`${root}${dir}`, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
  ? /^(?:node_modules|dist|_assets)$/.test(entry.name) ? [] : walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]);
// The control room is the owner's own: it may name the owner. Tests are not shipped.
const PUBLIC_CODE = [...walk("src"), ...walk("api"), ...walk("public-reading-deploy")]
  .filter(file => /\.(?:jsx?|mjs)$/.test(file) && !/\.test\./.test(file) && !/admin/i.test(file));
const shipped = file => transformSync(readFileSync(`${root}${file}`, "utf8"), { loader: "jsx", charset: "utf8", legalComments: "none", minifyWhitespace: true }).code;

test("no public code writes the owner's name", () => {
  // The only places that may hold it, and why. None of them shows it.
  const HOLDS = {
    "src/lib/publicIdentity.js": "the resolver: the spellings it hides",
    "src/lib/nameMask.js": "a list of first names that are masked",
    "src/lib/research/eventSystemMethodRuntime.js": "a guard that refuses the name as an attribution",
    "src/lib/research/worldZviApprovedFindings2029.js": "a guard that leaves out rows that mention the name",
    "src/lib/spatial/semanticSceneCompiler.js": "reads the approval state from a stored text",
  };
  assert.deepEqual(PUBLIC_CODE.filter(file => /צוריאל/.test(shipped(file))).sort(), Object.keys(HOLDS).sort());
  assert.deepEqual(PUBLIC_CODE.filter(file => shipped(file).includes(FAMILY)), ["src/lib/nameMask.js"], "the family name: only the general list of family names that are masked");
});

test("a public file that reads a stored name passes it through the resolver", () => {
  // Reading a stored person's name without the resolver is allowed only where nothing is shown to the public as a credit.
  const BOOK_ROOM = /^src\/(?:components\/books2029\/|pages\/(?:(?:AhavatRoyalBook|RoyalLibrary)2029|Book(?:Entrance|Part))Page\.jsx$|data\/bookIntake\.js$|lib\/royalBookDocument2029\.js$)/;
  // A room of a book names the author of the printed book and the speakers inside it, never a contributor of the site.
  const NOT_A_CREDIT = {
    "src/components/ContactGateway.jsx": "the signed-in person's own account name",
    "src/components/ProfileSettings.jsx": "the signed-in person's own account name",
    "src/components/TzofenEmbed.jsx": "the signed-in person's own account name; the card itself is named by elsMatrixCard2029.js",
    "src/components/auth2029/AccountEntry2029.jsx": "the signed-in person's own account name",
    "src/components/auth2029/NewPassword2029.jsx": "the signed-in person's own account name",
    "src/components/community2029/CommunitySignedInControls2029.jsx": "the signed-in person's own account name",
    "src/components/experience2029/SystemFrame2029.jsx": "the signed-in person's own account name",
    "src/components/experience2029/WorkspaceProjection2029.jsx": "the signed-in person's own account name",
    "src/features/personalPanels/PageEditor.jsx": "the signed-in person's own account name",
    "src/lib/auth.js": "the signed-in person's own account name",
    "src/lib/commandCenter.js": "the signed-in person's own account name",
    "src/lib/userCenter/writerPersonal2029.js": "the signed-in person's own account name",
    "src/pages/DaatTevunotTree2029Page.jsx": "the speaker and the author of a book",
    "src/components/contributor2029/publicContributor2029Fixtures.js": "fixture of a test page, not reachable from the site",
    "src/components/contributor2029/publicSourceCatalog2029Fixtures.js": "fixture of a test page, not reachable from the site",
    "src/components/experience2029/HomeLiving2029.jsx": "the row was already named by the resolver in its reader (publicContinuityReaders2029.js)",
    "src/components/experience2029/HomeOrGeulaStories2029.jsx": "the row was already named by the resolver in its reader (publicContinuityReaders2029.js)",
    "src/components/experience2029/OrGeulaSourceShortcut2029.jsx": "the row was already named by the resolver in its reader (publicContinuityReaders2029.js)",
    "src/pages/PublicContinuity2029Page.jsx": "the row was already named by the resolver in its reader (publicContinuityReaders2029.js)",
    "src/lib/community/placeContributionPolicy2029.js": "checks the request key of a write into a place; reads no stored name and shows none",
    "src/lib/community/communityGuestApi.js": "moderators' screen",
    "src/lib/community/communityNetBlocksApi.js": "moderators' screen",
    "src/pages/Researcher2029Page.jsx": "managers' screen",
    "src/lib/research/worldCorpusReview2029.js": "managers' screen",
    "src/lib/elsMatrices.js": "writes and reads the stored row; its cards name it through the resolver",
    "src/lib/elsSavedMatrix.js": "restores the stored cipher; its cards name it through the resolver",
    "src/lib/research/contributorPublicationCatalog.js": "matches rows to a writer's page, shows no name",
    "src/lib/research/worldPeopleSourcesProjection.js": "people already named by worldPublicPeopleIndex.js",
    "src/lib/research/eventSystemMethodRuntime.js": "refuses the name as an attribution",
    "src/lib/research/goldenPostContextPacks.js": "fixed names written in the code",
    "src/lib/research/nasrallahPost92Golden.js": "fixed names written in the code",
    "src/lib/research/peopleDirectory2029Projection.js": "not reachable from the site",
    "src/lib/research/peopleIdentityProjection.js": "not reachable from the site",
    "src/components/Lightbox.jsx": "already named by galleryMediaEnvelope.js",
    "src/pages/Gallery2029Page.jsx": "already named by galleryMediaEnvelope.js",
    "src/pages/World2029Page.jsx": "already named by topicSourceContext.js and galleryMediaEnvelope.js",
    "src/components/research/WorldSourceStory.jsx": "already named by topicSourceContext.js",
    "src/components/research/WorldSourceConnections.jsx": "already named by worldSourceConnections.js",
    "src/pages/AhavatTorahSystem2029Page.jsx": "the author of a book",
    "src/pages/BentovFindingsProduct2029Page.jsx": "the author of a book",
    "src/pages/SeferYetzirahWorld2029Page.jsx": "the author of a book",
    "src/components/contributor2029/contributorPersonView2029.js": "a role, not a name",
    "src/components/experience2029/CipherComments2029.jsx": "already named by postComments2029.js",
    "src/components/experience2029/PostComments2029.jsx": "already named by postComments2029.js; a new comment shows its own writer",
    "src/components/experience2029/DimensionFiveRow2029.jsx": "already named by contentSeries2029Projection.js",
    "src/components/experience2029/DimensionFiveEntrance.jsx": "already named by dimensionFiveRooms.js",
    "src/components/experience2029/HomeRollingWindow2029.jsx": "already named by homeLaunchPosts2029.js",
    "src/lib/research/systemFeedPublicSources2029.js": "already named by contentSeries2029Projection.js",
    "src/lib/postVoice2029.js": "chooses a voice, shows no name",
    "src/lib/research/contentSeries2029Identity.js": "matches a post to its series, shows no name",
    "src/pages/PublicLibraryContinuity2029Page.jsx": "already named by publicLibraryContinuity2029.js",
    "src/pages/Video2029Page.jsx": "already named by publicVideo2029Reading.js",
    "src/lib/seo.js": "takes a name only from its caller, and no page gives one (checked below)",
    "src/lib/supabase.js": "its one reader, the closed Home preview, prints no credit (checked below)",
  };
  const reads = /author_name|display_name|credit_name|contributor_name|\.speaker\b|\.authors?\b/;
  const open = PUBLIC_CODE.filter(file => file.startsWith("src/") && file !== "src/lib/publicIdentity.js" && !BOOK_ROOM.test(file) && reads.test(shipped(file)) && !/publicIdentity\.js/.test(shipped(file)));
  assert.deepEqual(open.filter(file => !NOT_A_CREDIT[file]), [], "route the name through src/lib/publicIdentity.js");
  assert.deepEqual(Object.keys(NOT_A_CREDIT).filter(file => !open.includes(file)), [], "the exception is no longer needed");
  const pages = PUBLIC_CODE.filter(file => file !== "src/lib/seo.js").map(file => [file, shipped(file)]);
  assert.deepEqual(pages.filter(([, code]) => /setForumThreadJsonLd\(|applySeo\(\{[^}]*\bauthor\b/.test(code)).map(([file]) => file), [], "a page that gives a name to the metadata names it through the resolver");
  assert.deepEqual(pages.filter(([, code]) => /getTzofonStories\(/.test(code)).map(([file]) => file).filter(file => file !== "src/lib/supabase.js"), ["src/pages/HomePreview2029Page.jsx"]);
  assert.doesNotMatch(shipped("src/pages/HomePreview2029Page.jsx"), /\.credit\b/);
});
