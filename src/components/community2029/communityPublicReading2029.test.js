import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { transformWithOxc } from "vite";
import { fetchCommunityThreadTotals, normalizeCommunityThreadFocus, legacyLikeCount } from "../../lib/community/communityArchive.js";
import { communityAccountReturnHref, communityChatHref, communityPersonReturnHref, communityReadingReturnHref } from "../../lib/community/communityPersonNavigation.js";
import { MESSAGE_FORMAT_PREFIX, plainMessageText, parseMessageFormatting, encodeMessageFormatting } from "../../lib/community/messageFormatting.js";
import { whatsappRuns } from "../../lib/community/whatsappFormatting2029.js";
import { splitMessageLinks, messageLinkPreviews } from "../../lib/community/messageLinks.js";
import { splitMessageNumbers } from "../../lib/community/messageNumbers.js";
import { numberPageHref } from "../../lib/research/numberPageAddress.js";
import { readGuestName } from "../../lib/community/communityGuestApi.js";
import { reviewedCommunityAccountId } from "../../lib/community/communityCanonicalIdentity2029.js";
import { communityShareOwnWords } from "../../lib/community/communityShareHandoff.js";
import { publicSpeakerName } from "../../lib/publicIdentity.js";

// Execute the actual component and effect bodies with isolated hooks/transports.
// This is a focused unit harness, not a browser or a replacement authorization model.
async function harness(file, names, overrides = {}) {
  const slots = [], pending = [];
  let cursor = 0;
  const slot = () => slots[cursor++] ||= {};
  const same = (a, b) => a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const effect = (run, deps) => {
    const current = slot();
    if (!same(current.deps, deps)) {
      current.deps = deps;
      pending.push(() => { current.cleanup?.(); current.cleanup = run(); });
    }
  };
  const useState = initial => {
    const current = slot();
    if (!("value" in current)) current.value = typeof initial === "function" ? initial() : initial;
    return [current.value, next => { current.value = typeof next === "function" ? next(current.value) : next; }];
  };
  const useMemo = (get, deps) => {
    const current = slot();
    if (!same(current.deps, deps)) { current.deps = deps; current.value = get(); }
    return current.value;
  };
  const location = new URL("https://preview.example/community/chat");
  const context = {
    Intl, URL, URLSearchParams, AbortController, AbortSignal, Set, Map,
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    window: { location, addEventListener() {}, removeEventListener() {} },
    document: { hidden: false, createElement: () => ({}), querySelector: () => null, getElementById: () => null, addEventListener() {}, removeEventListener() {} },
    React: { lazy: () => "LazyComponent", createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) },
    useState, useMemo, useCallback: (callback, deps) => useMemo(() => callback, deps),
    useRef: value => { const current = slot(); return current.ref ||= { current: value }; },
    useEffect: effect, useLayoutEffect: effect, useId: () => "unit-id", lazy: () => "LazyComponent",
    useAuth: () => ({ user: { id: "account" }, isAdmin: false, loading: false }),
    useCommunityReadingPosition2029: () => ({ resume: null, updates: {}, error: false }),
    useCommunityDraft2029: () => { const [draft, setDraft] = useState(""); const [replyTo, setReplyTo] = useState(null); return { draft, setDraft, replyTo, setReplyTo, status: "idle", clear() { setDraft(""); setReplyTo(null); }, setHasFiles() {} }; },
    publicLaunchActionsLocked: isAdmin => isAdmin !== true, actionAccess2029: (id, auth) => ({ allowed: Boolean(id) && auth.isAdmin === true }),
    communityActionsLocked: isAdmin => isAdmin !== true,
    PUBLIC_READING_PRODUCTION_ARTIFACT: false,
    useRoyalDialog2029() {}, // the keyboard and focus of the member card, proven in a browser: test/one-dialog-337.browser.mjs
    use2029Palette: () => ({}), useLocation: () => location,
    useSearchParams: () => [new URLSearchParams(location.search)], useNavigate: () => () => {},
    publicStats: { messages: 1 }, normalizeCommunityThreadFocus, legacyLikeCount,
    // Pure helpers the components call while rendering/normalizing (guest name memory #1243, reviewed account link 59694e8bb);
    // the real implementations run, never opaque placeholders.
    readGuestName, reviewedCommunityAccountId, publicSpeakerName,
    UUID_PATTERN: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    communityAccountReturnHref, communityChatHref, communityPersonReturnHref, communityReadingReturnHref, personalMessagesReturnHref: () => null,
    writerPersonalHref: module => `/2029/me/${module}`,
    useCommunityMessageActions2029: () => ({ items: {}, patches: {}, register() {} }),
    canonicalCommunityAuthorKey: value => value, useCommunityTyping2029: () => ({ typingPeople: { names: [], anonymous: 0 }, notifyTyping() {} }),
    fetchGuestUnreviewed: async () => [], typingLabel: people => people.names.length || people.anonymous ? "x" : "",
    fetchTreeHints: async () => [], setTreeHint: async () => {}, parseTreeHintNumbers: () => [],
    // On-demand load (S-64): the harness treats the visitor as engaged, so these decoration reads run as before; the timers are inert here.
    useEngagedOrDwell: () => true, visibleInterval: () => () => {},
    pingCommunityPresence: async () => {}, fetchCommunityPresenceOnline: async () => [], fetchCommunityStaffIds: async () => [], fetchCommunityVerifiedIds: async () => [], COMMUNITY_PRESENCE_PING_MS: 45000,
    fetchCommunityArchivePage: async () => ({ rows: [], nextOffset: 0, count: 0 }),
    fetchLinkedAccountProfiles: async () => ({}), fetchCommunityReplyCounts: async () => ({}),
    fetchCommunityThreadTotals: async () => ({}),
    startCommunityRefresh: () => () => {}, applySeo() {}, restoreCommunityScrollAnchor() {}, focusCommunityReplyToggle() {},
    ...overrides,
  };
  const source = await readFile(new URL(file, import.meta.url), "utf8");
  const { code } = await transformWithOxc(source, file.endsWith(".jsx") ? file : `${file}.js`, { jsx: { runtime: "classic" } });
  // Unused imported components remain opaque element types. Only the requested
  // component is executed; its side effects must go through the explicit spies.
  for (const match of code.matchAll(/^import (.+?) from /gm)) {
    for (const name of match[1].replace(/[{}]/g, "").split(",").map(value => value.trim()).filter(Boolean)) {
      if (!(name in context)) context[name] = name;
    }
  }
  const body = code.replace(/^export\s*\{[^}]*\}\s*from[^;]+;\n/gm, "").replace(/^import[\s\S]*?;\n/gm, "").replace(/\bexport (?:default )?/g, "")
    .replace(/import\.meta\.env/g, "({})");
  vm.runInNewContext(`${body}\nthis.result = { ${names.join(",")} };`, context, { filename: file });
  return {
    ...context.result, location,
    render(fn, props) { cursor = 0; return fn(props); },
    async flush() { while (pending.length) pending.shift()(); await Promise.resolve(); await Promise.resolve(); },
  };
}

