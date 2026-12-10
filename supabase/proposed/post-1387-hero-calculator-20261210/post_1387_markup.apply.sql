-- Post 1387: removes the duplicate calculator unit (the opening now carries a live calculator) and normalises the legacy markup so the page is valid for Google.
-- ONLY markup changes. Verified in a rolled-back transaction (10.12.2026): the visible text (tags stripped, unit and HTML comments excluded) is identical, and the 26 original
-- links keep their addresses and order; the intro line keeps ONE plain link to /gematria. The title, slug (URL), date, `modified`, excerpt and tags are not written.
--   * the .sod-calc-unit section -> one plain paragraph with the /gematria link (the heading, CTA box and duplicate wording go; the SEO text and internal link stay)
--   * 18 inline style="..." removed; the 2 empty <h1></h1> removed (the page title is the only h1)
--   * garbage attributes on two WordPress "pis-title-link" anchors removed (title and href stay)
--   * widget-title <h3> -> <h2>; the other <h3> (used as paragraphs) -> <p>; empty <p><!-- --></p> removed
-- Guard: runs only if the content is still the reviewed one (md5). trg_snapshot_post_revision keeps the previous version as a revision (the rollback restores from it).
do $guard$
begin
  if (select md5(content) from public.posts where id = 1387) is distinct from 'a408462dd0a8e0b9ca8d58c2b7c98b37' then
    raise exception 'post 1387 changed since the reviewed version; nothing was written';
  end if;
end
$guard$;

update public.posts
set content = regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
  content,
  '^<section class="sod-calc-unit"(?:(?!</section>).)*</section>\s*', $r1$<p>מחשבון גימטריה אונליין למילה, שם או ביטוי: <a href="/gematria">מחשבון הגימטריה של סוד 1820</a> מחשב את הערך בכל השיטות. תוכנת תורת הרמז, ההדרכות והמקורות נשארים בהמשך הדף.</p>
$r1$),
  '\s+style="[^"]*"', '', 'g'),
  '<h1>\s*</h1>\s*', '', 'g'),
  '(<a class="pis-title-link" title="[^"]*")[^>]*?( href=)', '\1\2', 'g'),
  '<h3 class="widget-title">((?:(?!</h3>).)*)</h3>', '<h2>\1</h2>', 'g'),
  '<h3(?:\s[^>]*)?>((?:(?!</h3>).)*)</h3>', '<p>\1</p>', 'g'),
  '<p>\s*<!--(?:(?!-->).)*-->\s*</p>\s*', '', 'g')
where id = 1387;

do $verify$
begin
  if (select md5(content) from public.posts where id = 1387) is distinct from '7f6809fee8c577168e00e81c2566d60b' then
    raise exception 'post 1387 content after the update is not the reviewed result; rolling back';
  end if;
end
$verify$;
