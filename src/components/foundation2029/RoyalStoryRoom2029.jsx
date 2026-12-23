// OWNER PREVIEW ONLY · the story strip and the story window, live. The stories here are examples: pictures of the palace, and words that say they are examples.
import React, { useState } from "react";
import RoyalStory2029, { Sign } from "./RoyalStory2029.jsx";
import Picture from "./LibraryPicture.jsx";
import { REMNANT_MEDIA } from "virtual:library-private";
import CLIP from "../../../docs/reviews/royal-foundation-library-337-20261223/art/story-demo.mp4?url";

const at = hours => new Date(Date.now() - hours * 3600e3).toISOString();
const story = (n, title, file, more = {}) => ({ item: { id: `library-story-${n}`, sourceRef: `library-story:${n}`, sourceKind: "library_example" }, title, fullText: "", mediaHref: file, thumb: file, image: true, credit: "דוגמה לתצוגה", at: at(n * 9), ...more });
const MODELS = [
  story(1, "שער של אור", "/royal337/portal.webp"),
  story(2, "הארמון בלילה", "/royal337/palace-tall.webp", { fullText: "כאן נראה איך טקסט ארוך יושב מתחת לתמונה. התמונה מוצגת שלמה ואינה נחתכת, והמילים ממשיכות מתחתיה בלי קופסה.\nכשיש עוד לקרוא, גוללים בתוך הסטורי. אפשר לעצור את הזמן בכל רגע, והוא ממשיך מאותה נקודה." }),
  story(3, "סרטון מעל המגדלים", CLIP, { thumb: "/royal337/palace-community-tall.webp", image: false, video: true }),
  story(4, "כותרת ארוכה במיוחד, כדי לראות איך היא נשברת לשורות מאוזנות", "/royal337/lens.webp"),
  story(5, "אופק הזהב", "/royal337/horizon-community.webp", { fullText: "משפט קצר מתחת לתמונה." }),
];

const KEEPS = ["מעבר בהחלקה, בחצים ובכפתורים", "שש שניות לתמונה, עם השהיה והמשך מאותה נקודה", "סרטון והקלטה עוברים הלאה כשהם מסתיימים", "שיתוף, והסרטון שומר על מקומו", "כפתור החזרה של הטלפון סוגר את הסטורי", "מי שביקש פחות תנועה מתחיל במצב השהיה", "מדידת הצפיות נשארת כמו שהיא"];

export default function RoyalStoryRoom2029({ theme }) {
  const [opening, setOpening] = useState(null), [seen, setSeen] = useState(() => new Set());
  const report = (event, index) => { if (event === "item_view") setSeen(old => new Set(old).add(index)); if (event === "close") setOpening(null); };
  const before = (REMNANT_MEDIA["REM-01"] || []).map(view => view.before);
  return <div className="rfl-story">
    <section className="rst-rail" aria-label="סטורי אור הגאולה, דוגמה">
      <header><strong>אור הגאולה</strong></header>
      <ul>{MODELS.map((model, index) => <li key={model.item.id} data-seen={seen.has(index)}><button type="button" aria-label={model.title} onClick={() => setOpening({ models: MODELS, index })}>
        <span className="rst-coin"><img src={model.thumb} alt="" />{model.video ? <Sign name="play" /> : null}</span><span>{model.title}</span></button></li>)}</ul>
    </section>
    <p className="rfl-line is-start"><button type="button" className="r29-btn is-gold" onClick={() => setOpening({ models: MODELS, index: 0 })}>לפתוח את הסטורי החדש</button></p>
    <div className="rfl-kept"><div><h4>מה התחלף</h4><p>אין כרטיס ואין כפתור כחול. התמונה תלויה באולם פתוח, שלמה, והאור שלה ממלא את החדר. משני הצדדים עגולים שמראים את התמונה הקודמת והבאה, וביניהם טבעת שמתמלאת לפי הזמן.</p></div>
      <div><h4>מה נשמר</h4><ul>{KEEPS.map(text => <li key={text}>{text}</li>)}</ul></div></div>
    {before.length ? <details className="rfl-owner"><summary>איך זה נראה היום</summary><div className="rfl-pair">{before.map(name => <Picture key={name} name={name} alt="חלון הסטורי של היום" />)}</div></details> : null}
    {opening ? <RoyalStory2029 key={opening.index} opening={opening} report={report} trail={false} share={() => <p role="status">כאן נפתח חלון השיתוף הקיים. בדוגמה אין פריט אמיתי לשתף.</p>} /> : null}
  </div>;
}
