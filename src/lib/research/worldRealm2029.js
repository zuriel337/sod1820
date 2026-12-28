// 337 · חדרי העולם: מבט אחד על אותם מקורות קיימים. חמש קריאות ציבוריות קטנות, בלי סריקה, בלי AI, בלי מאגר ובלי כתיבה.
// כל חדר עומד בפני עצמו: קורא שלא ענה אינו מסתיר חדר אחר ואינו מוצג כ"אין חומר".
import { selectionSource } from "./worldCapabilityNavigation2029.js";
import { currentYears2029 } from "./gematriaTime2029.js";
import { TIME_DISCOVERIES } from "./timeDiscoveries2029.js";
import { readTimeFindings2029 } from "./timeFindings2029.js";
import { buildTreasuryDocs2029, loadFamilies2029, topicShortName2029 } from "./realityTreasury2029.js";

const STREAM_FIELDS = "id,gallery_id,wp_gallery_id,image_url,thumb_url,published,min_tier,curator_hidden,occurred_at,stream_at,date_derived:ocr_meta->>date_derived,discovered_at:ocr_meta->>discovered_at,name,description,primary_value,all_values,related_values,source,image_type,gallery:galleries(id,name,wp_gallery_id)";
const rows = ({ data, error }) => { if (error || !Array.isArray(data)) throw error || new Error("invalid_response"); return data; };

// תנאי הצפייה הציבורי בתיעוד, פעם אחת לכל קריאות העולם. בזרם עומדת גם תובנה שהיא מילים בלבד; שורה בלי תמונה ובלי מילים נופלת אצל בונה התיעודים.
const publicRows = (query) => query.eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true);
const visibleImages = (query) => publicRows(query).not("image_url", "is", null);

// התיעודים האחרונים בזרם, עם מספר ראשי שמור. התאריך לפי אותו כלל של האוצר.
export function realmDocs2029(images, limit = 4) {
  const gals = [...new Map(images.filter((row) => row.gallery).map((row) => [row.gallery.id, row.gallery])).values()];
  return buildTreasuryDocs2029({ gals, imgs: images }).filter((doc) => doc.kind !== "video" && doc.primaries.length).slice(0, limit);
}

// טופיק שיש לו תמונות שהקורא רשאי לראות הוא שער. הסדר: כמה כאלה יש בו. תמונה מוסתרת או לא מפורסמת אינה נספרת.
export function realmTopics2029(cards, visible, limit = 8) {
  return cards.map((card) => ({ slug: card.slug, value: card.numbers?.[0] ?? null, name: topicShortName2029(card.title), count: new Set((card.image_ids || []).filter((id) => visible.has(id))).size }))
    .filter((topic) => topic.slug && topic.name && topic.count).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "he")).slice(0, limit);
}

// הסדרות כפי שהן רשומות בעץ. מוצגים השם והמספרים בלבד: הפירוש והביטויים שברשומה מחכים לאימות במנוע.
export function realmSeries2029(series) {
  return series.map((row) => ({ id: row.id, name: String(row.name || "").split(/\s+[—–]\s+/u)[0].trim(), numbers: (row.numbers || []).filter(Number.isSafeInteger) }))
    .filter((row) => row.name && row.numbers.length > 1);
}

// "העת הזאת": הממצא החדש ביותר במאגר שהשנה הנוכחית כתובה בו. אם אין, הגילוי שנבחר ביד לשנה הזאת, ובשנה אחרת לא מוצג רמז ישן.
export async function realmTime2029(client, now = currentYears2029()) {
  const [found] = (await readTimeFindings2029(client, { limit: 1, now })) || [];
  return [found || TIME_DISCOVERIES.find((item) => item.value === now.hebrew % 1000)].filter(Boolean);
}

async function loadTopics(client) {
  const cards = await client.from("topic_cards_public").select("slug,title,numbers,image_ids").neq("image_ids", "{}").limit(60).then(rows);
  const ids = [...new Set(cards.flatMap((card) => card.image_ids || []))];
  if (!ids.length) return [];
  const seen = await visibleImages(client.from("gallery_images").select("id").in("id", ids)).limit(1000).then(rows);
  return realmTopics2029(cards, new Set(seen.map((row) => row.id)));
}

