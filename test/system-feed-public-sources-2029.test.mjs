import test from 'node:test';import assert from 'node:assert/strict';
import { publicCipherToSystemItem,fetchSystemFeedPublicSources2029,publicChannelToSystemItem,publicGalleryToSystemItem,publicNowSourceHref,publicNowMediaHref} from '../src/lib/research/systemFeedPublicSources2029.js';
import {mergeSystemFeedItems,feedRows,feedSeenKey} from '../src/lib/systemFeed2029.js';
const id='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000002';
const row={id,channel:'or-geula',status:'live',page_only:false,expires_at:null,created_at:'2026-11-01T10:00:00Z',text:'מקור ציבורי 1820',link_url:null};
test('only explicit live non-page-only unexpired public channels enter Now; private metadata never enters DTO',()=>{
 const dto=publicChannelToSystemItem({...row,metadata:{email:'private@example.invalid'},credit:'+972501234567'});assert.equal(dto.publicState,'published_channel_update');assert.equal(dto.sourceRef,'channel_updates:'+id);assert.equal(dto.creator,'אור הגאולה');assert.equal('metadata' in dto,false);assert.equal('credit' in dto,false);assert.equal(dto.href,`/or-geula/video/${id}`);
 for(const x of[{status:'draft'},{status:'hidden'},{page_only:true},{page_only:null},{channel:'private-intake'},{channel:'torat-haremez'},{expires_at:'2020-01-01'},{expires_at:'invalid'},{id:'bad'},{text:'',image_url:null}])assert.equal(publicChannelToSystemItem({...row,...x}),null,JSON.stringify(x));
 const redacted=publicChannelToSystemItem({...row,text:'1820 user@example.invalid +972501234567 https://private.invalid/path'});assert.ok(!redacted.fullText.includes('@'));assert.ok(!redacted.fullText.includes('972'));assert.ok(!redacted.fullText.includes('https://'));assert.ok(redacted.fullText.includes('1820'));
});
test('real media-only updates remain represented, with public objects only and a canonical occurrence link',()=>{
 const media='https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/clip.mp4';const dto=publicChannelToSystemItem({...row,text:'',image_url:media});assert.equal(dto.mediaHref,media);assert.match(dto.label,/סרטון/);assert.equal(dto.href,`/or-geula/video/${id}`);
 for(const url of['javascript:alert(1)','https://outside.invalid/image.jpg',media+'?token=private',media.replace('/public/','/authenticated/'),media.replace('/public/','/sign/')])assert.equal(publicNowMediaHref(url),null);
});
test('gallery activity preserves stream chronology, exact native image source and visibility',()=>{
 const g={id,wp_gallery_id:29,name:'עדכון ציבורי',description:'תיאור',source:'update',published:1,min_tier:0,curator_hidden:false,stream_at:'2026-11-01',created_at:'2026-10-01',occurred_at:'2020-01-01'};const dto=publicGalleryToSystemItem(g);assert.equal(dto.at,'2026-11-01T00:00:00.000Z');assert.equal(dto.occurredAt,'2020-01-01T00:00:00.000Z');assert.match(dto.href,/view=gallery&gallery=29&image=/);assert.ok(dto.href.endsWith('#gallery-source-'+id));
 for(const x of[{published:0},{min_tier:1},{curator_hidden:true},{source:'private'},{id:'bad'}])assert.equal(publicGalleryToSystemItem({...g,...x}),null);
 assert.equal(publicGalleryToSystemItem({...g,wp_gallery_id:null}).href,null);
});
test('Or HaGeula video pages open from Now by exact UUID only; the collection root, other paths and credentials stay closed',()=>{
 const id='7b0e6c1a-3f5d-4a52-9c2e-1d8f4b6a9e10';
 assert.equal(publicNowSourceHref(`https://sod1820.co.il/or-geula/video/${id}`),`/or-geula/video/${id}`);
 assert.equal(publicNowSourceHref(`/or-geula/video/${id.toUpperCase()}/#source`),`/or-geula/video/${id.toUpperCase()}/#source`);
 for(const href of['/or-geula','/or-geula/video','/or-geula/video/not-a-uuid',`/or-geula/video/${id}/extra`,`/or-geula/video/${id}?token=x`,`/or-geula/video/${id.slice(0,35)}`,`//outside.invalid/or-geula/video/${id}`,`https://user:pass@sod1820.co.il/or-geula/video/${id}`])assert.equal(publicNowSourceHref(href),null,href);
});
test('source URLs retain exact public parameters/anchors and reject private/Legacy landings or credentials',()=>{
 assert.equal(publicNowSourceHref('/?p=34200&part=2&part=7#source'),'/?p=34200&part=2&part=7#source');assert.equal(publicNowSourceHref('/post/public#source'),'/post/public#source');
 for(const href of['/admin','/broadcasts','/archive','/2029/me','/post/public?token=secret','//outside.invalid/post/public','https://user:pass@sod1820.co.il/post/x','/post/%2fprivate'])assert.equal(publicNowSourceHref(href),null,href);
});
test('Now and ticker retain one source identity and seen key; different numbers or wording cannot merge objects',()=>{
 const group={id:'group:'+id,kind:'source',sourceKind:'group_message',sourceRef:'channel_updates:'+id,sourceRefs:['channel_updates:'+id,'channel_updates:'+other],label:'אותו מקור'};const chan=publicChannelToSystemItem(row),otherChan=publicChannelToSystemItem({...row,id:other});
 const merged=mergeSystemFeedItems([group,group],[chan,otherChan,{...chan,id:'different',sourceRef:'channel_updates:third'}]);assert.equal(merged.length,2);assert.deepEqual(merged[0].sourceRefs,group.sourceRefs);
 const rendered=feedRows([chan],{now:Date.parse('2026-11-02'),limit:20,caps:{'channel:or-geula':12}});assert.equal(rendered.length,1);assert.equal(rendered[0].href,`/or-geula/video/${id}`);assert.equal(rendered[0].typeLabel,'עדכון ערוץ');assert.equal(feedSeenKey(chan),'feed:'+chan.id);
});
function fakeClient(results){const calls=[];return {calls,from(table){const ops=[];const q={};for(const name of['select','eq','or','not','order','limit','abortSignal'])q[name]=(...args)=>{ops.push([name,...args]);return q;};q.then=resolve=>{calls.push({table,ops});const channel=ops.find(x=>x[0]==='eq'&&x[1]==='channel')?.[2];return Promise.resolve(results[channel||table]||{data:[],error:null}).then(resolve);};return q;}};}
test('all added reads are bounded GET-style select queries; one failure cannot turn into measured empty or erase independent sources',async()=>{
 const api=fakeClient({'or-geula':{data:[row],error:null},'site-news':{data:null,error:{code:'42501'}},'reality-code':{data:null,error:{message:'offline'}}});const result=await fetchSystemFeedPublicSources2029({client:api});assert.equal(api.calls.length,13,'5 channels + gallery + the one Human-Gated approved series occurrence + the 5 series post previews (same reader as Home; reality-map joined the four earlier series) + ONE bounded read of the published library ciphers (ZURIEL 2.12.2026)');assert.equal(result.items.length,1);assert.equal(result.sourceStates.find(s=>s.source==='site-news').status,'access_filtered');assert.equal(result.sourceStates.find(s=>s.source==='reality-code').status,'failed');assert.equal(result.sourceStates.find(s=>s.source==='gilui-yomi').status,'measured_empty');
 for(const c of api.calls){assert.equal(c.ops[0][0],'select');assert.ok(c.ops.some(x=>x[0]==='limit'&&x[1]<=12));if(c.table==='posts'){assert.ok(c.ops.some(x=>x[0]==='eq'&&x[1]==='home_hidden'&&x[2]===false),'series previews keep the Home visibility rule');continue;}assert.ok(c.ops.some(x=>x[0]==='eq'&&x[1]===(c.table==='channel_updates'||c.table==='els_records'?'status':'published')));assert.ok(!JSON.stringify(c.ops).includes('metadata'));}
});
test('canceling discards every partial result',async()=>{const api=fakeClient({'or-geula':{data:[row],error:null}}),ctl=new AbortController();ctl.abort();await assert.rejects(fetchSystemFeedPublicSources2029({client:api,signal:ctl.signal}),{name:'AbortError'});assert.ok(api.calls.every(c=>c.ops.some(x=>x[0]==='abortSignal'&&x[1]===ctl.signal)));});

