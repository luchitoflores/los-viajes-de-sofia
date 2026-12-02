from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json
ROOT=Path(__file__).resolve().parents[1];EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-combat-controls';CAP=ROOT/'artifacts/controles-combate'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1280,'height':720},is_mobile=True,has_touch=True);page=ctx.new_page();cdp=ctx.new_cdp_session(page);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{let s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=15000):page.wait_for_function('(()=>{let s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
 def xy(n):
  q=ev('(()=>{let o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');box=page.locator('canvas').bounding_box();return {'x':box['x']+q[0]*box['width']/1280,'y':box['y']+q[1]*box['height']/720}
 def tap(n):cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[xy(n)]});page.wait_for_timeout(100);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(130)
 try:
  page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Platon_Kenney_C_Sombras"',120000);wait('h.getBehavior("PlatformerObject").isOnFloor()');x=ev('h.getX()')
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[xy('AgacharControl')]});wait('s.getVariables().get("Agachada").getAsNumber()===1');cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});wait('s.getVariables().get("Agachada").getAsNumber()===0');tap('Atacar');wait('s.getObjects("RayoLuz").length>0');assert abs(ev('h.getX()')-x)<2;assert ev('s.getVariables().get("Destino").getAsNumber()')==-1;print('PASS emulated touch crouch and fire without accidental walking',flush=True)
  tap('VolverLaboratorio');wait('s.getName()==="Kenney_01_Bosque"')
  for name in ['Kenney_02_Rio','Kenney_03_Desierto','Kenney_04_Caverna']:tap('SiguienteNivel');wait('s.getName()==='+json.dumps(name))
  wait('h.getBehavior("PlatformerObject").isOnFloor()',20000);page.keyboard.down('d');wait('h.getX()>720');page.keyboard.up('d');page.wait_for_timeout(140)
  for _ in range(15):
   x=ev('h.getX()')
   if 720<x<750:break
   page.keyboard.press('a' if x>=750 else 'd',delay=50);page.wait_for_timeout(100)
  page.keyboard.down('ArrowUp');wait('h.getBehavior("PlatformerObject").isOnLadder()');wait('h.getY()<1780');page.keyboard.up('ArrowUp');assert ev('h.getAnimationName()')=='Climb';assert not errors,errors;print('PASS up still climbs ladder, no forced jump; not physical phone',flush=True)
  (CAP/'touch-ladder-validation.json').write_text(json.dumps({'touch_emulated':True,'physical_phone':False,'crouch_button':True,'fire_button':True,'no_unwanted_walk':True,'up_climbs_ladder':True,'errors':errors},indent=2),encoding='utf8')
 except:
  print('FAIL',ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY(),anim:h?.getAnimationName()})'),errors,flush=True);page.screenshot(path=str(CAP/'touch-failure.png'));raise
 finally:ctx.close();b.close();srv.shutdown()
