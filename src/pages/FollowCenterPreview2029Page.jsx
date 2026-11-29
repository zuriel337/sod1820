import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { applySeo } from "../lib/seo.js";
import WatchButton from "../components/WatchButton.jsx";
import RoyalSheet2029 from "../components/experience2029/RoyalSheet2029.jsx";
import ShareActions from "../components/ShareActions.jsx";
import FollowCenter2029 from "../components/followCenter2029/FollowCenter2029.jsx";
import { buildFollowCenterModel } from "../components/followCenter2029/followCenterModel2029.js";

// Visual candidate only. Every record below is a SYNTHETIC fixture shown to judge layout and states. This page reads
// nothing, writes nothing and is built only when VITE_FOLLOW_CENTER_PREVIEW is set. GPT wires the approved view to the
// existing readers, mutations and principal scoping afterwards.
const NOW = Date.parse("2026-10-25T12:00:00Z");
const ago = (hours) => new Date(NOW - hours * 3600e3).toISOString();
const UPDATES = [
  { id: "s1", title: "כותב שאתם עוקבים אחריו פרסם מאמר חדש", body: "דוגמה סינתטית: מאמר על מספר 1820 והקשרו בציר הזמן. התוכן כאן הוא טקסט להדגמת הפריסה בלבד.", link: "/post/example-1", read_at: null, created_at: ago(5), source_topic: "author:כתב לדוגמה" },
  { id: "s2", title: "הופיע מספר חדש בנושא שבחרתם", body: "דוגמה סינתטית: נוספה תצפית על מספר שבמעקב.", link: "/2029/number/1820", read_at: null, created_at: ago(30), source_topic: "number:1820" },
  { id: "s3", title: "עדכון מהמערכת", body: "דוגמה סינתטית של עדכון שאין לו נושא מקור, ולכן לא מוצגת לו סיבת קבלה.", link: null, read_at: ago(40), created_at: ago(70), source_topic: null },
];
const TOPICS = ["author:כתב לדוגמה", "author:כתב ללא דף ציבורי", "number:1820", "cat:קטגוריה לדוגמה", "stream:reality"];
const LINKS = { "author:כתב לדוגמה": "/community/researcher/example" };
const SCENARIOS = {
  registered: { label: "משתמש רשום", principal: "registered" },
  guest: { label: "אורח", principal: "guest" },
  loading: { label: "טעינה ראשונה", principal: "loading", notifications: "loading", follows: "loading" },
  empty: { label: "ריק ידוע", principal: "registered", empty: true },
  partial: { label: "קריאה חלקית", principal: "registered", notifications: "unavailable" },
  unavailable: { label: "קריאות לא זמינות", principal: "registered", notifications: "unavailable", follows: "unavailable" },
  push: { label: "Push זמין במכשיר", principal: "registered", device: { push: "available", pushSubscribed: false } },
};

// Instance-local fixture I/O for the real WatchButton. No shared client or Auth method is patched.
const SPECIMEN_TOPIC = "author:כתב לדוגמה";
function createFixtureFollowIO(scenario) {
  const topics = new Set();
  return {
    read: async () => {
      if (scenario === "unavailable") throw new Error("Fixture preference read unavailable");
      return { topics: [...topics], channels: [] };
    },
    // The partial specimen intentionally has no writer: the controller must not fall back to live I/O.
    ...(scenario === "partial" ? {} : { toggle: async (topic, source, on) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (on) topics.add(topic); else topics.delete(topic);
      return { ok: true, fixture: true, topic, following: topics.has(topic) };
    } }),
    track: () => {},
  };
}