test('Now keeps its public gallery and channels while the site list asks for gallery images without channel threads', async () => {
  const galleryRow = { id: other, source: 'update', published: 1, min_tier: 0, name: 'רשומת גלריה', image_url: null, stream_at: row.created_at };
  const sources = { 'or-geula': { data: [row] }, gallery_images: { data: [galleryRow] } };
  const now = fakeClient(sources), site = fakeClient({});
  const full = await fetchSystemFeedPublicSources2029({ client: now });
  const bounded = await fetchSystemFeedPublicSources2029({ client: site, siteUpdatesOnly: true });
  const galleryOps = client => client.calls.find(call => call.table === 'gallery_images').ops;
  assert.deepEqual(galleryOps(now).filter(([op]) => op === 'order').map(([, column]) => column), ['stream_at', 'created_at']);
  assert.ok(!galleryOps(now).some(([, column]) => column === 'image_url'));
  assert.ok(galleryOps(site).some(([op, column, comparator, value]) => op === 'not' && column === 'image_url' && comparator === 'is' && value === null));
  assert.deepEqual(galleryOps(site).filter(([op]) => op === 'order').map(([, column]) => column), ['stream_at', 'created_at', 'id']);
  assert.deepEqual(full.items.map(item => item.id), [`channel:${id}`, `gallery:${other}`]);
  assert.ok(!site.calls.some(call => call.table === 'channel_updates'));
  assert.deepEqual(bounded.sourceStates.map(state => state.source), ['gallery', 'series-posts', 'ciphers']);
});

