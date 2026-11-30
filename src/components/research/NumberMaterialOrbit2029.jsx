import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { NUMBER_MATERIAL_LABELS, numberWorldHref } from "../../lib/research/numberWorldMaterial2029.js";
import ResearchOrbit2029 from "./ResearchOrbit2029.jsx";

export function useNumberWorldMaterial(value, enabled = true) {
  const [state, setState] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || value == null) return;
    let active = true;
    import("../../lib/research/numberWorldMaterialReader.js")
      .then(({ readNumberWorldMaterial }) => readNumberWorldMaterial(value, { refresh: attempt > 0 }))
      .then((data) => { if (active) setState({ value, data }); })
      .catch(() => { if (active) setState({ value, error: true }); });
    return () => { active = false; };
  }, [value, enabled, attempt]);
  return [state?.value === value ? state : null, () => { setState(null); setAttempt((number) => number + 1); }];
}

export const restrict = (data, key, slug) => (data?.[key] || []).filter((row) => !slug || (
  key === "people" ? row.slug === slug : row.researcher === slug
));
export const uncertain = (data, kind) => data.failures.includes(kind)
  || (["people", "media", "sources"].includes(kind) && data.failures.includes("findings"))
  || (kind === "people" && data.failures.includes("topics"));

export default function NumberMaterialOrbit2029({ value, active, researcher = "", data, returnToNumber, orbit, featured = false, onKindSelect }) {
  const navigate = useNavigate();
  const items = Object.entries(NUMBER_MATERIAL_LABELS).map(([kind, label]) => {
    const mainCount = restrict(data, kind, researcher).length;
    const additional = kind === "topics" ? restrict(data, "ordinaryTopics", researcher).length : 0;
    const count = mainCount + additional;
    const approximate = data && uncertain(data, kind);
    return {
      kind,
      label: additional ? "התכנסויות ונושאים" : label,
      current: kind === active,
      count: !data || (approximate && !count) ? null : approximate ? `${count}+` : count,
      available: count > 0 || (!data && featured && ["findings", "sources"].includes(kind)),
    };
  });

  return <nav aria-label={`החומר של ${value} בעולם`} className="sod29-number-material-orbit">
    <ResearchOrbit2029 home={{ label: `פתח את דף המספר ${value}`, displayLabel: String(value), numeric: true }}
      items={items} onSelect={({ kind }) => {
        if (!kind) navigate(returnToNumber);
        else if (onKindSelect) onKindSelect(kind);
        else if (kind !== active) navigate(numberWorldHref({ value, kind, researcher, returnTo: returnToNumber, orbit }));
      }} />
  </nav>;
}
