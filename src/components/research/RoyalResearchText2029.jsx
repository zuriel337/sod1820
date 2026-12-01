import React from "react";
import { Link } from "react-router-dom";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";

export function RoyalResearchMark({ tone = "phrase", children }) {
  return <span data-world-research-tone={tone}>{children}</span>;
}

export function RoyalResearchCalculation({ expression, method, value, children, pending = false, reviewLabel = "ממתין לאימות" }) {
  const href = !pending && expression && method && numberExpressionFocusHref(value, { expression, method });
  const content = children ?? <>{expression} = <bdi>{value}</bdi></>;
  if (!href) return <RoyalResearchMark tone="pending">{content} <small>· {reviewLabel}</small></RoyalResearchMark>;
  return <Link to={href} data-world-research-tone="calculation" aria-haspopup="dialog"
    aria-label={`${expression} = ${value} · ${method} · חישוב מאומת`}
    data-world-reader-term={expression} data-world-reader-expression={expression}
    data-world-reader-method={method} data-world-reader-value={value}>{content}</Link>;
}

// Terms come from the existing evidence projection and can only decorate text
// already visible in this surface. Digits in prose never create a calculation.
export default function RoyalResearchText({ text, terms = [], calculations = [] }) {
  const byExpression = new Map(calculations.map(calculation => [calculation.expression, calculation]));
  const phrases = [...new Set([...byExpression.keys(), ...terms].filter(phrase => /\p{L}/u.test(phrase || "")))]
    .sort((a, b) => b.length - a.length).slice(0, 12);
  if (!text || !phrases.length) return text;
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = new RegExp(`(?<![\\p{L}\\p{N}])(${phrases.map(escape).join("|")})(?![\\p{L}\\p{N}])`, "gu");
  return text.split(matches).map((part, i) => i % 2 === 0 ? part
    : byExpression.has(part) ? <RoyalResearchCalculation key={i} {...byExpression.get(part)}>{part}</RoyalResearchCalculation>
      : <RoyalResearchMark key={i}>{part}</RoyalResearchMark>);
}
