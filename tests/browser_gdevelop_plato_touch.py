from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json
ROOT=Path(__file__).resolve().parents[1];EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-plato-story'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1280,'height':720},is_mobile=True,has_touch=True);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));cdp=ctx.new_cdp_session(page)
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=15000):page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
 def touch(x,y,hold=80):cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});page.wait_for_timeout(hold);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(120)
 def tapobj(n):
  xy=ev('(()=>{const o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');box=page.locator('canvas').bounding_box();touch(box['x']+xy[0]*box['width']/1280,box['y']+xy[1]*box['height']/720)
 try:
  page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Platon_Kenney_A_Entrada"',120000);wait('h.getBehavior("PlatformerObject").isOnFloor()',20000)
  tapobj('Linterna');wait('s.getVariables().get("Dialogo").getAsNumber()===101');tapobj('TextoDialogo');wait('s.getGame().getVariables().get("PlatonLampara").getAsNumber()===1');wait('s.getVariables().get("Dialogo").getAsNumber()===0')
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':160,'y':670}]});wait('s.getName()==="Platon_Kenney_B_Prisioneros"',15000);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(200)
  assert ev('s.getVariables().get("Dialogo").getAsNumber()')==0
  tapobj('Prisionero');wait('s.getVariables().get("Dialogo").getAsNumber()===201');tapobj('TextoDialogo');wait('s.getVariables().get("Dialogo").getAsNumber()===202');tapobj('TextoDialogo');wait('s.getVariables().get("Dialogo").getAsNumber()===0');assert not errors,errors
  page.screenshot(path=str(ROOT/'artifacts/platon-aventura/mobile-touch.png'));print('PASS touch walk-to-object, lamp, dialogue, controls, natural room crossing; not physical phone')
 except:
  print('FAIL',ev('({room:s?.getName(),x:h?.getX(),dialog:s?.getVariables().get("Dialogo").getAsNumber()})'),errors);page.screenshot(path=str(ROOT/'artifacts/platon-aventura/mobile-failure.png'));raise
 finally:ctx.close();b.close();srv.shutdown()
