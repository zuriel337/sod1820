import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";
import WorldHeichalHandoff2029 from "./WorldHeichalHandoff2029.jsx";
import { numberPageHref } from "../../lib/research/numberPageAddress.js";
import "../experience2029/royal2029.css";
import "./worldTzviConvergenceDrafts2029.css";

// Exact citations selected from the public finding reader and its channel
// sources. This review does not contribute rows to the topic catalog or tree.
const drafts = [
  {
    value: 1486,
    title: "הכנסת ספר תורה, כפורת ופרוכת",
    summary: "מה מחבר בין טקס הכנסת ספר תורה לשני כלי קודש במשכן?",
    focus: "שלושת הביטויים נפגשים סביב כלי הקודש והאופן שבו מציבים ומכבדים אותם. החיבור בין טקס הכנסת הספר לבין תיאורי המשכן הוא הצעת הקריאה של הטיוטה.",
    scope: "9 הודעות עם דגל אימות מנוע · 6 נוסחי הודעה שונים לאחר איחוד כפילויות טקסט",
    dependency: "״ועשית כפרת״ ו״ועשית פרכת״ מופיעים באותה הודעה. ״כפרת״ ו״פרכת״ בנויות מאותן אותיות, ולכן הן נספרות יחד. ״הכנסת ספר תורה״ מופיע בהודעה אחרת ונבדק כביטוי נפרד.",
    next: "לבדוק אם מקור היסטורי בלתי תלוי קושר במפורש את טקס הכנסת ספר התורה לכפורת או לפרוכת, ולברר אם הקשר התוכני עומד גם כשהשוויון המספרי מוסר מן ההשוואה.",
    evidence: [
      { phrase: "הכנסת ספר תורה", method: "רגיל", finding: "ce8921d8-9148-4789-99e2-481d77807711", message: "90d450d3-4b8b-4b7b-bfbf-0eea2edae8e9", at: "2026-09-01T11:09:10Z" },
      { phrase: "ועשית כפרת", method: "רגיל", finding: "42ee7d01-16be-4469-963c-a7c9a332e678", message: "bce25fc0-934f-4d95-995e-9a0d2b8bff2b", at: "2026-09-01T11:12:41Z" },
      { phrase: "ועשית פרכת", method: "רגיל", finding: "7cb29df4-7ae5-470c-9813-84262b205d92", message: "bce25fc0-934f-4d95-995e-9a0d2b8bff2b", at: "2026-09-01T11:12:41Z" },
    ],
  },
  {
    value: 3060,
    title: "ברכה והנהגה בשלושה מקראות",
    summary: "ברכה במקום קללה, יד ימין על ראש אפרים ועצה שמשנה את הנהגת העם.",
    focus: "בפסוק של בלק מתגלה ברכה במקום קללה, ובסיפור אפרים יעקב משנה את סדר הברכה. עצת יתרו מציעה שינוי בדרך ההנהגה. הטיוטה בוחנת אם שלושת המצבים נקשרים דרך שינוי באופן הפעלת סמכות.",
    scope: "9 הודעות עם דגל אימות מנוע · 6 נוסחי הודעה שונים לאחר איחוד כפילויות טקסט",
    dependency: "אלה שלושה קטעי תנ״ך שונים שהערך שלהם נשמר בשיטת רגיל. הודעות שחזרו על אותו קטע נספרות יחד. הכפל של ״ישר״ בשש הוא חישוב נגזר ומוצג כאן כחלק מהצעת צבי.",
    next: "הקשר ליתרו חלש יותר, כי שם מדובר בעצה מנהלית. לבדוק פרשנות מתועדת לצד דוגמת ביקורת, ולשמור על ההבחנה בין פסוק מלא למקטע פסוק.",
    evidence: [
      { phrase: "ויאמר בלק אל בלעם מה עשית לי לקב איבי לקחתיך והנה ברכת ברך", method: "רגיל", finding: "cc496c49-b72b-46ef-895e-c635a70cc172", message: "f365f0d3-9ad2-4b62-be9a-b2e4bf1d3f7c", at: "2026-08-28T14:21:16Z" },
      { phrase: "וישלח ישראל את ימינו וישת על ראש אפרים", method: "רגיל", finding: "8d11c90b-4dbf-470d-b92c-30bfee9f5771", message: "e68793a9-a7ae-46a5-8023-ca209dd8a65f", at: "2026-08-10T05:57:38Z" },
      { phrase: "נָבֹל תִּבֹּל גַּם אַתָּה גַּם הָעָם הַזֶּה אֲשֶׁר עִמָּךְ כִּי כָבֵד מִמְּךָ הַדָּבָר לֹא תוּכַל עֲשֹׂהוּ לְבַדֶּךָ", method: "רגיל", finding: "2cebe2e2-2add-46bf-8848-c652f28f95c4", message: "33fe2919-1005-4d43-808c-06c4aa775c1f", at: "2026-08-10T06:30:29Z" },
    ],
  },
  {
    value: 72,
    title: "מילוי ע״ב והשם ״יניב״",
    summary: "אותו ערך בשתי צורות של מילוי ע״ב ובחישוב נוסף של השם ״יניב״.",
    focus: "אפשר לקרוא את 72 כמילוי של הוי״ה ולפתוח את אותיות המילוי עצמן. צבי הציג גם את ״יניב״ באותו ערך, והציע לקרוא אותו כארבע פעמים ח״י.",
    scope: "12 הודעות עם דגל אימות מנוע · 9 נוסחי הודעה שונים לאחר איחוד כפילויות טקסט",
    dependency: "חישוב הוי״ה במילוי וחישוב האותיות המורחבות ברגיל מתארים אותה בנייה. ״יניב״ הוא ביטוי אחר ברגיל. ארבע פעמים ח״י היא נגזרת בחשבון, והקשר ביניהם נשאר בגדר הצעת פרשנות.",
    next: "להעמיד מקור תורני מדויק לנוסח המילוי ולבחון אילו מופעים של 72 מספקים קשר תוכני עצמאי מעבר לשוויון.",
    evidence: [
      { phrase: "הוי״ה", method: "מילוי", finding: "cbf8e825-00e0-4ef0-934e-56891be55d95", message: "92cc4d98-ca90-4646-ab65-d80fe2bcaa69", at: "2026-09-01T11:18:01Z" },
      { phrase: "יוד-הי-ויו-הי", method: "רגיל", finding: "e3443b1c-2dca-49fb-9c76-5ec2d805d83b", message: "cc61dd9a-201a-4d50-899b-2d0f9c595c32", at: "2026-08-27T19:48:34Z" },
      { phrase: "יניב", method: "רגיל", finding: "2a5a1e9d-0176-4c40-b96f-31bddf1d0002", message: "2871c1c2-58ae-4ca8-a886-140e57520528", at: "2026-09-30T18:05:04Z" },
    ],
  },
];

