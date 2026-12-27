import { bilingualDateLabel } from "../lib/relativeTime2029.js";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { siteLinkById } from "../../supabase/functions/_shared/siteLinkRegistry.js";
import { calcGem } from "../lib/gematriaCore.js";
import { useFeatureState } from "../lib/featureState.js";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { GemExpression2029, GemValue2029 } from "../components/experience2029/GemOperand2029.jsx";
import ExternalVideoFacade2029 from "../components/experience2029/ExternalVideoFacade2029.jsx";
import { NewsletterSignup2029 } from "../components/StayUpdatedCTA.jsx";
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
const SECRET_PHRASE = "מספר שמות יהוה בכל התורה";
const SECRET_VALUE = calcGem(SECRET_PHRASE);
const REGULAR = "רגיל";
const INTRO = "תורה, מספרים וגילויים במציאות. הכניסה פתוחה לכולם.";
const CATEGORY = "צפונות בתורה";
const categoryHref = name => `/category/${encodeURIComponent(name.replaceAll(" ", "-"))}`;
const registeredHref = id => siteLinkById(id).href;
const LANGUAGE_POST = publicPostHref({ slug: "chibur-bein-hasafot-mafteach-lagan" });

// Internal destinations use the router's own navigation (no full reload) and still render a real href for Google and for opening in a new tab.
function Go({ href, children, ...rest }) {
  return typeof href === "string" && href.startsWith("/") ? <Link to={href} {...rest}>{children}</Link> : <a href={href} {...rest}>{children}</a>;
}

