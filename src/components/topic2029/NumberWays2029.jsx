// 337 · מחלונית המספר אל הטופיק ואל הנהר של אותו מספר. רק יעדים קיימים: כרטיסי הטופיק הציבוריים והמשפחות של עץ האחד.
// שורת קישורים אחת בראש החלונית, כדי שלא יגללו אליה: דף המספר, ואחריו הנהרות והטופיקים שלו.
import React, { useEffect, useState } from "react";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { readPublicTopicCardsForNumber } from "../../lib/research/entityHubProjection.js";
import { TREASURY_FAMILY_BASES_2029, TREASURY_RIVERS_2029, loadFamilies2029, topicHref2029, topicShortName2029, treasuryRiverOffered2029 } from "../../lib/research/realityTreasury2029.js";
import "./numberWays2029.css";

const TOPICS = 3;
let families = null;
const readFamilies = (client) => (families ??= loadFamilies2029(client, [...TREASURY_FAMILY_BASES_2029]).catch((error) => { families = null; throw error; }));

export const riverHref2029 = (base) => TREASURY_RIVERS_2029[`family:${base}`]?.approved || `/reality#look=book&view=river&family=${base}`;

export default function NumberWays2029({ value, go, page }) {
  const [ways, setWays] = useState({ value: null, topics: [], rivers: [] });
  useEffect(() => {
    let alive = true;
    const client = getPublicResearchClient();
    Promise.allSettled([readPublicTopicCardsForNumber(client, value), readFamilies(client)]).then(([cards, known]) => {
      if (!alive) return;
      const own = (card) => Number(new RegExp(`^${value}(?!\\d)`).test(card.title));
      setWays({ value,
        topics: (cards.value || []).sort((a, b) => own(b) - own(a)),
        rivers: TREASURY_FAMILY_BASES_2029.filter((base) => treasuryRiverOffered2029(`family:${base}`) && known.value?.[base]?.includes(value)) });
    });
    return () => { alive = false; };
  }, [value]);
  const { topics, rivers } = ways.value === value ? ways : { topics: [], rivers: [] };
  const link = (key, href, name) => (
    <a key={key} href={href} data-number-way={key} onClick={(event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault(); go(href);
    }}>{name}</a>
  );
  return (
    <nav className="nw29" aria-label={`לאן ממשיכים מ־${value}`}>
      <button type="button" data-number-way="page" onClick={page}>דף המספר</button>
      {rivers.map((base) => link(`river-${base}`, riverHref2029(base), <>נהר <bdi>{base}</bdi></>))}
      {topics.slice(0, TOPICS).map((card) => link(`topic-${card.slug}`, topicHref2029(card.slug), <>טופיק: {topicShortName2029(card.title)}</>))}
    </nav>
  );
}
