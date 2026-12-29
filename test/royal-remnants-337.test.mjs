// Package 16, first scope: old-design remnants. Each check holds one owner-visible rule, not a layout.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the image viewer points and moves in the Hebrew direction: next is on the left", () => {
  const viewer = read("src/components/Lightbox.jsx");
  assert.match(viewer, /onClick=\{prev\} style=\{navBtnStyle\("right"\)\} aria-label="הקודם"><Chevron side="right" \/>/);
  assert.match(viewer, /onClick=\{next\} style=\{navBtnStyle\("left"\)\} aria-label="הבא"><Chevron side="left" \/>/);
  assert.match(viewer, /"ArrowLeft"\) next\(\);/); assert.match(viewer, /"ArrowRight"\) prev\(\);/);
  assert.match(viewer, /dx > 0 \? next\(\) : prev\(\);/, "a swipe agrees with the buttons");
  assert.doesNotMatch(viewer, /&#8249;|&#8250;|<span className="lb-num-go">→/, "a typed chevron is mirrored inside Hebrew text");
});

test("the image viewer keeps every action, drawn by the one icon owner", () => {
  const viewer = read("src/components/Lightbox.jsx");
  for (const label of ["סגור", "פתח מקור", "שתף", "עריכת תמונה", "הקודם", "הבא", "סגור תמונה"]) assert.ok(viewer.includes(`aria-label="${label}"`), label);
  for (const name of ["expand", "edit"]) assert.ok(viewer.includes(`<NavigationIcon2029 name="${name}"`), name);
  assert.doesNotMatch(viewer.replace(/\{?\/\*[\s\S]*?\*\/\}?|\/\/.*$/gm, ""), /🔗|⤢|✏️|🗓️/u);
});

test("a way back points right in Hebrew", () => {
  const posts = read("src/pages/Posts2029Page.jsx");
  assert.equal([...posts.matchAll(/<span aria-hidden="true">→<\/span> לכל הפוסטים/g)].length, 2);
  assert.doesNotMatch(posts, /לכל הפוסטים <span aria-hidden="true">←/);
});

test("the palace focus ring covers every control the keyboard can reach", () => {
  const rule = read("src/components/experience2029/systemFrame2029.css").match(/\.sod29-root\.native-frame :where\(([^)]*)\):focus-visible\{([^}]*)\}/);
  assert.ok(rule); assert.match(rule[2], /var\(--s29-focus-ring\)/);
  for (const tag of ["button", "a", "input", "select", "textarea", "summary", "video", "[tabindex]"]) assert.ok(rule[1].split(",").includes(tag), tag);
});

test("the unsubscribe page keeps its four states in the royal language, with one main heading and no box", () => {
  const page = read("src/pages/UnsubscribePage.jsx");
  for (const text of ["מעבד את הבקשה…", "הוסרת מרשימת התפוצה", "הבקשה לא הושלמה", "קישור לא תקין", "לנסות שוב", "לאתר סוד 1820"]) assert.ok(page.includes(text), text);
  assert.match(page, /newsletter-unsubscribe\?e=\$\{encodeURIComponent\(e\)\}&t=\$\{encodeURIComponent\(t\)\}&format=json/);
  assert.match(page, /className="r29-btn is-primary"/); assert.doesNotMatch(page, /cardGrad|boxShadow|👋|✋|⏳/u);
  assert.doesNotMatch(page, /<main/, "the frame already owns the main landmark");
});

test("the footer's e-mail entry is the twin of WhatsApp and its form ends in the palace button; the card form is not touched here", () => {
  const signup = read("src/components/StayUpdatedCTA.jsx");
  // Since 29.12.2026 the opener is the same small link as the WhatsApp entry beside it (ZURIEL: "תעשה זה אותו סוג כפתור"; pictures and sizes in royal-footer-337.browser).
  assert.match(signup, /className=\{compact \? undefined : "sod29-action"\} onClick=\{prepareForm\}/); assert.match(signup, /className=\{compact \? "r29-btn is-primary" : "sod29-action"\}/);
  assert.match(signup, /className="r29 sod29-site-updates sod29-site-updates--compact"/, "the palace variables reach the button");
});

// Third scope.
test("the ticker's steps are the one drawn arrow; a chevron typed inside Hebrew text is isolated, so it points where the action goes", () => {
  const ticker = read("src/components/experience2029/DiscoveryTicker2029.jsx"), hall = read("src/components/heichal/royal20/Hall.jsx");
  assert.equal([...ticker.matchAll(/aria-label="הגילוי הקודם"><StepArrow2029 to="previous" ?\/>/g)].length, 2, "previous is the shared arrow, which points right");
  assert.equal([...ticker.matchAll(/aria-label="הגילוי הבא"><StepArrow2029 to="next" ?\/>/g)].length, 2, "next is the shared arrow, which points left");
  assert.match(read("src/components/experience2029/StepArrow2029.jsx"), /next: "M19 12H5m6-6-6 6 6 6", previous: "M5 12h14m-6-6 6 6-6 6"/);
  // One in the Hall. The entrance of the home page moved to its own file and says where it leads in words, without a chevron.
  assert.equal([...hall.matchAll(/<bdi dir="ltr">‹<\/bdi>/g)].length, 1);
  for (const source of [ticker, hall, read("src/components/heichal/royal20/HomeEntrance.jsx"), read("src/components/heichal/Steps2029.jsx")]) assert.doesNotMatch(source.replace(/<bdi dir="ltr">[‹›]<\/bdi>/g, ""), /[‹›]/);
});

test("the one icon owner draws the way back to the right, and its number in the site font", () => {
  const icons = read("src/components/experience2029/NavigationIcon2029.jsx");
  assert.match(icons, /back: <><path d="m15 4 6 6-6 6M21 10H10/); assert.doesNotMatch(icons, /Arial/);
});

test("no browser-default button or typed play sign: a failed post, the Dimension Five row and the cipher library", () => {
  assert.match(read("src/pages/Post2029Page.jsx"), /<button type="button" className="r29 r29-btn is-quiet" onClick=\{\(\) => setReloadTick\(n => n \+ 1\)\}>ניסיון קריאה נוסף/);
  assert.doesNotMatch(read("src/components/experience2029/DimensionFiveRow2029.jsx"), /▶/);
  assert.match(read("src/components/experience2029/LatestCipherRowSlot2029.jsx"), /library \? "cipher-latest r29" : "cipher-latest r29 r29-hall"/, "the library row stands open; the Home row keeps its place");
});
