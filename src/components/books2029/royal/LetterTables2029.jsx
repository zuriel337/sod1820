// The author's own tables on the page where each letter opens: how many times it stands in every portion. A letter is chosen, its table opens, and the
// address names it, so that one row can be sent, saved in a journey and returned to.
import React, { useMemo } from "react";
import { GemValue2029 } from "../../experience2029/GemOperand2029.jsx";
import { letterName, tableOfHash } from "../../../lib/ahavatTables2029.js";

const number = value => value.toLocaleString("he-IL");
export default function LetterTables2029({ tables, columns, at, onChoose }) {
  const open = useMemo(() => tableOfHash(at, tables), [at, tables]);
  return <section className="arr29-tables" aria-label="הטבלאות שבעמוד">
    <h3 className="arr29-sums-title">הטבלאות שבעמוד</h3>
    <div className="arr29-letters" role="group" aria-label="בחירת אות">{tables.map(table => <button type="button" key={table.id} aria-expanded={table === open} aria-label={`הטבלה של ${letterName(table.form)}`} onClick={() => onChoose(table === open ? null : table.id)}>{table.form}</button>)}</div>
    {open && <div className="arr29-table" id={open.id} tabIndex={-1}>
      <p>כמה פעמים באה {letterName(open.form)} {columns.length > 1 ? "בכל פרשה" : "בכל מגילה"}, לפי ספירת המחבר. {open.rows.some(row => row.length > 1) && "במקום שהדפוס טעה, ליד המספר עומד המספר שהסכומים בספר דורשים."}</p>
      {(() => { let i = 0; return columns.map((group, g) => <div key={g} className="arr29-group">{group.title && <h4>{group.title}</h4>}<dl>{group.rows.map(([key, name]) => { const [printed, asked] = open.rows[i++], id = `${open.id}-${key}`;
        return <div key={id} id={id} tabIndex={-1} data-here={at === id || undefined}><dt>{name}</dt><dd><GemValue2029 value={printed}>{number(printed)}</GemValue2029>{asked != null && <small>צריך להיות {number(asked)}</small>}</dd></div>; })}</dl></div>); })()}
    </div>}
  </section>;
}
