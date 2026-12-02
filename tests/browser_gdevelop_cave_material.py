from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json
ROOT=Path(__file__).resolve().parents[1];root=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-cave-remastered'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs && typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');page.wait_for_function('window.ss?.getName()==="Kenney_04_Caverna"',timeout=120000)
 page.wait_for_function('ss.getObjects("Sofia")[0].getBehavior("PlatformerObject").isOnFloor()',timeout=20000)
 def ev(x):return page.evaluate('(()=>{let h=ss.getObjects("Sofia")[0];return '+x+'})()')
 landed=ev('[h.getX(),h.getY()]');assert landed[1]>1500,landed
 page.keyboard.press('d',delay=500);page.wait_for_timeout(250);assert ev('h.getX()')>landed[0]+50
 floor=ev('h.getY()');page.keyboard.down('Space');page.wait_for_timeout(180);assert ev('h.getY()')<floor-20;page.keyboard.up('Space');page.wait_for_function('ss.getObjects("Sofia")[0].getBehavior("PlatformerObject").isOnFloor()')
 page.screenshot(path=str(ROOT/'artifacts/caverna-kenney-remastered.png'));assert not errors,errors;print(json.dumps({'landed':landed,'walk_jump':True,'errors':errors}));b.close()
srv.shutdown()