function elements(tree) {
  if (!tree || typeof tree !== "object") return [];
  if (Array.isArray(tree)) return tree.flatMap(elements);
  return [tree, ...elements(tree.props?.children)];
}
const row = { id: "11111111-1111-4111-8111-111111111111", origin: "openweb", body: "public", reactions: { likes: 7 } };
// The general feed container is "sod29-community-feed", plus "is-initial-loading" while the first page reserves its screen
// (CLS fix cd2a91975, #1223). Exactly these two class strings are the feed; anything else is not.
const isGeneralFeed = node => ["sod29-community-feed", "sod29-community-feed is-initial-loading"].includes(node.props?.className);

test("public read mounts the feed while its composer/account widgets stay unmounted; admin keeps compact composer", async () => {
  for (const [user, isAdmin] of [[null, false], [{ id: "account" }, false], [{ id: "admin" }, true]]) {
    const h = await harness("./CommunityLive2029.jsx", ["CommunityLive2029", "LiveLike"], {
      useAuth: () => ({ user, profile: {}, isAdmin }),
    });
    const tree = elements(h.render(h.CommunityLive2029, {}));
    const composer = tree.find(node => node.props?.className === "sod29-community-composer");
    assert.equal(Boolean(composer), isAdmin);
    if (isAdmin) assert.equal(composer.props["data-compact"], true);
    assert.equal(tree.some(node => node.type === "CommunitySignIn"), isAdmin);
    assert.ok(tree.some(isGeneralFeed));
    const likes = elements(h.render(h.LiveLike, { row }));
    assert.equal(likes.some(node => node.type === "ReactionBar"), isAdmin);
  }
});

