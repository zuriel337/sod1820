-- POST 1687 (שמע ישראל) — full three-parshiyot text + gematria 1118, ABOVE the preserved original news item. PROPOSAL: NOT APPLIED.
-- Requires a separate explicit ZURIEL approval for this exact file (sha256 in the PR / report).
-- Self-guarded: refuses unless the live row is exactly the audited one (content md5) and verifies the result md5 before it writes.
-- Touches id=1687 only: title, excerpt, content (the new text is PREPENDED; the original news text and its three images stay byte-for-byte after it)
-- and modified. Slug, date, image_url, tags, authorship and every other row are untouched.
-- The canonical trigger trg_snapshot_post_revision copies the OLD row into post_revisions before the update (checked by this script).
do $$
declare
  v_old constant text := '3292076c86c741b966be07fbb5457fa3';  -- audited live content, 763 chars
  v_new constant text := '006cb6d40fc1a4fbf86f00c7ef9a8ef5';  -- expected result, 5695 chars
  v_draft constant text := $draft$<p>יש פסוקים שכל יהודי מכיר, אבל ככל שמתבוננים בהם יותר — מתגלה בהם עומק נוסף. לפניכם שלוש פרשיות קריאת שמע בנוסח מנוקד, ואחריהן סוד הגימטריה של הפסוק הראשון.</p>

<h2 id="shema-text">קריאת שמע — שלוש הפרשיות</h2>

<h3 id="shema-1">פרשה ראשונה · דברים ו׳, ד׳–ט׳</h3>
<p>שְׁמַע יִשְׂרָאֵל יְהֹוָה אֱלֹהֵינוּ יְהֹוָה אֶחָד.</p>
<p>בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד</p>
<p>וְאָהַבְתָּ אֵת יְהֹוָה אֱלֹהֶיךָ בְּכׇל לְבָבְךָ וּבְכׇל נַפְשְׁךָ וּבְכׇל מְאֹדֶךָ. וְהָיוּ הַדְּבָרִים הָאֵלֶּה אֲשֶׁר אָנֹכִי מְצַוְּךָ הַיּוֹם עַל לְבָבֶךָ. וְשִׁנַּנְתָּם לְבָנֶיךָ וְדִבַּרְתָּ בָּם בְּשִׁבְתְּךָ בְּבֵיתֶךָ וּבְלֶכְתְּךָ בַדֶּרֶךְ וּבְשׇׁכְבְּךָ וּבְקוּמֶךָ. וּקְשַׁרְתָּם לְאוֹת עַל יָדֶךָ וְהָיוּ לְטֹטָפֹת בֵּין עֵינֶיךָ. וּכְתַבְתָּם עַל מְזֻזוֹת בֵּיתֶךָ וּבִשְׁעָרֶיךָ.</p>

<h3 id="shema-2">פרשה שנייה · דברים י״א, י״ג–כ״א</h3>
<p>וְהָיָה אִם שָׁמֹעַ תִּשְׁמְעוּ אֶל מִצְוֺתַי אֲשֶׁר אָנֹכִי מְצַוֶּה אֶתְכֶם הַיּוֹם לְאַהֲבָה אֶת יְהֹוָה אֱלֹהֵיכֶם וּלְעׇבְדוֹ בְּכׇל לְבַבְכֶם וּבְכׇל נַפְשְׁכֶם. וְנָתַתִּי מְטַר אַרְצְכֶם בְּעִתּוֹ יוֹרֶה וּמַלְקוֹשׁ וְאָסַפְתָּ דְגָנֶךָ וְתִירֹשְׁךָ וְיִצְהָרֶךָ. וְנָתַתִּי עֵשֶׂב בְּשָׂדְךָ לִבְהֶמְתֶּךָ וְאָכַלְתָּ וְשָׂבָעְתָּ. הִשָּׁמְרוּ לָכֶם פֶּן יִפְתֶּה לְבַבְכֶם וְסַרְתֶּם וַעֲבַדְתֶּם אֱלֹהִים אֲחֵרִים וְהִשְׁתַּחֲוִיתֶם לָהֶם. וְחָרָה אַף יְהֹוָה בָּכֶם וְעָצַר אֶת הַשָּׁמַיִם וְלֹא יִהְיֶה מָטָר וְהָאֲדָמָה לֹא תִתֵּן אֶת יְבוּלָהּ וַאֲבַדְתֶּם מְהֵרָה מֵעַל הָאָרֶץ הַטֹּבָה אֲשֶׁר יְהֹוָה נֹתֵן לָכֶם. וְשַׂמְתֶּם אֶת דְּבָרַי אֵלֶּה עַל לְבַבְכֶם וְעַל נַפְשְׁכֶם וּקְשַׁרְתֶּם אֹתָם לְאוֹת עַל יֶדְכֶם וְהָיוּ לְטוֹטָפֹת בֵּין עֵינֵיכֶם. וְלִמַּדְתֶּם אֹתָם אֶת בְּנֵיכֶם לְדַבֵּר בָּם בְּשִׁבְתְּךָ בְּבֵיתֶךָ וּבְלֶכְתְּךָ בַדֶּרֶךְ וּבְשׇׁכְבְּךָ וּבְקוּמֶךָ. וּכְתַבְתָּם עַל מְזוּזוֹת בֵּיתֶךָ וּבִשְׁעָרֶיךָ. לְמַעַן יִרְבּוּ יְמֵיכֶם וִימֵי בְנֵיכֶם עַל הָאֲדָמָה אֲשֶׁר נִשְׁבַּע יְהֹוָה לַאֲבֹתֵיכֶם לָתֵת לָהֶם כִּימֵי הַשָּׁמַיִם עַל הָאָרֶץ.</p>

