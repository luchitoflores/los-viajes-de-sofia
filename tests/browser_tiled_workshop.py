from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,zipfile,subprocess
URL=os.environ.get('SOFIA_URL','http://127.0.0.1:4177/').rstrip('/')+'/'
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'captures/taller';OUT.mkdir(parents=True,exist_ok=True)
report={};errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 navctx=b.new_context(viewport={'width':1440,'height':900});nav=navctx.new_page();nav.goto(URL+'index.html#/edicion?world=plato&scene=ascenso',wait_until='domcontentloaded');nav.wait_for_function('window.__sofiaGame?.scene.getScene("World")?.player?.active',timeout=90000)
 link=nav.get_by_role('link',name='Mapas y Tiled');assert link.get_attribute('href')=='./mapas.html'
 with nav.expect_popup() as opened:link.click()
 opened.value.wait_for_url('**/mapas.html',wait_until='domcontentloaded');assert 'mapas.html' in opened.value.url;opened.value.close();navctx.close();report['appEntry']=True
 ctx=b.new_context(viewport={'width':1440,'height':900},has_touch=True);p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(URL+'mapas.html',wait_until='domcontentloaded');p.wait_for_function('window.__tiledTester?.scene?.hero?.active',timeout=90000)
 def ready(name=None):
  p.wait_for_function('window.__tiledTester?.scene?.hero?.active',timeout=60000)
  if name:p.wait_for_function('v=>document.querySelector("#status").textContent.includes(v)',arg=name,timeout=60000)
 def change_map(name):
  p.locator('#map-choice').select_option(name);p.locator('#load-map').click();p.wait_for_timeout(500);ready()
 change_map('taller/atlas/rampas-ascenso.tmx');p.wait_for_timeout(300)
 p.locator('#canvas canvas').click(position={'x':200,'y':200});p.keyboard.down('ArrowRight')
 p.wait_for_function('window.__tiledTester.scene.body.x>1100',timeout=15000);p.keyboard.up('ArrowRight')
 s=p.evaluate('window.__tiledTester.scene.body');assert s['y']==240 and not s['airborne'],s;report['rampWalk']=s
 p.locator('#collisions').check();p.screenshot(path=str(OUT/'rampas.png'))
 for theme in ['caverna','bosque','desierto']:
  p.locator('#theme').select_option(theme);p.locator('#generator button').click();p.wait_for_timeout(500);ready('2560 × 1024');p.wait_for_timeout(150)
  assert p.evaluate('window.__tiledTester.map.properties.find(p=>p.name==="theme").value')==theme
  p.screenshot(path=str(OUT/(theme+'.png')))
 report['themes']=['caverna','bosque','desierto']
 p.locator('#theme').select_option('caverna');p.locator('#generator button').click();p.wait_for_timeout(500);ready()
 with p.expect_download() as download:p.locator('#export-map').click()
 package=OUT/'escenario.zip';download.value.save_as(str(package))
 with zipfile.ZipFile(package) as z:
  assert z.testzip() is None;z.extractall(OUT/'exportado');assert 'escenario.tmx' in z.namelist();assert 'imagenes/spritesheet-tiles-default.png' in z.namelist();report['portableFiles']=len(z.namelist())
 # A genuine Tiled save/export round trip; source and output use absolute paths.
 tiled=Path('C:/Program Files/Tiled/tiled.exe');tmx=OUT/'exportado/escenario.tmx'
 if tiled.exists():
  subprocess.run([str(tiled),'--export-map','json',str(tmx),str(OUT/'exportado/verificacion.tmj')],check=True,timeout=30)
  assert tmx.exists();report['tiledRoundTrip']=True
 resources=[str(t) for t in (OUT/'exportado').rglob('*') if t.is_file() and t.suffix in ['.png','.tmx','.tmj','.tsx']]
 p.get_by_text('Probar mis archivos de Tiled',exact=True).click();p.locator('#map-files').set_input_files(resources);p.locator('#local-map').select_option(label='escenario.tmx' if tmx.exists() else 'escenario.tmj');p.locator('#load-local').click();p.wait_for_timeout(500);ready('2560 × 1024');report['localMapAndImages']=True;assert p.evaluate('window.__tiledTester.scene.geometry.floor')==832
 p.locator('#layout').select_option('platforms');p.locator('#floors').fill('3');p.locator('#generator button').click();p.wait_for_timeout(500);ready('2560 × 3072');report['threeFloors']=True
 p.locator('#canvas canvas').click(position={'x':180,'y':150});p.keyboard.down('ArrowUp');p.wait_for_function('window.__tiledTester.scene.body.airborne',timeout=2000);p.keyboard.up('ArrowUp');report['keyboardJump']=True
 p.set_viewport_size({'width':932,'height':430});p.wait_for_timeout(400);r=p.locator('canvas').bounding_box();x=r['x']+r['width']*.5;y=r['y']+r['height']*.55
 p.locator('#restart').click();p.wait_for_timeout(150);r=p.locator('canvas').bounding_box();x=r['x']+r['width']*.5;y=r['y']+r['height']*.65;cdp=ctx.new_cdp_session(p);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});p.wait_for_timeout(50);cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-65}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_function('window.__tiledTester.scene.body.airborne',timeout=3000);report['touchJump']=True
 p.screenshot(path=str(OUT/'movil.png'));assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Desbordamiento móvil'
 report['savedProgressKeys']=p.evaluate('Object.keys(localStorage)');assert not report['savedProgressKeys']
 report['errors']=errors;assert not errors,errors;report['physicalPhone']=False
 (OUT/'validacion.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report),flush=True);b.close()
