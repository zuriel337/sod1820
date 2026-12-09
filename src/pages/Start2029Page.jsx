import { bilingualDateLabel } from "../lib/relativeTime2029.js";
import React, { useEffect, useState } from "react";
import { siteLinkById } from "../../supabase/functions/_shared/siteLinkRegistry.js";
import { calcGem } from "../lib/gematriaCore.js";
import { useFeatureState } from "../lib/featureState.js";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import ExternalVideoFacade2029 from "../components/experience2029/ExternalVideoFacade2029.jsx";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import { describeMessageLink } from "../lib/community/messageLinks.js";
import { publicPostHref } from "../lib/publicPostUrls.js";
import { applySeo } from "../lib/seo.js";
import { supabase } from "../lib/supabase.js";
import "./start2029.css";

// The flagship video (official YouTube title read 25.11.2026: "סוד ה' מספר הפלא 1820 God Secret"), the video of post /סוד-1820.
const FLAGSHIP = {
  ...describeMessageLink("https://www.youtube.com/watch?v=DClJVGBMCs0"),
  thumbnail: "/seals/1820-poster.jpg",
};
const FLAGSHIP_POST = publicPostHref({ slug: "סוד-1820" });
const CATEGORY = "צפונות בתורה";
const categoryHref = name => `/category/${encodeURIComponent(name.replaceAll(" ", "-"))}`;
const registeredHref = id => siteLinkById(id).href;
const LANGUAGE_POST = publicPostHref({ slug: "chibur-bein-hasafot-mafteach-lagan" });

const TOOLS = [
  ["gematria", "מחשבון גימטריה"],
  ["number", "דף המספר"],
  ["beit-midrash", "בית המדרש"],
  ["els", "הצופן התנ״כי"],
  ["codes", "ספריית הצפנים"],
  ["world", "העולם"],
  ["community-chat", "צ׳אט הקהילה"],
];

const READING = [
  ["חידושי הצלבות", categoryHref("חידושי הצלבות")],
  ["הצופן בסרטים", categoryHref("הצופן בסרטים")],
  ["מימד חמש", categoryHref("מימד חמש")],
  ["סוד החשמל", categoryHref("סוד החשמל")],
  ["מסרים", categoryHref("מסרים")],
  ["אור הגאולה", "/or-geula"],
];

function usePublicCapability(flag) {
  const { loading, publicState } = useFeatureState(flag, { requireFlag: true });
  return !loading && publicState === "open";
}