test('a cipher published in the library is a site update: the library predicate in the query, a link to its own page, no author name', async () => {
  const cid = '30000000-0000-4000-8000-000000000001';
  const cipher = { id: cid, slug: 'שממשיח-72', title: 'שממשיח', image_url: 'https://x.supabase.co/storage/v1/object/public/media/m.jpg', created_at: '2026-12-01T10:00:00Z', status: 'published', visibility: 'public', home_hidden: false, author_name: 'אדם פרטי' };
  const item = publicCipherToSystemItem(cipher);
  assert.equal(item.id, `cipher:${cid}`); assert.equal(item.sourceKind, 'public_cipher'); assert.equal(item.publicState, 'published_cipher');
  assert.equal(item.href, '/codes/' + encodeURIComponent('שממשיח-72')); assert.equal(item.label, 'שממשיח');
  assert.doesNotMatch(JSON.stringify(item), /אדם פרטי|author/, 'a private author name never reaches the feed');
  for (const bad of [{ status: 'hidden' }, { visibility: 'private' }, { home_hidden: true }, { slug: 'a/b' }, { slug: '' }, { title: '' }, { created_at: 'x' }, { id: 'nope' }]) assert.equal(publicCipherToSystemItem({ ...cipher, ...bad }), null, JSON.stringify(bad));
  const api = fakeClient({ els_records: { data: [cipher] } });
  const result = await fetchSystemFeedPublicSources2029({ client: api, siteUpdatesOnly: true });
  const ops = api.calls.find(call => call.table === 'els_records').ops;
  assert.equal(api.calls.filter(call => call.table === 'els_records').length, 1);
  assert.deepEqual(ops.filter(op => op[0] === 'order'), [
    ['order', 'library_published_at', { ascending: false, nullsFirst: false }],
    ['order', 'created_at', { ascending: false }], ['order', 'id', { ascending: false }],
  ]);
  const columns = ops[0][1].split(',');
  assert.ok(columns.includes('library_published_at') && columns.includes('saved_mini:positions->mediaVariants->>mini'));
  assert.ok(!columns.includes('positions'));
  for (const need of [['eq', 'status', 'published'], ['eq', 'visibility', 'public'], ['or', 'home_hidden.is.null,home_hidden.eq.false']]) assert.ok(ops.some(op => JSON.stringify(op) === JSON.stringify(need)), JSON.stringify(need));
  assert.ok(ops.some(op => op[0] === 'limit' && op[1] <= 6), 'bounded');
  assert.ok(!/author_name/.test(ops.find(op => op[0] === 'select')[1]), 'the select does not even ask for the author');
  assert.ok(result.items.some(item => item.id === `cipher:${cid}`));
  assert.equal(result.sourceStates.find(state => state.source === 'ciphers').status, 'read');
});
test('a later library publication uses the library date and one canonical identity, with only public image objects', () => {
  const media = 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/';
  const cipher = { id, slug: 'צופן-72', title: 'צופן 72', status: 'published', visibility: 'public', home_hidden: null,
    created_at: '2026-11-01T10:00:00.000Z', library_published_at: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-02T10:00:00.000Z',
    saved_mini: media + 'mini.webp', image_url: media + 'matrix.jpg' };
  const item = publicCipherToSystemItem(cipher);
  assert.equal(item.at, cipher.library_published_at);
  assert.equal(item.sourcePublishedAt, item.at);
  assert.equal(item.thumbUrl, cipher.saved_mini);
  assert.equal(item.sourceRef, 'els_records:' + id);
  assert.equal(mergeSystemFeedItems([item], [{ ...item }]).length, 1);
  assert.equal(publicCipherToSystemItem({ ...cipher, library_published_at: null }).at, cipher.created_at);
  assert.equal(publicCipherToSystemItem({ ...cipher, saved_mini: 'https://outside.invalid/m.jpg' }).thumbUrl, cipher.image_url);
  for (const image_url of [null, 'https://outside.invalid/m.jpg', media + 'v.mp4', media + 'p.jpg?token=secret']) {
    assert.equal(publicCipherToSystemItem({ ...cipher, saved_mini: null, image_url }).thumbUrl, null);
  }
  for (const bad of [{ library_published_at: 'invalid' }, { library_published_at: '2999-01-01' }, { status: 'pending', self_published: true },
    { status: 'draft', self_published: true }, { visibility: 'private' }, { home_hidden: true }, { slug: '..' }, { slug: 'a%2fb' }, { slug: 'a\\b' }]) {
    assert.equal(publicCipherToSystemItem({ ...cipher, ...bad }), null);
  }
});
test('a long owner channel message reaches Now whole: no length cap, no "partial" mark, redaction still applies',()=>{
 const long=('פסקה ארוכה של הודעת ערוץ '.repeat(120)).trim()+'\nסוף ההודעה 1742 user@example.invalid';
 assert.ok(long.length>2500);
 const dto=publicChannelToSystemItem({...row,channel:'reality-code',text:long});
 assert.ok(dto.fullText.length>2500);assert.ok(dto.fullText.includes('סוף ההודעה 1742'));assert.ok(!dto.fullText.includes('@'));assert.equal(dto.fullTextTruncated,false);
});

