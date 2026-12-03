from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,subprocess,time
URL=os.environ.get('SOFIA_URL','http://127.0.0.1:4176/')
old=json.loads(subprocess.check_output(['git','show','d6c04f7:public/worlds/plato.json']).decode('utf-8-sig'))
old['assets']['unused-probe']={'src':'assets/unused-do-not-fetch.png','width':1280,'height':720,'kind':'rock'}
errors=[];requests=[];report={};Path('captures').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':1440,'height':900},has_touch=True)
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r: requests.append(r.url))
 page.goto(URL+'#/edicion?world=plato&scene=prisioneros',wait_until='domcontentloaded',timeout=120000)
 page.wait_for_function("window.__sofiaGame?.scene.getScene('World')?.player?.active",timeout=120000)
 page.evaluate("w=>new Promise((resolve,reject)=>{const r=indexedDB.open('sofia-world-editor',3);r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readwrite');t.objectStore('worlds').put(w);t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error)}})",old)
 cdp=ctx.new_cdp_session(page);cdp.send('Network.setCacheDisabled',{'cacheDisabled':True})
 requests.clear();start=time.monotonic();page.reload(wait_until='domcontentloaded',timeout=120000)
 for room in ['prisioneros','entrada','fuego','ascenso','salida']:
  if room!='prisioneros':page.goto(URL+'#/edicion?world=plato&scene='+room,wait_until='domcontentloaded',timeout=120000)
  page.wait_for_function("id=>{const s=window.__sofiaGame?.scene.getScene('World');return s?.sys.isActive()&&s.dataDef?.tilemap?.src.endsWith('/'+id+'.tmj')&&s.player?.active}",arg=room,timeout=60000)
  if room=='prisioneros':report['coldOldDraftSeconds']=round(time.monotonic()-start,2)
  report[room]=page.evaluate("(()=>{const s=window.__sofiaGame.scene.getScene('World');return {background:s.dataDef.background,feet:s.player.y,floor:s.dataDef.floor}})()")
  page.screenshot(path='captures/plato-tiles-'+room+'.png')
 assert not any('/assets/imported/' in url or 'unused-do-not-fetch' in url or 'shadow-room-v2.png' in url or 'cave-entry-shaft.png' in url for url in requests),requests
 assert any('/assets/runtime-phaser/' in url for url in requests)
 page.set_viewport_size({'width':932,'height':430});page.wait_for_timeout(250);page.touchscreen.tap(610,220);page.screenshot(path='captures/plato-tiles-movil.png')
 report['optimizedRequests']=len(set(u for u in requests if '/assets/runtime-phaser/' in u));report['oldBackgroundRequests']=0;report['errors']=errors;report['physicalPhone']=False
 assert not errors,errors
 Path('captures/plato-carga-validacion.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
 print(json.dumps(report),flush=True);b.close()
