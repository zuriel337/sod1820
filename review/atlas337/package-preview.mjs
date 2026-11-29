// Build a source-file deployment of the reviewed artifact. Does not publish or modify Vercel settings.
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const dir=fileURLToPath(new URL('.',import.meta.url)),root=resolve(dir,'../..');
const output=process.env.ATLAS_PACKAGE_OUT;
if(!output)throw Error('ATLAS_PACKAGE_OUT required outside the public artifact');
await mkdir(output,{recursive:true});
const archive=resolve(output,'review-dist.tar.gz');
execFileSync('tar',['--exclude=.vite','--exclude=vercel.json','-czf',archive,'-C',resolve(dir,'dist'),'.']);
const bytes=await readFile(archive),sha=createHash('sha1').update(bytes).digest('hex');
let handler=await readFile(resolve(dir,'server/inventory.mjs'),'utf8');
const coords=await readFile(resolve(dir,'server/project.mjs'),'utf8'),census=await readFile(resolve(dir,'server/census.json'),'utf8');
handler=handler.replace("import { readFileSync } from 'node:fs';",'').replace("import { SUPABASE_URL, SUPABASE_ANON } from './project.mjs';",coords.replaceAll('export const','const')).replace("const census = JSON.parse(readFileSync(new URL('./census.json', import.meta.url), 'utf8'));",`const census=${census};`);
const config=JSON.parse(await readFile(resolve(dir,'dist/vercel.json'),'utf8'));
config.buildCommand='node unpack.mjs';config.installCommand='node -e "process.exit(0)"';config.outputDirectory='dist';
const head=process.env.ATLAS_REVIEW_HEAD || execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const files=[
 {file:'public-reading-deploy/review-dist.tar.gz',sha,size:(await stat(archive)).size},
 {file:'public-reading-deploy/unpack.mjs',data:"import {mkdirSync} from 'node:fs';import {execFileSync} from 'node:child_process';mkdirSync('dist',{recursive:true});execFileSync('tar',['-xzf','review-dist.tar.gz','-C','dist']);console.log('337 isolated artifact unpacked; no product build or write operation');",encoding:'utf-8'},
 {file:'public-reading-deploy/api/atlas-inventory.mjs',data:handler,encoding:'utf-8'},
 {file:'public-reading-deploy/api/atlas-catalog.mjs',data:await readFile(resolve(dir,'server/catalog.bundle.mjs'),'utf8'),encoding:'utf-8'},
 {file:'public-reading-deploy/package.json',data:JSON.stringify({private:true,type:'module',engines:{node:'24.x'}}),encoding:'utf-8'},
 {file:'public-reading-deploy/vercel.json',data:JSON.stringify(config),encoding:'utf-8'}
];
await writeFile(resolve(output,'deployment-files.json'),JSON.stringify(files));
await writeFile(resolve(output,'artifact-receipt.json'),JSON.stringify({head,archiveSha1:sha,archiveSha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,files:files.map(({file,sha,size})=>({file,sha,size})),sourceScope:'review/atlas337',privateCensus:'server-only; not git tracked'},null,2));
console.log(JSON.stringify({head,sha,bytes:bytes.length}));
