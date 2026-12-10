-- Rollback for post 1387: removes the prepended unit and restores the original title. The guard checks that the content still starts with the unit.
do $guard$
begin
  if (select left(content, 405) from public.posts where id = 1387) is distinct from $unit$<section class="sod-calc-unit" data-sod-calc-promo="gematria-pro">
<h2>מחשבון הגימטריה של סוד 1820</h2>
<p class="cu-tag">כל השיטות. מנוע אחד.</p>
<p class="cu-text">מחשבון גימטריה אונליין למילה, שם או ביטוי: הערך בכל השיטות, ערכה של כל אות וביטויים מאומתים באותו ערך. תוכנת תורת הרמז, ההדרכות והמקורות נשארים בהמשך הדף.</p>
<p><a class="cu-go" href="/gematria">לפתיחת מחשבון הגימטריה ←</a></p>
</section>$unit$ then
    raise exception 'post 1387 no longer starts with the applied unit; nothing was written';
  end if;
end
$guard$;

update public.posts
set title = 'תוכנת גימטריות המשוכללת בעולם &quot;מחשבון תורת הרמז&quot;',
    content = substr(content, 405 + 2)
where id = 1387;
