import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { transformWithOxc } from "vite";
import { contactSourceHref } from "./contactSource2029.js";
import { publicPageShareUrl, postAddressSlug } from "../../lib/publicPostUrls.js";

const read = file => readFile(new URL(file, import.meta.url), "utf8");
const react = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
const elements = tree => !tree || typeof tree !== "object" ? [] : Array.isArray(tree)
  ? tree.flatMap(elements) : [tree, ...elements(tree.props?.children)];
const text = tree => elements(tree).flatMap(node => node.props?.children || []).filter(value => typeof value === "string").join(" ");

async function componentFixture(file, names, overrides = {}) {
  const slots = [];
  const transportCalls = [];
  let cursor = 0;
  const context = {
    React: react, Date, URL, URLSearchParams,
    window: { location: { origin: "https://preview.example" }, innerWidth: 390 },
    useEffect() {}, useMemo: get => get(), useCallback: callback => callback,
    useState(initial) { const index = cursor++; if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial;
      return [slots[index], value => { slots[index] = typeof value === "function" ? value(slots[index]) : value; }]; },
    useRef(initial) { const index = cursor++; return slots[index] ||= { current: initial }; },
    useAuth: () => ({ user: { id: "signed-in" }, isAdmin: false }),
    PUBLIC_READING_RELEASE: true, publicLaunchActionsLocked: () => true, actionAccess2029: () => ({ allowed: false }),
    contactSourceHref: value => contactSourceHref(value, "https://preview.example"),
    newInteractionId: () => "unit-correlation", copyLink: async () => false,
    track() { transportCalls.push("track"); throw new Error("blocked preview must not emit"); },
    sendContactMessage() { transportCalls.push("sendContactMessage"); throw new Error("blocked preview must not send"); },
    getMyCommunityHintStatuses() { transportCalls.push("getMyCommunityHintStatuses"); throw new Error("blocked preview must not read private hints"); },
    ...overrides,
  };
  const { code } = await transformWithOxc(await read(file), file, { jsx: { runtime: "classic" } });
  for (const match of code.matchAll(/^import (.+?) from /gm)) {
    for (const name of match[1].replace(/[{}]/g, "").split(",").map(value => value.trim()).filter(Boolean)) {
      if (!(name in context)) context[name] = name;
    }
  }
  vm.runInNewContext(code.replace(/^import[\s\S]*?;\n/gm, "").replace(/\bexport (?:default )?/g, "")
    + `\nthis.exports = { ${names.join(",")} };`, context, { filename: file });
  return { ...context.exports, transportCalls, render(fn, props) { cursor = 0; return fn(props); } };
}

