// 337 · הצופן הקשור לתיעוד: תמונת הצופן, הביטוי, הדילוג, והדלת למופע המדויק ששמור בספריית הצפנים. אותה תצוגה בזרם, בנהר, באוצר ובבית.
// מה שקיים בספרייה הוא הרשומה היחידה. כאן אין עותק, חישוב או חיפוש של צופן.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { cipherClue2029, cipherHref2029, readRecordCiphers2029 } from "../../lib/research/recordCipher2029.js";
import { CipherCardImage2029 } from "../experience2029/CipherCardDetails2029.jsx";
import "./recordContext2029.css";

export default function RecordCipher2029({ text }) {
  const clue = useMemo(() => cipherClue2029(text), [text]), [found, setFound] = useState(null);
  useEffect(() => {
    let alive = true;
    setFound(null);
    readRecordCiphers2029(getPublicResearchClient(), clue).then((list) => { if (alive) setFound(list); }, () => { if (alive) setFound("failed"); });
    return () => { alive = false; };
  }, [clue]);
  if (!clue) return null;
  if (found === null) return <p className="rc29-cipher is-waiting" role="status" data-world-return-pending>מביא את הצופן…</p>;
  // הכתובת נכתבה בתיעוד, ולכן היא נשארת פתוחה גם כשהצופן עצמו לא נקרא
  if (found === "failed") return clue.slugs.length ? <p className="rc29-cipher"><Link className="rc29-door" to={cipherHref2029({ slug: clue.slugs[0] })}>לצופן בספריית הצפנים</Link></p> : null;
  return found.map(({ row, by }) => (
    <Link key={row.id} className="rc29-cipher" to={cipherHref2029(row)} aria-label={`הצופן ${row.search_term}, דילוג ${row.skip_distance}. למופע המדויק`}>
      <CipherCardImage2029 row={row} width={320} className="rc29-cipher-art" />
      <span className="rc29-cipher-say">
        <small>הצופן של התיעוד</small>
        <b>{row.search_term}</b>
        <span>דילוג <bdi>{Math.abs(row.skip_distance).toLocaleString("en-US")}</bdi></span>
        {by === "words" && <span>אותו ביטוי ואותו דילוג כתובים בתיעוד</span>}
        <span className="rc29-door">למופע המדויק</span>
      </span>
    </Link>
  ));
}
