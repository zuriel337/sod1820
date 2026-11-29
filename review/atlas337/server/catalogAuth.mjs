import {createHash} from 'node:crypto';
import {SUPABASE_URL,SUPABASE_ANON} from './project.mjs';
export const authHeaders=token=>({apikey:SUPABASE_ANON,Authorization:`Bearer ${token}`});
export async function verifiedAdmin(token,fetcher=fetch){
 if(!token)return null;
 const headers=authHeaders(token);
 const u=await fetcher(`${SUPABASE_URL}/auth/v1/user`,{headers,signal:AbortSignal.timeout(15000)});
 if(!u.ok)return null;const user=await u.json();if(!user?.id)return null;
 const r=await fetcher(`${SUPABASE_URL}/rest/v1/rpc/rd_is_admin`,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)});
 if(!r.ok||await r.json()!==true)return null;
 return {id:user.id,verifiedAt:new Date().toISOString(),subjectHash:createHash('sha256').update(user.id).digest('hex').slice(0,16)};
}
export function catalogResponseHeaders(res){res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('Vary','Authorization, Cookie');res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');res.setHeader('X-Content-Type-Options','nosniff');}