function GematriaDemo({ numberIsPublic }) {
  const [input, setInput] = useState("אחד");
  const term = input.normalize("NFC").replace(/[\u0591-\u05C7]/g, "").trim();
  const hasHebrew = /[א-ת]/.test(term);
  const valid = hasHebrew && /^[א-ת\s״׳"'־-]+$/.test(term);
  const value = valid ? calcGem(term) : null;
  const expression = valid ? term.replace(/\s+/g, " ") : "";
  return <section className="start29-block start29-demo" aria-labelledby="start29-demo">
    <h2 id="start29-demo">נסו גימטריה</h2>
    <label htmlFor="start29-term">מילה או ביטוי בעברית</label>
    <div className="start29-entry">
      <input id="start29-term" value={input} onChange={event => setInput(event.target.value)}
        maxLength={80} aria-describedby="start29-result" dir="rtl" />
      <output id="start29-result" htmlFor="start29-term" aria-live="polite">
        {valid ? <><small>גימטריה רגילה</small><strong>{value}</strong></> : term ? "הזינו אותיות בעברית" : "כאן יופיע הערך"}
      </output>
    </div>
    {valid ? <p className="start29-links">
      {numberIsPublic ? <a href={`/number/${value}`}>גלו את המספר {value}</a> : null}
      <a href={`${registeredHref("gematria")}?q=${encodeURIComponent(expression)}`}>פתחו את הביטוי במחשבון</a>
    </p> : null}
    <details className="start29-details">
      <summary>איך זה עובד?</summary>
      <p>בגימטריה רגילה לכל אות עברית יש ערך. לדוגמה, א = 1, ח = 8 וד = 4, ולכן ״אחד״ שווה 13. רווחים וסימני פיסוק אינם משנים את הסכום. בבית המדרש אפשר ללמוד שיטות חישוב נוספות.</p>
    </details>
  </section>;
}

function readLatestCodes(limit = 3) {
  return supabase.rpc("get_category_videos", { p_category: CATEGORY, p_limit: 30 }).then(({ data, error }) => {
    if (error) throw error;
    // Only items that actually play (a YouTube id or a stored video file), the newest first, as the source returns them.
    return (Array.isArray(data) ? data : []).filter(v => v && (v.yt || v.video_url)).slice(0, limit);
  });
}

const dateLabel = bilingualDateLabel;

function CodeVideo({ item }) {
  const title = String(item.title || "").replace(/<[^>]+>/g, "").trim();
  const href = item.slug ? publicPostHref({ slug: item.slug }) : null;
  const external = item.yt ? describeMessageLink(`https://www.youtube.com/watch?v=${item.yt}`) : null;
  const poster = item.poster_url || external?.thumbnail;
  const date = dateLabel(item.uploaded_at);
  return <li className="start29-code">
    {external ? <ExternalVideoFacade2029 link={{ ...external, thumbnail: poster }} title={title} context={date} />
      : <figure className="start29-native-video">
        {/* preload="none": the stored file is not requested before the person presses play. */}
        <video controls preload="none" playsInline poster={poster || undefined} src={item.video_url} aria-label={title} />
        <figcaption><strong dir="auto">{title}</strong>{date ? <small>{date}</small> : null}</figcaption>
      </figure>}
    {href ? <a className="start29-more" href={href} aria-label={`לצופן המלא ולהסבר: ${title}`}>לצופן המלא ולהסבר ←</a> : null}
  </li>;
}

export default function Start2029Page() {
  const numberIsPublic = usePublicCapability("lock_number");
  const worldIsPublic = usePublicCapability("lock_world");
  const elsIsPublic = usePublicCapability("lock_els");
  const visibleTools = TOOLS.filter(([id]) => (id !== "world" || worldIsPublic) && (id !== "els" || elsIsPublic));
  const [codes, setCodes] = useState({ loading: true, items: [] });
  useEffect(() => {
    applySeo({ title: "כאן מתחילים", path: "/start",
      description: "הכירו את סוד 1820, נסו גימטריה ובחרו מאיפה להמשיך לכלי המחקר, לבית המדרש ולצפנים האחרונים." });
    let live = true;
    readLatestCodes().then(items => live && setCodes({ items }), () => live && setCodes({ failed: true, items: [] }));
    return () => { live = false; };
  }, []);

  return <Sod2029Shell surface="world" introVariant="compact" symbol={<NavigationIcon2029 name="door" />}
    eyebrow="כאן מתחילים" title="ברוכים הבאים ל־SOD1820"
    description="אתר מחקר פתוח על הקוד שבתורה, במספרים ובמציאות. אפשר להתחיל לקרוא, לצפות ולחשב בלי חשבון.">
    <div className="start29" dir="rtl" data-experience-surface="start">
      <nav className="start29-paths" aria-label="בחירת מסלול היכרות">
        <a className="start29-door" href="#start29-secret">
          <NavigationIcon2029 name="door" />
          <span><b>להכיר את סוד 1820</b><small>הסיפור שממנו התחיל האתר</small></span>
        </a>
        <a className="start29-door" href="#start29-demo">
          <NavigationIcon2029 name="study" />
          <span><b>לנסות גימטריה</b><small>הזינו מילה וגלו את ערכה</small></span>
        </a>
        <a className="start29-door" href="#start29-reading">
          <NavigationIcon2029 name="world" />
          <span><b>לגלות מה חוקרים כאן</b><small>מדורי הקריאה והצפנים</small></span>
        </a>
      </nav>

      <section className="start29-block start29-secret" aria-labelledby="start29-secret">
        <h2 id="start29-secret">מהו סוד 1820?</h2>
        <ExternalVideoFacade2029 link={FLAGSHIP} title="סוד ה׳ · מספר הפלא 1820" context="סרטון הדגל של האתר" className="start29-flagship" />
        <div className="start29-explain">
          <p>שם ה׳ המפורש (הוי״ה) מופיע בחמשת חומשי התורה <b>1820</b> פעמים, כפי שמוסבר בסרטון.</p>
          <p><b><bdi>70 × 26 = 1820</bdi></b>. שבעים פנים לתורה, ו־26 הוא ערכו של שם הוי״ה בגימטריה רגילה.</p>
          <p>והפלא: המשפט <q>מספר שמות יהוה בכל התורה</q> עולה בגימטריה רגילה בדיוק <b>1820</b>. התורה מספרת בעצמה כמה פעמים כתוב בה שם ה׳.</p>
          <p>אותו מספר חוזר גם ב<q>עטרת תפארתכם</q> וב<q>הקדוש ברוך הוא תורה ישראל אחד</q>. מכאן שמו של האתר: <b>סוד 1820</b>.</p>
          <p className="start29-links">{numberIsPublic ? <a href="/number/1820">כל הרמזים של 1820</a> : null}<a href={FLAGSHIP_POST}>הפוסט המלא על הסוד</a></p>
        </div>
      </section>

      <GematriaDemo numberIsPublic={numberIsPublic} />

      <section className="start29-block" aria-labelledby="start29-tools">
        <h2 id="start29-tools">כלים</h2>
        <ul className="start29-directory">
          {visibleTools.map(([id, label]) => <li key={id}><a href={registeredHref(id)}>{label}</a></li>)}
        </ul>
      </section>

      <section className="start29-block" aria-labelledby="start29-reading">
        <h2 id="start29-reading">עולמות תוכן</h2>
        <div className="start29-languages">
          <h3>שבילי שפה</h3>
          <p className="start29-language-example"><b>אֶלֶף ↔ פֶּלֶא</b> <span aria-hidden="true">·</span> <b>אֶחָד / <bdi lang="en">One</bdi></b></p>
          <p>״אלף״ ו״פלא״ מורכבות מאותן אותיות, ושתיהן שוות {calcGem("אלף")} בגימטריה רגילה. ״אחד״ ו־<bdi lang="en">One</bdi> הן דוגמה לקשר של משמעות בין שפות.</p>
          <p><q>כִּי אָז אֶהְפֹּךְ אֶל־עַמִּים שָׂפָה בְרוּרָה</q> <cite>צפניה ג, ט</cite></p>
          <p className="start29-links"><a href={LANGUAGE_POST}>למבוא ״חיבור בין שפות״</a><a href={categoryHref("שבילי שפה")}>למדור שבילי שפה</a></p>
        </div>
        <ul className="start29-directory">
          <li><a href={categoryHref("סוד 1820")}>סוד 1820</a></li>
          <li><a href="#start29-codes">צפונות בתורה</a></li>
          {worldIsPublic ? <li><a href="/world?view=reality-map">מפת המציאות</a></li> : null}
          {READING.map(([label, href]) =>
            <li key={href}><a href={href}>{label}</a></li>)}
        </ul>
      </section>

      <section className="start29-block" aria-labelledby="start29-codes">
        <h2 id="start29-codes">הצפנים האחרונים · צפונות בתורה</h2>
        {codes.loading ? <CanonicalProgress compact title="טוען את הצפנים האחרונים" phase="קורא את שלושת הסרטונים האחרונים" /> : null}
        {codes.failed ? <p role="status">הצפנים אינם זמינים כרגע. <a href={registeredHref("codes")}>לספריית הצפנים</a></p> : null}
        {codes.items.length ? <ol className="start29-codes">{codes.items.map(item => <CodeVideo key={item.slug || item.yt || item.video_url} item={item} />)}</ol> : null}
        <p className="start29-links"><a href={categoryHref(CATEGORY)}>לכל הפוסטים של צפונות בתורה</a></p>
      </section>
      <a className="start29-door start29-signup" href="/login">
        <NavigationIcon2029 name="personal" />
        <span><b>הרשמה חינם</b><small>פתיחת חשבון בסוד 1820</small></span>
      </a>
    </div>
  </Sod2029Shell>;
}
