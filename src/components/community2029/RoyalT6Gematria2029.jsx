// Royal Community stream — a gematria entry (337, 24.12.2026): the site's one gematria line (GematriaLine2029) inside a stream message. Props in, markup out; it reads nothing.
import React from "react";
import GematriaLine2029 from "../experience2029/GematriaLine2029.jsx";

export default function GematriaEntry6({ msg }) {
  const g = msg.gem;
  return <GematriaLine2029 className="t6-msg t6-gem" data-source="gematria" value={g.value} phrase={g.phrase} method={g.method} methodLabel={g.methodLabel}
    creditName={msg.writer} creditSlug={msg.slug} at={msg.at} />;
}
