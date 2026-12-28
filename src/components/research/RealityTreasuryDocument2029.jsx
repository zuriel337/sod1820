// 337 · תיעוד פתוח במקומו. התמונה, המקור והמקום בזרם נשארים; רק המספר שבמוקד מתחלף.
// הפעולות הן הקיימות של האתר: חלונית המספר, דף המספר, העץ, הטופיקים והנהרות. אין כאן חישוב, אימות או שמירה.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import { NumberOrigin2029, ResearchText2029 } from "./ResearchNumbers2029.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { useFeatureState } from "../MaintenanceLock.jsx";
import ShareActions from "../ShareActions.jsx";
import CanonicalMediaImage2029 from "../experience2029/CanonicalMediaImage2029.jsx";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { publicMediaCaption, publicMediaTitle } from "../../lib/presentation/contentTitle.js";
import { thumb } from "../../lib/img.js";
import { holdPlace, wasReturnedEntry } from "../../lib/historyEntryMemory2029.js";
import { TREASURY_RIVERS_2029, TREASURY_TOPICS_2029, recordSourceHref2029, topicMatch2029, treasuryRiverAccepted2029, treasuryRiverOffered2029 } from "../../lib/research/realityTreasury2029.js";
import { worldMediaPublicShare } from "../../lib/research/worldFindingShare.js";
import { treasuryFocus2029, treasuryNumbers2029, treasuryResearchContext2029, treasuryRole2029, treasuryRoutes2029 } from "../../lib/research/treasuryNumbers2029.js";
import InsightLeaf2029 from "./InsightLeaf2029.jsx";
import RecordContext2029 from "./RecordContext2029.jsx";
import RecordUnit2029 from "./RecordUnit2029.jsx";
import { InsightFacts2029, RecordWhen2029 } from "./RealityRecord2029.jsx";
import { cipherClue2029 } from "../../lib/research/recordCipher2029.js";
import { skipNumbers2029 } from "../../lib/research/recordNumbers2029.js";

const RecordCipher = React.lazy(() => import("./RecordCipher2029.jsx"));
const RELATED_STEP = 8;
const TO_TOP = Object.freeze({ treasury: "top" });
const read = new Map(); // הטקסט הציבורי של תמונה שכבר נקרא בביקור הזה
const allowed = (feature) => !feature.loading && (!feature.blocked || feature.adminViewAllowed);

async function readPictureText(doc) {
  if (read.has(doc.id)) return read.get(doc.id);
  const { data, error } = await getPublicResearchClient().from("gallery_images").select("id,ocr_text").in("id", doc.ids)
    .eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true);
  if (error) throw error;
  const text = (data || []).map((row) => row.ocr_text).find((value) => typeof value === "string" && value.trim()) || "";
  read.set(doc.id, text);
  return text;
}

