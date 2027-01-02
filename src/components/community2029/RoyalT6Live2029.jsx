// Royal Community stream — the live reading (337, 24.12.2026). It adds no reader: the site chat is read with fetchCommunityArchivePage / fetchCommunityReplies / fetchCommunityReplyCounts,
// mail, groups and the public channel with the existing loadStreamPage (the community stream reader). Each row is admitted one at a time before it can sit in a thread.
// Load is gradual: a page of chat roots with two levels of replies, a page of the stream; a thread that is opened asks for its own missing messages (older mail pages while a
// reply's parent is missing; deeper chat replies level by level), once, within a fixed budget, and says so when it stopped short.
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCommunityArchivePage, fetchCommunityReplies, fetchCommunityReplyCounts, normalizeCommunityRow } from "../../lib/community/communityArchive.js";
import { SPACES_ON } from "../../lib/community/communitySpacesOpen.js";
import { loadStreamPage, streamWindow, REALITY, MAIL_SOURCE } from "../../lib/community/communityGroupStream2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { admitChat } from "../../lib/community/communityRoyalTour6.js";
import { liveStreamMessage } from "../../lib/community/communityRoyalTour6Live.js";
import { gematriaMessages, readGematria } from "../../lib/community/communityRoyalTour6Gematria.js";

const CHAT_PAGE = 24, FIRST_DEPTH = 2, same = row => row, PLACE_PAGE = 12;
// The inner spaces of the one community (ZURIEL 29.12.2026): closed, this front reads exactly what it read before (communitySpacesOpen.js).
// Budget of one opened thread: mail pages, chat levels and requests. Beyond it the thread says it is partial.
export const THREAD_BUDGET = Object.freeze({ mailPages: 6, chatLevels: 12, requests: 60, perLevel: 20 });

// The replies of the parents given, one level: counts (when the reader gives them, not in the read-only build) tell which parent has replies.
async function repliesOf(parents, fetched, limitPerLevel) {
  let counts = {};
  try { counts = await fetchCommunityReplyCounts(parents.map(r => r.id)); } catch { counts = {}; }
  const known = Object.keys(counts).length > 0;
  let targets = parents.filter(r => !known || counts[r.id] > 0);
  const capped = !known && targets.length > limitPerLevel;
  if (capped) targets = targets.slice(0, limitPerLevel);
  const lists = await Promise.all(targets.map(r => fetchCommunityReplies(r.id, { limit: 100 }).then(x => x.rows, () => [])));
  for (const r of parents) if (known || targets.includes(r)) fetched.add(r.id);
  return { rows: lists.flat(), requests: targets.length + 1, capped };
}

// The roots with their first levels of replies: the same expansion for the chat's roots and for the discussions of the places.
async function withReplies(roots, fetched) {
  const out = [];
  let level = roots;
  for (let depth = 0; depth < FIRST_DEPTH && level.length; depth++) {
    const got = await repliesOf(level, fetched, 100);
    out.push(...got.rows);
    level = got.rows;
  }
  return [...roots, ...out];
}

async function readChat(offset, fetched) {
  const page = await fetchCommunityArchivePage({ limit: CHAT_PAGE, offset });
  const roots = page.rows || [];
  return { rows: await withReplies(roots, fetched), nextOffset: page.nextOffset ?? offset + roots.length, done: roots.length < CHAT_PAGE };
}

// The discussions of the places: the shared reader's approved roots (communityRecent2029.readPlaceRows), turned into the chat's own rows, each with the place it was written in.
async function readPlaces(offset, fetched) {
  const [{ readPlaceRows, placeSource }, { getPublicResearchClient: client }] = await Promise.all([import("../../lib/community/communityRecent2029.js"), import("../../lib/research/researchViewMode.js")]);
  const { rows, slugs, titles } = await readPlaceRows(client(), { limit: PLACE_PAGE, offset });
  const shown = rows.map(raw => {
    const place = placeSource(raw.target_type, raw.target_id, slugs);
    const row = normalizeCommunityRow(raw);
    return place.href ? { ...row, postLink: { href: place.href, title: raw.target_type === "post" ? titles[String(raw.target_id)] || "" : "", label: raw.target_type === "post" ? "הפוסט" : place.label } } : row;
  });
  return { rows: await withReplies(shown, fetched), offset: offset + rows.length, done: rows.length < PLACE_PAGE };
}

