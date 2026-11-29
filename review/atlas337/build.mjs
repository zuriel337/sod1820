import {build} from 'vite';
import {readFile,writeFile,mkdir,copyFile,rm,cp} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import vm from 'node:vm';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {build as bundleServer} from 'esbuild';
import {WORLD_SOURCE_SHA,worldReviewOverlay} from './worldOverlay.mjs';
const root=fileURLToPath(new URL('../..',import.meta.url)),dir=resolve(root,'review/atlas337');
const reference=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
if(reference!==WORLD_SOURCE_SHA)throw Error('Build the review in the detached World source workspace '+WORLD_SOURCE_SHA);
const canonical=await readFile(resolve(root,'public-reading-deploy/transport.js'),'utf8');
const from=canonical.indexOf('export const PUBLIC_READING_READ_RPCS'),to=canonical.indexOf('export const PUBLIC_READING_POLICY_ID');
// Reuse the public reading transport's RPC catalog. Keep operations that are
// volatile or scoped to a signed-in account outside the preview's public seam.
const canonicalReads=JSON.parse(vm.runInNewContext(canonical.slice(from,to).replaceAll('export const','const')+'\nJSON.stringify(PUBLIC_READING_GET_RPCS)'));
const excluded=new Set(['fn_list_family','fn_name_protocol','research_pulse_2029']);
const reads=JSON.stringify(canonicalReads.filter(name=>!excluded.has(name)));
const out=resolve(dir,'dist');
await build({root,publicDir:false,plugins:[worldReviewOverlay({composeWorld:false,usePublicRoutes:true})],define:{'import.meta.env.VITE_MAP_READING_RELEASE':'"true"','__ATLAS_CANONICAL_READ_RPCS__':reads,'import.meta.env.VITE_INTEGRATED_PREVIEW':'"true"','import.meta.env.VITE_PUBLIC_READING_RELEASE':'"public-reading-20261101"','import.meta.env.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW':'"true"','import.meta.env.VITE_AUTH_VERIFIED_PREVIEW_ORIGINS':'"[]"'},build:{outDir:out,copyPublicDir:false,rollupOptions:{input:resolve(dir,'index.html')}}});
await copyFile(resolve(out,'review/atlas337/index.html'),resolve(out,'index.html'));
await rm(resolve(out,'review'),{recursive:true,force:true});
await copyFile(resolve(dir,'loading-guard.js'),resolve(out,'loading-guard.js'));
await mkdir(resolve(out,'fonts'),{recursive:true});
for(const name of ['NotoSansHebrew-Regular.woff2','NotoSansHebrew-Bold.woff2','Rubik-Hebrew-Common.woff2','Rubik-Latin.woff2'])await copyFile(resolve(root,'public/fonts',name),resolve(out,'fonts',name));
await cp(resolve(root,'public/brand/2029'),resolve(out,'brand/2029'),{recursive:true});
await cp(resolve(root,'public/backgrounds/2029'),resolve(out,'backgrounds/2029'),{recursive:true});
await cp(resolve(root,'public/book-data'),resolve(out,'book-data'),{recursive:true});
for(const name of ['torah-verses.json','tanakh-verses.json','els-dynamic-lexicon-v1.gz64.txt','tzofen.html','logo.png'])await copyFile(resolve(root,'public',name),resolve(out,name));
const client=await readFile(resolve(root,'src/lib/supabase.js'),'utf8');
const url=client.match(/export const SUPABASE_URL = '([^']+)'/)[1],anon=client.match(/export const SUPABASE_ANON = '([^']+)'/)[1];
await writeFile(resolve(dir,'server/project.mjs'),`export const SUPABASE_URL=${JSON.stringify(url)};export const SUPABASE_ANON=${JSON.stringify(anon)};\n`);
const navigation=await readFile(resolve(dir,'server/frozen-navigation.json'));
await writeFile(resolve(dir,'server/navigation.mjs'),`import {gunzipSync} from 'node:zlib';export default JSON.parse(gunzipSync(Buffer.from(${JSON.stringify(gzipSync(navigation).toString('base64'))},'base64')).toString());\n`);
const head=process.env.ATLAS_REVIEW_HEAD || reference;
await bundleServer({entryPoints:[resolve(dir,'server/catalog.mjs')],outfile:resolve(dir,'server/catalog.bundle.mjs'),bundle:true,platform:'node',format:'esm',target:'node24',minify:false,define:{__ATLAS_REVIEW_SHA__:JSON.stringify(head)}});
// Server-only census is traced from api/atlas-inventory.mjs. Never copy it into static dist.
await copyFile(resolve(dir,'report.html'),resolve(out,'report.html'));
const cipherDocument=await readFile(resolve(out,'tzofen.html'),'utf8');
const scriptAllowances=[...cipherDocument.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([,body])=>`'sha256-${createHash('sha256').update(body.replaceAll('\r\n','\n')).digest('base64')}'`).join(' ');
if(!scriptAllowances)throw Error('The canonical cipher document must have a hashed executable script');
const securityHeaders=[{key:'X-Robots-Tag',value:'noindex, nofollow, noarchive'},{key:'Referrer-Policy',value:'no-referrer'},
  {key:'X-Content-Type-Options',value:'nosniff'},{key:'Cache-Control',value:'private, no-store'}];
const appPolicy="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https:; connect-src 'self' https://linswmnnkjxvweumprav.supabase.co https://cdn.sod1820.co.il https://sod1820.co.il; media-src 'self' https:; frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
const cipherPolicy=`default-src 'none'; script-src ${scriptAllowances}; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; worker-src blob:; base-uri 'none'; frame-ancestors 'self'`;
const config={version:2,git:{deploymentEnabled:false},framework:null,buildCommand:null,installCommand:null,outputDirectory:'.',
  rewrites:[{source:'/((?!api/|assets/|fonts/|brand/|backgrounds/|book-data/|report.html|robots.txt|logo.png|tzofen.html|loading-guard.js|torah-verses.json|tanakh-verses.json|els-dynamic-lexicon-v1.gz64.txt).*)',destination:'/index.html'}],
  headers:[{source:'/(.*)',headers:securityHeaders},
    {source:'/((?!tzofen\\.html$).*)',headers:[{key:'Content-Security-Policy',value:appPolicy}]},
    {source:'/tzofen.html',headers:[{key:'Content-Security-Policy',value:cipherPolicy}]}]};
await writeFile(resolve(out,'vercel.json'),JSON.stringify(config,null,2));
await writeFile(resolve(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
console.log('Atlas review built. Product files, database and shared project configuration unchanged.');
