CREATE OR REPLACE FUNCTION public.fn_zvi_standing_approve_research_object()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ref text;
  v_source_id uuid;
  v_contribution_id uuid;
  v_authorized boolean := false;
begin
  if new.status is distinct from 'candidate' then
    return new;
  end if;

  v_ref := coalesce(new.source_ref,'');

  -- Canonical WhatsApp/channel source.
  if v_ref ~* '^channel_updates:[0-9a-f-]{36}' then
    begin
      v_source_id := substring(v_ref from '^channel_updates:([0-9a-fA-F-]{36})')::uuid;
      select exists(
        select 1
        from public.channel_updates cu
        where cu.id = v_source_id
          and (
            cu.contributor_id = 'c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid
            or (cu.contributor_id is null and cu.credit = 'צבי (OPOC)')
          )
      ) into v_authorized;
    exception when invalid_text_representation then
      v_authorized := false;
    end;
  end if;

  -- Canonical Research Contribution source, if/when a projection uses this source_ref family.
  if not v_authorized and v_ref ~* '^research_contributions:[0-9a-f-]{36}' then
    begin
      v_contribution_id := substring(v_ref from '^research_contributions:([0-9a-fA-F-]{36})')::uuid;
      select exists(
        select 1
        from public.research_contributions rc
        where rc.id = v_contribution_id
          and (
            rc.author_contributor_id = 'c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid
            or rc.author_user_id = '24be4fb3-59f2-4cdf-ad86-47d8a43f274e'::uuid
          )
      ) into v_authorized;
    exception when invalid_text_representation then
      v_authorized := false;
    end;
  end if;

  if v_authorized then
    new.status := 'approved';
    new.meta := coalesce(new.meta,'{}'::jsonb) || jsonb_build_object(
      'governance',
      coalesce(new.meta->'governance','{}'::jsonb) || jsonb_build_object(
        'standing_approval', true,
        'standing_approval_rule', 'writer_material_home_law v5',
        'standing_approval_subject', 'c66f0464-0928-490e-be9b-66d8a87e7fc8',
        'human_gate', 'ZURIEL',
        'approved_at', now(),
        'verification_preserved', true,
        'canonicalized', false,
        'published', false
      )
    );
  end if;

  return new;
end;
$function$
