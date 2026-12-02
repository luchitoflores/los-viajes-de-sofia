"""Native GDevelop river artwork and walking smoke test.
Export plantilla-plataformas.json with the cave as starting scene, then set GDEVELOP_EXPORT_DIR.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,http.server,threading
ROOT=Path(__file__).resolve().parents[1];EXPORT=Path(os.environ.get('GDEVELOP_EXPORT_DIR',ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-river-v2'));CAP=ROOT/'artifacts/gdevelop-river-v2';CAP.mkdir(parents=True,exist_ok=True)
if not (EXPORT/'index.html').exists():raise SystemExit('Define GDEVELOP_EXPORT_DIR con la exportación nativa de Laboratorio_Mundo_Sombras.')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet);threading.Thread(target=server.serve_forever,daemon=True).start();results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);ctx=browser.new_context(viewport={'width':1280,'height':720});page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{server.server_port}/');page.wait_for_function('!!window.gdjs && typeof gdjs.registerRuntimeScenePostEventsCallback==="function"');page.evaluate('()=>{gdjs.registerRuntimeScenePostEventsCallback(function(s){window.__nativeScene=s})}');page.wait_for_function('window.__nativeScene?.getObjects("Sofia")[0]?.getBehavior("PlatformerObject").isOnFloor()');page.screenshot(path=str(CAP/'rio-inicio.png'))
 page.keyboard.down('d');page.wait_for_timeout(600);page.keyboard.up('d');page.wait_for_timeout(200);assert page.evaluate('window.__nativeScene.getObjects("Sofia")[0].getX()')>250
 page.screenshot(path=str(CAP/'rio-caminar.png'));assert not errors,errors;print('PASS river art and native movement',flush=True);browser.close()
server.shutdown()