const TOOLS = [
  ["gematria", "מחשבון גימטריה", "calculator"],
  ["number", "דף המספר", "number"],
  ["beit-midrash", "בית המדרש", "study"],
  ["els", "הצופן התנ״כי", "els"],
  ["codes", "ספריית הצפנים", "video"],
  ["heichal", "ההיכל", "heichal"],
  ["world", "העולם", "world"],
  ["community-chat", "צ׳אט הקהילה", "community"],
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

function StartEquation({ phrase, numberIsPublic, children }) {
  const value = calcGem(phrase);
  if (!numberIsPublic) return <>{children ?? phrase} = <b>{value}</b></>;
  return <>
    <GemExpression2029 phrase={phrase} value={value} method={REGULAR}>{children}</GemExpression2029>
    {" = "}
    <GemValue2029 phrase={phrase} value={value} method={REGULAR} />
  </>;
}

function GematriaDemo({ numberIsPublic }) {
  const [input, setInput] = useState("אחד");
  const term = input.normalize("NFC").replace(/[\u0591-\u05C7]/g, "").trim();
  const hasHebrew = /[א-ת]/.test(term);
  const valid = hasHebrew && /^[א-ת\s״׳"'־-]+$/.test(term);
  const value = valid ? calcGem(term) : null;
  const expression = valid ? term.replace(/\s+/g, " ") : "";
  return <section className="start29-demo" aria-labelledby="start29-demo">
    <h2 id="start29-demo">נסו גימטריה</h2>
    <label htmlFor="start29-term">מילה או ביטוי בעברית</label>
    <div className="start29-entry">
      <input id="start29-term" value={input} onChange={event => setInput(event.target.value)}
        maxLength={80} aria-describedby="start29-result" dir="rtl" />
      <output id="start29-result" htmlFor="start29-term" aria-live="polite">
        {valid ? <><small>גימטריה רגילה</small><strong key={value} className={input === "אחד" ? undefined : "start29-result-change"}>
          {numberIsPublic ? <GemValue2029 phrase={expression} value={value} method={REGULAR} /> : value}
        </strong></> : term ? "הזינו אותיות בעברית" : "כאן יופיע הערך"}
      </output>
    </div>
    <div className="start29-demo-actions">
      {valid ? <>
        {numberIsPublic ? <GemExpression2029 className="start29-demo-expression" phrase={expression} value={value} method={REGULAR} /> : null}
        <Go href={`${registeredHref("gematria")}?q=${encodeURIComponent(expression)}`} aria-label="פתחו את הביטוי במחשבון">למחשבון</Go>
        {numberIsPublic ? <Go href={`/number/${value}`} aria-label={`גלו את המספר ${value}`}>לדף המספר</Go> : null}
      </> : null}
    </div>
    <details className="start29-details">
      <summary>איך זה עובד?</summary>
      <p>בגימטריה רגילה לכל אות עברית יש ערך. לדוגמה, א = 1, ח = 8 וד = 4, ולכן <StartEquation phrase="אחד" numberIsPublic={numberIsPublic} />. רווחים וסימני פיסוק אינם משנים את הסכום. בבית המדרש אפשר ללמוד שיטות חישוב נוספות.</p>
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
    {href ? <Go className="start29-more" href={href} aria-label={`לצופן המלא ולהסבר: ${title}`}>לצופן המלא ולהסבר ←</Go> : null}
  </li>;
}

export default function Start2029Page() {
  const numberIsPublic = usePublicCapability("lock_number");
  const worldIsPublic = usePublicCapability("lock_world");
  const elsIsPublic = usePublicCapability("lock_els");
  const hall = useFeatureState("lock_heichal", { requireFlag: true, readPublic: true });
  const hallIsPublic = !hall.loading && hall.publicState === "open";
  const visibleTools = TOOLS.filter(([id]) => (id !== "world" || worldIsPublic) && (id !== "els" || elsIsPublic) && (id !== "heichal" || hallIsPublic));
  const [codes, setCodes] = useState({ loading: true, items: [] });
  useEffect(() => {
    applySeo({ title: "כאן מתחילים", path: "/start",
      description: "הכירו את סוד 1820, נסו גימטריה ובחרו מאיפה להמשיך לכלי המחקר, לבית המדרש ולצפנים האחרונים." });
    let live = true;
    readLatestCodes().then(items => live && setCodes({ items }), () => live && setCodes({ failed: true, items: [] }));
    return () => { live = false; };
  }, []);

  return <Sod2029Shell surface="world" help="start" introVariant="compact" symbol={<NavigationIcon2029 name="door" />}
    title="כאן מתחילים" description={INTRO}>
    <div className="start29" dir="rtl" data-experience-surface="start">
      <div className="start29-opening">
        <section className="start29-secret" aria-labelledby="start29-secret">
          <h2 id="start29-secret">סוד 1820</h2>
          <div className="start29-formula" dir="ltr">
            <span><b>{calcGem("סוד")}</b><small dir="rtl">סוד</small></span>
            <span className="start29-operator">×</span>
            <span><b>{calcGem("יהוה")}</b><small dir="rtl">הוי״ה</small></span>
            <span className="start29-operator">=</span>
            <strong>{SECRET_VALUE}</strong>
          </div>
          <nav className="start29-paths" aria-label="בחירת מסלול היכרות">
            <a href="#start29-film"><NavigationIcon2029 name="video" />לצפות</a>
            <a href="#start29-demo"><NavigationIcon2029 name="calculator" />לנסות גימטריה</a>
            <a href="#start29-reading"><NavigationIcon2029 name="world" />לגלות</a>
          </nav>
        </section>
        <GematriaDemo numberIsPublic={numberIsPublic} />
        <div className="start29-film" id="start29-film">
          <ExternalVideoFacade2029 link={FLAGSHIP} title="סוד ה׳ · מספר הפלא 1820" className="start29-flagship" />
        </div>
      </div>

      <section className="start29-explain" aria-labelledby="start29-explain">
        <h2 id="start29-explain">מהו סוד 1820?</h2>
        <div>
          <p>שם ה׳ המפורש (הוי״ה) מופיע בחמשת חומשי התורה <b>1820</b> פעמים, כפי שמוסבר בסרטון. שבעים פנים לתורה, ו־26 הוא ערכו של שם הוי״ה בגימטריה רגילה.</p>
          <p>והפלא: <StartEquation phrase={SECRET_PHRASE} numberIsPublic={numberIsPublic} /> בגימטריה רגילה. התורה מספרת בעצמה כמה פעמים כתוב בה שם ה׳.</p>
          <p>אותו מספר חוזר ב<StartEquation phrase="עטרת תפארתכם" numberIsPublic={numberIsPublic} /> וב<StartEquation phrase="הקדוש ברוך הוא תורה ישראל אחד" numberIsPublic={numberIsPublic} />. מכאן שמו של האתר.</p>
          <p className="start29-links">{numberIsPublic ? <Go href="/number/1820">כל הרמזים של 1820</Go> : null}<Go href={FLAGSHIP_POST}>הפוסט המלא על הסוד</Go></p>
        </div>
      </section>

      <div className="start29-atlas">
        <section className="start29-block" aria-labelledby="start29-tools">
          <h2 id="start29-tools">כלים</h2>
          <ul className="start29-directory">
            {visibleTools.map(([id, label, icon]) => <li key={id}><Go href={registeredHref(id)}><NavigationIcon2029 name={icon} />{label}</Go></li>)}
          </ul>
        </section>

        <section className="start29-block" aria-labelledby="start29-reading">
          <h2 id="start29-reading">עולמות תוכן</h2>
          <div className="start29-languages">
            <h3>שבילי שפה</h3>
            <p className="start29-language-example">
              <StartEquation phrase="אלף" numberIsPublic={numberIsPublic}>אֶלֶף</StartEquation>
              <span aria-hidden="true">↔</span>
              <StartEquation phrase="פלא" numberIsPublic={numberIsPublic}>פֶּלֶא</StartEquation>
            </p>
            <p>״אלף״ ו״פלא״ מורכבות מאותן אותיות והערך שלהן זהה בגימטריה רגילה. ״אחד״ ו־<bdi lang="en">One</bdi> הן דוגמה לקשר של משמעות בין שפות.</p>
            <p><q>כִּי אָז אֶהְפֹּךְ אֶל־עַמִּים שָׂפָה בְרוּרָה</q> <cite>צפניה ג, ט</cite></p>
            <p className="start29-links"><Go href={LANGUAGE_POST}>למבוא ״חיבור בין שפות״</Go><Go href={categoryHref("שבילי שפה")}>למדור שבילי שפה</Go></p>
          </div>
          <ul className="start29-directory">
            <li><Go href={categoryHref("סוד 1820")}>סוד 1820</Go></li>
            <li><a href="#start29-codes">צפונות בתורה</a></li>
            {worldIsPublic ? <li><Go href="/world?view=reality-map">מפת המציאות</Go></li> : null}
            {READING.map(([label, href]) =>
              <li key={href}><Go href={href}>{label}</Go></li>)}
          </ul>
        </section>

      </div>

      <section className="start29-block" aria-labelledby="start29-codes">
        <h2 id="start29-codes">הצפנים האחרונים · צפונות בתורה</h2>
        {codes.loading ? <CanonicalProgress compact title="טוען את הצפנים האחרונים" phase="קורא את שלושת הסרטונים האחרונים" /> : null}
        {codes.failed ? <p role="status">הצפנים אינם זמינים כרגע. <Go href={registeredHref("codes")}>לספריית הצפנים</Go></p> : null}
        {codes.items.length ? <ol className="start29-codes">{codes.items.map(item => <CodeVideo key={item.slug || item.yt || item.video_url} item={item} />)}</ol> : null}
        <p className="start29-links"><Go href={categoryHref(CATEGORY)}>לכל הפוסטים של צפונות בתורה</Go></p>
      </section>
      <section className="start29-closing" aria-labelledby="start29-closing">
        <h2 id="start29-closing">נשארים מעודכנים</h2>
        <p>הירשמו לעדכונים ותקבלו הודעה על גילויים ותכנים חדשים באתר.</p>
        <NewsletterSignup2029 variant="compact" submitLabel="הירשמו לעדכונים" />
        <Go className="start29-signup" href="/login">
          <NavigationIcon2029 name="personal" />
          <span><b>הרשמה חינם</b><small>פתיחת חשבון בסוד 1820</small></span>
        </Go>
      </section>
    </div>
  </Sod2029Shell>;
}