test("a malformed exact thread request does not read or display the general feed", async () => {
  let feedReads = 0;
  const h = await harness("./CommunityLive2029.jsx", ["CommunityLive2029"], { communityShareOwnWords,
    fetchCommunityArchivePage: async () => { feedReads++; return { rows: [], nextOffset: 0 }; },
  });
  h.location.search = "?thread=missing&reply=private";
  h.render(h.CommunityLive2029, {}); await h.flush();
  const tree = elements(h.render(h.CommunityLive2029, {}));
  assert.equal(feedReads, 0);
  assert.equal(tree.some(isGeneralFeed), false);
  assert.ok(tree.some(node => node.props?.title === "השיחה אינה זמינה"));
});

test("retrying an unavailable deep reply repeats the exact parent/child lookup", async () => {
  const child = "22222222-2222-4222-8222-222222222222", calls = [];
  const h = await harness("./CommunityLive2029.jsx", ["LiveThread"], {
    fetchCommunityReply: async (parent, id) => { calls.push([parent, id]); return null; },
    fetchCommunityReplies: () => { throw new Error("must not substitute other replies"); },
  });
  const props = { row, accountProfiles: {}, replyCounts: {}, onRepliesLoaded() {}, focusPath: [row.id, child] };
  h.render(h.LiveThread, props); await h.flush();
  const retry = elements(h.render(h.LiveThread, props)).find(node => node.type === "button" && node.props.children.includes("ניסיון נוסף"));
  assert.ok(retry); retry.props.onClick();
  h.render(h.LiveThread, props); await h.flush();
  assert.deepEqual(calls, [[row.id, child], [row.id, child]]);
});

test("public message actions never request ownership or mutate even for a signed-in account", async () => {
  const calls = [];
  const h = await harness("./useCommunityMessageActions2029.js", ["useCommunityMessageActions2029"], {
    fetchCommunityMessageActions: async () => { calls.push("permission"); return { state: "ready", items: {} }; },
    editCommunityMessage: async () => { calls.push("edit"); }, deleteCommunityMessage: async () => { calls.push("delete"); },
  });
  h.render(h.useCommunityMessageActions2029, [row]); await h.flush();
  const actions = h.render(h.useCommunityMessageActions2029, [row]); await h.flush();
  assert.equal(actions.principalKey, null);
  assert.equal((await actions.mutate("edit", row, "changed")).state, "unavailable");
  assert.equal((await actions.mutate("delete", row)).state, "unavailable");
  assert.deepEqual(calls, []);
});

test("public old-chat anchor has neither OpenWeb launcher/SSO nor a same-domain escape link", async () => {
  let sso = 0;
  const h = await harness("./LegacyOpenWebChat2029.jsx", ["LegacyOpenWebChat2029"], { useOpenWeb: () => { sso++; } });
  h.location.hash = "#legacy-chat";
  const tree = elements(h.render(h.LegacyOpenWebChat2029, {})); await h.flush();
  assert.equal(sso, 0);
  assert.equal(tree.some(node => typeof node.type === "function" && node.type.name === "OpenWebConversation"), false);
  assert.ok(tree.some(node => node.props?.["data-openweb-loaded"] === "false"));
  assert.ok(tree.filter(node => node.type === "a").every(node => node.props.href.startsWith("#")));
});

test("public profile avatar and notifications do not probe private account capability", async () => {
  const forbidden = () => { throw new Error("private account read under the public lock"); };
  const avatar = await harness("../contributor2029/QuickProfileAvatar2029.jsx", ["QuickProfileAvatar2029"], {
    writerSelfRequest: forbidden, supabase: { auth: { getUser: forbidden } },
  });
  assert.equal(avatar.render(avatar.QuickProfileAvatar2029, { view: { communityAuthorKey: row.id } }), null);
  await avatar.flush();
  const account = await harness("./CommunitySignedInControls2029.jsx", ["CommunitySignedInControls2029"], {
    communityAccountReturnHref: () => "/community/chat", supabase: { auth: { getUser: forbidden } }, getUnreadCount: forbidden,
  });
  assert.equal(account.render(account.CommunitySignedInControls2029, {}), null);
  await account.flush();
});

