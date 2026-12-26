import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
const world=read('src/pages/World2029Page.jsx');
const gallery=read('src/pages/Gallery2029Page.jsx');

test('World START leads with its navigation and public findings, and keeps the existing story below the feed',()=>{
  const landing=world.split('function LiveWorldLanding')[1].split('function AnchoredWorld')[0];
  const body=landing.slice(landing.indexOf('\n  return <>'));
  const story=body.indexOf('<WorldFlightStorySlot');
  const navigation=body.indexOf('aria-label="עיון בעולם"');
  assert.ok(navigation>=0&&navigation<body.indexOf('<WorldOrbitFindings2029')&&body.indexOf('<WorldPublicUpdates2029')<story);
  assert.equal((body.match(/<ResearchOrbit2029/g)||[]).length,1);
  assert.match(body.slice(story-600,story+150),/WorldPublicUpdates2029[\s\S]*WorldFlightStorySlot/);
  assert.match(world,/data-world-story-entry[\s\S]*<WorldFlightStory2029/);
  assert.match(read('src/pages/worldComposition2029.css'),/\[data-world-story-entry\][\s\S]*?\.sod29-flight-media \{\s*display: block;\s*grid-row: 1;/);
  assert.equal((body.match(/<WorldFlightStorySlot/g)||[]).length,2,'existing Connections entry is retained, not simultaneously rendered on START');
  assert.match(body,/activeView === WORLD_LANDING_VIEW.CONNECTIONS/);
  assert.match(body,/to="\/world\?view=gallery"/);
  assert.doesNotMatch(body,/data-world-hero|createStory|new Graph|\.insert\(/);
});

test('Gallery uses the unchanged river view and source admission, with a single correctly attributed Follow',()=>{
  assert.match(gallery,/import \{ RealityRiver2029 \} from/);
  assert.match(gallery,/loadPublicRealityStream2029\(\{listHints:getRealityHints,fetchSourceContext:fetchGallerySourceContext\}\)/);
  const catalog=gallery.split('function GalleryCatalogBody()')[1].split('\nfunction ')[0];
  assert.ok(catalog.indexOf('data-gallery-entry-stream')<catalog.indexOf('id="gallery-catalog"'));
  assert.match(catalog,/follow=\{<RealityStreamFollow2029 source="gallery_catalog_2029" \/>\}/);
  assert.match(catalog,/!showStream \? <RealityStreamFollow2029 source="gallery_catalog_2029"/);
  assert.match(gallery,/const showStream=enabled&&includeStream&&!filters\.q&&!filters\.from&&!filters\.to&&!filters\.year/);
  assert.match(gallery,/!filters\.kind&&!filters\.nums\.length/);
  assert.match(gallery,/useGalleryReading\(location\.search,retry,true,true\)/);
  assert.doesNotMatch(gallery,/from\(["']gallery_images|stream_at\s*=|\.update\(/);
});

test('World Follow consumes the canonical2029 view while retaining its Topic target and consent boundary',()=>{
  const focus=world.split('function PublicWorldFindingFocus')[1].split('function LiveWorldLanding')[0];
  const follow=focus.match(/<WatchButton[\s\S]*?\/>/)[0];
  assert.match(follow,/topic=\{linkedFollow\.topic\}/);
  assert.match(follow,/variant="2029" noPush compact/);
  assert.match(follow,/followLabel=/);
  assert.doesNotMatch(follow,/checkbox|ghost|onClick|onShare|watchToggle/);
  for(const file of ['src/components/research/RealityStreamFollow2029.jsx','src/components/contributor2029/ContributorActionsController2029.jsx']) {
    const control=read(file).match(/<WatchButton[\s\S]*?\/>/)[0];
    assert.match(control,/variant="2029"/);
  }
});

test('Claude river source/styles and canonical Follow controller/styles are not locally redesigned',()=>{
  // Byte-for-byte pins (sha256 of the file bytes, so the check needs no git history: the original snapshot commits
  // 510bd8b2 / fba5cf57 are not on main and CI checks out shallow). Each file must equal the LAST owner-approved
  // version, so any new local edit by this surface still fails here and needs a deliberate, reviewed re-pin.
  // Provenance: `git show <commit>:<path> | sha256sum`. Originally accepted: river 510bd8b2, Follow fba5cf57. Approved since:
  //  - RealityRiver2029.jsx 1d9fac93 (DEF-008 gallery CLS: is-loading class, Follow after load, entity hub loaded on demand
  //    by the Home reader) on 42276956 (Step 2: palette2029 replaces the shared palette);
  //  - realityRiver2029.css 44b84c5f (DEF-008 reserved mat size) on 1d9fac93 (is-loading min-height);
  //  - WatchButton.jsx f0b541f4 (Legacy theme/palette contracts removed) on 71bb7646 (#1191: read-only action lock, thread variant);
  //  - WatchButton.jsx again on the Home follow branch (ZURIEL 18.11.2026 "פתוח לכולם, גם לאורחים": publicFollow opens only the
  //    reality-stream follow and the series bells in the public reading release; every other follow stays closed);
  //  - WatchButton.jsx again on the Posts branch (ZURIEL 25.11–26.11.2026, Design V2 §14.4/§14.13 and the separate follow activation package): ONE added presentation variant
  //    `check2029` (a multiple choice is a checkbox row of the Royal family, same engine/state/requests) and the dormant `postPanelFollowAllowed` allowance (false while
  //    POST_FOLLOW_PUBLIC_2029 is false: no behaviour change, the public lock is untouched). Re-pinned here on purpose; flagged for ZURIEL's confirmation on the PR.
  //  - RealityRiver2029.jsx again (ZURIEL 24.12.2026 "תפנה את הזרם המלא לספר"): only the address of "לזרם המלא", /reality to /reality#look=book;
  //  - RealityRiver2029.jsx again (ZURIEL 24.12.2026 "זה אמור להיות בזרם המציאות"): the Home reader also passes the site's own public posts with a picture and gematria; no presentation change;
  //  - RealityRiver2029.jsx again (ZURIEL 26.12.2026 "אותו קשר צריך להופיע גם בזרם המציאות שבדף הבית, ללא שכפול", "הבחן בין תאריך האירוע, תאריך הפרסום ותאריך ההוספה לזרם"): only INSIDE the
  //    details a reader opens ("לכל הפירוט"): the document's own cipher (lazy, the one shared component) and the event day beside the other two days. Position, card, sequence and closed state unchanged.
  //    Re-pinned on purpose; flagged for ZURIEL's confirmation before any merge.
  //  - WatchControl2029.jsx 42276956 (palette2029); watchControl2029.css unchanged since fba5cf57;
  //  - WatchControl2029.jsx + watchControl2029.css e46e08be (S-59, ZURIEL 25.11.2026 "טפל בקפיצות התצוגה ... באמצעות תיקון ממוקד"): the live check line
  //    and the explainer share one slot so the box does not grow 24 px; no colour, type, wording or control change.
  //  - WatchControl2029.jsx + watchControl2029.css, #337 / #1470 (ZURIEL 2.12.2026, "אחד את כפתורי המעקב ... באמצעות הרכיבים הקנוניים בלבד"): PRESENTATION ONLY. The follow
  //    button is the Royal family (.r29-btn is-primary / is-quiet, royal2029.css) with the one BellGlyph; the local .sod29-watch-btn look and the --tr-* colours are removed.
  //    No state, IO, consent, scope guard or wording changed; WatchButton.jsx stays at its pin above. Re-pinned on purpose; the follow owner's acceptance of the
  //    behaviour is a separate record (test/follow-actions-unified-337-2029.browser.test.mjs measures the look, not the entitlement or the server acknowledgment).
  //  - WatchButton.jsx + WatchControl2029.jsx, PA1 (ZURIEL 2.12.2026, "אל תסתפק בתיקון טקסטים", personal-area channels): WORDING ONLY. The device-registration message no longer says
  //    "✓ ההתראות המיידיות הופעלו" (registering a device sends nothing; the server has no member-event push sender): it says "המכשיר נרשם. עוד לא נשלחות התראות." and the card
  //    explains that sending is switched on separately, with consent, in the personal area; the button is "רישום המכשיר הזה". No state, IO, consent, scope guard or request changed.
  //    Re-pinned on purpose; flagged for ZURIEL's confirmation on the PR.
  //  - WatchButton.jsx, personal-area audit (ZURIEL 2.12.2026, "אין להציע הפעלת Push לפני שקיים מסלול משלוח תקין"): ONE line. `pushReady` also requires PUSH_MEMBER_DELIVERY (a local constant in WatchButton.jsx, false until
  //    a member-event push sender exists), so the post-follow "הפעל התראות" / "רישום המכשיר הזה" offer is not shown. No state, IO, consent, scope guard or request changed.
  //    Re-pinned on purpose; flagged for ZURIEL's confirmation on the PR.
  //  - WatchButton.jsx, the gold main action (ZURIEL 24.12.2026, "והכפתור הצהוב בסדר", Design V2 §14.18): COLOUR ONLY. The text on the filled button uses onAccentBtn, the ink of the
  //    gold fill, in place of the white onAccent. The chosen checkbox keeps royal blue with white. No state, IO, consent, scope guard, wording or request changed.
  // #337: Home anchor/focus, full calendars and native lazy media. Follow and Share retain their pinned owners.
  // 337, 13 Dec: exact authenticated Or Geula story topic and local-only fixture.
  // No Home, World, gallery, identity or push entitlement changed.
  // - realityRiver2029.css, no-crop law (ZURIEL 23.12.2026, "בלי לחתוך אף תמונה", preview branch): corner radius 0 on the river pictures and
  //   their frames, nothing else. Re-pinned on purpose; flagged for ZURIEL's confirmation before any merge.
  const pins={
    'src/components/research/RealityRiver2029.jsx':'ba7866624fd36be97a2746fc21da4aa4023322ee7064f3e5f08ff8cc71a7e3e8',
    'src/components/research/realityRiver2029.css':'80d32baa552ac2325042ab25eeea585e99878ab2cb8c77279b4d04ec04936f3b',
    'src/components/WatchButton.jsx':'00fd9fdb262b30a844814700c2cc4fe13f97f12274d980ba1c1cf18f59c4ea09',
    'src/components/followCenter2029/WatchControl2029.jsx':'087604fa8cbbd0332465e55d088055d717a0b11ed9521e5f662fc775e4029620',
    'src/components/followCenter2029/watchControl2029.css':'4a7eaf99c3948b2632e90c30e4188bc6c3b7d01e0a2709b9c9c29043f79fb44b',
  };
  for(const [path,sha256] of Object.entries(pins)) {
    assert.equal(createHash('sha256').update(readFileSync(new URL('../'+path,import.meta.url))).digest('hex'),sha256,
      path+' differs from its last approved version; inspect with git diff <approved commit> -- '+path);
  }
});
