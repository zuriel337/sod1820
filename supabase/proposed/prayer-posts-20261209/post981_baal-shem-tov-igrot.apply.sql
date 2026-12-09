-- POST 981 — prayer renovation (ספר שערי הישועה — הבטחת הבעל שם טוב: לישועות גדולות בקריאת ג׳ אגרות הבעש״ט). PROPOSAL: NOT APPLIED.
-- Requires a separate explicit ZURIEL approval for this exact file (sha256 in the PR / report).
-- Self-guarded: refuses unless the live row is exactly the audited one (content md5), and verifies the result md5 before it writes.
-- Touches id=981 only: title, excerpt, content and modified. Slug, date, image_url, tags, authorship and every other row are untouched.
-- The canonical trigger trg_snapshot_post_revision copies the OLD row into post_revisions before the update (checked by this script).
do $$
declare
  v_old constant text := 'cbbf1e9019e80b27e17252a6fc7df21e';  -- audited live content
  v_new constant text := '92ca11f73ff1e9939e8f1b95fd8475ed';  -- expected result
  v_cur text; v_out text; v_revs_after int;
begin
  select content into v_cur from public.posts where id = 981 for update;
  if v_cur is null or md5(v_cur) <> v_old then
    raise exception 'post 981 content is not the audited version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  v_out := v_cur;
  -- edit 1: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o1$סגולה בדוקה להנצל$o1$, ''))) <> length($o1$סגולה בדוקה להנצל$o1$) then raise exception 'edit 1 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o1$סגולה בדוקה להנצל$o1$, $n1$סגולה להנצל$n1$);
  -- edit 2: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o2$<h3>רצ&quot;ב ג' אגרות של הבעש&quot;ט &#8211;  קריאת כל אגרת בקביעות- היא סגולה לישועה גדולה:</h3>$o2$, ''))) <> length($o2$<h3>רצ&quot;ב ג' אגרות של הבעש&quot;ט &#8211;  קריאת כל אגרת בקביעות- היא סגולה לישועה גדולה:</h3>$o2$) then raise exception 'edit 2 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o2$<h3>רצ&quot;ב ג' אגרות של הבעש&quot;ט &#8211;  קריאת כל אגרת בקביעות- היא סגולה לישועה גדולה:</h3>$o2$, $n2$<h3>רצ&quot;ב ג' אגרות של הבעש&quot;ט &#8211;  קריאת כל אגרת בקביעות- היא סגולה לישועה גדולה:</h3>
<p><small>הסגולות והכוונות לקריאה מובאות כפי שהן בספר ובמסורת המיוחסת לו; אין בהן הבטחה לתוצאה.</small></p>$n2$);
  -- edit 3: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o3$<h3 style="text-align: center">להורדה:$o3$, ''))) <> length($o3$<h3 style="text-align: center">להורדה:$o3$) then raise exception 'edit 3 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o3$<h3 style="text-align: center">להורדה:$o3$, $n3$<h2 id="sheari-gematria">סוד הגימטריה</h2>