test("public contributor admits only the scoped Follow while inbox stays closed and overview reads continue", async () => {
  let overviewReads = 0;
  const interactions = [];
  const h = await harness("../contributor2029/ContributorActionsController2029.jsx", ["ContributorActionsController2029"], {
    use2029Shell: () => ({}), contributorInteraction: async (key, options) => {
      interactions.push({ key, userId: options.userId });
      return { state: "ready", followTopic: "author:Public Writer", message: "ready", owner: false };
    },
    fetchContributorOverview: async () => { overviewReads++; return { state: "unavailable" }; },
  });
  const props = { view: { canonicalHref: "/community/researcher/public", profile: { name: "Public" } } };
  h.render(h.ContributorActionsController2029, props); await h.flush();
  const tree = elements(h.render(h.ContributorActionsController2029, props));
  assert.equal(overviewReads, 1);
  assert.deepEqual(interactions, [{ key: "public", userId: null }]);
  const follow = tree.filter(node => node.type === "WatchButton");
  assert.equal(follow.length, 1);
  assert.equal(follow[0].props.topic, "author:Public Writer");
  assert.equal(follow[0].props.source, "writer-2029");
  assert.equal(follow[0].props.noPush, true);
  assert.equal(tree.some(node => node.props?.children?.includes("שליחת הודעה לכותב")), false);
  assert.equal(tree.find(node => node.type === "ContributorMessageDialog2029").props.open, false);
});

test("public contributor reading does not save, mark history or expose personal summaries; admin keeps existing actions", async () => {
  for (const isAdmin of [false, true]) {
    const writes = [];
    const h = await harness("../contributor2029/ContributorReadingController2029.jsx", ["useContributorReading2029"], {
      useAuth: () => ({ user: { id: "account" }, isAdmin }), use2029Shell: () => ({}),
      useResearch: () => ({ saved: [], saveItem: () => { writes.push("save"); return true; },
        logHistory: () => writes.push("history"), updateResearchContext: () => writes.push("context") }),
      writerFeaturedItems: () => [], writerReadingProjection: () => ({ savedCount: 1, resume: { href: "/private" } }),
      writerReadingEntity: item => ({ ref: item.id, type: "post", title: "Public", link: item.href, metadata: {} }),
    });
    const reading = h.render(h.useContributorReading2029, { canonicalHref: "/community/researcher/public", profile: { name: "Public" } });
    const actions = reading.actions({ id: "public-post", href: "/post/public" });
    assert.equal(typeof actions.props.onSave === "function", isAdmin);
    actions.props.onResume();
    actions.props.onSave?.();
    assert.equal(writes.length, isAdmin ? 3 : 0);
    assert.equal(elements(reading.header).some(node => node.type === "WriterReadingSummary2029"), isAdmin);
  }
});

test("the thread total counts the public root and all descendants returned by the existing reader", async () => {
  const reply = "22222222-2222-4222-8222-222222222222";
  const nested = "33333333-3333-4333-8333-333333333333";
  const client = { rpc(name, { p_cursors }) {
    assert.equal(name, "community_thread_updates");
    assert.deepEqual(p_cursors, [{ root_id: row.id, message_id: row.id, created_at: "0001-01-01T00:00:00Z" }]);
    return { select: async () => ({ data: [{ root_id: row.id, new_count: 5, first_reply_id: nested, first_path: [row.id, reply, nested] }] }) };
  } };
  assert.deepEqual(await fetchCommunityThreadTotals([row, { id: reply, parentId: row.id }, { id: nested, isDeleted: true }], { client }), { [row.id]: 6 });
});

test("a long message expands in place and a direct message link opens its full text", async () => {
  const h = await harness("./CommunityLive2029.jsx", ["LiveMessage"], { plainMessageText, communityMessageShareUrl: () => null });
  const longRow = { ...row, body: "משפט ארוך. ".repeat(120) };
  const render = focused => elements(h.render(h.LiveMessage, { row: longRow, focused }));
  const toggle = nodes => nodes.find(node => node.props?.["aria-controls"] === "unit-id" && node.type === "button");
  let nodes = render(false);
  assert.equal(toggle(nodes).props["aria-expanded"], false);
  const previewText = nodes.find(node => node.props?.className === "sod29-community-body").props.children[0];
  assert.equal(previewText.type, "MessageNumbersText", "the collapsed preview keeps its numbers clickable");
  assert.ok(previewText.props.text.endsWith("…"));
  assert.equal(nodes.some(node => node.type === "CommunityMessageContent"), false);
  toggle(nodes).props.onClick();
  nodes = render(false);
  assert.equal(toggle(nodes).props["aria-expanded"], true);
  assert.equal(nodes.find(node => node.type === "CommunityMessageContent").props.text, longRow.body);
  toggle(nodes).props.onClick();
  nodes = render(true);
  assert.equal(toggle(nodes), undefined);
  assert.equal(nodes.find(node => node.type === "CommunityMessageContent").props.text, longRow.body);
});