export default function RealityTreasuryDocument2029({ doc, face, focus, state, stage, hrefFor, onFocus, onClose }) {
  const host = useRef(null);
  const shell = use2029Shell();
  const research = useResearch();
  const numberOpen = allowed(useFeatureState("lock_number", { requireFlag: true }));
  const [text, setText] = useState(() => (read.has(doc.id) ? read.get(doc.id) : null));
  const [allRelated, setAllRelated] = useState(false);

  useEffect(() => {
    let alive = true;
    readPictureText(doc).then((value) => { if (alive) setText(value); }, () => { if (alive) setText(""); });
    return () => { alive = false; };
  }, [doc]);
  // קישור ישיר וחזרה מדף המספר נוחתים על התיעוד עצמו גם כשתמונות שמעליו נטענות אחריו; נגיעה או גלילה משחררות מיד.
  useEffect(() => {
    const node = host.current;
    node.focus({ preventScroll: true });
    // בחזרה הקורא המשותף משחזר את הקישור המדויק, גם אם הוא נמוך מראש התיעוד.
    if (wasReturnedEntry()) return undefined;
    node.scrollIntoView({ block: "start", behavior: "instant" });
    return holdPlace(NaN, { ms: 8000, anchor: { id: node.id, path: [], base: node.getBoundingClientRect().top } });
  }, [doc.id]);

  const numbers = useMemo(() => treasuryNumbers2029(doc, { ocrText: text || "" }), [doc, text]);
  const entry = treasuryFocus2029(numbers, focus ?? face), focused = entry;
  const role = treasuryRole2029(numbers, entry), dates = numbers.dates.filter(({ iso }) => iso !== doc.date.iso).slice(0, 4);
  const routes = useMemo(() => (entry ? treasuryRoutes2029(doc, entry.value, state) : null), [doc, entry?.value, state]);
  const lotto = TREASURY_TOPICS_2029.find((t) => t.key === "lotto");
  const rivers = [
    ...(routes?.families || []).map((base) => ({ key: `family:${base}`, name: `נהר ${base}`, patch: { family: base } })),
    ...(topicMatch2029(doc, lotto) === "core" ? [{ key: "topic:lotto", name: "נהר הלוטו", patch: { topic: "lotto" } }] : []),
  ].filter(({ key }) => treasuryRiverOffered2029(key));
  // כתובת של צופן שנכתבה במילים מוצגת כצופן עצמו, מתחת למילים
  const told = `${doc.name || ""}\n${doc.description || ""}`, coded = useMemo(() => Boolean(cipherClue2029(told)), [told]);
  const title = publicMediaTitle(doc.name), caption = publicMediaCaption(doc.description)?.replace(/[\s—–-]*\/codes\/[^\s)]+/gu, "");
  // אותו שיתוף ציבורי של תמונות הזרם, עם אותן בדיקות: קישור למקום התמונה בגלריה ולא לכתובת הקובץ
  // לפרסום של האתר אין מקום בגלריה: משתפים את הדף הציבורי שלו כשיש לו כזה
  const seat = doc.seats?.find((one) => one.id === stage?.occurrenceId);
  const placementId = seat?.id || doc.id;
  const share = useMemo(() => (!doc.url ? null : doc.ref ? doc.from?.href && { url: window.location.origin + doc.from.href, title } : worldMediaPublicShare({ galleryImageId: placementId, sourceRef: `gallery_images:${placementId}`, imageUrl: doc.url, label: title,
    access: { scope: "public" }, legacyPlacement: { galleryImageId: placementId, wpGalleryId: seat?.wp ?? doc.galleries[0]?.wp } }, { origin: window.location.origin })), [doc, title, placementId, seat]);
  // דילוג של צופן הוא פרט של הצופן, שכבר מוצג לידו. הוא נשאר ברשומה ונפתח מהמילים
  const skips = useMemo(() => skipNumbers2029(told), [told]), linked = numbers.related.filter((item) => item === entry || !skips.includes(item.value));
  const related = allRelated ? linked : linked.filter((item, index) => index < RELATED_STEP || item === entry);

  // נקודת החיבור: ההקשר המשותף של האתר. ממנו קוראים החלונית, דף המספר, העולם והמסעות הקיימים.
  const all = [numbers.primary, ...numbers.related, ...numbers.mentions].filter(Boolean), known = all.map((one) => one.value);
  const find = (value) => all.find((one) => one.value === value) || { value, basis: "authored" };
  const remember = (chosen) => {
    const entry = chosen?.value ? chosen : focused, href = hrefFor({ focus: entry.value });
    research.updateResearchContext?.((current) => ({
      ...treasuryResearchContext2029(doc, entry, { href, occurrenceId: placementId, role: entry === numbers.primary ? "primary" : entry.basis }),
      returnTo: { href, label: "חזרה לתיעוד", subject: current?.subject, selection: current?.selection, lens: current?.lens, dimensions: current?.dimensions, journey: current?.journey },
    }));
    // הכתובת שאליה חוזרים כוללת את התמונה ואת המוקד
    if (focus !== entry.value) onFocus(entry.value);
  };
  const openNumber = () => {
    remember();
    shell.openNumber({ type: "number", id: String(entry.value), label: String(entry.value), resultValue: entry.value, href: routes.number });
  };
  const choice = (item, kind) => (
    <button key={item.value} type="button" className="tr29-num" data-kind={kind} aria-pressed={item === entry} onClick={() => onFocus(item.value)}
      aria-label={[item.value, treasuryRole2029(numbers, item), item.method].filter(Boolean).join(", ")}>
      <b dir="ltr">{item.value}</b>{item.method && <small>{item.method}</small>}
    </button>
  );

  const origin = ({ value }) => { remember(find(value)); return { source: doc.ref || `gallery_images:${placementId}`, sourceLabel: title }; };

  return (
    <article ref={host} tabIndex={-1} className="tr29-stage" id={`treasury-doc-${doc.id}`} aria-label={title || "תיעוד מהגלריה"}
      onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}>
      <div className="tr29-eye">{doc.url ? <a className="tr29-picture" href={doc.url} target="_blank" rel="noreferrer" aria-label="פתיחת התמונה בגודל המקורי">
        <CanonicalMediaImage2029 src={thumb(doc.url, 1200, 78)} alt={title || ""} loading="eager" decoding="async" />
      </a> : <NumberOrigin2029.Provider value={origin}><InsightLeaf2029 text={doc.description} numbers={known} data-size="open" /></NumberOrigin2029.Provider>}</div>

      <div className="tr29-study">
        <button type="button" className="r29-btn is-quiet is-icon tr29-close" onClick={onClose} aria-label="סגירת התיעוד">×</button>
        {title && <NumberOrigin2029.Provider value={origin}><h3 className="tr29-title"><ResearchText2029 text={title} numbers={known} /></h3></NumberOrigin2029.Provider>}
        {doc.url && <RecordWhen2029 doc={doc} />}
        {entry && (
          <div className="tr29-seat" aria-live="polite">
            <span className="r29-medal" data-digits={String(entry.value).length}><span dir="ltr">{entry.value}</span></span>
            <p>{role}{entry.method && entry.basis !== "seen" && <small>{entry.method}, כפי שנקרא מהתמונה</small>}</p>
          </div>
        )}
        {entry && numberOpen && (
          <div className="tr29-act">
            <button type="button" className="r29-btn is-gold" onClick={openNumber}>חלונית המספר</button>
            <Link className="r29-btn is-quiet" to={routes.number} onClick={remember}>דף המספר</Link>
          </div>
        )}

        {!doc.url && <InsightFacts2029 doc={doc} />}
        {/* אין תמונה בלי טקסט: מה שנכתב עליה עומד לידה, לפני רשימות המספרים */}
        {caption && doc.url && <NumberOrigin2029.Provider value={origin}>
          <p className="tr29-caption">{caption.split("\n").map((one, i) => <React.Fragment key={i}>{i > 0 && "\n"}<ResearchText2029 text={one} numbers={known} /></React.Fragment>)}</p>
        </NumberOrigin2029.Provider>}
        {coded && <React.Suspense fallback={<p className="rc29-cipher is-waiting" role="status" data-world-return-pending>מביא את הצופן…</p>}><RecordCipher text={told} /></React.Suspense>}
        {doc.url && <RecordContext2029 doc={doc} docs={state.docs} stage={stage} near />}

        {text === null ? <p className="r29-status tr29-reading" role="status">קורא את המספרים של התיעוד…</p> : (
          <div className="tr29-numbers">
            {numbers.primary && linked.length + numbers.mentions.length > 0 && <div role="group" aria-label="המספר הראשי"><h4>ראשי</h4>{choice(numbers.primary, "primary")}</div>}
            {related.length > 0 && (
              <div role="group" aria-label="מספרים קשורים"><h4>קשורים</h4>{related.map((item) => choice(item, "related"))}
                {related.length < linked.length && <button type="button" className="tr29-num" onClick={() => setAllRelated(true)}>עוד {linked.length - related.length}</button>}
              </div>
            )}
            {numbers.mentions.length > 0 && (
              <details open={numbers.mentions.includes(entry) || undefined}>
                <summary>{numbers.mentions.length === 1 ? "מספר אחד שמוזכר בתמונה" : `${numbers.mentions.length} מספרים שמוזכרים בתמונה`}</summary>
                <div role="group" aria-label="אזכורים, לא נבדקו">{numbers.mentions.map((item) => choice(item, "mention"))}</div>
              </details>
            )}
            {dates.length > 0 && (
              <div className="tr29-dates"><h4>{dates.length > 1 ? "תאריכים נוספים" : "תאריך נוסף"}</h4>
                {dates.map(({ iso, basis }) => {
                  const full = formatFullContentCardDate(iso);
                  return <time key={iso} dateTime={iso} title={basis}>{full ? <>{full.hebrew} <span dir="ltr">{full.gregorian}</span></> : iso}</time>;
                })}
              </div>
            )}
          </div>
        )}

        <div className="tr29-source">
          {share && <ShareActions type="image" {...share} title={share.title} variant="icon" sourceSurface="reality_treasury_2029" force />}
          <p>{!doc.seats?.length && doc.galleries.map((g) => <Link key={g.wp} to={recordSourceHref2029(doc, g.wp)}>{g.name}</Link>)}{doc.from && (doc.from.href ? <Link to={doc.from.href}>{doc.from.label}</Link> : doc.from.label)}</p>
        </div>
      </div>
      <RecordUnit2029 doc={doc} value={entry?.value ?? null} routes={routes} layered onLeave={remember}>
        {entry && (routes.more > 0 || rivers.length > 0) && <li data-key="docs"><b>תיעודים</b><div>
          {routes.more > 0 && <Link to={hrefFor({ number: entry.value }, true)} state={TO_TOP}><span>עוד {routes.more} תיעודים עם <bdi>{entry.value}</bdi></span></Link>}
          {rivers.map(({ key, name, patch }) => {
            const river = TREASURY_RIVERS_2029[key] || {};
            return <Link key={key} to={river.approved || hrefFor({ ...patch, view: "river" }, true)} state={river.approved ? undefined : TO_TOP}>{name}{!treasuryRiverAccepted2029(river) && ", מועמד"}</Link>;
          })}
        </div></li>}
      </RecordUnit2029>
    </article>
  );
}
