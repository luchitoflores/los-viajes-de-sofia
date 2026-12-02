"""Native GDevelop climb animation regression: real keyboard controls and emulated touch portal.
Export plantilla-plataformas.json with the cave as starting scene, then set GDEVELOP_EXPORT_DIR.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,http.server,threading
ROOT=Path(__file__).resolve().parents[1];EXPORT=Path(os.environ.get('GDEVELOP_EXPORT_DIR',ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-climb'));CAP=ROOT/'artifacts/gdevelop-climb';CAP.mkdir(parents=True,exist_ok=True)
if not (EXPORT/'index.html').exists():raise SystemExit('Define GDEVELOP_EXPORT_DIR con la exportación nativa de Laboratorio_Mundo_Sombras.')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet);threading.Thread(target=server.serve_forever,daemon=True).start();results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 for touch in [False,True]:
  ctx=browser.new_context(viewport={'width':932 if touch else 1280,'height':430 if touch else 720},has_touch=touch);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',str(e),flush=True)))
  def ev(e):return page.evaluate('()=>{const s=window.__nativeScene,h=s.getObjects("Sofia")[0];return '+e+'}')
  def wait(e):page.wait_for_function('()=>{const s=window.__nativeScene;if(!s)return false;const h=s.getObjects("Sofia")[0];return '+e+'}',timeout=20000)
  print('loading',touch,flush=True);page.goto(f'http://127.0.0.1:{server.server_port}/');page.wait_for_function('!!window.gdjs && typeof gdjs.registerRuntimeScenePostEventsCallback==="function"');page.evaluate('()=>{gdjs.registerRuntimeScenePostEventsCallback(function(s){window.__nativeScene=s})}')
  print('runtime',flush=True);wait('h&&h.getY()>1850&&h.getBehavior("PlatformerObject").isOnFloor()');assert ev('s.getLayer("").getCameraY()')>1500
  page.screenshot(path=str(CAP/('descenso-touch.png' if touch else 'descenso.png')))
  page.keyboard.down('d');wait('h.getX()>1390');page.keyboard.up('d');page.wait_for_timeout(200)
  page.keyboard.down('ArrowUp');wait('h.getY()<1600');assert ev('h.getAnimation()')==2;first=ev('h.getAnimationFrame()');page.wait_for_timeout(220);assert ev('h.getAnimationFrame()')!=first;page.keyboard.up('ArrowUp');page.wait_for_timeout(180);still=ev('[h.getY(),h.getAnimationFrame(),h.getWidth(),h.getHeight()]');page.wait_for_timeout(250);assert ev('h.getAnimationFrame()')==still[1];page.screenshot(path=str(CAP/'escalada.png'));page.keyboard.down('ArrowDown');page.wait_for_timeout(250);assert ev('h.getY()')>still[0];assert ev('[h.getWidth(),h.getHeight()]')==still[2:];page.keyboard.up('ArrowDown');page.keyboard.down('ArrowUp');wait('h.getY()<480');page.keyboard.up('ArrowUp');page.keyboard.down('d');wait('h.getX()>2000');page.keyboard.up('d');page.wait_for_timeout(300)
  assert ev('s.getLayer("").getCameraY()')<600
  page.screenshot(path=str(CAP/('regreso-touch.png' if touch else 'regreso.png')))
  if touch:
   xy=ev('(()=>{const o=s.getObjects("Accion")[0],l=s.getLayer("UI");return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');box=page.locator('canvas').bounding_box();cdp=ctx.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+xy[0]*box['width']/1280,'y':box['y']+xy[1]*box['height']/720}]});page.wait_for_timeout(100);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
  else:page.keyboard.press('Enter')
  wait('s.getName()==="Plantilla_Planeta_Circular"');assert not errors,errors
  results.append({'touch_emulated':touch,'physical_phone':False,'fall_and_landing':True,'climb_and_return':True,'camera_xy':True,'climb_frames_change':True,'climb_pauses_when_still':True,'downward_climb':True,'constant_dimensions':True,'errors':errors});ctx.close()
 browser.close()
server.shutdown();(CAP/'validation.json').write_text(json.dumps(results,indent=2),encoding='utf8');print(results)