test("a number written in a message opens the existing Number capability in place; dates stay text and styled runs stay styled", async () => {
  const opened = [];
  const h = await harness("./CommunityMessageContent.jsx", ["CommunityMessageContent", "MessageNumber", "MessageNumbersText"], {
    parseMessageFormatting, MESSAGE_FORMAT_PREFIX, whatsappRuns, splitMessageLinks, messageLinkPreviews, splitMessageNumbers, numberPageHref,
    use2029Shell: () => ({ openNumber: target => opened.push(target) }), use2029Palette: () => ({ warmAccent: "#aa8800", accentText: "#0044aa" }),
  });
  const textOf = node => elements(node).filter(item => typeof item === "string");
  const tree = elements(h.render(h.CommunityMessageContent, { text: "השמאל גנבו הבחירות מיד הימין = 1237 ב-10.11.2026 בשעה 14:33" }));
  const numbers = tree.filter(node => node.type === h.MessageNumber);
  assert.equal(JSON.stringify(numbers.map(node => node.props.value)), "[1237]", "only the integer is a number: the date and the time stay text");
  const styled = encodeMessageFormatting([{ type: "text", text: "סכום " }, { type: "bold", children: [{ type: "text", text: "1,158" }] }, { type: "text", text: " ושישים" }]);
  const styledNumber = elements(h.render(h.CommunityMessageContent, { text: styled })).find(node => node.type === h.MessageNumber);
  assert.equal(styledNumber.props.value, 1158);
  assert.ok(elements(styledNumber.props.children).some(node => node.type === "strong"), "the bold run is kept inside the number link");
  assert.equal(elements(h.render(h.CommunityMessageContent, { text: styled, previewsOnly: true })).some(node => node.type === h.MessageNumber), false, "a draft preview links nothing");

  const collapsed = elements(h.render(h.MessageNumbersText, { text: "תעל=812 בנימין=812 ב-10.11.2026…" }));
  assert.equal(JSON.stringify(collapsed.filter(node => node.type === h.MessageNumber).map(node => node.props.value)), "[812,812]", "a collapsed preview links its numbers and never its dates");
  const link = elements(h.render(h.MessageNumber, { value: 1237, children: "1237" })).find(node => node.type === "a");
  assert.equal(link.props.href, numberPageHref(1237));
  assert.equal(link.props["data-community-number"], 1237);
  let prevented = 0;
  const click = extra => link.props.onClick({ button: 0, preventDefault() { prevented++; }, ...extra });
  click();
  assert.equal(prevented, 1);
  // The component runs in its own VM realm, so compare the plain data rather than object identity.
  assert.equal(JSON.stringify(opened), JSON.stringify([{ id: "1237", type: "number", label: "1237", href: numberPageHref(1237) }]));
  for (const extra of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) click(extra);
  assert.equal(prevented, 1, "a modified or non-primary click keeps the ordinary link");
  assert.equal(opened.length, 1);
  const plain = await harness("./CommunityMessageContent.jsx", ["MessageNumber"], { numberPageHref, use2029Shell: () => ({}) });
  const fallback = elements(plain.render(plain.MessageNumber, { value: 848, children: "848" })).find(node => node.type === "a");
  let fallbackPrevented = false; fallback.props.onClick({ button: 0, preventDefault() { fallbackPrevented = true; } });
  assert.equal(fallbackPrevented, false, "without the in-place opener the address itself is followed");
  assert.equal(fallback.props.href, numberPageHref(848));
});

