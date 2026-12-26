// 337 · התיעודים האחרונים של הזרם לפי יום. פונקציה טהורה: כל תיעוד עומד פעם אחת. ביום שקרה, כשהוא רשום; אחרת ביום שבו נוסף, וזה נאמר לידו. שום תאריך אינו מושלם.
// תובנה שהיא מילים נקראת בשורה שנבחרה לה מתוך המילים, ובלי בחירה בפסקה הראשונה כולה; מילים של תובנה אינן מקוצרות. תיעוד רגיל נקרא בשמו.
const firstWords = (doc) => { const line = `${doc.name || ""}\n${doc.description || ""}`.replace(/<[^>]*>/g, " ").split("\n").map((one) => one.trim()).find(Boolean) || ""; return doc.headline || (doc.url && line.length > 90 ? `${line.slice(0, line.lastIndexOf(" ", 88))}…` : line); };
export function revelationDays2029(docs) {
  return docs.map((doc) => {
    const written = doc.date?.iso || null, added = doc.arrived ? doc.arrived.slice(0, 10) : null, date = written || added;
    // תרומה שעוד אין לה כתובת משלה בזרם נקראת כאן כמילים, בלי כתובת מומצאת
    return { id: doc.id, label: firstWords(doc) || (doc.primaries?.[0] != null ? `תיעוד ${doc.primaries[0]}` : "תיעוד"), date, numbers: doc.primaries?.slice(0, 1) || [], href: doc.ref?.startsWith("research_contributions:") ? null : `/reality#doc=${doc.id}`,
      temporalRole: !date ? null : !written ? "admitted" : doc.date.basis === "תאריך האירוע" ? "occurred" : "recorded", added: added && added !== date ? added : null,
      discovered: doc.discovered && doc.discovered !== date ? doc.discovered : null, credit: doc.credit || null };
  });
}
