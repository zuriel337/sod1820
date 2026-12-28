// Three invented Posts that carry every structure a Post body draws (the census of 27.12.2026, published Posts): a research post of units, an ordinary post with a claim, a verse,
// authored boxes, a table and a video, and an older WordPress post. No real text and no real address.
const MEDIA = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/fixture/";
const PICTURE = "https://sod1820.co.il/royal337/lens.webp"; // not the cover: a cover repeated in the body is shown once, in the gate
const LONG = "זהו טקסט קריאה רגיל שנכתב לבדיקה בלבד, והוא ארוך דיו כדי לרדת כמה שורות גם בטלפון וגם במחשב, ולהראות שהקריאה נוחה ומתחילה מהצד הנכון.";
const unit = (id, title, numbers, hint) => `<div class="research-timeline-stop" data-update-unit><section id="${id}" data-sod-unit="${id}" data-reading-timeline-unit aria-labelledby="${id}-title">
<header class="research-unit-front"><h2 id="${id}-title">${title}</h2><div class="research-front-numbers">${numbers.map(n => `<a class="research-front-number r29-coin" href="/number/${n}" data-gem="${n}">${n}</a>`).join(" ")}</div></header>
${hint}<p data-map-essence>שלום ואור נפגשים כאן במשפט קצר אחד.</p>
<details data-map-depth><summary>הרחבה ומקורות</summary><div data-reading-unit-content><p>${LONG}</p><div class="research-calculations"><p class="reading-calculation-row"><a href="/number/207" data-gem="207"><b>אור</b> = <strong>207</strong></a></p></div>
<figure class="research-source"><figcaption class="research-source-title">מקור א׳</figcaption><blockquote>${LONG}</blockquote><audio controls preload="none" src="${MEDIA}tone.wav"></audio></figure></div></details></section></div>`;
const HINT = `<div class="research-front-hint"><div class="research-letter-rows" role="group" aria-label="אותיות"><span class="research-letter-row"><b class="letter-shade-0">א</b><b class="letter-shade-1">ו</b><b class="letter-shade-2">ר</b></span></div><small>שלוש אותיות</small></div>`;
const base = { author: "מערכת הבדיקה", date: "2026-12-20T10:00:00+00:00", modified: "2026-12-20T10:00:00+00:00", tags: ["בדיקה"], categories: ["רמזים חזקים"], image_url: `${MEDIA}poster.png`, excerpt: "פוסט לבדיקה בלבד." };

export const RESEARCH = { ...base, id: 990001, slug: "open-scroll-research-337", source: "ai", title: "בדיקה: פוסט של יחידות מחקר", content: `<header class="research-post-intro r29 r29-hall"><p class="research-post-subtitle">כותרת משנה</p><p class="research-post-byline"><span>מחקר המערכת</span> · <time datetime="2026-12-20">20.12.2026</time></p></header>
<div id="post-updates" class="research-reading r29 r29-hall" data-sod-update-stack data-reading-timeline>${unit("unit-one", "יחידה ראשונה", [207, 376], HINT)}${unit("unit-two", "יחידה שנייה", [1820], "")}</div>
<section id="unit-three" data-sod-unit="unit-three" style="border:1px solid rgba(226,180,61,.34);border-radius:18px;background:rgba(8,16,38,.28);padding:20px"><h2>יחידה עם מסגרת בתוכן</h2><p>${LONG}</p><section data-sod-unit="unit-inner" style="border:1px solid rgba(226,180,61,.3);border-radius:14px"><h3>יחידה פנימית</h3><p>${LONG}</p></section></section>` };

