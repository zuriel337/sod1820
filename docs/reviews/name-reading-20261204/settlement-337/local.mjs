// Local isolated PostgreSQL only. The site gate and quota function come from the repository.
import {readFileSync} from "node:fs";
const sql=p=>readFileSync(new URL(p,import.meta.url),"utf8");
export async function installFixture(c) {
    await c.query(`
      create role anon;create role authenticated;create role service_role;
      create table public.ai_usage(day date,identity text,tier text,n int not null,updated_at timestamptz default now(),primary key(day,identity));
      create table public.site_flags(key text,enabled boolean,mode text,message text);
      insert into public.site_flags values ('lock_name_reading',false,'all','');
      create function public.fn_user_entitlement(text,text) returns jsonb language sql as $$select '{}'::jsonb$$;`);
    await c.query(sql('../../../../supabase/migrations/20260922194500_server_capability_execution_gate_v1.sql'));
    await c.query(sql('apply.sql'));
}
