// Royal Community stream — the live reading (337, 24.12.2026). It adds no reader: the site chat is read with fetchCommunityArchivePage / fetchCommunityReplies / fetchCommunityReplyCounts,
// mail, groups and the public channel with the existing loadStreamPage (the community stream reader). Each row is admitted one at a time before it can sit in a thread.
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCommunityArchivePage, fetchCommunityReplies, fetchCommunityReplyCounts } from "../../lib/community/communityArchive.js";
import { loadStreamPage, streamWindow, REALITY } from "../../lib/community/communityGroupStream2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { admitChat } from "../../lib/community/communityRoyalTour6.js";
import { liveStreamMessage } from "../../lib/community/communityRoyalTour6Live.js";

const CHAT_PAGE = 24, DEPTH = 3, same = row => row;

// The replies of the roots just read, level by level. Counts, when the reader gives them, tell which message has replies; without counts (the read-only build) only the first level is read.
async function readReplies(roots) {
  const out = [];
  let level = roots, depth = 0;
  while (level.length && depth < DEPTH) {
    let counts = {};
    try { counts = await fetchCommunityReplyCounts(level.map(r => r.id)); } catch { counts = {}; }
    const known = Object.keys(counts).length > 0;
    if (depth > 0 && !known) break;
    const targets = level.filter(r => !known || counts[r.id] > 0);
    const lists = await Promise.all(targets.map(r => fetchCommunityReplies(r.id, { limit: 100 }).then(x => x.rows, () => [])));
    level = lists.flat();
    out.push(...level);
    depth += 1;
  }
  return out;
}

async function readChat(offset) {
  const page = await fetchCommunityArchivePage({ limit: CHAT_PAGE, offset });
  const roots = page.rows || [];
  const replies = await readReplies(roots);
  return { rows: [...roots, ...replies], nextOffset: page.nextOffset ?? offset + roots.length, done: roots.length < CHAT_PAGE };
}

export function useLiveStream6(enabled = true) {
  const [state, setState] = useState({ messages: [], status: "loading", hasMore: false, notice: "" });
  const chat = useRef({ offset: 0, done: false, rows: [] }), stream = useRef({ pages: { groups: {}, [REALITY]: {} }, rows: [] }), busy = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState(s => ({ ...s, status: s.messages.length ? s.status : "loading", notice: "" }));
    let chatFailed = false, streamFailed = false;
    try {
      if (!chat.current.done) {
        try { const got = await readChat(chat.current.offset); chat.current = { offset: got.nextOffset, done: got.done, rows: [...chat.current.rows, ...got.rows] }; } catch { chatFailed = true; }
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
      const seen = new Set(), messages = [];
      for (const m of [...chat.current.rows.map(r => admitChat(r, same)), ...stream.current.rows.map(liveStreamMessage)]) if (m && !seen.has(m.id)) { seen.add(m.id); messages.push(m); }
      const hasMore = !chat.current.done || ["groups", REALITY].some(k => streamWindow(stream.current.pages[k], k).more.length > 0);
      if (alive.current) setState({ messages, hasMore, status: !messages.length && (chatFailed || streamFailed) ? "error" : "ready",
        notice: messages.length && (chatFailed || streamFailed) ? "חלק מהמקורות לא נטענו כרגע. מה שמוצג נכון, ואפשר לנסות שוב." : "" });
    } finally { busy.current = false; }
  }, []);

  useEffect(() => { if (enabled) load(); }, [enabled, load]);
  return { ...state, reload: load };
}
