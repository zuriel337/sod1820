// The Posts the reading projection transforms specially (golden calibration, pilots). Moved out of post2029ReadingProjection.js unchanged so a
// server path can recognise them without loading the projection (which imports the Supabase client). Values are the projection's own.
export const GOLDEN_SLUG = "remzei-geula-ai-sod-hashir";
export const FZ1073_SLUG = "flydubai-fz1073-363-14000-remzei-geula";
export const FZ1073_POST_ID = 5112;
export const FZ1073_FLIGHT_REGION = /* @__PURE__ */ Object.freeze({ id: "flight-1073", heading: "FZ 1073", label: "מספר הטיסה · 1073" });
export const FZ1073_FLIGHT_UNIT = `source-region-${FZ1073_FLIGHT_REGION.id}`;
export const BENNETT_SALT_SLUG = "bennett-melach-631-78";
export const ELECTIONS_SLUG = "sharshar-elections-redemption-hints-draft";
export const SPECIAL_READING_SLUGS = Object.freeze([GOLDEN_SLUG, FZ1073_SLUG, BENNETT_SALT_SLUG, ELECTIONS_SLUG]);

// Reviewed passage witnesses in the authored body. The existing reader binds the
// presentation address to the source snapshot; the post and its text retain their identity.
export const REVIEWED_POST_PASSAGES = Object.freeze({
  92: [
    { key: "day-358", selector: "h1,h2,h3,h4,h5,h6", witness: "358 = משיח", exact: true },
    { key: "hour-1820", selector: "h1,h2,h3,h4,h5,h6", witness: "1820 זה סוד י-הוה", exact: true },
  ],
  5038: [{ key: "hashgacha-1020-equation", selector: "p", witness: "1020 = השגחה פרטית", exact: true }],
  5084: [
    { key: "birkat-outer-inner", selector: "p", witness: "המעטפת החיצונית של המשולש (תשע המילים) עולה 1820" },
    { key: "birkat-panim", selector: "p", witness: "וכאן נפתח חיבור: הביטוי «פנים חדשות» שווה אף הוא 898" },
  ],
});
