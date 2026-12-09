-- POST 2603 — prayer renovation (תפילה וסגולה לזיווג לאישה — למצוא את הזיווג ההגון במהרה (מהינוקא)). PROPOSAL: NOT APPLIED.
-- Requires a separate explicit ZURIEL approval for this exact file (sha256 in the PR / report).
-- Self-guarded: refuses unless the live row is exactly the audited one (content md5), and verifies the result md5 before it writes.
-- Touches id=2603 only: title, excerpt, content and modified. Slug, date, image_url, tags, authorship and every other row are untouched.
-- The canonical trigger trg_snapshot_post_revision copies the OLD row into post_revisions before the update (checked by this script).
do $$
declare
  v_old constant text := '48d5842c67a1a618df5378dd32e6d1da';  -- audited live content
  v_new constant text := 'f2e478bd722d5818a29448d081768dbc';  -- expected result
  v_cur text; v_out text; v_revs_after int;
begin
  select content into v_cur from public.posts where id = 2603 for update;
  if v_cur is null or md5(v_cur) <> v_old then
    raise exception 'post 2603 content is not the audited version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  v_out := v_cur;
  -- edit 1: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o1$סגולה נפלאה לזיווג, שעוררהּ הרב <strong>שלמה יהודה</strong>$o1$, ''))) <> length($o1$סגולה נפלאה לזיווג, שעוררהּ הרב <strong>שלמה יהודה</strong>$o1$) then raise exception 'edit 1 is not unique in post 2603, refusing'; end if;
  v_out := replace(v_out, $o1$סגולה נפלאה לזיווג, שעוררהּ הרב <strong>שלמה יהודה</strong>$o1$, $n1$סגולה לזיווג, המובאת בשם הרב <strong>שלמה יהודה</strong>$n1$);
  -- edit 2: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o2$(במדבר פרק ז')$o2$, ''))) <> length($o2$(במדבר פרק ז')$o2$) then raise exception 'edit 2 is not unique in post 2603, refusing'; end if;
  v_out := replace(v_out, $o2$(במדבר פרק ז')$o2$, $n2$(<a href="https://he.wikisource.org/wiki/%D7%91%D7%9E%D7%93%D7%91%D7%A8_%D7%96" rel="noopener">במדבר פרק ז׳</a>)$n2$);
  -- edit 3: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o3$<hr/>
<p><strong>📌 ראו גם:</strong></p>$o3$, ''))) <> length($o3$<hr/>
<p><strong>📌 ראו גם:</strong></p>$o3$) then raise exception 'edit 3 is not unique in post 2603, refusing'; end if;
  v_out := replace(v_out, $o3$<hr/>
<p><strong>📌 ראו גם:</strong></p>$o3$, $n3$<h2 id="zivug-gematria">סוד הגימטריה</h2>
<p>ערכי הגימטריה של ביטויים מהסגולה והתפילה.</p>
<p data-sod-gem-numbers>קרבנות הנשיאים = 1174</p>
<p data-sod-gem-numbers>זיווג הגון = 96</p>
<p data-sod-gem-numbers>בית נאמן בישראל = 1096</p>
<p data-sod-method>חישוב בגימטריה רגילה (מספר הכרחי). אלה ערכים מספריים בלבד; אין בהם הבטחה לתוצאה, והפרשנות היא רמז בלבד.</p>

<hr/>
<p><strong>📌 ראו גם:</strong></p>$n3$);
  -- edit 4: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o4$מיוחסת להרב שלמה יהודה ("הינוקא") שליט"א.</p>$o4$, ''))) <> length($o4$מיוחסת להרב שלמה יהודה ("הינוקא") שליט"א.</p>$o4$) then raise exception 'edit 4 is not unique in post 2603, refusing'; end if;
  v_out := replace(v_out, $o4$מיוחסת להרב שלמה יהודה ("הינוקא") שליט"א.</p>$o4$, $n4$מיוחסת להרב שלמה יהודה ("הינוקא") שליט"א. מקור קדום לסגולה לא אומת באתר זה; היא מובאת כמנהג, ולא כהבטחה.</p>$n4$);
  if md5(v_out) <> v_new then
    raise exception 'computed result md5 % differs from the audited expectation, refusing', md5(v_out);
  end if;
  update public.posts
     set title = $t$תפילה וסגולה לזיווג לאישה — למצוא את הזיווג ההגון במהרה (מהינוקא)$t$,
         excerpt = $e$סגולת הינוקא לזיווג לאישה: אמירת פרשת קרבנות הנשיאים (במדבר ז׳) בכל יום אחרי שחרית, ותפילה קצרה למצוא את הזיווג ההגון.$e$,
         content = v_out,
         modified = now()
   where id = 2603;
  select count(*) into v_revs_after from public.post_revisions where post_id = 2603 and md5(content) = v_old;
  if v_revs_after < 1 then
    raise exception 'the canonical revision of the original was not saved, rolling back';
  end if;
end $$;
