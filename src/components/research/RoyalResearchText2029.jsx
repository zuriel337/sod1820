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
