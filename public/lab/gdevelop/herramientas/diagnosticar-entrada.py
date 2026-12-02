from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json
b=Path(__file__).resolve().parents[1];export=b/'pruebas/exportaciones/build-propuesta-parallax'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(export),**k)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();pw=sync_playwright().start();browser=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
def ev(x):return page.evaluate('(()=>{const s=window.ss,d=window.__sofiaKit;return '+x+'})()')
def wait(x):page.wait_for_function('(()=>{const s=window.ss,d=window.__sofiaKit;return '+x+'})()',timeout=25000)
def tap(n):
 xy=ev('(()=>{const o=s.getObjects('+json.dumps(n)+')[0];return [o.getDrawableX()+o.getWidth()/2,o.getDrawableY()+o.getHeight()/2]})()');print('TAP',n,xy,flush=True);print('METRICS',ev('({camX:s.getLayer("").getCameraX(),camY:s.getLayer("").getCameraY(),zoom:s.getLayer("").getCameraZoom()})'),page.locator('canvas').bounding_box(),flush=True);page.mouse.click(*xy,delay=90);page.wait_for_timeout(200)
page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('d?.ready&&!d.universe.busy()');ev('(()=>{const step=d.step;d.step=()=>{d.step=step;d.travel("plato",-8)}})()');wait('d.scene==="plato"&&d.ready&&!d.universe.busy()');page.wait_for_timeout(450)
ev('(()=>{window.transitions=[];let replace=gdjs.evtTools.runtimeScene.replaceScene;gdjs.evtTools.runtimeScene.replaceScene=(...args)=>{window.transitions.push(args[1]);return replace(...args)};let click=d.universe.click;d.universe.click=(p)=>{window.clickPoint=p;return click(p)}})()')
tap('Mapa_philosopher');wait('d.dialogue')
for _ in range(20):
 if not ev('d.dialogue'):break
 page.keyboard.press('Enter');page.wait_for_timeout(160)
tap('Mapa_cave');page.wait_for_timeout(6000)
print(ev('({scene:s.getName(),dialog:d.dialogue,changing:d.changing,notice:d.ui.Status.getString(),point:window.clickPoint,transitions:window.transitions,actors:d.actors.filter(o=>o.getName().includes("cave")).map(o=>({name:o.getName(),x:o.getX(),y:o.getY(),hidden:o.isHidden(),distance:d.universe.distance(o),kind:o.getVariables().get("Tipo").getAsString(),dest:o.getVariables().get("Destino").getAsString()}))})'),errors,flush=True)