test("the collapsed preview never turns a number inside a web address, a date or a telephone number into a Number link", async () => {
  const message = await harness("./CommunityLive2029.jsx", ["LiveMessage"], { plainMessageText, communityMessageShareUrl: () => null });
  const content = await harness("./CommunityMessageContent.jsx", ["MessageNumbersText", "MessageNumber"], { whatsappRuns, splitMessageNumbers, numberPageHref, use2029Shell: () => ({}) });
  const body = "ראו https://example.com/p?id=1237 וגם www.example.com/a?x=55 וגם example.com?id=77 ובתאריך 12–11–2026 ובטלפון 050 123 4567 ובמספר 848 ובשנת 2026. "
    + "משפט ארוך. ".repeat(120);
  const nodes = elements(message.render(message.LiveMessage, { row: { ...row, body }, focused: false }));
  const previewText = nodes.find(node => node.props?.className === "sod29-community-body").props.children[0];
  assert.equal(previewText.type, "MessageNumbersText");
  for (const kept of ["id=1237", "x=55", "id=77", "12–11–2026", "050 123 4567"]) assert.ok(previewText.props.text.includes(kept), `the preview still shows ${kept}`);
  const linked = elements(content.render(content.MessageNumbersText, { text: previewText.props.text })).filter(node => node.type === content.MessageNumber).map(node => node.props.value);
  assert.equal(JSON.stringify(linked), "[848,2026]", "only the two plain numbers are links");
});

test("all default community reads use the anonymous client in the read profile and retain ordinary-build behavior", async () => {
  for (const readOnly of [true, false]) {
    const calls = [];
    const client = label => ({
      rpc(name, args) {
        calls.push([label, name]);
        const data = name === "community_reply_counts" ? args.p_ids.map(parent_id => ({ parent_id, reply_count: 0 }))
          : name === "community_message_context" ? [{ id: row.id, parent_id: null, origin: "openweb", body: "Public" }] : [];
        const result = { data, error: null };
        return { select: async () => result, then: (resolve, reject) => Promise.resolve(result).then(resolve, reject) };
      },
      from(table) {
        calls.push([label, table]);
        const query = {};
        for (const method of ["select", "eq", "in", "is", "not", "neq", "or", "order", "limit", "range"]) query[method] = () => query;
        query.then = (resolve, reject) => Promise.resolve({ data: [], error: null, count: 0 }).then(resolve, reject);
        return query;
      },
    });
    const anonymous = client("anonymous");
    const h = await harness("../../lib/community/communityArchive.js", ["fetchCommunityArchivePage", "fetchCommunityThread", "fetchCommunityReplies", "fetchCommunityReplyCounts", "fetchCommunityAuthorPage", "fetchCommunityAuthorSummary", "fetchLinkedAccountProfiles"], {
      PUBLIC_LAUNCH_READ_ONLY_PREVIEW: readOnly, supabase: client("session"), getPublicResearchClient: () => anonymous,
    });
    await h.fetchCommunityArchivePage(); await h.fetchCommunityThread(row.id);
    await h.fetchCommunityReplies(row.id); await h.fetchCommunityReplyCounts([row.id]);
    await h.fetchCommunityAuthorPage("4cd9c034-0464-4600-a35d-7156f0584d9b");
    await h.fetchCommunityAuthorSummary("4cd9c034-0464-4600-a35d-7156f0584d9b");
    await h.fetchLinkedAccountProfiles();
    assert.ok(calls.length >= 7);
    assert.ok(calls.every(([label]) => label === (readOnly ? "anonymous" : "session")));
  }
});


test("the old chat is closed by default (ZURIEL 8.11.2026: it feels heavy on the page) and opens only on an explicit click", async () => {
  const h = await harness("./LegacyOpenWebChat2029.jsx", ["LegacyOpenWebChat2029"], {
    PUBLIC_READING_PRODUCTION_ARTIFACT: true,
  });
  let tree = elements(h.render(h.LegacyOpenWebChat2029, {}));
  assert.ok(tree.some(node => node.props?.["data-openweb-loaded"] === "false"));
  assert.equal(tree.some(node => typeof node.type === "function" && node.type.name === "OpenWebConversation"), false);
  const open = tree.find(node => node.type === "button" && node.props.className === "sod29-legacy-chat-open");
  assert.ok(open);
  open.props.onClick();
  tree = elements(h.render(h.LegacyOpenWebChat2029, {}));
  assert.ok(tree.some(node => node.props?.["data-openweb-loaded"] === "true"));
  assert.ok(tree.some(node => typeof node.type === "function" && node.type.name === "OpenWebConversation"));
});
test("a direct #legacy-chat link still opens the old chat immediately", async () => {
  const h = await harness("./LegacyOpenWebChat2029.jsx", ["LegacyOpenWebChat2029"], {
    PUBLIC_READING_PRODUCTION_ARTIFACT: true,
  });
  h.location.hash = "#legacy-chat";
  const tree = elements(h.render(h.LegacyOpenWebChat2029, {})); await h.flush();
  assert.ok(tree.some(node => node.props?.["data-openweb-loaded"] === "true"));
  assert.ok(tree.some(node => typeof node.type === "function" && node.type.name === "OpenWebConversation"));
});

