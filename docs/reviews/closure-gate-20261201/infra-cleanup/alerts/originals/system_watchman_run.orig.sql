CREATE OR REPLACE FUNCTION public.system_watchman_run(p_force boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_detected jsonb;
  v_pulse jsonb;
  v_pending int := 0;
  v_titles text := '';
  v_worth boolean := false;
  v_text text;
  v_sent jsonb;
begin
  v_detected := public.detect_suggestions();
  v_pulse := coalesce(public.site_pulse(7), '{}'::jsonb);
  select count(*), coalesce(string_agg('• ' || title || ' (' || coalesce(confidence::text,'—') || '%)', E'\n'), '') into v_pending, v_titles
  from (select title, confidence from public.system_suggestions where status='pending' order by confidence desc nulls last, created_at desc limit 8) s;
  v_worth := coalesce(p_force,false) or v_pending > 0 or coalesce((v_pulse->>'pending_ratings')::int,0) >= 10 or coalesce((v_pulse->>'ai_analyses')::int,0) > 0 or coalesce((v_pulse->>'new_findings')::int,0) > 0;
  if not v_worth then return jsonb_build_object('ok',true,'sent',false,'reason','nothing_worth_reporting','detected',v_detected,'pulse',v_pulse); end if;
  v_text := concat_ws(E'\n','🧠 דופק סוד 1820 · 7 ימים',format('🤖 ניתוחי AI: %s',coalesce(v_pulse->>'ai_analyses','0')),format('🔬 המשיכו לחקור: %s%% · הוסיפו למחקר: %s%%',coalesce(v_pulse->>'ai_continue_rate','0'),coalesce(v_pulse->>'ai_research_rate','0')),format('🌌 ממצאים חדשים: %s · גשרי שפה: %s',coalesce(v_pulse->>'new_findings','0'),coalesce(v_pulse->>'new_bridges','0')),format('✍️ ממתינים לדירוג: %s',coalesce(v_pulse->>'pending_ratings','0')),case when v_pending>0 then E'\n🧠 המלצות מערכת:\n'||v_titles else null end,'👉 https://sod1820.co.il/admin');
  v_sent := public.notify_admin(v_text,null);
  return jsonb_build_object('ok',true,'sent',false,'queued',coalesce((v_sent->>'queued')::int,0) > 0,'suggestions',v_pending,'detected',v_detected,'pulse',v_pulse,'notify',v_sent);
end;
$function$
