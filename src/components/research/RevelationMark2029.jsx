// 337 · חמשת סימני הראיה: עובדה, גימטריה מאומתת, התאמה לתאריך, קשר מוצע ופרשנות. אותו סימן בציר ההתגלות ובזרם המציאות.
import React from "react";

const MARKS = {
  fact: <circle cx="10" cy="10" r="4.6" fill="currentColor" stroke="none" />,
  sum: <path d="M4 7.5h12M4 12.5h12" />,
  date: <path d="M13.6 3.6a7 7 0 1 0 0 12.8 5.6 5.6 0 0 1 0-12.8Z" />,
  link: <><circle cx="4.4" cy="10" r="2.2" /><circle cx="15.6" cy="10" r="2.2" /><path d="M8 10h4" strokeDasharray="1.5 1.6" /></>,
  read: <path d="M4 12.5c0-3.4 1.6-5.6 4.2-6.6M4 12.5a2 2 0 1 0 2-2M11.4 12.5c0-3.4 1.6-5.6 4.2-6.6M11.4 12.5a2 2 0 1 0 2-2" />,
};
export const Mark = ({ kind }) => <svg className="rv29-mark" data-kind={kind} viewBox="0 0 20 20" aria-hidden="true">{MARKS[kind]}</svg>;
