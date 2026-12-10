-- Post 1387 (תוכנת תורת הרמז): a new title and a calculator unit at the top of the content. NOTHING else changes: the slug (URL), the date, `modified`,
-- the excerpt, the tags, and every guide, download, source and credit in the existing content stay exactly as they are (the unit is PREPENDED).
-- Guard: runs only if the title and the content are still the ones reviewed (md5), so it cannot overwrite a later edit.
-- Side effects on public.posts triggers (read 10.12.2026): trg_snapshot_post_revision keeps the previous version as a revision;
-- trg_post_document_change_upd refreshes the document cache. No notification fires (trg_posts_notify watches INSERT / tags only).
do $guard$
begin
  if (select md5(content) from public.posts where id = 1387) is distinct from '57fa088f29c83c42fc317ba21d6c648c'
     or (select md5(title) from public.posts where id = 1387) is distinct from 'f84c21315cb095451a29474baaf0ec44' then
    raise exception 'post 1387 changed since the reviewed version; nothing was written';
  end if;
end
$guard$;

update public.posts
set title = 'תוכנת תורת הרמז — הורדה, הדרכות ושיטות גימטריה',
    content = $unit$<section class="sod-calc-unit" data-sod-calc-promo="gematria-pro">
<h2>מחשבון הגימטריה של סוד 1820</h2>
<p class="cu-tag">כל השיטות. מנוע אחד.</p>
<p class="cu-text">מחשבון גימטריה אונליין למילה, שם או ביטוי: הערך בכל השיטות, ערכה של כל אות וביטויים מאומתים באותו ערך. תוכנת תורת הרמז, ההדרכות והמקורות נשארים בהמשך הדף.</p>
<p><a class="cu-go" href="/gematria">לפתיחת מחשבון הגימטריה ←</a></p>
</section>$unit$ || E'\n' || content
where id = 1387;
