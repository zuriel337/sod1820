// Render stored fragments at delivery time, preserving the approved source and its fingerprint.
export const mailFont = "Arial, Helvetica, sans-serif";

export function royalMailFragment(html) {
  return html
    .replace(/font-family\s*:\s*([^;}"]+)/gi, (declaration, stack) =>
      /Georgia|Times New Roman|(?:^|[,\s])serif\b/i.test(stack)
        ? "font-family:" + mailFont
        : declaration,
    )
    .replace(
      /width="600"(\s+[^>]*?)style="width:600px;max-width:600px/gi,
      'width="100%"$1style="width:100%;max-width:600px',
    );
}

export function wrapRoyalMail(
  html,
  unsubscribe,
  pixel,
  reason,
  unsubscribeLabel = "להסרה מרשימת התפוצה",
) {
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body dir="rtl" style="margin:0;padding:0;background:#e9edf3;color:#142640;font-family:${mailFont}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#e9edf3"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="width:100%;max-width:600px;margin:auto;border-collapse:collapse">
<tr><td align="center" bgcolor="#101e37" style="padding:16px 12px;border-bottom:2px solid #c3a658"><img src="https://sod1820.co.il/logo.png" width="74" alt="סוד 1820 — כי לה׳ המלוכה" style="display:block;margin:auto;border:0;width:74px;height:auto"></td></tr>
<tr><td align="center" dir="rtl" style="padding:16px 12px;font:16px/1.7 ${mailFont}">${royalMailFragment(html)}</td></tr>
<tr><td dir="rtl" align="center" bgcolor="#101e37" style="padding:18px 14px;color:#e0e7ef;text-align:center;font:14px/1.8 ${mailFont}">
<a href="https://sod1820.co.il" style="color:#f0d481">סוד 1820</a><br>${reason}<br>
<a href="${unsubscribe}" style="color:#c2e6ea">${unsubscribeLabel}</a></td></tr></table></td></tr></table>
${pixel ? `<img src="${pixel}" width="1" height="1" alt="" style="display:none!important;width:1px;height:1px;border:0">` : ""}</body></html>`;
}
