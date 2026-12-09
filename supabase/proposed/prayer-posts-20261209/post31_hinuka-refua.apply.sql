-- POST 31 — prayer renovation (תפילה לרפואה שלמה — סדר התפילה של הינוקא). PROPOSAL: NOT APPLIED.
-- Requires a separate explicit ZURIEL approval for this exact file (sha256 in the PR / report).
-- Self-guarded: refuses unless the live row is exactly the audited one (content md5), and verifies the result md5 before it writes.
-- Touches id=31 only: title, excerpt, content and modified. Slug, date, image_url, tags, authorship and every other row are untouched.
-- The canonical trigger trg_snapshot_post_revision copies the OLD row into post_revisions before the update (checked by this script).
do $$
declare
  v_old constant text := 'a55acb018f7de1599c70c3682efc29f5';  -- audited live content
  v_new constant text := '907b0005b23594680ba3c30985861283';  -- expected result
  v_cur text; v_out text; v_revs_after int;
begin
  select content into v_cur from public.posts where id = 31 for update;
  if v_cur is null or md5(v_cur) <> v_old then
    raise exception 'post 31 content is not the audited version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  v_out := v_cur;
  -- edit 1: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o1$<a href="#prayer-hezekiah">מכתב לחזקיהו</a>$o1$, ''))) <> length($o1$<a href="#prayer-hezekiah">מכתב לחזקיהו</a>$o1$) then raise exception 'edit 1 is not unique in post 31, refusing'; end if;
  v_out := replace(v_out, $o1$<a href="#prayer-hezekiah">מכתב לחזקיהו</a>$o1$, $n1$<a href="#prayer-hezekiah">תפילת חזקיהו המלך</a>$n1$);
  -- edit 2: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o2$border-bottom:1px solid #d9c7a7;padding-bottom:10px;margin:36px 0 14px">מכתב לחזקיהו המלך</h3>$o2$, ''))) <> length($o2$border-bottom:1px solid #d9c7a7;padding-bottom:10px;margin:36px 0 14px">מכתב לחזקיהו המלך</h3>$o2$) then raise exception 'edit 2 is not unique in post 31, refusing'; end if;
  v_out := replace(v_out, $o2$border-bottom:1px solid #d9c7a7;padding-bottom:10px;margin:36px 0 14px">מכתב לחזקיהו המלך</h3>$o2$, $n2$border-bottom:1px solid #d9c7a7;padding-bottom:10px;margin:36px 0 14px">תפילת חזקיהו המלך</h3>$n2$);
  -- edit 3: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o3$</section><h3 id="prayer-original"$o3$, ''))) <> length($o3$</section><h3 id="prayer-original"$o3$) then raise exception 'edit 3 is not unique in post 31, refusing'; end if;
  v_out := replace(v_out, $o3$</section><h3 id="prayer-original"$o3$, $n3$</section>
<h3 id="prayer-gematria">סוד הגימטריה בתפילה</h3>
<p>שכבת העמקה אחרי נוסח התפילה: ערכי הגימטריה של ביטויים מרכזיים בה.</p>
<p data-sod-gem-numbers>אל נא רפא נא לה = 449</p>
<p><small>במדבר י״ב, י״ג</small></p>
<p data-sod-gem-numbers>רפאני יהוה וארפא הושיעני ואושעה כי תהלתי אתה = 2775</p>
<p><small>ירמיהו י״ז, י״ד</small></p>
<p data-sod-gem-numbers>רפואה שלימה = 677</p>
<p data-sod-gem-numbers>רפואה שלמה = 667</p>
<p><small>הכתיב המלא (שלימה) והכתיב החסר (שלמה) נותנים ערכים שונים.</small></p>
<p data-sod-method>חישוב בגימטריה רגילה (מספר הכרחי). אלה ערכים מספריים בלבד; אין בהם הבטחה לתוצאה, והפרשנות היא רמז בלבד.</p>
<h3 id="prayer-original"$n3$);
  if md5(v_out) <> v_new then
    raise exception 'computed result md5 % differs from the audited expectation, refusing', md5(v_out);
  end if;
  update public.posts
     set title = $t$תפילה לרפואה שלמה — סדר התפילה של הינוקא$t$,
         excerpt = $e$סדר תפילה לרפואה שלמה לפי הגאון רבי שלמה יהודה (הינוקא): תפילת רבי פנחס מקוריץ, תפילת חזקיהו המלך (ישעיהו ל״ח, ט׳–כ׳) ותפילה לרפואה שלמה, בנוסח מנוקד ועם צילום המקור.$e$,
         content = v_out,
         modified = now()
   where id = 31;
  select count(*) into v_revs_after from public.post_revisions where post_id = 31 and md5(content) = v_old;
  if v_revs_after < 1 then
    raise exception 'the canonical revision of the original was not saved, rolling back';
  end if;
end $$;
