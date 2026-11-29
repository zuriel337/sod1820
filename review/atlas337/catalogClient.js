import {supabase} from '../../src/lib/supabase.js';
export async function readAdminCatalog(parameters,signal){
 const {data,error}=await supabase.auth.getSession();if(error||!data.session?.access_token)throw Error('admin_required');
 const query=new URLSearchParams(parameters);
 const response=await fetch('/api/atlas-catalog?'+query,{headers:{Authorization:'Bearer '+data.session.access_token},cache:'no-store',signal});
 const value=await response.json();if(!response.ok)throw Object.assign(Error(value.error||'reader_unavailable'),{status:response.status});return value;
}