export default function FollowCenterPreview2029Page() {
  const location = useLocation(), navigate = useNavigate();
  const key = new URLSearchParams(location.search).get("state");
  const scenario = SCENARIOS[key] ? key : "registered";
  const spec = SCENARIOS[scenario];
  const fixtureFollowIO = useMemo(() => createFixtureFollowIO(scenario), [scenario]);
  const [postOpen, setPostOpen] = useState(false);
  const [identityRequested, setIdentityRequested] = useState(false);
  const showFixtureIdentity = () => setIdentityRequested(true);
  const [topics, setTopics] = useState(TOPICS), [pending, setPending] = useState({}), [items, setItems] = useState(UPDATES);
  useEffect(() => { applySeo({ title: "מרכז עדכונים · הדגמה", description: "מועמד חזותי עם נתוני דוגמה.", path: "/2029/preview/follow-center", noindex: true }); }, []);
  useEffect(() => { setTopics(TOPICS); setPending({}); setItems(UPDATES); }, [scenario]);
  const model = useMemo(() => buildFollowCenterModel({
    principal: spec.principal,
    notifications: { state: spec.notifications || "ready", items: spec.empty ? [] : items },
    follows: { state: spec.follows || "ready", topics: spec.empty ? [] : topics, links: LINKS, pending },
    device: spec.device || {},
  }), [spec, items, topics, pending]);
  // The first unfollow shows a pending state and then an unconfirmed failure; a second try confirms. Simulation only.
  const unfollow = (topic) => {
    setPending((value) => ({ ...value, [topic]: "pending" }));
    setTimeout(() => {
      if (!pending[`tried:${topic}`]) { setPending((value) => ({ ...value, [topic]: "failed", [`tried:${topic}`]: true })); return; }
      setTopics((list) => list.filter((item) => item !== topic)); setPending((value) => { const next = { ...value }; delete next[topic]; return next; });
    }, 700);
  };
  return <main className="fcp">
    <div className="fcp-banner" role="note"><strong>הדגמה חזותית</strong> · כל הרשומות כאן הן נתוני דוגמה סינתטיים. הדף לא קורא ולא כותב דבר, ואין בו חשבון, מנוי או הסכמה אמיתיים.</div>
    <nav className="fcp-states" aria-label="מצבי הדגמה">
      {Object.entries(SCENARIOS).map(([id, item]) => <button key={id} type="button" aria-pressed={id === scenario} onClick={() => navigate(`${location.pathname}?state=${id}`, { replace: true })}>{item.label}</button>)}
    </nav>
    <div className="fcp-states" aria-label="הדגמת מעקב">
      <button type="button" aria-haspopup="dialog" onClick={() => setPostOpen(true)}>פתיחת חלונית מעקב בפוסט</button>
      <WatchButton key={`series:${scenario}`} topic="series:messages-from-righteous" source="home_series_2029" publicFollow noPush
        variant="mini" label="מעקב אחרי מסרים" explainer="עדכון באתר כשיוצא פרסום חדש בסדרה" followIO={fixtureFollowIO} onVerifyIdentity={showFixtureIdentity} />
    </div>
    {postOpen ? <RoyalSheet2029 titleId="fcp-post-title" onClose={() => setPostOpen(false)} data-sheet="post-follow">
      <h2 id="fcp-post-title">מעקב בפוסט</h2>
      <div className="r29-check-group" role="group" aria-label="מה לעקוב אחריו">
        {[["series:messages-from-righteous", "סדרה: מסרים"], [SPECIMEN_TOPIC, "כתב: כתב לדוגמה"],
          ["cat:קטגוריה לדוגמה", "קטגוריה לדוגמה"]].map(([topic, label]) =>
          <WatchButton key={topic} topic={topic} label={label} source="post_follow_panel_2029" variant="check2029" noPush
            followIO={fixtureFollowIO} onVerifyIdentity={showFixtureIdentity} />)}
      </div>
      <button type="button" className="r29-btn" onClick={() => setPostOpen(false)}>סגירה</button>
    </RoyalSheet2029> : null}
    <FollowCenter2029 model={model} returnHref="/2029/preview/follow-center"
      onMarkAllRead={() => setItems((list) => list.map((item) => ({ ...item, read_at: item.read_at || ago(0) })))}
      onUnfollow={unfollow} onRetry={() => navigate(`${location.pathname}?state=registered`, { replace: true })}
      onSignIn={showFixtureIdentity} onVerifyIdentity={showFixtureIdentity} />
    <section className="fcp-specimen" aria-labelledby="fcp-spec-title">
      <h2 id="fcp-spec-title">מעקב ושיתוף בדף כותב</h2>
      <p>אלה הפקדים הקנוניים עצמם, <b>WatchButton</b> למעקב ו־<b>ShareActions</b> לשיתוף, במיקום שחוק מיקום השיתוף מאפשר (בדפי 2029 הוא מוצג בווידג׳ט הצף ולכן הבלוק השורתי מסתיר את עצמו). בדף הזה הקריאה והכתיבה של המעקב מוחלפות בנתוני דוגמה, כך שלחיצה אינה יוצרת מעקב אמיתי ואינה נותנת הסכמה לערוץ כלשהו.</p>
      <div className="fcp-spec-row">
        <WatchButton key={scenario} topic={SPECIMEN_TOPIC} source="writer-2029" label="מעקב אחרי כתב לדוגמה" heading="רוצים לדעת כשיש חדש?" explainer="עדכון כשמתפרסם תוכן חדש בדף שלו. המעקב לא מפעיל מייל או ערוץ אחר." variant="2029" noPush followIO={fixtureFollowIO} onVerifyIdentity={showFixtureIdentity} />
        <ShareActions type="researcher" url="https://sod1820.co.il/community/researcher/example" title="דף כותב לדוגמה" compact />
      </div>
      {identityRequested ? <p role="status">זהו מסלול הדגמה בלבד: לא נשלח קוד אימות ולא מתבצעת התחברות לחשבון.</p> : null}
    </section>
  </main>;
}
