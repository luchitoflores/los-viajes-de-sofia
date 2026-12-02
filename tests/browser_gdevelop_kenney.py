"""Native Kenney level regression: keyboard routes and emulated touch jump/navigation.
Export kenney-5-niveles.json, then set GDEVELOP_EXPORT_DIR.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,http.server,threading
ROOT=Path(__file__).resolve().parents[1];EXPORT=Path(os.environ.get('GDEVELOP_EXPORT_DIR',ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-kenney-lean'));CAP=ROOT/'artifacts/gdevelop-kenney';CAP.mkdir(parents=True,exist_ok=True)
if not (EXPORT/'index.html').exists():raise SystemExit('Define GDEVELOP_EXPORT_DIR con la exportación nativa de kenney-5-niveles.json.')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet);threading.Thread(target=server.serve_forever,daemon=True).start();results=[]
names=['Kenney_01_Bosque','Kenney_02_Rio','Kenney_03_Desierto','Kenney_04_Caverna','Kenney_05_Lava','Kenney_06_Medieval_Sartre','Kenney_07_Industrial_Marx','Kenney_08_Nieve','Kenney_09_Volcan_Subterraneo']
start_at=int(os.environ.get('KENNEY_START_AT','0'))
if start_at and (CAP/'validation.json').exists():results=json.loads((CAP/'validation.json').read_text(encoding='utf8'))
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 for touch in ([True] if os.environ.get("KENNEY_MOBILE_ONLY") else [False,True]):
  ctx=browser.new_context(viewport={'width':932 if touch else 1280,'height':430 if touch else 720},has_touch=touch);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('JSERROR',str(e),flush=True)))
  def ev(e):return page.evaluate('()=>{const s=window.__nativeScene,h=s?.getObjects("Sofia")[0];return '+e+'}')
  def wait(e,timeout=30000):page.wait_for_function('()=>{const s=window.__nativeScene;if(!s)return false;const h=s?.getObjects("Sofia")[0];return '+e+'}',timeout=timeout)
  def tap(name,duration=100):
   xy=ev('(()=>{const o=s.getObjects('+json.dumps(name)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');b=page.locator('canvas').bounding_box();x=b['x']+xy[0]*b['width']/1280;y=b['y']+xy[1]*b['height']/720
   if touch:
    c=ctx.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});page.wait_for_timeout(duration);c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
   else:page.mouse.click(x,y)
   page.wait_for_timeout(180)
  def walk(x):
   if ev('h.getX()')<x-90:
    page.keyboard.down('d');wait('h.getX()>'+str(x-90));page.keyboard.up('d');page.wait_for_timeout(240)
   for _ in range(35):
    actual=ev('h.getX()')
    if abs(actual-x)<12:return
    page.keyboard.press('d' if actual<x else 'a',delay=50 if abs(actual-x)<35 else 100);page.wait_for_timeout(140)
   raise AssertionError('Could not align with real movement keys')
  def hop(start,target):
   walk(start);page.keyboard.down('d')
   if touch:tap('Saltar',120)
   else:page.keyboard.down('Space')
   wait('h.getX()>'+str(target-32));page.keyboard.up('d');page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()');print('hop',start,target,ev('[h.getX(),h.getY()]'),flush=True)
  try:
   print('Loading native preview',touch,flush=True);page.goto(f'http://127.0.0.1:{server.server_port}/');page.wait_for_function('!!window.gdjs && typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=150000);page.evaluate('()=>{gdjs.registerRuntimeScenePostEventsCallback(function(s){window.__nativeScene=s})}')
   for idx,name in enumerate(names):
    wait('s.getName()==='+json.dumps(name),150000);initial_y=ev('h.getY()');wait('h.getBehavior("PlatformerObject").isOnFloor()',150000);page.screenshot(path=str(CAP/(name+('-touch' if touch else '')+'.png')))
    if idx==3:
     assert initial_y<500, ('initial fall missing',initial_y)
     assert ev('h.getY()')>1700, ('landing missing',ev('h.getY()'))
    if not touch and idx<start_at:tap('SiguienteNivel');continue
    if touch:
     floor=ev('h.getY()');tap('Saltar',380);wait('h.getY()<'+str(floor-20));wait('h.getBehavior("PlatformerObject").isOnFloor()');results.append({'level':name,'touch_emulated':True,'physical_phone':False,'touch_jump_and_level_navigation':True,'full_route_tested_with_keyboard':False,'errors':list(errors)});print('PASS mobile jump/navigation',name,flush=True);(CAP/'mobile-validation.json').write_text(json.dumps(results,indent=2),encoding='utf8');tap('SiguienteNivel');continue
    route=[0,1,2,3,4,0,0,1,4][idx]
    if route==0:
     hop(1210,1470);hop(1660,1920)
    elif route==1:
     hop(450,710);hop(960,1220);hop(1470,1735);hop(1980,2250)
    elif route==2:walk(2440)
    elif route==3:
     walk(700)
     for _ in range(25):
      x=ev('h.getX()')
      if 720<=x<=748:break
      page.keyboard.press('a' if x>748 else 'd',delay=60);page.wait_for_timeout(120)
     assert 704<ev('h.getX()')<768
     page.keyboard.down('ArrowUp');wait('h.getY()<1504');assert ev('h.getAnimation()')==2;page.keyboard.up('ArrowUp');walk(910);wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('s.getVariables().get("Llave").getAsNumber()')==1;hop(1020,1280);hop(1600,1850)
    else:
     # First prove that the actual lava collision safely retries at the start.
     page.keyboard.down('d');wait('h.getX()>550');wait('h.getX()<180');page.keyboard.up('d');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('s.getVariables().get("Completado").getAsNumber()')==0
     hop(450,720);hop(1020,1290);hop(1660,1930)
    walk(ev('s.getObjects("MetaKenney")[0].getX()+16'));wait('s.getVariables().get("Completado").getAsNumber()===1');assert ev('s.getObjects("MetaKenney")[0].getAnimation()')==1;page.screenshot(path=str(CAP/(name+'-meta'+('-touch' if touch else '')+'.png')));results.append({'level':name,'touch_emulated':touch,'physical_phone':False,'real_controls_to_goal':True,'errors':list(errors)});print('PASS level',name,touch,flush=True);(CAP/'validation.json').write_text(json.dumps(results,indent=2),encoding='utf8');tap('SiguienteNivel')
   assert not errors,errors;tap('VolverKenney');wait('s.getName()==="Kenney_01_Bosque"')
  except:
   print('STATE',ev('({scene:s?.getName(),hero:h?[h.getX(),h.getY()]:null})'),flush=True);print(errors,flush=True);page.screenshot(path=str(CAP/'failure.png'));raise
  finally:ctx.close()
 browser.close()
server.shutdown();(CAP/'validation.json').write_text(json.dumps(results,indent=2),encoding='utf8');print(results)
