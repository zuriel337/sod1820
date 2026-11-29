import { readFileSync } from 'node:fs';
// Imported public project coordinates are copied verbatim from the canonical client by build.mjs.
import { SUPABASE_URL, SUPABASE_ANON } from './project.mjs';
const census = JSON.parse(readFileSync(new URL('./census.json', import.meta.url), 'utf8'));
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  if(req.method!=='GET')return res.status(405).json({error:'read_only'});
  const token=/^Bearer ([^\s]+)$/.exec(String(req.headers.authorization||''))?.[1];
  if(!token)return res.status(401).json({error:'admin_required'});
  const headers={apikey:SUPABASE_ANON,Authorization:`Bearer ${token}`};
  try {
    const user=await fetch(`${SUPABASE_URL}/auth/v1/user`,{headers,signal:AbortSignal.timeout(12000)});
    if(!user.ok || !(await user.json())?.id)return res.status(401).json({error:'admin_required'});
    // The existing SECURITY DEFINER projection itself enforces rd_is_admin(). No service credential, role override or browser claim.
    const inventory=await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_canonical_data_inventory_v1`,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)});
    if(!inventory.ok)return res.status(403).json({error:'admin_required'});
    const projection=await inventory.json();
    if(projection?.contract!=='G3_CANONICAL_DATA_INVENTORY_PROJECTION_V1')return res.status(503).json({error:'inventory_unavailable'});
    return res.status(200).json({census,inventory:projection,mode:'read_only_snapshot_and_live_canonical_inventory'});
  } catch { return res.status(503).json({error:'inventory_unavailable'}); }
}