export function useLiveStream6(enabled = true) {
  const [state, setState] = useState({ messages: [], status: "loading", hasMore: false, notice: "" });
  const [threadState, setThreadState] = useState(null);
  const chat = useRef({ offset: 0, done: false, rows: [] }), places = useRef({ offset: 0, done: !SPACES_ON, rows: [] }), stream = useRef({ pages: { groups: {}, [REALITY]: {} }, rows: [] });
  const gem = useRef({ asked: false, feed: null }), extra = useRef({ chat: [], mail: [], mailPage: {} }), fetched = useRef(new Set()), threads = useRef(new Map());
  const busy = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  // All rows read so far, each admitted on its own, without duplicates.
  const collect = useCallback(() => {
    const seen = new Set(), messages = [];
    const all = [...chat.current.rows, ...places.current.rows, ...extra.current.chat].map(r => admitChat(r, same)).concat([...stream.current.rows, ...extra.current.mail].map(liveStreamMessage), gematriaMessages(gem.current.feed));
    for (const m of all) if (m && !seen.has(m.id)) { seen.add(m.id); messages.push(m); }
    return messages;
  }, []);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState(s => ({ ...s, status: s.messages.length ? s.status : "loading", notice: "" }));
    let chatFailed = false, streamFailed = false;
    // Gematria that members added: the Home row's own reader (the discovery feed, one shared request), once, never a reason for the stream to fail.
    const gematria = gem.current.asked ? null : (gem.current.asked = true, readGematria().then(feed => { gem.current.feed = feed; }, () => {}));
    try {
      if (!chat.current.done) {
        try { const got = await readChat(chat.current.offset, fetched.current); chat.current = { offset: got.nextOffset, done: got.done, rows: [...chat.current.rows, ...got.rows] }; } catch { chatFailed = true; }
      }
      if (!places.current.done) {
        try { const got = await readPlaces(places.current.offset, fetched.current); places.current = { offset: got.offset, done: got.done, rows: [...places.current.rows, ...got.rows] }; } catch { chatFailed = true; }
      }
      // Two reads of the one stream reader: the groups with the mail, and the public channel. The findings reader is not asked: a finding is not a message of this front.
      const KEYS = ["groups", REALITY];
      const pending = KEYS.filter(k => streamWindow(stream.current.pages[k], k).more.length);
      if (pending.length) {
        const pages = { ...stream.current.pages };
        await Promise.all(pending.map(async k => {
          try { pages[k] = await loadStreamPage(getPublicResearchClient(), pages[k], k); if (streamWindow(pages[k], k).failed) streamFailed = true; } catch { streamFailed = true; }
        }));
        stream.current = { pages, rows: KEYS.flatMap(k => streamWindow(pages[k], k).rows) };
      }
      if (gematria) await gematria;
      const messages = collect();
      const hasMore = !chat.current.done || !places.current.done || KEYS.some(k => streamWindow(stream.current.pages[k], k).more.length > 0);
      if (alive.current) setState({ messages, hasMore, status: !messages.length && (chatFailed || streamFailed) ? "error" : "ready",
        notice: messages.length && (chatFailed || streamFailed) ? "חלק מהמקורות לא נטענו כרגע. מה שמוצג נכון, ואפשר לנסות שוב." : "" });
    } finally { busy.current = false; }
  }, [collect]);

  // The rest of one opened thread. Mail: older pages of the mail reader while a reply names a parent that is not here. Chat: the replies of the deepest messages, level by level.
  const completeThread = useCallback(async unit => {
    if (!unit || threads.current.has(unit.id)) { if (unit && threads.current.get(unit.id) !== "running") setThreadState({ id: unit.id, status: threads.current.get(unit.id) || "done" }); return; }
    threads.current.set(unit.id, "running");
    setThreadState({ id: unit.id, status: "loading" });
    let partial = false;
    try {
      if (unit.source === "mail") {
        const have = () => new Set(collect().filter(m => m.source === "mail").map(m => m.sourceRef));
        const missing = () => {
          const mine = collect().filter(m => m.source === "mail" && (unit.msgs.some(x => x.msg.sourceRef === m.sourceRef) || (m.threadKey && unit.id === "mail:" + m.threadKey)));
          const refs = have();
          return mine.some(m => m.parentRef && !refs.has(m.parentRef));
        };
        let pages = 0;
        while (missing() && pages < THREAD_BUDGET.mailPages) {
          if (extra.current.mailPage.mail && !streamWindow(extra.current.mailPage, MAIL_SOURCE).more.length) break;   // the reader has no older mail
          extra.current.mailPage = await loadStreamPage(getPublicResearchClient(), extra.current.mailPage, MAIL_SOURCE);
          extra.current.mail = streamWindow(extra.current.mailPage, MAIL_SOURCE).rows;
          pages += 1;
        }
        partial = missing();
      } else if (unit.source === "chat") {
        let frontier = unit.msgs.map(x => x.msg.chatRow).filter(r => r && !fetched.current.has(r.id)), used = 0;
        for (let level = 0; frontier.length && level < THREAD_BUDGET.chatLevels; level++) {
          if (used >= THREAD_BUDGET.requests) { partial = true; break; }
          const got = await repliesOf(frontier, fetched.current, THREAD_BUDGET.perLevel);
          used += got.requests; partial = partial || got.capped;
          extra.current.chat.push(...got.rows);
          frontier = got.rows.filter(r => !fetched.current.has(r.id));
        }
        if (frontier.length) partial = true;
      }
      threads.current.set(unit.id, partial ? "partial" : "done");
      if (alive.current) { setState(s => ({ ...s, messages: collect() })); setThreadState({ id: unit.id, status: partial ? "partial" : "done" }); }
    } catch {
      threads.current.delete(unit.id);
      if (alive.current) setThreadState({ id: unit.id, status: "partial" });
    }
  }, [collect]);

  useEffect(() => { if (enabled) load(); }, [enabled, load]);
  return { ...state, reload: load, completeThread, threadState };
}
