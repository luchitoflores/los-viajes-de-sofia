"""Native preview regression: initial fall, camera, blocked controls and restored movement. Export Kenney_04_Caverna to sofia_gdevelop/pruebas/exportaciones/build-cave-fall first."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json
ROOT=Path(__file__).resolve().parents[1]
root=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-cave-fall'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs && typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');page.wait_for_function('window.ss?.getName()==="Kenney_04_Caverna"',timeout=120000)
 page.keyboard.down('d');page.wait_for_timeout(450)
 before=page.evaluate('(()=>{let h=ss.getObjects("Sofia")[0];return {x:h.getX(),y:h.getY(),camera:ss.getLayer("").getCameraY(),fall:ss.getVariables().get("CaidaInicial").getAsNumber()}})()');assert before['y']<500 and before['x']==128,before
 page.wait_for_function('window.ss.getVariables().get("CaidaInicial").getAsNumber()===0',timeout=12000)
 page.keyboard.up('d');page.wait_for_timeout(250)
 after=page.evaluate('(()=>{let h=ss.getObjects("Sofia")[0],b=h.getBehavior("PlatformerObject");return {x:h.getX(),y:h.getY(),gravity:b.getGravity(),maxFall:b.getMaxFallingSpeed(),floor:b.isOnFloor()}})()');assert after['gravity']==550 and after['maxFall']==800 and after['floor'],after
 page.keyboard.press('d',delay=300);assert page.evaluate('ss.getObjects("Sofia")[0].getX()')>after['x'];assert not errors,errors
 page.screenshot(path=str(ROOT/'artifacts/cave-fall-landed.png'));print(json.dumps({'during':before,'landed':after,'errors':errors}));b.close()
srv.shutdown()
