// Royal Journeys · the private phone preview's data (337). Never imported by the product.
// The preview runs without the site's server, so it reads a small read-only snapshot taken on 24.12.2026 from the live
// readers (fn_number_lookup for 1237 and 776, approved public topics and dated public gallery items for 1237, the opening image), and computes values with the site's own
// letter tables (src/lib/gematria.js). The product reads the canonical engine (fn_method_profile) instead; the preview
// says so on screen.
import { METHODS, normalizeForCalc } from "../../../lib/gematria.js";
import { buildTopicMaterial } from "../../../lib/journeys2029/journeyWorld2029.js";
import { FLAGSHIP_1237, flagship1237Stations } from "../../../lib/journeys2029/journey1237Draft2029.js";

const PROFILE_METHODS = ["רגיל", "מילוי", "מסתתר", "קדמי", "ריבוע", "גדול", "סידורי", "אתבש", "אלבם"];
const LABEL = { קדמי: "משולש" };

const EQUALS = {
  1237: [["נגיף קורונה תשובה דוד", "רגיל"], ["משיח מוצפן בתורה", "רגיל"], ["תורת הצופן", "רגיל"], ["מעבדות לחירות היום", "רגיל"],
    ["נולדתי מתוך החורבן", "רגיל"], ["אהבת דוד מלך ישראל חי וקיים", "רגיל"], ["משיח בן דוד יבוא בהתשפז", "רגיל"]],
  776: [["עץ התורה", "רגיל"], ["הישועה השלמה", "רגיל"], ["שלמות", "רגיל"], ["וממלכתך עד עולם", "רגיל"], ["קדוש שם י הוה", "רגיל"], ["שעות", "רגיל"]],
};
// Public gallery items for 1237 with their dates (published, open to guests), names as stored; unnamed ones say what they are.
const MEDIA = { 1237: [["a5373ccb", "2016-12-01", "תמונה בגלריה"], ["afa1be5c", "2018-10-01", "תמונה בגלריה"], ["0e777c74", "2019-08-01", "תמונה בגלריה"],
  ["f4b74734", "2020-03-09", "עדכון 9.3.2020"], ["e95c6a82", "2020-03-14", "עדכון 14.3.2020"], ["4d3457e1", "2020-04-27", "עדכון 27.4.2020"],
  ["467caeeb", "2020-05-24", "עדכון 24.5.2020"]] };
/* global __J29_OPEN_IMG__ */
const IMAGES = { "467caeeb-85d9-40f8-acc5-3cb25c6ba873": { src: typeof __J29_OPEN_IMG__ === "string" ? __J29_OPEN_IMG__ : null, width: 900, height: 309 } };
const TOPICS = { 1237: [["1237", "1237 · קורונה, תשובה, דוד"], ["tevet-asiri-hitgalut", "עשרה בטבת · יום התגלות"], ["india-axis", "הציר ההודי"]] };

export function createPreviewSources() {
  return {
    preview: true,
    async profile(phrase) {
      const text = normalizeForCalc(phrase);
      return METHODS.filter((m) => PROFILE_METHODS.includes(m.key)).map((m) => ({ methodKey: m.key, label: LABEL[m.key] || m.key, value: m.fn(text) }));
    },
    async lookup(value) {
      // Only the expressions the engine itself confirms for this value travel on (the snapshot is re-checked, fail closed).
      const rows = (EQUALS[value] || []).map(([phrase, method]) => ({ phrase, method }));
      const out = [];
      for (const row of rows) {
        const m = METHODS.find((x) => x.key === row.method);
        if (m && m.fn(normalizeForCalc(row.phrase)) === value) out.push(row);
      }
      return out;
    },
    async material(value) {
      return { topics: (TOPICS[value] || []).map(([slug, title]) => ({ slug, title, href: `/topic/${slug}` })), findings: [],
        media: (MEDIA[value] || []).map(([id, date, title]) => ({ id, date, title, kind: "image" })), posts: [] };
    },
    async media(id) { return IMAGES[id] || null; },
    // The topic picker over the snapshot's topics (the product reads fetchTopicCardList, strongest first).
    async topics({ query = "", limit = 24, offset = 0 } = {}) {
      const all = Object.entries(TOPICS).flatMap(([n, list]) => list.map(([slug, title]) => ({ slug, title, highlight: [Number(n)], numbers: [Number(n)], approvedAt: null })));
      const q = String(query || "").trim();
      const hit = q ? all.filter((t) => t.title.includes(q) || String(t.highlight[0]) === q) : all;
      return { total: hit.length, hasMore: offset + limit < hit.length, items: hit.slice(offset, offset + limit) };
    },
    // The same grouping the product uses (buildTopicMaterial), over the snapshot: gematria, pictures and related topics.
    async topicMaterial({ number = null, topic = null } = {}) {
      const root = Number.isSafeInteger(number) ? number : (topic?.highlight?.[0] ?? topic?.numbers?.[0] ?? null);
      if (root == null) return buildTopicMaterial({ topic });
      const phrases = (await this.lookup(root)).map((r) => ({ ...r, value: root }));
      const world = { media: (MEDIA[root] || []).map(([id, date, title]) => ({ id, title, createdAt: date })),
        topics: (TOPICS[root] || []).map(([slug, title]) => ({ slug, title, href: `/topic/${slug}` })) };
      return buildTopicMaterial({ topic, root, world, phrases });
    },
    // The royal shelf: the 1237 journey is the owner's, still in preparation (its order is set after the World's research).
    async royalJourneys() {
      return { items: [{ slug: "1237", title: FLAGSHIP_1237.title, summary: FLAGSHIP_1237.summary, house: FLAGSHIP_1237.house, status: "draft",
        href: null, stations: flagship1237Stations() }] };
    },
  };
}
