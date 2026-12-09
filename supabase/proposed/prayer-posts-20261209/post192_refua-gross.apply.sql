-- POST 192 — prayer renovation (סדר תפילה לרפואה שלמה — תפילת רבי פנחס מקוריץ ותפילת חזקיהו המלך). PROPOSAL: NOT APPLIED.
-- Requires a separate explicit ZURIEL approval for this exact file (sha256 in the PR / report).
-- Self-guarded: refuses unless the live row is exactly the audited one (content md5), and verifies the result md5 before it writes.
-- Touches id=192 only: title, excerpt, content and modified. Slug, date, image_url, tags, authorship and every other row are untouched.
-- The canonical trigger trg_snapshot_post_revision copies the OLD row into post_revisions before the update (checked by this script).
do $$
declare
  v_old constant text := '280c1838e0b6ae2850c7731138ee77e0';  -- audited live content
  v_new constant text := '44efea804ec87875518084c92e58ae25';  -- expected result
  v_cur text; v_out text; v_revs_after int;
begin
  select content into v_cur from public.posts where id = 192 for update;
  if v_cur is null or md5(v_cur) <> v_old then
    raise exception 'post 192 content is not the audited version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  v_out := v_cur;
  -- edit 1: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o1$׃}</strong>$o1$, ''))) <> length($o1$׃}</strong>$o1$) then raise exception 'edit 1 is not unique in post 192, refusing'; end if;
  v_out := replace(v_out, $o1$׃}</strong>$o1$, $n1$׃</strong>$n1$);
  -- edit 2: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o2$ כא וַיֹּ֣אמֶר$o2$, ''))) <> length($o2$ כא וַיֹּ֣אמֶר$o2$) then raise exception 'edit 2 is not unique in post 192, refusing'; end if;
  v_out := replace(v_out, $o2$ כא וַיֹּ֣אמֶר$o2$, $n2$<br/><em>הקשר נוסף (אינו חלק מתפילת חזקיהו; ישעיהו ל״ח, כ״א–כ״ב):</em><br/>כא וַיֹּ֣אמֶר$n2$);
  -- edit 3: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o3$אמן נצח סלה ועד.</strong></span></p>$o3$, ''))) <> length($o3$אמן נצח סלה ועד.</strong></span></p>$o3$) then raise exception 'edit 3 is not unique in post 192, refusing'; end if;
  v_out := replace(v_out, $o3$אמן נצח סלה ועד.</strong></span></p>$o3$, $n3$אמן נצח סלה ועד.</strong></span></p>
<h3 id="refua-gematria">סוד הגימטריה בתפילה</h3>
<p>שכבת העמקה אחרי נוסח התפילה: ערכי הגימטריה של ביטויים מרכזיים בה.</p>
<p data-sod-gem-numbers>אל נא רפא נא לה = 449</p>
<p><small>במדבר י״ב, י״ג</small></p>
<p data-sod-gem-numbers>רפאני יהוה וארפא הושיעני ואושעה כי תהלתי אתה = 2775</p>
<p><small>ירמיהו י״ז, י״ד</small></p>
<p data-sod-gem-numbers>רפואה שלמה = 667</p>
<p data-sod-method>חישוב בגימטריה רגילה (מספר הכרחי). אלה ערכים מספריים בלבד; אין בהם הבטחה לתוצאה, והפרשנות היא רמז בלבד.</p>$n3$);
  -- edit 4: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o4$עלון 1048 סדר תפלה לרפואה שלמה מדה כנגד מדה חלק ל</span></a></p>$o4$, ''))) <> length($o4$עלון 1048 סדר תפלה לרפואה שלמה מדה כנגד מדה חלק ל</span></a></p>$o4$) then raise exception 'edit 4 is not unique in post 192, refusing'; end if;
  v_out := replace(v_out, $o4$עלון 1048 סדר תפלה לרפואה שלמה מדה כנגד מדה חלק ל</span></a></p>$o4$, $n4$עלון 1048 סדר תפלה לרפואה שלמה מדה כנגד מדה חלק ל</span></a></p>
<p>ראו גם: <a href="/תפילה-לרפואה-של-רבי-שלמה-יהודה-הינוקא">סדר תפילה לרפואה שלמה — נוסח הינוקא</a></p>$n4$);
  if md5(v_out) <> v_new then
    raise exception 'computed result md5 % differs from the audited expectation, refusing', md5(v_out);
  end if;
  update public.posts
     set title = $t$סדר תפילה לרפואה שלמה — תפילת רבי פנחס מקוריץ ותפילת חזקיהו המלך$t$,
         excerpt = $e$סדר תפילה לרפואה שלמה מעלון לימוד מס׳ 1048 (חתום הרב שלום יהודה גראס): תפילת רבי פנחס מקוריץ, תפילת חזקיהו המלך (ישעיהו ל״ח, ט׳–כ׳; פסוקים כ״א–כ״ב הובאו כהקשר נוסף) והתפילה לרפואה שלמה.$e$,
         content = v_out,
         modified = now()
   where id = 192;
  select count(*) into v_revs_after from public.post_revisions where post_id = 192 and md5(content) = v_old;
  if v_revs_after < 1 then
    raise exception 'the canonical revision of the original was not saved, rolling back';
  end if;
end $$;
