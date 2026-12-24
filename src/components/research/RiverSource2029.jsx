// 337 · מקור הנהר: מדליון תחת הכתר, ולצידו שאר המשפחה. ממנו יוצאים המים. משותף לנהר ולמפל המלכותי.
import React from "react";
import { NumberLink2029 } from "./ResearchNumbers2029.jsx";

const Flank = ({ list }) => <span className="tr29-flank">{list.map((n) => <NumberLink2029 key={n} value={n} className="r29-medal" data-long={n > 999 || undefined} />)}</span>;

export function Source({ label, family }) {
  const rest = (family || []).filter((n) => String(n) !== String(label)), half = Math.ceil(rest.length / 2);
  const seat = <span className="tr29-source-seat"><i className="tr29-crown" aria-hidden="true" /><span className="r29-medal" data-word={/\D/.test(label) || undefined}><span dir={/\D/.test(label) ? undefined : "ltr"}>{label}</span></span></span>;
  return (
    <div className="tr29-spring" data-river-stop="centre">
      <Flank list={rest.slice(0, half)} />
      {/\D/.test(label) ? seat : <NumberLink2029 className="tr29-source-link" value={Number(label)}>{seat}</NumberLink2029>}
      <Flank list={rest.slice(half)} />
    </div>
  );
}

// סט או צירוף: שני מקורות, כל אחד עם הכתר ועם המשפחה שלו. שני הנהרות יוצאים מהם ונפגשים במדליון השנה הראשונה.
export function SourcePair({ sets }) {
  return (
    <div className="tr29-spring" data-river-stop="fork">
      {sets.map((family) => (
        <div key={family[0]} className="tr29-spring-one">
          <Flank list={family.slice(1)} />
          <NumberLink2029 className="tr29-source-link" value={family[0]}>
            <span className="tr29-source-seat" data-river-mouth=""><i className="tr29-crown" aria-hidden="true" /><span className="r29-medal" data-long={family[0] > 999 || undefined} data-digits={String(family[0]).length}><span dir="ltr">{family[0]}</span></span></span>
          </NumberLink2029>
        </div>
      ))}
    </div>
  );
}