export async function loadWorldRealm2029({ client, contributions = CONTRIBUTIONS_STREAM_ADMITTED_2029 }) {
  const [docs, families, topics, series, time] = await Promise.allSettled([
    publicRows(client.from("gallery_images").select(STREAM_FIELDS).eq("source", "update")).order("stream_at", { ascending: false, nullsFirst: false }).order("id").limit(12).then(rows).then((data) => realmDocs2029(data, 12)),
    loadFamilies2029(client, [16]),
    loadTopics(client),
    client.from("number_series").select("id,name,numbers").eq("is_active", true).order("created_at").limit(24).then(rows).then(realmSeries2029),
    realmTime2029(client),
  ]);
  const [published] = await Promise.allSettled([import("./streamMessages2029.js").then(async (m) => m.withMessageDocs2029(docs.value || [], await m.readStreamMessages2029(client, { limit: 12 })))]);
  const value = (result) => (result.status === "fulfilled" ? result.value : null);
  // תרומה מאושרת של חוקר היא אותה רשומה, והיא מצטרפת רק כשהחיבור נפתח. כשהקריאה שלה לא ענתה, הזרם עומד בלעדיה.
  const given = contributions ? await import("./contributionStream2029.js").then((m) => m.readContributionDocs2029(client)).catch(() => []) : [];
  // פרסומים ציבוריים עם תמונה וגימטריה עומדים בחדר לצד תמונות הזרם, לפי מועד ההגעה. כשהקריאה שלהם לא ענתה, תמונות הזרם נשארות.
  const stream = value(docs) && [...(value(published) || value(docs)), ...given].sort((a, b) => (Date.parse(b.arrived) || 0) - (Date.parse(a.arrived) || 0));
  // אותם תיעודים בדיוק: ארבעת החדשים בזרם, וכולם על ציר ההתגלות
  return { docs: stream && stream.slice(0, 4), axis: stream, family: value(families)?.[16] || null, topics: value(topics), series: value(series), time: value(time) };
}

// הודעה מהקהילה נפתחת בזרם של דף הקהילה. עד שהקהילה המלכותית משתחררת, בחבילת העולם הערך false וההודעה נפתחת במקום הקריאה שלה בעולם, כמו באתר היום.
export const COMMUNITY_STREAM_ADMITTED_2029 = false;

// תרומה מאושרת של חוקר בזרם ובציר: אותה רשומה, בלי העתק. סגור עד החלטה על החיבור; מסך שני המסלולים שבפריוויו קורא אותן במפורש ומראה איך זה נראה.
export const CONTRIBUTIONS_STREAM_ADMITTED_2029 = false;

// "מה הקהילה חוקרת" בנוי ומוכן: top_collective נותן את רשימת המספרים, ומספר החוקרים נקרא מ־entity_collective_count, המקור הקנוני. אבל שכבת הקריאה הציבורית (public-reading-deploy/transport.js, חבילה 7) עוד אינה מתירה אותם.
// עד שהבעלים מאשר שם את שתי הקריאות, הכפתור אינו מוצג, כדי שלא יהיה כפתור שלא עונה.
export const COLLECTIVE_READ_ADMITTED_2029 = false;

