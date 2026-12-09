-- POST 73 — prayer renovation (הוידוי הגדול — מספרו של רבי נפתלי כ״ץ זצוק״ל, שלפי המסורת בכוחו לתקן רמ״ח איברי האדם ושס״ה גידיו מהעבירות (עם הקדמות וסיפורים)). PROPOSAL: NOT APPLIED.
-- Requires a separate explicit ZURIEL approval for this exact file (sha256 in the PR / report).
-- Self-guarded: refuses unless the live row is exactly the audited one (content md5), and verifies the result md5 before it writes.
-- Touches id=73 only: title, excerpt, content and modified. Slug, date, image_url, tags, authorship and every other row are untouched.
-- The canonical trigger trg_snapshot_post_revision copies the OLD row into post_revisions before the update (checked by this script).
do $$
declare
  v_old constant text := '85e27679fbb63bd164f7b7dd7b9bdac2';  -- audited live content
  v_new constant text := 'c28224dbe23a6e78084e59733121728f';  -- expected result
  v_cur text; v_out text; v_revs_after int;
begin
  select content into v_cur from public.posts where id = 73 for update;
  if v_cur is null or md5(v_cur) <> v_old then
    raise exception 'post 73 content is not the audited version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  v_out := v_cur;
  -- edit 1: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o1$data-toolbar-fixed="on">עלון 3010 וידוי הגדול על חטא ליל ה וישלח יא כסלו 30 עמודים 230 בלילה</a></span></p>
<p><span style="color: #ffcc00">$o1$, ''))) <> length($o1$data-toolbar-fixed="on">עלון 3010 וידוי הגדול על חטא ליל ה וישלח יא כסלו 30 עמודים 230 בלילה</a></span></p>
<p><span style="color: #ffcc00">$o1$) then raise exception 'edit 1 is not unique in post 73, refusing'; end if;
  v_out := replace(v_out, $o1$data-toolbar-fixed="on">עלון 3010 וידוי הגדול על חטא ליל ה וישלח יא כסלו 30 עמודים 230 בלילה</a></span></p>
<p><span style="color: #ffcc00">$o1$, $n1$data-toolbar-fixed="on">עלון 3010 וידוי הגדול על חטא ליל ה וישלח יא כסלו 30 עמודים 230 בלילה</a></p>
<p><span style="color: #ffcc00">$n1$);
  -- edit 2: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o2$alt="" width="281"$o2$, ''))) <> length($o2$alt="" width="281"$o2$) then raise exception 'edit 2 is not unique in post 73, refusing'; end if;
  v_out := replace(v_out, $o2$alt="" width="281"$o2$, $n2$alt="שמים עם עננים, שמש וים" width="281"$n2$);
  -- edit 3: must occur exactly once
  if (length(v_out) - length(replace(v_out, $o3$sizes="(max-width: 281px) 100vw, 281px" /></p>$o3$, ''))) <> length($o3$sizes="(max-width: 281px) 100vw, 281px" /></p>$o3$) then raise exception 'edit 3 is not unique in post 73, refusing'; end if;
  v_out := replace(v_out, $o3$sizes="(max-width: 281px) 100vw, 281px" /></p>$o3$, $n3$sizes="(max-width: 281px) 100vw, 281px" /></p>
<h2 id="vidui-gematria">סוד הגימטריה</h2>
<p>ערכי הגימטריה של המספרים בכותרת: רמ״ח איברים ושס״ה גידים.</p>
<p data-sod-gem-numbers>רמח = 248</p>
<p data-sod-gem-numbers>שסה = 365</p>
<p data-sod-method>חישוב בגימטריה רגילה (מספר הכרחי). אלה ערכים מספריים בלבד; אין בהם הבטחה לתוצאה, והפרשנות היא רמז בלבד.</p>$n3$);
  if md5(v_out) <> v_new then
    raise exception 'computed result md5 % differs from the audited expectation, refusing', md5(v_out);
  end if;
  update public.posts
     set title = $t$הוידוי הגדול — מספרו של רבי נפתלי כ״ץ זצוק״ל, שלפי המסורת בכוחו לתקן רמ״ח איברי האדם ושס״ה גידיו מהעבירות (עם הקדמות וסיפורים)$t$,
         excerpt = $e$ארבעה עלוני לימוד להורדה על הוידוי הגדול ועל רבי נפתלי כ״ץ זצוק״ל: עלונים 3002, 3003, 3004 ו־3010 (פרשת וישלח).$e$,
         content = v_out,
         modified = now()
   where id = 73;
  select count(*) into v_revs_after from public.post_revisions where post_id = 73 and md5(content) = v_old;
  if v_revs_after < 1 then
    raise exception 'the canonical revision of the original was not saved, rolling back';
  end if;
end $$;
