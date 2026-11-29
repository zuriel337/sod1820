import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import inventory from './server/inventory.mjs';
import catalog from './server/catalog.bundle.mjs';
const root=fileURLToPath(new URL('./dist/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
http.createServer(async(req,res)=>{
  res.status=n=>{res.statusCode=n;return res;};res.json=o=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o));};
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/api/atlas-inventory')return inventory(req,res);
  if(path==='/api/atlas-catalog')return catalog(req,res);
  if(path.startsWith('/api/'))return res.status(404).json({error:'preview_read_only'});
  if(path.startsWith('/api')||req.method!=='GET'&&req.method!=='HEAD')return res.status(405).json({error:'preview_read_only'});
  const file=resolve(root,'.'+decodeURIComponent(path));
  if(!file.startsWith(root)||path.includes('/server/'))return res.status(404).json({error:'not_found'});
  let target=file;try{if(!(await stat(file)).isFile())target=resolve(root,'index.html');}catch{if(/\.[a-z0-9]+$/i.test(path))return res.status(404).json({error:'not_found'});target=resolve(root,'index.html');}
  res.setHeader('Content-Type',types[extname(target)]||'application/octet-stream');res.setHeader('X-Robots-Tag','noindex,nofollow,noarchive');
  res.end(req.method==='HEAD'?'':await readFile(target));
}).listen(Number(process.env.ATLAS_REVIEW_PORT||4387),'0.0.0.0',()=>console.log('Atlas review: http://localhost:4387'));
