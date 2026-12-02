import json,time,pathlib,os,hashlib
# Isolated built World UI; all external requests intercepted. Requires approved original locally.
original=pathlib.Path(os.environ["SHIMON149_ORIGINAL"]).read_bytes()
assert hashlib.sha256(original).hexdigest()=="5b454ad93b4f6c7a6bec02f0e6a4f2d39963461c742fada7b468b90de69ccfd6"
from playwright.sync_api import sync_playwright
src='ec78f637-2250-465f-86de-9bfb06ee7faf'
media='https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/sod1820/2029/audio/2026/11/f203e6a5-10e6-5b05-8919-66c702b40eaa/original.ogg'
row=dict(id=src,body='הקלטת שמעון — בדיקת מקור',created_at='2026-11-17T06:34:38Z',contributor_slug='shimon-haimov',contributor_name='שמעון חיימוב',group_proof=True,proof_basis='verified_phone_unique',group_channel='torat-haremez',media_kind='audio',media_url=media,thumb_url=None)
requests=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 device=p.devices['Pixel 7'].copy()
 device['viewport']={'width':int(os.environ.get('MOBILE_WIDTH','390')),'height':844}
 c=b.new_context(**device)
 def route(r):
  u=r.request.url
  if u.startswith('http://127.0.0.1:4180'):return r.continue_()
  requests.append(u.split('?')[0])
  if u==media:return r.fulfill(status=200,content_type='audio/ogg',body=original,headers={'Access-Control-Allow-Origin':'*','Accept-Ranges':'bytes'})
  if 'world_group_source_arrivals_v2' in u:return r.fulfill(status=200,content_type='application/json',body=json.dumps([row]))
  return r.fulfill(status=200,content_type='application/json',body='[]',headers={'Access-Control-Allow-Origin':'*'})
 c.route('**/*',route);page=c.new_page();page.goto('http://127.0.0.1:4180/world#group-source-'+src);page.wait_for_timeout(8000)
 pathlib.Path('/tmp/audio149-world-body.txt').write_text(page.locator('body').inner_text())
 print(json.dumps({'audio':page.locator('audio').count(),'requests':requests},ensure_ascii=False))
 page.screenshot(path='/tmp/audio149-world.png',full_page=True)
 assert page.locator('audio').count()==1
 assert 'שמעון חיימוב' in page.locator('body').inner_text()
 if page.locator('audio').count():
  a=page.locator('audio').first;a.evaluate('(a)=>{a.preload="auto";a.load()}');page.wait_for_function('document.querySelector("audio").readyState>=2');a.scroll_into_view_if_needed();a.evaluate('(a)=>a.currentTime=1.48');a.click(position={'x':20,'y':27});page.wait_for_function('!document.querySelector("audio").paused');page.wait_for_function('document.querySelector("audio").currentTime>=17.74',timeout=22000);a.evaluate('(a)=>a.pause()');print(a.evaluate('(a)=>({time:a.currentTime,duration:a.duration,error:a.error?.code||null})'))
 page.screenshot(path='/tmp/audio149-world-playing.png',full_page=False)
 b.close()