<p>ערכי הגימטריה של שם הספר ושל הביטויים המרכזיים בו.</p>
<p data-sod-gem-numbers>שערי הישועה = 976</p>
<p data-sod-gem-numbers>הבעל שם טוב = 464</p>
<p data-sod-gem-numbers>ישועה = 391</p>
<p data-sod-method>חישוב בגימטריה רגילה (מספר הכרחי). אלה ערכים מספריים בלבד; אין בהם הבטחה לתוצאה, והפרשנות היא רמז בלבד.</p>
<h3 style="text-align: center">להורדה:$n3$);
  -- edit 4: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o4$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/8e8c18e573f27b9e.jpg" alt=""$o4$, ''))) <> length($o4$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/8e8c18e573f27b9e.jpg" alt=""$o4$) then raise exception 'edit 4 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o4$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/8e8c18e573f27b9e.jpg" alt=""$o4$, $n4$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/8e8c18e573f27b9e.jpg" alt="מצמיח ישועות"$n4$);
  -- edit 5: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o5$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/66f26d99cb3f4b3e.png" alt=""$o5$, ''))) <> length($o5$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/66f26d99cb3f4b3e.png" alt=""$o5$) then raise exception 'edit 5 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o5$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/66f26d99cb3f4b3e.png" alt=""$o5$, $n5$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/66f26d99cb3f4b3e.png" alt="טבלה ג אגרות"$n5$);
  -- edit 6: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o6$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5fc5c8d80afb1a37.jpg" alt=""$o6$, ''))) <> length($o6$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5fc5c8d80afb1a37.jpg" alt=""$o6$) then raise exception 'edit 6 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o6$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5fc5c8d80afb1a37.jpg" alt=""$o6$, $n6$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5fc5c8d80afb1a37.jpg" alt="גאולת הנפש- עמוד יב- כרוז מהמשמים- לכל מי שיקרא סיפור הבעשט בתחילת כל שבוע – חודש- שנה יהיה לו טוב"$n6$);
  -- edit 7: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o7$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d1434476c576ec36.png" alt=""$o7$, ''))) <> length($o7$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d1434476c576ec36.png" alt=""$o7$) then raise exception 'edit 7 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o7$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d1434476c576ec36.png" alt=""$o7$, $n7$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d1434476c576ec36.png" alt="סריקה 1 של הספר שערי הישועה"$n7$);
  -- edit 8: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o8$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/bd25968107734401.png" alt=""$o8$, ''))) <> length($o8$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/bd25968107734401.png" alt=""$o8$) then raise exception 'edit 8 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o8$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/bd25968107734401.png" alt=""$o8$, $n8$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/bd25968107734401.png" alt="סריקה 2 של הספר שערי הישועה"$n8$);
  -- edit 9: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o9$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/dc68f97074d26c63.png" alt=""$o9$, ''))) <> length($o9$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/dc68f97074d26c63.png" alt=""$o9$) then raise exception 'edit 9 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o9$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/dc68f97074d26c63.png" alt=""$o9$, $n9$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/dc68f97074d26c63.png" alt="סריקה 3 של הספר שערי הישועה"$n9$);
  -- edit 10: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o10$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/7a7b818d42b466aa.png" alt=""$o10$, ''))) <> length($o10$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/7a7b818d42b466aa.png" alt=""$o10$) then raise exception 'edit 10 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o10$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/7a7b818d42b466aa.png" alt=""$o10$, $n10$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/7a7b818d42b466aa.png" alt="סריקה 4 של הספר שערי הישועה"$n10$);
  -- edit 11: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o11$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/cadb14f33e546241.png" alt=""$o11$, ''))) <> length($o11$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/cadb14f33e546241.png" alt=""$o11$) then raise exception 'edit 11 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o11$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/cadb14f33e546241.png" alt=""$o11$, $n11$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/cadb14f33e546241.png" alt="סריקה 5 של הספר שערי הישועה"$n11$);
  -- edit 12: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o12$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/ec2f079fa93c5ff9.png" alt=""$o12$, ''))) <> length($o12$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/ec2f079fa93c5ff9.png" alt=""$o12$) then raise exception 'edit 12 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o12$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/ec2f079fa93c5ff9.png" alt=""$o12$, $n12$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/ec2f079fa93c5ff9.png" alt="סריקה 6 של הספר שערי הישועה"$n12$);
  -- edit 13: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o13$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5809ebc4528e69e1.png" alt=""$o13$, ''))) <> length($o13$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5809ebc4528e69e1.png" alt=""$o13$) then raise exception 'edit 13 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o13$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5809ebc4528e69e1.png" alt=""$o13$, $n13$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5809ebc4528e69e1.png" alt="סריקה 7 של הספר שערי הישועה"$n13$);
  -- edit 14: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o14$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/bb012291e1d4a625.png" alt=""$o14$, ''))) <> length($o14$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/bb012291e1d4a625.png" alt=""$o14$) then raise exception 'edit 14 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o14$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/bb012291e1d4a625.png" alt=""$o14$, $n14$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/bb012291e1d4a625.png" alt="סריקה 8 של הספר שערי הישועה"$n14$);
  -- edit 15: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o15$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/9eefcd3e4f5a82ed.png" alt=""$o15$, ''))) <> length($o15$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/9eefcd3e4f5a82ed.png" alt=""$o15$) then raise exception 'edit 15 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o15$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/9eefcd3e4f5a82ed.png" alt=""$o15$, $n15$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/9eefcd3e4f5a82ed.png" alt="סריקה 9 של הספר שערי הישועה"$n15$);
  -- edit 16: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o16$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/fafe76e84fee0c14.png" alt=""$o16$, ''))) <> length($o16$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/fafe76e84fee0c14.png" alt=""$o16$) then raise exception 'edit 16 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o16$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/fafe76e84fee0c14.png" alt=""$o16$, $n16$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/fafe76e84fee0c14.png" alt="סריקה 10 של הספר שערי הישועה"$n16$);
  -- edit 17: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o17$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/f9731ef12bb2c8dd.png" alt=""$o17$, ''))) <> length($o17$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/f9731ef12bb2c8dd.png" alt=""$o17$) then raise exception 'edit 17 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o17$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/f9731ef12bb2c8dd.png" alt=""$o17$, $n17$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/f9731ef12bb2c8dd.png" alt="סריקה 11 של הספר שערי הישועה"$n17$);
  -- edit 18: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o18$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/4b870d76ed07929b.png" alt=""$o18$, ''))) <> length($o18$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/4b870d76ed07929b.png" alt=""$o18$) then raise exception 'edit 18 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o18$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/4b870d76ed07929b.png" alt=""$o18$, $n18$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/4b870d76ed07929b.png" alt="סריקה 12 של הספר שערי הישועה"$n18$);
  -- edit 19: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o19$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d66f801d90d37929.png" alt=""$o19$, ''))) <> length($o19$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d66f801d90d37929.png" alt=""$o19$) then raise exception 'edit 19 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o19$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d66f801d90d37929.png" alt=""$o19$, $n19$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d66f801d90d37929.png" alt="סריקה 13 של הספר שערי הישועה"$n19$);
  -- edit 20: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o20$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/e1b866fdd6b934ec.png" alt=""$o20$, ''))) <> length($o20$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/e1b866fdd6b934ec.png" alt=""$o20$) then raise exception 'edit 20 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o20$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/e1b866fdd6b934ec.png" alt=""$o20$, $n20$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/e1b866fdd6b934ec.png" alt="סריקה 15 של הספר שערי הישועה"$n20$);
  -- edit 21: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o21$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5be44891fb9125a7.png" alt=""$o21$, ''))) <> length($o21$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5be44891fb9125a7.png" alt=""$o21$) then raise exception 'edit 21 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o21$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5be44891fb9125a7.png" alt=""$o21$, $n21$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5be44891fb9125a7.png" alt="סריקה 16 של הספר שערי הישועה"$n21$);
  -- edit 22: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o22$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/6e8ec6462dc021d9.png" alt=""$o22$, ''))) <> length($o22$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/6e8ec6462dc021d9.png" alt=""$o22$) then raise exception 'edit 22 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o22$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/6e8ec6462dc021d9.png" alt=""$o22$, $n22$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/6e8ec6462dc021d9.png" alt="סריקה 17 של הספר שערי הישועה"$n22$);
  -- edit 23: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o23$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d2cf52f7559f9588.png" alt=""$o23$, ''))) <> length($o23$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d2cf52f7559f9588.png" alt=""$o23$) then raise exception 'edit 23 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o23$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d2cf52f7559f9588.png" alt=""$o23$, $n23$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/d2cf52f7559f9588.png" alt="סריקה 18 של הספר שערי הישועה"$n23$);
  -- edit 24: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o24$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5193c22ea96ccbd8.png" alt=""$o24$, ''))) <> length($o24$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5193c22ea96ccbd8.png" alt=""$o24$) then raise exception 'edit 24 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o24$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5193c22ea96ccbd8.png" alt=""$o24$, $n24$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5193c22ea96ccbd8.png" alt="סריקה 19 של הספר שערי הישועה"$n24$);
  -- edit 25: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o25$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/32955b9ccba6eebd.png" alt=""$o25$, ''))) <> length($o25$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/32955b9ccba6eebd.png" alt=""$o25$) then raise exception 'edit 25 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o25$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/32955b9ccba6eebd.png" alt=""$o25$, $n25$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/32955b9ccba6eebd.png" alt="סריקה 20 של הספר שערי הישועה"$n25$);
  -- edit 26: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o26$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5253ff261015a190.png" alt=""$o26$, ''))) <> length($o26$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5253ff261015a190.png" alt=""$o26$) then raise exception 'edit 26 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o26$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5253ff261015a190.png" alt=""$o26$, $n26$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/5253ff261015a190.png" alt="סריקה 21 של הספר שערי הישועה"$n26$);
  -- edit 27: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o27$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/a3a6e04da810fd01.png" alt=""$o27$, ''))) <> length($o27$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/a3a6e04da810fd01.png" alt=""$o27$) then raise exception 'edit 27 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o27$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/a3a6e04da810fd01.png" alt=""$o27$, $n27$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/a3a6e04da810fd01.png" alt="סריקה 22 של הספר שערי הישועה"$n27$);
  -- edit 28: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o28$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/c1adbb40cae532da.png" alt=""$o28$, ''))) <> length($o28$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/c1adbb40cae532da.png" alt=""$o28$) then raise exception 'edit 28 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o28$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/c1adbb40cae532da.png" alt=""$o28$, $n28$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/c1adbb40cae532da.png" alt="סריקה 23 של הספר שערי הישועה"$n28$);
  -- edit 29: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o29$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/0f0cde871198cfab.png" alt=""$o29$, ''))) <> length($o29$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/0f0cde871198cfab.png" alt=""$o29$) then raise exception 'edit 29 is not unique in post 981, refusing'; end if;
  v_out := replace(v_out, $o29$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/0f0cde871198cfab.png" alt=""$o29$, $n29$ src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/10/0f0cde871198cfab.png" alt="סריקה 24 של הספר שערי הישועה"$n29$);
  if md5(v_out) <> v_new then
    raise exception 'computed result md5 % differs from the audited expectation, refusing', md5(v_out);
  end if;
  update public.posts
     set title = $t$ספר שערי הישועה — הבטחת הבעל שם טוב: לישועות גדולות בקריאת ג׳ אגרות הבעש״ט$t$,
         excerpt = $e$ג׳ אגרות הבעש״ט מתוך ספר שערי הישועה, כפי שהן מובאות בספר: קריאת כל אגרת בקביעות כסגולה לישועה. הספר בעמודים מצולמים ובקובץ PDF להורדה.$e$,
         content = v_out,
         modified = now()
   where id = 981;
  select count(*) into v_revs_after from public.post_revisions where post_id = 981 and md5(content) = v_old;
  if v_revs_after < 1 then
    raise exception 'the canonical revision of the original was not saved, rolling back';
  end if;
end $$;