const rootAnchor = "world-convergence-drafts";
const draftAnchor = (value) => `world-convergence-draft-${value}`;
const evidenceAnchor = (value, finding) => `${draftAnchor(value)}-evidence-${finding}`;
const researchHref = (anchor) => `/world?view=connections#${anchor}`;

export default function WorldTzviConvergenceDrafts2029() {
  const location = useLocation();
  const anchor = location.hash.slice(1);
  const draft = drafts.find(({ value, evidence }) => draftAnchor(value) === anchor
    || evidence.some(({ finding }) => evidenceAnchor(value, finding) === anchor));
  const focusSection = anchor === rootAnchor || Boolean(draft);
  useEffect(() => {
    if (!focusSection) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(anchor);
      target?.scrollIntoView({ block: "start", behavior: "instant" });
      target?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [anchor, focusSection, location.key]);

  return <section id={rootAnchor} tabIndex={-1} className="sod29-world-reading-target" aria-labelledby="world-research-heading">
    <div className="sod29-section-head">
      <div><h3 id="world-research-heading">מחקרים לעיון</h3><p className="sod29-muted">שלוש הצעות להתכנסות מתוך הממצאים של צבי.</p></div>
    </div>
    {draft ? <ResearchArticle draft={draft} /> : <div className="sod29-world-catalog-grid">
      {drafts.map(({ value, title, summary }) => <Link key={value} className="sod29-world-catalog-card" to={researchHref(draftAnchor(value))}>
        <span className="sod29-chip">{value}</span>
        <strong>{title}</strong>
        <p>{summary}</p>
        <span>לקריאת המחקר ←</span>
      </Link>)}
    </div>}
  </section>;
}

function ResearchArticle({ draft: { value, title, focus, scope, dependency, next, evidence } }) {
  const id = draftAnchor(value);
  const lead = evidence[0];

  return <article id={id} tabIndex={-1} className="r29 r29-hall sod29-world-reading-target sod29-world-research-article" aria-labelledby={`${id}-title`}>
    <div className="sod29-world-draft-nav"><Link className="r29-btn is-quiet" to={researchHref(rootAnchor)}><NavigationIcon2029 name="back" size={18} /> חזרה לשלושת המחקרים</Link></div>
    <header>
      <span className="r29-badge" data-tone="sky">צבי (OPOC) · טיוטה להתכנסות</span>
      <h4 id={`${id}-title`}>{title}</h4>
      <div className="r29-rule" aria-hidden="true">◆</div>
      <p>{focus}</p>
      <WorldHeichalHandoff2029 id={lead.finding} type="research_object" label={lead.phrase}
        sourceRef={`channel_updates:${lead.message}`} returnAnchor={id} className="r29-btn is-quiet"
        labelAction="המשך בהיכל עם הממצא הראשון" />
    </header>
    <div className="sod29-world-draft-tools-heading">
      <h5>מה המנוע אימת</h5>
      <p id={`${id}-tools-hint`} className="r29-hint">לחצו על ביטוי לקבלת כלים. אפשר גם לסמן מילים בטקסט וללחוץ על ״פעולות״.</p>
    </div>
    <ul className="sod29-world-draft-evidence">{evidence.map(({ phrase, method, finding, message, at }) => {
      const rowId = evidenceAnchor(value, finding);
      const returnTo = researchHref(rowId);
      const sourceHref = `/world?${new URLSearchParams({ view: "sources", source: "tzvi-opoc", browse: "sources", message, returnTo })}`;
      return <li key={finding} id={rowId} tabIndex={-1} className="r29-card sod29-world-reading-target"
        data-world-reader-source={`channel_updates:${message}`} data-world-reader-href={sourceHref} data-world-reader-finding={finding}>
        <div className="sod29-world-draft-equation">
          <button type="button" className="r29-btn is-quiet" aria-haspopup="dialog" aria-describedby={`${id}-tools-hint`}
            data-world-reader-term={phrase} data-world-reader-expression={phrase} data-world-reader-method={method} data-world-reader-value={value}>
            <span className="r29-btn-icon" aria-hidden="true"><NavigationIcon2029 name="tools" /></span><span>{phrase}</span>
          </button>
          <div>{method} · <bdi>{value}</bdi></div>
        </div>
        <ContentCardDate2029 label="הודעת המקור נקלטה" value={at} />
        <div className="r29-btn-group sod29-world-draft-actions" role="group" aria-label={`מקורות וממצאים עבור ${phrase}`}>
          <Link className="r29-btn is-primary" to={`/world?${new URLSearchParams({ finding, returnTo })}`}>פתח ממצא</Link>
          <Link className="r29-btn is-quiet" to={sourceHref}>פתח הודעת מקור</Link>
        </div>
      </li>;
    })}</ul>
    <h5>מה חסר להתכנסות</h5>
    <p>{next}</p>
    <p className="sod29-muted">אישור התכנסות דורש חמש שכבות ראיה בלתי תלויות.</p>
    <details>
      <summary>איך נספרו הראיות</summary>
      <p>{dependency}</p>
      <p>{scope}</p>
    </details>
    <div className="sod29-world-draft-nav">
      <Link className="r29-btn is-quiet" to={numberPageHref(value)}>עיון בדף המספר {value}</Link>
    </div>
  </article>;
}