<h3 id="shema-3">פרשה שלישית · במדבר ט״ו, ל״ז–מ״א</h3>
<p>וַיֹּאמֶר יְהֹוָה אֶל מֹשֶׁה לֵּאמֹר. דַּבֵּר אֶל בְּנֵי יִשְׂרָאֵל וְאָמַרְתָּ אֲלֵהֶם וְעָשׂוּ לָהֶם צִיצִת עַל כַּנְפֵי בִגְדֵיהֶם לְדֹרֹתָם וְנָתְנוּ עַל צִיצִת הַכָּנָף פְּתִיל תְּכֵלֶת. וְהָיָה לָכֶם לְצִיצִת וּרְאִיתֶם אֹתוֹ וּזְכַרְתֶּם אֶת כׇּל מִצְוֺת יְהֹוָה וַעֲשִׂיתֶם אֹתָם וְלֹא תָתוּרוּ אַחֲרֵי לְבַבְכֶם וְאַחֲרֵי עֵינֵיכֶם אֲשֶׁר אַתֶּם זֹנִים אַחֲרֵיהֶם. לְמַעַן תִּזְכְּרוּ וַעֲשִׂיתֶם אֶת כׇּל מִצְוֺתָי וִהְיִיתֶם קְדֹשִׁים לֵאלֹהֵיכֶם. אֲנִי יְהֹוָה אֱלֹהֵיכֶם אֲשֶׁר הוֹצֵאתִי אֶתְכֶם מֵאֶרֶץ מִצְרַיִם לִהְיוֹת לָכֶם לֵאלֹהִים אֲנִי יְהֹוָה אֱלֹהֵיכֶם.</p>
<p><small>הנוסח המנוקד: מקרא על פי המסורה, ויקיטקסט</small></p>

<h2 id="shema-gematria">סוד הגימטריה: 1118</h2>
<p style="text-align:center!important;font-size:clamp(2.4rem,10vw,4.5rem);line-height:1;margin:22px 0 6px;font-weight:900;color:var(--gold,#e8c840)" data-sod-gem-numbers><span data-gem="1118">1118</span></p>
<p data-sod-gem-numbers>שמע ישראל יהוה אלהינו יהוה אחד = 1118</p>
<p data-sod-gem-numbers>יהוה הושיעה המלך יעננו ביום קראנו = 1118</p>
<p><small>תהילים כ׳, י׳</small></p>
<p>שני הפסוקים שווים בדיוק באותו מספר. החיבור קושר בין ייחוד ה׳, קבלת מלכות שמים ותפילה לישועה. אפשר לראות בו רמז: פסוק האמונה מתחבר לפסוק בקשת הישועה. זהו רמז פרשני, לא הוכחה עובדתית. הערך 1118 מחושב לפי כתיב המקרא (יהוה, אלהינו), ולא לפי הכינויים ה׳ ואלוקינו.</p>

