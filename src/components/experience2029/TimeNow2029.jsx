// "העת הזאת" with what the register holds now: the approved discoveries, and after them in time every public finding that names the current year.
// It owns no design and no data. The window is TimeWindow2029, the findings are timeFindings2029, and one small read runs only when the section comes near.
import React, { useEffect, useState } from "react";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { TIME_DISCOVERIES } from "../../lib/research/timeDiscoveries2029.js";
import { readTimeFindings2029, withTimeFindings2029 } from "../../lib/research/timeFindings2029.js";
import TimeWindow2029 from "./TimeWindow2029.jsx";
import { useApproach2029 } from "./useApproach2029.js";

export default function TimeNow2029() {
  const [ref, near] = useApproach2029(true, { rootMargin: "480px 0px" });
  const [items, setItems] = useState(TIME_DISCOVERIES);
  useEffect(() => {
    if (!near) return undefined;
    let live = true;
    readTimeFindings2029(getPublicResearchClient(), { curated: TIME_DISCOVERIES }).then((found) => {
      if (live && found?.length) setItems(withTimeFindings2029(TIME_DISCOVERIES, found, (one) => numberExpressionFocusHref(one.value, { expression: one.phrase, method: one.methodKey })));
    }, () => {}); // the approved discoveries stay when the register does not answer
    return () => { live = false; };
  }, [near]);
  // A longer list starts the window again, so a return to a finding from the register lands on it.
  return <div ref={ref}><TimeWindow2029 key={items.length} items={items} /></div>;
}
