import React from "react";

// The mark next to the name of a member an admin verified by hand (ZURIEL, 6.12.2026). Presentation only: the fact lives in the trust state (community_account_standing_v1).
export default function VerifiedMark2029({ className = "sod29-community-verified-mark" }) {
  return <span className={className} role="img" aria-label="משתמש מאומת" title="משתמש מאומת על ידי הצוות">✓</span>;
}