test("the same occurrence drives Now and the channel, without a second read or looser admission", async () => {
  const { publicOrGeulaItem2029 } = await import("../src/lib/publicContinuityReaders2029.js");
  const data = [{ ...row, text: "https://youtu.be/dQw4w9WgXcQ", seo_title: "הכותרת השמורה", link_url: "/post/other" },
    { ...row, id: other, text: "📷 עדכון", seo_title: "כותרת מהתמונה", link_url: "https://outside.invalid" }];
  const api = fakeClient({ "or-geula": { data: [...data, { ...row, status: "hidden", seo_title: "אסור" }] } });
  const { items } = await fetchSystemFeedPublicSources2029({ client: api });
  const reads = api.calls.filter(c => c.table === "channel_updates" && c.ops.some(([k,f,v]) => k === "eq" && f === "channel" && v === "or-geula") && c.ops.some(([k,n]) => k === "limit" && n === 12));
  assert.equal(reads.length, 1);
  assert.match(reads[0].ops[0][1], /\bseo_title\b/);
  assert.equal(items.length, 2);
  for (const [i, item] of items.entries()) {
    const page = publicOrGeulaItem2029(data[i]);
    assert.deepEqual([item.label, item.href, item.sourceRef, item.fullText], [page.title, page.href, page.sourceRef, page.text]);
  }
  const otherChannel = publicChannelToSystemItem({ ...data[0], channel: "site-news", link_url: null });
  assert.equal(otherChannel.href, null);
  assert.equal(otherChannel.publication, undefined);
});

test("the ticker can use the single admitted gallery before slow ciphers settle", async () => {
  const visible = { id, name: "מקור", published: 1, source: "update", min_tier: 0,
    stream_at: row.created_at, wp_gallery_id: 29, image_url: "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/test.webp" };
  let finish;
  const ciphers = new Promise(resolve => { finish = resolve; });
  const client = fakeClient({ gallery_images: { data: [visible, { ...visible, id: other, curator_hidden: true }] }, els_records: ciphers });
  const updates = [];
  let settled = false;
  const pending = fetchSystemFeedPublicSources2029({ client, siteUpdatesOnly: true,
    onGallery: items => updates.push(items) }).then(result => { settled = true; return result; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(settled, false);
  assert.deepEqual(updates.map(items => items.map(item => item.id)), [[`gallery:${id}`]]);
  finish({ data: [] });
  const final = await pending;
  assert.equal(final.discoveryItems, updates[0]);
  assert.equal(client.calls.filter(q => q.table === "gallery_images").length, 1);
  assert.deepEqual(final.items.map(item => item.id), [`gallery:${id}`]);
});

test("cancellation, denied reads and Now cannot admit a stale story", async () => {
  const updates = [];
  const client = fakeClient({ gallery_images: { error: { code: "42501" } } });
  const onGallery = items => updates.push(items);
  const controller = new AbortController();
  const canceled = fetchSystemFeedPublicSources2029({ client, siteUpdatesOnly: true, signal: controller.signal, onGallery });
  controller.abort();
  await assert.rejects(canceled, { name: "AbortError" });
  await fetchSystemFeedPublicSources2029({ client, onGallery });
  assert.deepEqual(updates, []);
  const result = await fetchSystemFeedPublicSources2029({ client, siteUpdatesOnly: true, onGallery });
  assert.deepEqual(updates, [[]]);
  assert.equal(result.sourceStates[0].status, "access_filtered");
});
