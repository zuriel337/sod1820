-- POST 2602 — prayer renovation (תפילה וסגולה לזיווג לגבר — מהינוקא: "קרבנות הנשיאים" בכל יום). PROPOSAL: NOT APPLIED.
-- Requires a separate explicit ZURIEL approval for this exact file (sha256 in the PR / report).
-- Self-guarded: refuses unless the live row is exactly the audited one (content md5), and verifies the result md5 before it writes.
-- Touches id=2602 only: title, excerpt, content and modified. Slug, date, image_url, tags, authorship and every other row are untouched.
-- The canonical trigger trg_snapshot_post_revision copies the OLD row into post_revisions before the update (checked by this script).
do $$
declare
  v_old constant text := '615b300438daefc62bde396ccc9786f7';  -- audited live content
  v_new constant text := 'cccf2d0abbdbdf32a2cd6576005103a0';  -- expected result
  v_cur text; v_out text; v_revs_after int;
begin
  select content into v_cur from public.posts where id = 2602 for update;
  if v_cur is null or md5(v_cur) <> v_old then
    raise exception 'post 2602 content is not the audited version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  v_out := v_cur;
  -- edit 1: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o1$הרב <strong>שלמה יהודה</strong> שליט"א, המכונה <strong>"הינוקא"</strong>, גילה סגולה נפלאה ובדוקה לכל בחור$o1$, ''))) <> length($o1$הרב <strong>שלמה יהודה</strong> שליט"א, המכונה <strong>"הינוקא"</strong>, גילה סגולה נפלאה ובדוקה לכל בחור$o1$) then raise exception 'edit 1 is not unique in post 2602, refusing'; end if;
  v_out := replace(v_out, $o1$הרב <strong>שלמה יהודה</strong> שליט"א, המכונה <strong>"הינוקא"</strong>, גילה סגולה נפלאה ובדוקה לכל בחור$o1$, $n1$מובאת בשם הרב <strong>שלמה יהודה</strong> שליט"א, המכונה <strong>"הינוקא"</strong>, סגולה לכל בחור$n1$);
  -- edit 2: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o2$(במדבר פרק ז')$o2$, ''))) <> length($o2$(במדבר פרק ז')$o2$) then raise exception 'edit 2 is not unique in post 2602, refusing'; end if;
  v_out := replace(v_out, $o2$(במדבר פרק ז')$o2$, $n2$(<a href="https://he.wikisource.org/wiki/%D7%91%D7%9E%D7%93%D7%91%D7%A8_%D7%96" rel="noopener">במדבר פרק ז׳</a>)$n2$);
  -- edit 3: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o3$ומכאן כוחהּ כסגולה לחיבור הזיווג ולבניין בית נאמן בישראל.$o3$, ''))) <> length($o3$ומכאן כוחהּ כסגולה לחיבור הזיווג ולבניין בית נאמן בישראל.$o3$) then raise exception 'edit 3 is not unique in post 2602, refusing'; end if;
  v_out := replace(v_out, $o3$ומכאן כוחהּ כסגולה לחיבור הזיווג ולבניין בית נאמן בישראל.$o3$, $n3$ויש הרואים בכך רמז לחיבור הזיווג ולבניין בית נאמן בישראל.$n3$);
  -- edit 4: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o4$"מצא אישה מצא טוב ויפק רצון מה'"$o4$, ''))) <> length($o4$"מצא אישה מצא טוב ויפק רצון מה'"$o4$) then raise exception 'edit 4 is not unique in post 2602, refusing'; end if;
  v_out := replace(v_out, $o4$"מצא אישה מצא טוב ויפק רצון מה'"$o4$, $n4$<em>מָצָא אִשָּׁה מָצָא טוֹב וַיָּפֶק רָצוֹן מֵה׳</em> (משלי י״ח, כ״ב)$n4$);
  -- edit 5: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o5$<hr/>
<p><strong>📌 ראו גם:</strong></p>$o5$, ''))) <> length($o5$<hr/>
<p><strong>📌 ראו גם:</strong></p>$o5$) then raise exception 'edit 5 is not unique in post 2602, refusing'; end if;
  v_out := replace(v_out, $o5$<hr/>
<p><strong>📌 ראו גם:</strong></p>$o5$, $n5$<h2 id="zivug-gematria">סוד הגימטריה</h2>
<p>ערכי הגימטריה של ביטויים מהסגולה והתפילה.</p>
<p data-sod-gem-numbers>קרבנות הנשיאים = 1174</p>
<p data-sod-gem-numbers>זיווג הגון = 96</p>
<p data-sod-gem-numbers>בית נאמן בישראל = 1096</p>
<p data-sod-gem-numbers>מצא אשה מצא טוב ויפק רצון מיהוה = 1193</p>
<p><small>משלי י״ח, כ״ב</small></p>
<p data-sod-method>חישוב בגימטריה רגילה (מספר הכרחי). אלה ערכים מספריים בלבד; אין בהם הבטחה לתוצאה, והפרשנות היא רמז בלבד.</p>

<hr/>
<p><strong>📌 ראו גם:</strong></p>$n5$);
  -- edit 6: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o6$אחר שחרית כסגולה לזיווג.</p>$o6$, ''))) <> length($o6$אחר שחרית כסגולה לזיווג.</p>$o6$) then raise exception 'edit 6 is not unique in post 2602, refusing'; end if;
  v_out := replace(v_out, $o6$אחר שחרית כסגולה לזיווג.</p>$o6$, $n6$אחר שחרית כסגולה לזיווג. מקור קדום לסגולה לא אומת באתר זה; היא מובאת כמנהג, ולא כהבטחה.</p>$n6$);
  if md5(v_out) <> v_new then
    raise exception 'computed result md5 % differs from the audited expectation, refusing', md5(v_out);
  end if;
  update public.posts
     set title = $t$תפילה וסגולה לזיווג לגבר — מהינוקא: "קרבנות הנשיאים" בכל יום$t$,
         excerpt = $e$סגולת הינוקא לזיווג לגבר: אמירת פרשת קרבנות הנשיאים (במדבר ז׳) בכל יום אחרי שחרית, ותפילה קצרה לזיווג הגון.$e$,
         content = v_out,
         modified = now()
   where id = 2602;
  select count(*) into v_revs_after from public.post_revisions where post_id = 2602 and md5(content) = v_old;
  if v_revs_after < 1 then
    raise exception 'the canonical revision of the original was not saved, rolling back';
  end if;
end $$;