<h3 id="shema-factors">פירוקי המשנה של 1118</h3>
<p data-sod-gem-numbers>אחד = 13</p>
<p data-sod-gem-numbers>אלהים = 86</p>
<p>13 × 86 = 1118</p>
<p data-sod-gem-numbers>גדול = 43</p>
<p data-sod-gem-numbers>יהוה = 26</p>
<p>43 × 26 = 1118</p>
<p>החיבור בין אחד ואלהים, גדול והוי״ה, ייחוד ומלכות. מקור קבלי: <a href="https://he.wikisource.org/wiki/היכל_הברכה/דברים" rel="noopener">היכל הברכה, דברים, יחוד שביעי</a>; פירוקי הכפל מובאים גם ב<a href="https://he.wikisource.org/wiki/היכל_הברכה/בראשית/א_כ" rel="noopener">היכל הברכה, בראשית א כ</a>.</p>

<h3 id="shema-view">מבט נוסף</h3>
<p>שמע ישראל — קריאה להקשבה; יהוה אלהינו — קשר עם הבורא; יהוה אחד — גילוי האחדות מאחורי הריבוי. זוהי קריאה פרשנית בלבד.</p>

<h3 id="shema-more">להמשך</h3>
<p><a href="/number/1118">המספר 1118 במחשבון הגימטריה</a> · <a href="/post/%d7%a6%d7%95%d7%a4%d7%9f-%d7%91%d7%aa%d7%95%d7%a8%d7%94-%d7%94%d7%90%d7%95%d7%a8-%d7%94%d7%97%d7%99-%d7%91%d7%9b%d7%9c-%d7%91%d7%93%d7%99%d7%9c%d7%95%d7%92-9-%d7%90%d7%95%d7%aa%d7%99%d7%95%d7%aa">צופן בתורה בפסוק קריאת שמע</a> · <a href="/post/%d7%9c%d7%99%d7%9c-%d7%94%d7%a1%d7%93%d7%a8-%d7%aa%d7%a9%d7%a4%d7%94-%d7%91%d7%92%d7%99%d7%9e%d7%98%d7%a8%d7%99%d7%90-%d7%a9%d7%9e%d7%a2-%d7%99%d7%a9%d7%a8%d7%90%d7%9c-%d7%99%d7%94%d7%95%d7%94">ליל הסדר תשפ״ה בגימטריה שמע ישראל</a> · <a href="/post/%d7%a7%d7%a8%d7%99%d7%90%d7%aa-%d7%a9%d7%9e%d7%a2-%d7%94%d7%a2%d7%95%d7%9c%d7%9e%d7%99%d7%aa-%d7%94%d7%92%d7%93%d7%95%d7%9c%d7%94-%d7%94%d7%92%d7%93%d7%95%d7%9c%d7%94-%d7%91%d7%99%d7%95%d7%aa%d7%a8">קריאת שמע עולמית מהכותל</a></p>

<h2 id="shema-original">הידיעה המקורית (13.11.2016)</h2>$draft$;
  v_cur text; v_out text; v_revs_before int; v_revs_after int;
begin
  select content into v_cur from public.posts where id = 1687 for update;
  if v_cur is null or md5(v_cur) <> v_old then
    raise exception 'post 1687 content is not the audited version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  v_out := v_draft || E'\n' || v_cur;
  if md5(v_out) <> v_new then
    raise exception 'computed result md5 % differs from the audited expectation, refusing', md5(v_out);
  end if;
  select count(*) into v_revs_before from public.post_revisions where post_id = 1687;
  update public.posts
     set title = $t$שמע ישראל — נוסח קריאת שמע המלא וסוד הגימטריה 1118$t$,
         excerpt = $e$שמע ישראל יהוה אלהינו יהוה אחד = 1118, כמו הפסוק ״יהוה הושיעה המלך יעננו ביום קראנו״. הערך מחושב לפי כתיב המקרא (יהוה ואלהינו), לא לפי הכינויים ה׳ ואלוקינו.$e$,
         content = v_out,
         modified = now()
   where id = 1687;
  select count(*) into v_revs_after from public.post_revisions where post_id = 1687 and md5(content) = v_old;
  if v_revs_after < 1 then
    raise exception 'the canonical revision of the original was not saved, rolling back';
  end if;
end $$;