test("restored production artifact reuses the existing ordinary-member composer", async () => {
  const h = await harness("./CommunityLive2029.jsx", ["CommunityLive2029"], { communityShareOwnWords,
    PUBLIC_READING_PRODUCTION_ARTIFACT: true, actionAccess2029: id => ({ allowed: id.startsWith("community.") }),
  });
  const tree = elements(h.render(h.CommunityLive2029, {}));
  assert.ok(tree.some(node => node.props?.id === "community-live-draft"));
  assert.ok(tree.some(node => node.type === "CommunitySignIn"));
});

test('leaf replies never advertise a speculative expand button and can appear after a later public refresh', async () => {
  let count=0,reads=0;
  const h=await harness('./CommunityLive2029.jsx',['LiveThread'],{fetchCommunityReplies:async()=>{reads++;return{rows:count?[{...row,id:'22222222-2222-4222-8222-222222222222'}]:[],count,nextOffset:count}}});
  const props={row,accountProfiles:{},replyCounts:{},onRepliesLoaded(){},ancestors:['root'],refreshToken:0};
  let tree=elements(h.render(h.LiveThread,props));assert.equal(tree.filter(n=>n.type?.name==='ReplyToggle').length,0);
  await h.flush();tree=elements(h.render(h.LiveThread,props));assert.equal(tree.filter(n=>n.type?.name==='ReplyToggle').length,0);assert.equal(reads,1);
  count=1;h.render(h.LiveThread,{...props,refreshToken:1});await h.flush();tree=elements(h.render(h.LiveThread,{...props,refreshToken:1}));assert.equal(tree.filter(n=>n.type?.name==='ReplyToggle').length,1);assert.equal(reads,2);
});

test('partial replies offer exactly remaining messages; a complete branch offers only close and cached reopen',async()=>{
  let reads=0;
  const children=['22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333','44444444-4444-4444-8444-444444444444'].map(id=>({...row,id}));
  const {mergeCommunityRefreshRows}=await import('../../lib/community/communityRefresh.js');
  const h=await harness('./CommunityLive2029.jsx',['LiveThread'],{captureCommunityScrollAnchor:()=>null,mergeCommunityRefreshRows,fetchCommunityReplies:async(_id,args)=>{reads++;const items=args.offset?children.slice(2):children.slice(0,2);return{rows:items,count:3,nextOffset:args.offset+items.length}}});
  const props={row,accountProfiles:{},replyCounts:{},onRepliesLoaded(){},refreshToken:0,threadTotal:6};
  h.render(h.LiveThread,props);await h.flush();let tree=elements(h.render(h.LiveThread,props));let more=tree.find(n=>n.props?.className==='sod29-community-more-replies');assert.ok(more);assert.ok(more.props.children.includes('תגובה נוספת אחת'));
  await more.props.onClick();await h.flush();tree=elements(h.render(h.LiveThread,props));assert.equal(tree.filter(n=>n.props?.className==='sod29-community-more-replies').length,0);
  const close=tree.find(n=>n.type?.name==='ReplyToggle');
  assert.equal(close.props.count,5);
  assert.equal(close.props.expanded,true);
  close.props.onClick();
  tree=elements(h.render(h.LiveThread,props));
  const open=tree.find(n=>n.type?.name==='ReplyToggle');
  assert.equal(open.props.expanded,false);
  assert.equal(open.props.count,5);
  open.props.onClick();
  await h.flush();
  assert.equal(reads,2,'reopen uses the already completed public page');
});

test('one reply toggle keeps the count across both states and includes an accessible new-reply indicator',async()=>{
  const h=await harness('./CommunityLive2029.jsx',['ReplyToggle'],{});
  const props={count:2,expanded:false,childrenId:'replies',newReplies:1,onClick(){}};
  const closed=h.render(h.ReplyToggle,props);
  const opened=h.render(h.ReplyToggle,{...props,expanded:true});
  assert.equal(closed.props['aria-label'],'2 תגובות, תגובה חדשה');
  assert.equal(closed.props['aria-expanded'],false);
  assert.equal(opened.props['aria-expanded'],true);
  assert.equal(opened.props['aria-label'],closed.props['aria-label']);
  assert.equal(elements(opened).filter(n=>n.type==='button').length,1);
});