export const ORDINARY = { ...base, id: 990002, slug: "open-scroll-ordinary-337", source: "ai", title: "בדיקה: פוסט רגיל עם כל המבנים", content: `<p>${LONG}</p><h2>כותרת בתוך הפוסט</h2><p>${LONG}</p>
<div class="sod-gematria-box"><div class="gb-title">גימטריה</div><div class="gb-rows"><div><b>376</b> = שלום</div><div class="gb-line"><span class="gb-val">207</span><span class="gb-phrase">אור</span></div></div><div class="gb-note">${LONG}</div></div>
<blockquote class="sod-verse">ויאמר אלהים יהי אור ויהי אור <span style="font-size:13px">בראשית א, ג</span></blockquote><blockquote>ציטוט קצר של דובר.</blockquote>
<div style="max-width:660px;margin:0 auto 1.8em;padding:16px 18px;border:1px solid rgba(62,166,255,.45);border-radius:14px;background:rgba(62,166,255,.08);box-shadow:0 8px 24px rgba(0,0,0,.3)"><p>${LONG}</p></div>
<p><span style="display:inline-block;border:1px solid rgba(62,166,255,.4);border-radius:999px;padding:4px 12px">תווית קצרה</span></p>
<div class="own-card" style="padding:12px"><span class="own-badge">תג</span><p>${LONG}</p></div><style>.own-card{border:1px solid rgba(127,127,127,.4);border-radius:16px;background:rgba(127,127,127,.1);box-shadow:0 10px 30px rgba(0,0,0,.2)}.own-badge{border:1px solid rgba(201,162,39,.4);border-radius:999px;padding:4px 12px}</style>
<div style="background:#0c1020;color:#f5f0e0;border:1px solid #9a7818;border-radius:16px;padding:18px"><p>${LONG}</p></div>
<figure style="border:1px solid #9a7818;border-radius:12px"><img src="${PICTURE}" width="512" height="512" alt="תמונת בדיקה" style="box-shadow:0 8px 24px rgba(0,0,0,.4);border-radius:12px"><figcaption>קרדיט: תמונת בדיקה</figcaption></figure>
<table><thead><tr><th style="border:1px solid #9a7818">שיטה</th><th style="border:1px solid #9a7818">ערך</th></tr></thead><tbody><tr><td style="border:1px solid #9a7818">רגיל</td><td style="border:1px solid #9a7818">207</td></tr></tbody></table>
<hr style="border:0;border-top:1px solid rgba(212,175,55,.25)"><video controls preload="none" playsinline width="640" height="360" poster="${MEDIA}poster.png" src="${MEDIA}clip.mp4"></video>
<details style="border:1px solid #9a7818;border-radius:12px;padding:12px"><summary>פרטים נוספים</summary><p>${LONG}</p></details><pre><code>207 = 207</code></pre>
<ul><li>${LONG}</li><li>פריט קצר</li></ul><p>מקור: ספר הבדיקה, עמוד א׳</p><p><a class="sod-post-cta" href="/2029/posts">לכל הפוסטים</a></p>` };

export const WORDPRESS = { ...base, id: 990003, wp_id: 990003, slug: "open-scroll-wordpress-337", source: "wordpress", link: "https://sod1820.co.il/open-scroll-wordpress-337/", title: "בדיקה: פוסט ותיק", content: `<p>${LONG}</p>
<h3 style="text-align: center"><span style="color: #e8c840"><strong>כותרת ותיקה</strong></span></h3><p style="text-align: center">${LONG}</p><blockquote><p>${LONG}</p></blockquote>
<div id="attachment_1" style="width: 510px" class="wp-caption aligncenter"><img class="size-full" src="${PICTURE}" width="500" height="500" alt="תמונה ותיקה"><p class="wp-caption-text">כיתוב ותיק</p></div>
<table dir="rtl" style="height: 60px;" border="1" width="475" cellspacing="0" cellpadding="0"><tbody>${["אור", "רז", "אין סוף", "אדון עולם"].map(word => `<tr><td>207</td><td>${word}</td></tr>`).join("")}</tbody></table>
<section class="sod-system-addition" data-sod-unit="content-role" style="border-right:3px solid rgb(185,154,77);padding:12px 18px"><h2>תוספת המערכת</h2><p>${LONG}</p></section>
<section data-sod-unit="verse-only" aria-label="פסוק"><p>פסוק קצר בלי כותרת.</p></section><p><a href="/2029/posts">לכל הפוסטים</a></p>` };