test("verse ribbon renders one exact static verse with its source, no action, timers or feed consumption", async () => {
  const h = await componentFixture("./GlobalLivingRibbon2029.jsx", ["GlobalLivingRibbon2029", "ELIJAH_VERSE_2029"]);
  const tree = h.render(h.GlobalLivingRibbon2029, { feed: { error: true, rows: [{ title: "other" }] } });
  const nodes = elements(tree);
  assert.equal(h.ELIJAH_VERSE_2029.text, "הִנֵּה אָנֹכִי שֹׁלֵחַ לָכֶם אֵת אֵלִיָּה הַנָּבִיא לִפְנֵי בּוֹא יוֹם ה׳ הַגָּדוֹל וְהַנּוֹרָא");
  assert.equal(h.ELIJAH_VERSE_2029.source, "מלאכי ג׳, כג");
  assert.equal(nodes.filter(node => node.type === "button").length, 0, "the verse ribbon carries no action");
  assert.equal(nodes.filter(node => node.type === "p").length, 1);
  assert.equal(nodes.find(node => node.type === "section").props["data-ribbon-state"], "verse");
  const source = await read("./GlobalLivingRibbon2029.jsx"), css = await read("./globalLivingRibbon2029.css");
  assert.doesNotMatch(source, /setInterval|setTimeout|Marquee|useEffect|useState|useMemo/);
  assert.doesNotMatch(css, /line-clamp|text-overflow|white-space:nowrap|@keyframes|(?:^|[;{])height:52px[;}]/);
  assert.match(css, /grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css, /white-space:normal/); assert.match(css, /min-height:52px/);
  // Typography comes from the Design V2 tokens the System Frame publishes, never page-local literals.
  assert.match(css, /var\(--s29-type-lead,21px\)/); assert.match(css, /var\(--s29-type-body,18px\)/); assert.match(css, /var\(--s29-type-micro,14px\)/);
  assert.match(css, /var\(--s29-brand-gold/); assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
});

test("approved explicit forms wait for persistence and never claim success after failure", async () => {
  for (const kind of ["idea", "contact"]) for (const fails of [false,true]) {
    let ack; const pending=new Promise(resolve=>{ack=resolve}); let calls=0;
    const h=await componentFixture("../ContactGateway.jsx",["ContactForm"],{sendContactMessage:async()=>{calls++;await pending;if(fails)throw Error("synthetic unavailable");}});
    const props={kind,initialText:"synthetic",pathname:"/post/current",contactContext:{},user:{email:"owner@example.invalid"}};
    const form=h.render(h.ContactForm,props);assert.equal(calls,0);
    const submit=form.props.onSubmit({preventDefault(){}});assert.equal(calls,1);
    assert.doesNotMatch(text(h.render(h.ContactForm,props)),/קיבלנו, תודה/);ack();await submit;
    const result=text(h.render(h.ContactForm,props));
    if(fails){assert.doesNotMatch(result,/קיבלנו, תודה/);assert.match(result,/לא הצלחנו לשלוח/);}else assert.match(result,/קיבלנו, תודה/);
  }
  for(const fails of [false,true]){
    let ack;const pending=new Promise(resolve=>ack=resolve);let calls=0;
    const h=await componentFixture("../IssueReport.jsx",["IssueReport"],{persistExplicitIssueReport:async()=>{calls++;await pending;if(fails)throw Error("synthetic rejection");}});
    const props={pathname:"/number/1820",initialText:"synthetic"};const form=h.render(h.IssueReport,props);
    const submit=form.props.onSubmit({preventDefault(){}});assert.equal(calls,1);
    assert.doesNotMatch(text(h.render(h.IssueReport,props)),/הדיווח נשלח/);
    await form.props.onSubmit({preventDefault(){}});assert.equal(calls,1);ack();await submit;
    const result=text(h.render(h.IssueReport,props));
    if(fails){assert.doesNotMatch(result,/הדיווח נשלח/);assert.match(result,/לא התקבל אישור שמירה/);}else assert.match(result,/הדיווח נשלח/);
  }
});

test("a failed contact send says what happened, keeps the text and offers another try on the one send button", async () => {
  for (const kind of ["idea", "contact"]) {
    const sends = []; let mode = "fail", release;
    const h = await componentFixture("../ContactGateway.jsx", ["ContactForm"], { sendContactMessage: async payload => {
      sends.push(payload);
      if (mode === "wait") await new Promise(resolve => { release = resolve; });
      if (mode === "fail") throw Error("synthetic unavailable");
    } });
    const props = { kind, initialText: "synthetic", pathname: "/contact", contactContext: {}, user: { email: "reader@example.invalid" } };
    const view = () => h.render(h.ContactForm, props);
    const send = tree => elements(tree).find(node => node.type === "button" && node.props.type === "submit");
    const failed = tree => elements(tree).some(node => "data-contact-failed" in node.props);
    const field = tree => elements(tree).find(node => node.type === "textarea");
    const event = { preventDefault() {} };
    assert.equal(failed(view()), false); assert.equal(text(send(view())), "שליחה");
    await view().props.onSubmit(event);
    let tree = view();
    const alert = elements(tree).find(node => node.props.role === "alert");
    assert.match(text(alert), /לא הצלחנו לשלוח/); assert.match(text(alert), /לא התקבל אישור/); assert.match(text(alert), /נשאר בטופס/);
    assert.equal(field(tree).props.value, "synthetic");
    assert.equal(text(send(tree)), "ניסיון נוסף"); assert.equal(send(tree).props.disabled, false); assert.equal(sends.length, 1, "never resent on its own");
    mode = "wait";
    const pending = tree.props.onSubmit(event);
    tree = view();
    assert.equal(send(tree).props.disabled, true);
    await tree.props.onSubmit(event);
    assert.equal(sends.length, 2, "a second press while sending does nothing");
    release(); await pending;
    assert.deepEqual(sends[1], sends[0]);
    assert.match(text(view()), /קיבלנו, תודה/);
  }
  const h = await componentFixture("../ContactGateway.jsx", ["ContactForm"], { sendContactMessage: async () => { throw Error("must not send"); } });
  const props = { kind: "contact", initialText: "", pathname: "/contact", contactContext: {}, user: null };
  await h.render(h.ContactForm, props).props.onSubmit({ preventDefault() {} });
  const tree = h.render(h.ContactForm, props);
  assert.match(text(tree), /כתבו לנו כמה מילים/);
  assert.equal(elements(tree).some(node => "data-contact-failed" in node.props), false, "a missing field is not a failed send");
});

test("ordinary contact and issue forms retain their existing emitters and optional source metadata", async () => {
  for (const withSource of [false, true]) {
    const sourceHref = withSource ? "https://preview.example/post/current?page=2&token=SECRET#SECRET" : null;
    const sends = [], events = [];
    const gateway = await componentFixture("../ContactGateway.jsx", ["ContactForm", "buildContactGatewayContext"], {
      PUBLIC_READING_RELEASE: false, sendContactMessage: async payload => sends.push(payload),
    });
    const contactContext = gateway.buildContactGatewayContext({ sourceHref });
    const props = { kind: "contact", pathname: "/post/current?private=1#private", contactContext, initialText: "my note", user: { email: "reader@example.test" } };
    const form = gateway.render(gateway.ContactForm, props);
    assert.equal(elements(form).find(node => node.type === "button" && node.props.type === "submit").props.disabled, false);
    await form.props.onSubmit({ preventDefault() {} });
    assert.equal(sends.length, 1);
    assert.equal(sends[0].message, `my note\n\n[path=/post/current${withSource ? " · source=https://preview.example/post/current?page=2" : ""}]`);
    assert.match(text(gateway.render(gateway.ContactForm, props)), /קיבלנו, תודה/);

    const issue = await componentFixture("../IssueReport.jsx", ["IssueReport"], {
      // 27.11.2026: an issue report goes to the support store (persistExplicitIssueReport), never to the analytics emitter (track).
      PUBLIC_READING_RELEASE: false, persistExplicitIssueReport: async payload => { events.push(payload); }, track: () => { throw new Error("analytics must not receive an issue report"); },
    });
    const issueProps = { pathname: "/post/current?private=1#private", surface: "post", sourceHref, initialText: "my note" };
    const issueForm = issue.render(issue.IssueReport, issueProps);
    issueForm.props.onSubmit({ preventDefault() {} });
    issueForm.props.onSubmit({ preventDefault() {} });
    assert.equal(events.length, 1, "the support-store sender remains idempotent");
    assert.equal(events[0].path, "/post/current");
    assert.equal(events[0].message, "my note");
    assert.equal(events[0].source_href, withSource ? "https://preview.example/post/current?page=2" : undefined);
  }
});

test("locked public gateway does not mount private hint status or hint submission", async () => {
  const h = await componentFixture("../ContactGateway.jsx", ["ContactGateway"]);
  const tree = h.render(h.ContactGateway, { pathname: "/world" });
  assert.equal(elements(tree).some(node => typeof node.type === "function" && node.type.name === "MyCommunityHintStatusLoop"), false);
  assert.equal(elements(tree).some(node => node.type === "ReportHint"), false);
  assert.doesNotMatch(text(tree), /מצאתי רמז/);
});

test("global share follows the current public destination and suppresses personal/auth/mail routes", async () => {
  const source = await read("./SystemFrame2029.jsx");
  const start = source.indexOf("export function framePublicShareHref(");
  const helper = source.slice(start, source.indexOf("\n}", start) + 2).replace("export ", "");
  const context = { URL, URLSearchParams, publicPageShareUrl, postAddressSlug };
  vm.runInNewContext(helper, context);
  const share = context.framePublicShareHref;
  assert.equal(share({ pathname: "/post/current", search: "?page=2&method=standard&returnTo=%2F2029%2Fme&access_token=SECRET", hash: "#section-2" }, "https://sod1820.co.il/post/previous"), "https://sod1820.co.il/post/current?page=2&method=standard#section-2");
  assert.equal(share({ pathname: "/current", search: "?page=2", hash: "#section-2" }, "https://sod1820.co.il/post/current"), "https://sod1820.co.il/post/current?page=2#section-2");
  assert.equal(share({ pathname: "/community/chat", search: "?member=user%3A11111111-1111-4111-8111-111111111111", hash: "" }, "https://sod1820.co.il/community/researcher/another"), "https://sod1820.co.il/community/chat?member=user%3A11111111-1111-4111-8111-111111111111");
  for (const pathname of ["/2029/me/messages", "/community/researcher/me", "/profile", "/admin", "/2029/raziel", "/auth/callback", "/%61uth/callback", "/unsubscribe", "/credits"]) assert.equal(share({ pathname, search: "?code=SECRET", hash: "" }), null);
  assert.equal(share({ pathname: "/community/chat", search: "?claim=account" }), null);
  assert.equal(share({ pathname: "/", search: "?royal-room=heichal&lab=gematria" }), null);
  assert.equal(share({ pathname: "/world", search: "?tree=1&event=example" }), null);
  assert.equal(share({ pathname: "/", search: "?previewPath=/number/136" }), null);
});

test("More in the global dock opens ShareActions with all approved choices and keeps More/tools and Now separate", async () => {
  const source = await read("./SystemFrame2029.jsx");
  // The "עוד" branch hands its body to MorePanel2029 (the frame's own openers, the one ShareActions); run the branch as written.
  const begin = source.indexOf("    if (transientKind === TRANSIENT.MORE) {");
  const branch = source.slice(begin, source.indexOf("    if (transientKind === TRANSIENT.TOOLS)", begin));
  const { code } = await transformWithOxc(`function render(){${branch}}`, "share-branch.jsx", { jsx: { runtime: "classic" } });
  for (const royalShell of [true, false]) for (const shareOnly of [true, false]) {
    const context = { React: react, royalShell, OWNER_HALL: royalShell, openShare() {}, openPalace() {}, sidebarCollapsed: false, toggleRail() {}, transientKind: "more", TRANSIENT: { MORE: "more" }, transient: { payload: { shareOnly } },
      common: {}, PanelShell: "PanelShell", MorePanel2029: "MorePanel2029", NavigationIcon2029: "NavigationIcon2029", UserAvatar2029: "UserAvatar2029", inspectTarget: null, pageContext: null,
      activeToolDock: null, shareHref: "https://sod1820.co.il/post/current", surface: "post", title: "Current", openAction() {}, openTools() {}, openSiteSearch() {},
      openWorkspace() {}, setTransient() {}, go() {}, setSystemDockMode() {}, user: null, profile: null,
      // The "עוד" panel also renders the administrator's list of still-closed destinations (#1214). This fixture is an ordinary visitor.
      isAdmin: false,
      // "פעולות" and "כלים" closed · בבנייה (ZURIEL 11.11.2026): the frame passes the site_flags state of each to the panel.
      actionsFeature: { blocked: true }, toolsFeature: { blocked: true },
      // the gimatria shortcut and the research indicator of the expanding bar (preview 19.11)
      openGimatria() {}, numberLocked: false, expansionActivity: null };
    vm.runInNewContext(code, context);
    const tree = context.render(), more = elements(tree).find(node => node.type === "MorePanel2029");
    assert.equal(tree.props.title, shareOnly ? "שיתוף העמוד" : "עוד");
    assert.equal(more.props.shareOnly, shareOnly);
    assert.equal(more.props.royal, royalShell);
    assert.equal(more.props.onShare, context.openShare);
    assert.equal(more.props.onPalace, context.openPalace);
    assert.equal(more.props.onPinRail, context.toggleRail);
    assert.equal(more.props.railPinned, true);
    // The branch runs in its own realm: compare plain values.
    // ZURIEL 18.11.2026: the frame no longer hands its static shell title ("Current" here, "פוסט" live) to the share; ShareActions uses the
    // page's own SEO title once that page applied it (src/lib/share.js pageOwnShareTitle), so the words name the same item as the link.
    assert.equal(JSON.stringify(more.props.share), JSON.stringify({ href: context.shareHref, type: "post", surface: "post" }));
    assert.equal(more.props.isAdmin, false);
    assert.equal(more.props.actionsBuilding, true); assert.equal(more.props.toolsBuilding, true);
  }
  // Inside the panel: the one ShareActions with every approved channel on the exact URL, and the tools tile only in the full panel.
  const panel = await read("./MorePanel2029.jsx");
  // ZURIEL 19.11.2026: the same ShareActions also carries what a page sent (shareActionProps: url = share.href), in its royal presentation.
  assert.match(panel, /<ShareActions channels=\{\["native", "whatsapp", "telegram", "facebook", "copy"\]\} force \{\.\.\.shareActionProps\(share\)\} variant="royal" \/>/);
  assert.match(panel, /return \{ \.\.\.rest, url: href, sourceSurface: share\.sourceSurface \|\| surface \};/);
  assert.match(panel, /\{!shareOnly \? <>[\s\S]*title="כלים"[\s\S]*<\/> : null\}[\s\S]*<ShareActions/);
  assert.match(source, /const openShare = useCallback\(\(\) => openTransient\(TRANSIENT\.MORE, \{ shareOnly: true \}\)/);
  assert.match(source, /<GlobalLivingRibbon2029 \/>/);
  assert.match(source, /sourceHref: contactSourceHref\(location\)/);
  // afterContent (ZURIEL 16.11.2026, readable content first): away from the Home the feed's background reads wait for the page's content.
  assert.match(source, /const discoveries = surface !== "control" && !worldLocked;/);
  assert.equal((source.match(/useSystemFeed2029\(/g) || []).length, 1);
  assert.match(source, /const feed = useSystemFeed2029\(\{ discoveries, enabled: surface !== "control", nowOpen: transient\?\.kind === TRANSIENT\.ATTENTION, homeStrip: chatStory \|\| \(surface === "home" \&\& !\(corePublicViewer \&\& worldLocked\)\), afterContent: surface !== "home" \}\)/);
  assert.match(source, /const chatStory = storyStage >= 3 \&\& location.pathname === "\/community\/chat" \&\& !worldLocked/);
  assert.match(source, /const storyStage = import.meta.env.DEV \? .* : 0/);
  assert.match(source, /data-command-mode="tool"[\s\S]*activeToolDock\.actions\.slice\(0, 2\)[\s\S]*activeToolDock\.actions\.slice\(2, 4\)/);
  // ZURIEL 19.11.2026 (one expanding bar, preview): sharing has its own More tile (openShare, the share-only panel above) and "עוד" holds actions,
  // tools, search, the personal area and the gimatria shortcut; test/dock-more-2029.test.mjs pins the five-control order.
  assert.match(source, /onClick=\{openMore\}[^>]*aria-label="עוד · פעולות, כלים, חיפוש ואזור אישי"/);
  assert.match(source, /className="sod29-dock-gimatria" onClick=\{openGimatria\}/);
});
