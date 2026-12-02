from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading
B=Path(__file__).resolve().parents[1];OUT=B/'pruebas/pisos';EXPORT=B/'pruebas/exportaciones/build-pisos'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(EXPORT),**k)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);ctx=browser.new_context(viewport={'width':932,'height':430},has_touch=True);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=90000):
  try:page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
  except:
   print('FAIL',ev('({x:h?.getX(),y:h?.getY(),anim:h?.getAnimationName(),w:s?.getGame().getGameResolutionWidth(),ht:s?.getGame().getGameResolutionHeight(),floor:h?.getBehavior("PlatformerObject").isOnFloor(),ladder:h?.getBehavior("PlatformerObject").isOnLadder()})'),flush=True);page.screenshot(path=str(OUT/'fallo-tactil.png'));raise
 def hold(name):
  xy=ev('(()=>{const o=s.getObjects('+json.dumps(name)+')[0];return s.getLayer(o.getLayer()).convertInverseCoords(o.getDrawableX()+10,o.getDrawableY()+12)})()');box=page.locator('canvas').bounding_box();print(name,xy,box,flush=True);cdp=ctx.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+xy[0]*box['width']/ev('s.getGame().getGameResolutionWidth()'),'y':box['y']+xy[1]*box['height']/ev('s.getGame().getGameResolutionHeight()')}]});return cdp
 def release(c):c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
 page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('h?.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-2000)<2
 # Alignment fixture isolates the existing touch ladder buttons from horizontal steering.
 ev('h.setX(668)');up=hold('Subir');wait('h.getY()<560');release(up);right=hold("Derecha");wait("h.getX()>760");release(right);wait('h?.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-560)<2;ev("h.setX(668)")
 down=hold('Bajar');wait('h.getY()>1998');release(down);right=hold('Derecha');wait('h.getX()>760');release(right);wait('h?.getBehavior("PlatformerObject").isOnFloor()');page.wait_for_timeout(800);assert abs(ev('h.getY()-s.getLayer("").getCameraY()+360')-560)<2
 # Reset must reopen the current scene, not the source adventure or another template.
 ev('h.getVariables().get("PruebaReinicio").setNumber(1)');r=hold('ReiniciarNivel');page.wait_for_timeout(100);release(r);wait('h?.getVariables().get("PruebaReinicio").getAsNumber()===0');wait('h?.getBehavior("PlatformerObject").isOnFloor()');assert ev('s.getName()')=='Plantilla_Caverna_Por_Pisos'
 assert ev('localStorage.getItem("sofia-gdevelop-autonomia-v1")') is None;assert not errors,errors
 page.screenshot(path=str(OUT/'movil.png'));(OUT/'toque.json').write_text(json.dumps({'toque_emulado':True,'telefono_fisico':False,'alineacion_a_escalera_fixture':True,'subir_boton_tactil':True,'bajar_boton_tactil':True,'pies_pantalla_560':True,'reinicio_escena_actual':True,'sin_escribir_partida':True,'errores':errors},indent=2),encoding='utf8');print('PASS touch ascent/descent, fixed foot height, self restart and no progress writes',flush=True);browser.close()
srv.shutdown()