test('canonical UserBadge keeps opt-in fallbacks colorful while real images and ordinary callers retain priority',async()=>{
  const {displayAvatarUrl,writerAvatarStyle}=await import('../../lib/avatar.js');
  const h=await harness('../UserBadge.jsx',['UserBadge'],{displayAvatarUrl,writerAvatarStyle});
  const props={name:'כותב',avatarOnly:true,colorfulFallback:true,fallbackSeed:'stable-public-writer',avatarUrl:'https://images.example.invalid/own.jpg'};
  let tree=h.render(h.UserBadge,props);assert.equal(tree.props['data-avatar-state'],'image');assert.equal(tree.props['data-avatar-treatment'],'color');
  elements(tree).find(n=>n.type==='img').props.onError();tree=h.render(h.UserBadge,props);assert.equal(tree.props['data-avatar-state'],'fallback');assert.ok(tree.props.style['--user-badge-fallback-ink']);
  tree=h.render(h.UserBadge,{...props,avatarUrl:'https://images.example.invalid/replacement.jpg'});assert.equal(tree.props['data-avatar-state'],'image');
  tree=h.render(h.UserBadge,{name:'historical',avatarOnly:true,fallbackImage:'/community-avatars/090688eb8d8b7febc9c3.jpg'});assert.equal(tree.props['data-avatar-state'],'image');
  tree=h.render(h.UserBadge,{name:'unsafe',avatarOnly:true,fallbackImage:'/community-avatars/../../private.svg'});assert.equal(tree.props['data-avatar-state'],'fallback');
  tree=h.render(h.UserBadge,{name:'ordinary',avatarOnly:true});assert.equal(tree.props['data-avatar-treatment'],undefined);assert.equal(tree.props.style['--user-badge-fallback-ink'],undefined);
});

test("only registered members can submit a Community reply, guests get sign-in and keep a draft", async () => {
  const reply = { id: "11111111-1111-4111-8111-111111111111" };
  for (const [user, guest] of [[null, true], [{ id: "anonymous", is_anonymous: true }, true], [{ id: "account" }, false]]) {
    const h = await harness("./CommunityLive2029.jsx", ["CommunityLive2029"], { communityShareOwnWords,
      PUBLIC_READING_PRODUCTION_ARTIFACT: true, actionAccess2029: id => ({ allowed: id.startsWith("community.") }), plainMessageText: value => value,
      useAuth: () => ({ user, profile: {}, isAdmin: false, loading: false, verified: Boolean(user) }),
      useCommunityDraft2029: () => ({ draft: "שלום", setDraft() {}, replyTo: reply, setReplyTo() {}, status: "idle", clear() {}, setHasFiles() {}, reattach: false }),
    });
    const tree = elements(h.render(h.CommunityLive2029, {}));
    const primary = tree.find(node => node.props?.className === "sod29-community-primary");
    assert.equal(Boolean(primary), !guest);
    if (primary) assert.equal(Boolean(primary.props.disabled), false);
    assert.equal(tree.some(node => node.props?.["data-guest-publish"] === "true"), false);
    assert.equal(tree.some(node => node.props?.["data-guest-join"] === "true"), guest);
    assert.ok(tree.some(node => node.props?.className === "sod29-community-typing"));
  }
});

test("the shared Post composer opens sign-in with the exact reading route for a guest", async () => {
  for (const user of [null, { id: "anonymous", is_anonymous: true }, { id: "registered" }]) {
    const h = await harness("../experience2029/PostCommentComposer2029.jsx", ["PostCommentComposer2029"], {
      useAuth: () => ({ user, loading: false, verified: true }),
    });
    h.location.pathname = "/post/example";
    h.location.search = "?read=proof";
    const tree = elements(h.render(h.PostCommentComposer2029, { postId: 5144 }));
    const guest = !user || user.is_anonymous === true;
    const login = tree.find(node => node.type === "Link");
    assert.equal(Boolean(login), guest);
    if (guest) assert.equal(new URL(login.props.to, h.location).searchParams.get("returnTo"), "/post/example?read=proof#post-comments");
    assert.equal(tree.some(node => node.type === "form"), !guest);
  }
});
