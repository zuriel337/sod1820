-- Repository record of the existing World letter reader, captured 2026-12-14.
-- Do not apply to production. Existing definitions and privileges are never replaced.
-- A fresh database needs the existing lexicons, calculation functions and separate access review.
begin;

do $guard$
declare
  existing regprocedure := to_regprocedure('public.fn_maftech_decompose(text)');
  expected constant text := 'fc2576bd9e65f2e41bad57391aa40be5a8594f8cbd3e0bdf722a2ad5e989dcc5';
begin
  if existing is not null then
    if encode(sha256(convert_to(pg_get_functiondef(existing), 'UTF8')), 'hex') is distinct from expected then
      raise exception 'fn_maftech_decompose has drifted. Review the live definition.';
    end if;
    return;
  end if;

  execute $definition$
CREATE OR REPLACE FUNCTION public.fn_maftech_decompose(word text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  clean text; n int; letters jsonb; mirror jsonb;
  v_ragil int; v_mis int; v_kadmi int; hidden text;
  segments jsonb; reversals jsonb; sparks_count int; yod_pos int[]; yod_adjacent bool;
BEGIN
  clean := regexp_replace(coalesce(word,''), '[^א-ת]', '', 'g');
  n := char_length(clean);
  IF n = 0 THEN RETURN jsonb_build_object('engine','maftech_decompose v2','error','אין אותיות עבריות בקלט','input',word); END IF;

  SELECT jsonb_agg(jsonb_build_object('pos', g.ord, 'letter', g.ch, 'meaning', r.meaning_in_her_system) ORDER BY g.ord)
  INTO letters FROM (SELECT i AS ord, substring(clean from i for 1) AS ch FROM generate_series(1, n) AS i) g
  LEFT JOIN christina_decomposition_rules r ON r.hebrew_letter = g.ch;

  SELECT jsonb_agg(DISTINCT m.pair) INTO mirror
  FROM (SELECT CASE substring(clean from i for 1) WHEN 'ק' THEN 'ק↔א' WHEN 'ר' THEN 'ר↔ב' WHEN 'ש' THEN 'ש↔ג' END AS pair
        FROM generate_series(1,n) i) m WHERE m.pair IS NOT NULL;

  v_ragil := fn_ragil(clean); v_mis := fn_misratar(clean); v_kadmi := fn_kadmi(clean);
  hidden := CASE WHEN v_mis > v_ragil THEN 'מוסתר עולה על גלוי — קליפה נושאת יותר מהנראה'
                 WHEN v_mis < v_ragil THEN 'מוסתר נמוך מגלוי — שקיפות/ריפוי'
                 ELSE 'איזון בין מוסתר לגלוי' END;

  sparks_count := char_length(clean) - char_length(replace(clean,'י',''));
  yod_pos := ARRAY(SELECT i FROM generate_series(1,n) i WHERE substring(clean from i for 1)='י');
  yod_adjacent := clean LIKE '%יי%';

  SELECT coalesce(jsonb_agg(jsonb_build_object('sub', sub, 'ragil', ragil, 'in_tanach', in_tanach) ORDER BY len DESC, sub), '[]'::jsonb)
  INTO segments FROM (
    SELECT DISTINCT s.sub, lx.ragil, lx.in_tanach, char_length(s.sub) AS len
    FROM (SELECT substring(clean from i for L) AS sub FROM generate_series(1,n) i CROSS JOIN generate_series(2,n) L WHERE i + L - 1 <= n AND L < n) s
    JOIN maftech_lexicon lx ON lx.word = s.sub ORDER BY len DESC, s.sub LIMIT 18) t;

  SELECT coalesce(jsonb_agg(jsonb_build_object('sub', sub, 'reversed', rev, 'ragil', ragil, 'in_tanach', in_tanach) ORDER BY len DESC, sub), '[]'::jsonb)
  INTO reversals FROM (
    SELECT DISTINCT s.sub, reverse(s.sub) AS rev, lx.ragil, lx.in_tanach, char_length(s.sub) AS len
    FROM (SELECT substring(clean from i for L) AS sub FROM generate_series(1,n) i CROSS JOIN generate_series(3,n) L WHERE i + L - 1 <= n) s
    JOIN maftech_lexicon lx ON lx.word = reverse(s.sub)
    LEFT JOIN maftech_lexicon fw ON fw.word = s.sub
    WHERE fw.word IS NULL AND reverse(s.sub) <> s.sub ORDER BY len DESC, s.sub LIMIT 10) t;

  RETURN jsonb_build_object(
    'engine','maftech_decompose v2','space','lab','input', word,'clean', clean,
    'INTERPRETATION', jsonb_build_object('letters', coalesce(letters,'[]'::jsonb),'mirror', coalesce(mirror,'[]'::jsonb),
        'sparks_yod', sparks_count,
        'sparks', jsonb_build_object('count', sparks_count, 'positions', to_jsonb(yod_pos), 'adjacent', yod_adjacent),
        'note','שיטת המפתח — השערה, לא אמת מוחלטת'),
    'FACT', jsonb_build_object('ragil', v_ragil,'misratar', v_mis,'kadmi', v_kadmi,'hidden_vs_revealed', hidden),
    'segments_real_words', segments, 'reversals', reversals);
END; $function$
$definition$;
  revoke all on function public.fn_maftech_decompose(text) from public;
end;
$guard$;

commit;
