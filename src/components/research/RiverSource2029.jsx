// 337 · מקור הנהר: מדליון תחת הכתר, ולצידו שאר המשפחה. ממנו יוצאים המים. משותף לנהר ולמפל המלכותי.
import React from "react";
import { Link } from "react-router-dom";

const Flank = ({ list }) => <span className="tr29-flank">{list.map((n) => <Link key={n} to={`/number/${n}`} className="r29-medal" data-long={n > 999 || undefined} aria-label={`לדף המספר ${n}`}><span dir="ltr">{n}</span></Link>)}</span>;

export function Source({ label, family }) {
  const rest = (family || []).filter((n) => String(n) !== String(label)), half = Math.ceil(rest.length / 2);
  const seat = <span className="tr29-source-seat"><i className="tr29-crown" aria-hidden="true" /><span className="r29-medal" data-word={/\D/.test(label) || undefined}><span dir={/\D/.test(label) ? undefined : "ltr"}>{label}</span></span></span>;
  return (
    <div className="tr29-spring" data-river-stop="centre">
      <Flank list={rest.slice(0, half)} />
      {/\D/.test(label) ? seat : <Link className="tr29-source-link" to={`/number/${label}`} aria-label={`לדף המספר ${label}`}>{seat}</Link>}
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
          <Link className="tr29-source-link" to={`/number/${family[0]}`} aria-label={`לדף המספר ${family[0]}`}>
            <span className="tr29-source-seat" data-river-mouth=""><i className="tr29-crown" aria-hidden="true" /><span className="r29-medal" data-long={family[0] > 999 || undefined}><span dir="ltr">{family[0]}</span></span></span>
          </Link>
        </div>
      ))}
    </div>
  );
}
