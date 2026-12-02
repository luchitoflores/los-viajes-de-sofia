from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json
ROOT=Path(__file__).resolve().parents[1];root=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-theme-labs'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs && typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');page.wait_for_function('window.ss?.getName()==='+repr('Kenney_01_Bosque'),timeout=120000)
 for n in ['Kenney_02_Rio','Kenney_03_Desierto','Kenney_04_Caverna']:
  page.mouse.click(1100,120);page.wait_for_function('window.ss?.getName()==='+repr(n),timeout=120000);page.wait_for_timeout(250)
 page.wait_for_function('ss.getObjects("Sofia")[0].getBehavior("PlatformerObject").isOnFloor()',timeout=20000)
 def ev(x):return page.evaluate('(()=>{let h=ss.getObjects("Sofia")[0];return '+x+'})()')
 landed=ev('[h.getX(),h.getY()]');assert landed[1]>1500,landed
 page.keyboard.press('d',delay=500);page.wait_for_timeout(250);assert ev('h.getX()')>landed[0]+50
 floor=ev('h.getY()');page.keyboard.down('Space');page.wait_for_timeout(180);assert ev('h.getY()')<floor-20;page.keyboard.up('Space');page.wait_for_function('ss.getObjects("Sofia")[0].getBehavior("PlatformerObject").isOnFloor()')
 
 x1=page.evaluate('ss.getObjects("SombraCaballo")[0].getX()');page.wait_for_timeout(900);x2=page.evaluate('ss.getObjects("SombraCaballo")[0].getX()');assert abs(x1-x2)>1
 page.screenshot(path=str(ROOT/'artifacts/caverna-sombras.png'));page.keyboard.down('d');page.wait_for_function('ss.getObjects("Sofia")[0].getX()>1050',timeout=10000);page.wait_for_function('ss.getObjects("Sofia")[0].getX()<400',timeout=10000);page.keyboard.up('d');assert not errors,errors;print(json.dumps({'landed':landed,'walk_jump':True,'errors':errors}));b.close()
srv.shutdown()