// W08/W11 · סדרי עיון על ממצאים ציבוריים קיימים. המפתחות אינם מעניקים הרשאת קריאה.
// כל הצגה תלויה גם בהודעה הנכונה ובנוסח שנבדק. אין אחסון של הודעה, הצמדה או רשומת מחקר חדשה.
export const ZVI_READINGS = [
  {"id": "mercy", "title": "רחמים", "question": "מה מחבר בין פסוק ללשון זהורית?", "citation": "תהלים ק״ג, ח׳", "lines": ["רחום וחנון יהוה ארך אפים ורב חסד", "לשון זהורית + חי"], "note": "צבי קורא את פסוק הרחמים דרך עבודת יום הכיפורים. הסימן + בהודעה מפריד בין שני איברים. אם מוסיפים ו׳ לפני ״חי״ מקבלים 1038.", "values": true, "proofs": [{"id": "cae8f5eb-1cba-486a-a52d-7f4e67932e3f", "label": "הפסוק", "digest": "8eb4272df4a4ee86fbc15cf573760ad55277b6d79d111124e513298bd079bbc5"}, {"id": "75aa3b81-5bd8-4f24-954a-c75f3f8f2600", "label": "שני האיברים", "digest": "7f8d09c1a59701b788cb60c7e7c5085bbd422d74e9bd97b54cf8044866682758"}], "station": 1, "continuation": "light"},
  {"id": "light", "title": "אור", "question": "מה מסתתר בתחילת שבע התיבות?", "citation": "תהלים ק״ג, ח׳ · ראשי תיבות", "lines": ["ר ו י א א ו ח", "יהי אור"], "note": "באותה הודעה צבי עובר מן הפסוק השלם אל האות הראשונה בכל תיבה. הוא מקשר את האור למידות הרחמים. אלה שתי קריאות של אותו מקור.", "values": true, "proofs": [{"id": "30ae137b-8272-4d56-bf5c-44972b177823", "label": "ראשי התיבות", "digest": "1b34509e4e12bf7b9c1df6a5afb45a57af75706869e6c097d5f09ce981dd6b96"}, {"id": "4eb94cb5-3c93-448c-bbd3-05c5f48a08a8", "label": "יהי אור", "digest": "0c2cd3f8e935793cabd8ce335792b19814db061e5a3fd2674c800a24f36c7209"}], "station": 2, "continuation": "creation"},
  {"id": "creation", "title": "בריאה", "question": "מה קדם לבריאה?", "citation": "בראשית א׳, א׳ · דרשת צבי", "lines": ["בראשית", "קודם כל תשובה"], "note": "מ״יהי אור״ צבי חוזר למילה הראשונה בתורה. הוא קורא את הסדר ״בראשית ברא״ כרמז לכך שהתשובה קודמת לבריאה. בהודעה נוספת הוא מייחס את הדרשה לאביר יעקב. מראה המקום בספריו עדיין בבירור.", "values": true, "proofs": [{"id": "b5ba27a0-073a-4a86-83b4-db518987e28b", "label": "לפני האור", "digest": "109cb80de704594fb3a6ab83f5b59fa54988f2e1cffb5d7fda90bd5516a06036"}, {"id": "a8cccc1b-b298-4cd0-ba3d-ea3eed77a03f", "label": "הייחוס בדרשה", "digest": "867322f6a29209226f23ab1a12f715293208c724014b51cb4aa119ab913cd97c"}], "station": 3, "continuation": "crown"},
  {"id": "crown", "title": "כתר", "question": "כיצד נקשרת שנה להארת פנים?", "citation": "תשפ״ו · כתיב השנה בלי האלפים", "lines": ["כתר עליון", "הארת פנים", "תשפ״ו"], "note": "בסוף דרשת התשובה צבי מאחל לקוראיו שנה של הארת פנים. הוא מצרף את הכתר לברכה. הפירוש לשנה הוא של צבי.", "values": true, "proofs": [{"id": "1118f3ab-e4eb-43c2-9da1-23be09599d7b", "label": "הכתר והשנה", "digest": "464697eae100d3a6f75568cf030518ea93f9ffe8ca4fb91dea9dd14b8482cca6"}, {"id": "d42d3695-bddc-46b5-9c48-bb5082c833c5", "label": "הארת פנים", "digest": "0a43d5704ebc47c01324bbd0cafaff42db5e28eab3a0a58813dbd3b9dcc815fc"}], "station": 4, "continuation": "dawn"},
  {"id": "dawn", "title": "שחר", "question": "מה השתנה בין ״יהי אור״ ל״ויהי אור״?", "citation": "בראשית א׳, ג׳ · מסיום הדרשה", "lines": ["יהי אור", "ויהי אור", "רחל"], "note": "ו׳ אחת מוסיפה שש. צבי קורא ב״ויהי״ גם לשון צער, ומכאן עובר לדמותה של רחל ולנחמה. החישוב מראה את שינוי הערך. המשמעות באה מן הדרשה.", "values": true, "proofs": [{"id": "57ff3d69-1a85-4478-8487-66382a17db84", "label": "האור ורחל", "digest": "f461899046670e7da184ca876c822c0ff1b17020f18d6d7fc5bfcdd8368f59cc"}, {"id": "deed470d-ab8b-485b-9441-025e4ab9190d", "label": "רחל והגאולה", "digest": "d98c3461e9c93a92f13600237c06fe1b403be440663e63132eea32ee55547cba"}], "station": 5},
  {"id": "rachel", "title": "רחל", "question": "כיצד עובר צבי מבכי לרחמים?", "citation": "ירמיהו ל״א · שתי הודעות", "lines": ["רחל מבכה", "ארחמנו"], "note": "צבי מצרף גם את המילה ״כפרה״, ומציע לקרוא בבכי של רחל פתח לרחמים. שתי ההודעות חוזרות על אותו חישוב. יש כאן הצעת פירוש אחת.", "values": true, "proofs": [{"id": "24cb0678-7857-4cea-9d69-246140d8da52", "label": "בכי וכפרה", "digest": "f375f98db62399699898054ba190fd3fae3812e2b7fbd078d1f3f7de91fc9753"}, {"id": "0d666994-5533-4182-aad7-c61ba935785d", "label": "הניסוח הנוסף", "digest": "166c393cad726a34b4dcfb673b07545bcb0798118e4f03f117ad7b2f960a1eb2"}]},
  {"id": "call", "title": "קריאה", "question": "למי אומרים ״סורה״?", "citation": "שופטים ד׳, י״ח · רות ד׳, א׳", "lines": ["סורה אדני סורה", "סורה שבה פה"], "note": "יעל פונה לסיסרא פעמיים ובועז קורא לגואל פעם אחת. שלוש תיבות בשני פסוקים. צבי דורש את הכפילות אצל יעל כמבנה של רחמים, דין ורחמים.", "values": false, "proofs": [{"id": "37cad4cf-24a1-451b-b3e3-d73812372756", "label": "הקריאה של יעל", "digest": "5fd749e1a7b779b3687474fda4bf0c2cbbb73777aa2c6f6132d18d28dfbfd5de"}, {"id": "0988fb93-61f5-4886-ad04-55ed6c8bb2fc", "label": "יעל ובועז", "digest": "ffdca72f0ad04d05b0f6540e617afd893ee6d8d9ca2f6550263f8aa239a56a4d"}]},
  {"id": "letters", "title": "אותיות", "question": "שש אלפין בשני מעמדים", "citation": "בראשית מ״ב, כ״א · שמות ג׳, ו׳", "lines": ["איש אל אחיו אבל אשמים אנחנו", "אנכי אלהי אביך אלהי אברהם אלהי"], "note": "בשיחה בין האחים ובמעמד הסנה שש תיבות רצופות מתחילות באל״ף. צבי מציב את הרצפים זה לצד זה. הדמיון כאן הוא בסדר האותיות.", "values": false, "proofs": [{"id": "61fcaf21-ec9d-4187-aa95-b5c7ba61eb54", "label": "וידוי האחים", "digest": "533f319e0940fb03dbfdf18ee46406d58c4f8a98f210bc612fb8ee46bf07880c"}, {"id": "20d3132c-0dff-4f14-a9b6-ff38a2b24117", "label": "מעמד הסנה", "digest": "932d6d3d4523142a380ddb0f6152f7b525871f9c7957e6deddf442bdefc02fd2"}]},
  {"id": "palm", "title": "כתיב", "question": "מה משנה ו׳ אחת בשם מקום?", "citation": "בראשית י״ד, ז׳ · דברי הימים ב׳ כ׳, ב׳", "lines": ["חצצן תמר", "חצצון תמר"], "note": "בשני המקראות מופיע השם עם ב׳ השימוש. החישוב כאן לשם המקום בלבד. שתי ההודעות מפנות לאותו הבדל בכתיב, ושומרות על שתי צורות השם.", "values": true, "proofs": [{"id": "6e817ddd-eb81-4004-a0c2-b349d84f66d5", "label": "הבדל הכתיב", "digest": "69e62df1b51fb847e7752067801ffae1d273297fd91d6c1d2950406e3cbbde74"}, {"id": "b34b1abd-0324-4093-8be5-d5921c18460e", "label": "הופעה נוספת", "digest": "c738689c8a7fa672635250d3cf7e92a090508a2bd37b67ed952ab5d8dd41d17b"}]},
  {"id": "moon", "title": "לבנה", "question": "איך מתחברים שני קצות הפסוק?", "citation": "ישעיהו ל׳, כ״ו", "lines": ["והיה אור הלבנה כאור החמה", "ומחץ מכתו"], "note": "צבי מציב זה מול זה את אור הלבנה ואת ריפוי המכה בהמשך אותו פסוק. אפשר לבחון את שני הקטעים בתוך ההקשר המשותף של הנבואה.", "values": true, "proofs": [{"id": "fb360069-2702-4bbd-942d-dfce1fda360f", "label": "שני הקטעים", "digest": "96e53883cdd8fd181f0a21cd8a036541629cddee89a290210f2c95254c6dbaa8"}, {"id": "15f69504-afb0-40a4-89ec-b6732dc0d269", "label": "מחץ מכתו", "digest": "ae373593e3217b37564f11b762c384a9255fc9a1a178d0c89b9cfd9395a46094"}]},
  {"id": "order", "title": "תמורה", "question": "כובע ועכוב. אילו אותיות זזו?", "citation": "חילוף סדר · הכתיב במקור", "lines": ["כובע", "עכוב"], "note": "ע׳ עוברת מסוף המילה לתחילתה. כ׳ ו־ו׳ נשארות שכנות. הוספת י׳ בכתיב ״עיכוב״ משנה את קבוצת האותיות, ולכן נשמר הכתיב ״עכוב״.", "values": true, "proofs": [{"id": "59f1891e-c2ec-4967-8044-3e52e231505f", "label": "התמורה", "digest": "45c3213456a6f5de08a1fab74703ab98fd5d2cd697da1539287fbca16b8273f2"}, {"id": "6c8b5300-5032-46e4-bc67-c83970691443", "label": "הקריאה החוזרת", "digest": "b1369650c494868acddf7102f245d64ca39cd132eee3c16434148ba67868deeb"}]},
  {"id": "horn", "title": "שופר", "question": "כמה פעמים נשמע השופר?", "citation": "שמות י״ט · ויקרא כ״ה, ט׳", "lines": ["שפר", "שופר"], "note": "בפסוק היובל מופיעה המילה ״שופר״ פעמיים. במעמד סיני הכתיב חסר. כשסופרים גם את ״השפר״ עם ה׳ הידיעה משתנה מספר ההופעות. הערכים כאן הם של המילה לבדה.", "values": true, "proofs": [{"id": "02a94136-17e7-42dc-b44f-2b1f59595831", "label": "שלוש מול שתיים", "digest": "d9b872456ac6eef7df983fad1d883e0ef577d10c3bce1bc840ef81429c97bb1d"}, {"id": "8e03a456-9f74-4eb3-a26e-04e9d2b8d950", "label": "פסוק היובל", "digest": "116023b1b3d1f03d7e03fdf47160138f34afea0ed4599d198aa9267652458a90"}]},
  {"id": "names", "title": "שמות", "question": "כיצד מתקבלים 200 ו־300 מאותו שם?", "citation": "שתי שיטות חישוב · שתי צורות כתיב", "lines": ["אלהים", "אלהים", "אלוהים"], "methods": ["ריבוע", "מילוי", "מילוי"], "note": "בריבוע מחברים א, אל, אלה, אלהי, אלהים. במילוי מחברים את שמות האותיות. בהודעת השופר נכתב גם ״אלוהים״ עם ו׳. בחישוב המילוי האות הנוספת משנה את התוצאה. זו בדיקת נוסח, והמשמעות שצבי מציע היא דרשה.", "values": true, "proofs": [{"id": "eb9f20d9-0130-40b9-9e8b-9e5f84f1a706", "label": "דרשת השופר", "digest": "5e47ab45bf52fd01819f19b7bbf42379a4a7bcf7620c5e09d6029302ce79eb6a"}, {"id": "7f5a7b94-71b9-41a1-84dd-e4ee639e2592", "label": "המילוי בדרשת רחב", "digest": "b470b177034fba79b81ec505b4c01b3c6e15ca0da0ed3aecbdbf8b3e540f7623"}]},
];

export async function readZviLens2029(lens, read, fingerprint, origin = globalThis.location?.origin) {
  const rows = await Promise.all(lens.proofs.map(async ({ id, digest, label }) => {
    const row = await read(id, { cache: false });
    if (row?.sourceId !== id || !row.sourceContributor || !row.exactSourceHref ||
      !row.canonicalFindingHref || !row.originalStatement || row.sourceLocatorMissing ||
      await fingerprint(row.sourceRef + "\n" + row.originalStatement) !== digest) return null;
    const source = selectionSource({ sourceRef: row.sourceRef, sourceHref: row.exactSourceHref }, origin);
    if (!source || source.external) return null;
    return { row, label, sourceHref: source.href };
  }));
  // A partial reading may still link to its admitted finding, never infer its missing companion.
  const admitted = rows.filter(Boolean);
  return { rows: admitted, complete: admitted.length === lens.proofs.length && admitted.length > 0,
    sources: [...new Map(admitted.map(item => [item.row.sourceRef, item])).values()] };
}
