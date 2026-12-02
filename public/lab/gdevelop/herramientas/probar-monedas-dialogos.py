from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading,os
B=Path(__file__).resolve().parents[1];OUT=B/('pruebas/monedas-dialogos/toque' if os.environ.get('SOFIA_TOUCH') else 'pruebas/monedas-dialogos');OUT.mkdir(exist_ok=True,parents=True);EXPORT=B/'pruebas/exportaciones/build-propuesta-parallax'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=br.new_page(viewport={'width':932 if os.environ.get('SOFIA_TOUCH') else 1280,'height':430 if os.environ.get('SOFIA_TOUCH') else 720},has_touch=bool(os.environ.get('SOFIA_TOUCH')));errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x):
  try:page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=45000)
  except:print('FAIL',x,ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY(),dialog:s?.getVariables().get("Dialogo").getAsNumber(),pending:s?.getVariables().get("DialogPendiente").getAsNumber(),target:s?.getVariables().get("DialogObjetivo").getAsString(),text:gdjs.dialogueTree.getLineText(),errors:'+json.dumps(errors)+'})'),flush=True);page.screenshot(path=str(OUT/'fallo.png'));raise
 def open_scene(name):
  ev('(()=>{let once=true;gdjs.registerRuntimeScenePostEventsCallback(scene=>{if(once){once=false;gdjs.evtTools.runtimeScene.replaceScene(scene,'+json.dumps(name)+',false)}})})()');wait('s?.getName()==='+json.dumps(name));page.wait_for_timeout(300)
 def tap(name):
  xy=ev('(()=>{const o=s.getObjects('+json.dumps(name)+')[0];return s.getLayer(o.getLayer()).convertInverseCoords(o.getDrawableX()+o.getWidth()/2,o.getDrawableY()+o.getHeight()/2)})()');box=page.locator('canvas').bounding_box();(page.touchscreen.tap(box['x']+xy[0]*box['width']/1280,box['y']+xy[1]*box['height']/720) if os.environ.get('SOFIA_TOUCH') else page.mouse.click(box['x']+xy[0]*box['width']/1280,box['y']+xy[1]*box['height']/720,delay=100))
 def close_dialog():
  for _ in range(12):
   if ev('s.getVariables().get("Dialogo").getAsNumber()')==0:return
   page.keyboard.press('Enter');page.wait_for_timeout(150)
  raise AssertionError('Dialog stuck')
 page.goto(f'http://127.0.0.1:{srv.server_port}',wait_until='domcontentloaded',timeout=90000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="earth"&&window.__sofiaKit?.ready');open_scene('Propuesta_Platon_B_Prisioneros');wait('h?.getBehavior("PlatformerObject").isOnFloor()')
 tap('PrisioneroPropuesta0');wait('s.getVariables().get("Dialogo").getAsNumber()===1');assert ev('gdjs.dialogueTree.getLineText()');page.screenshot(path=str(OUT/'prisionero.png'));close_dialog();print('PASS primary click approach and dialogue',flush=True)
 tap('PrisioneroPropuesta2');wait('s.getVariables().get("Dialogo").getAsNumber()===1');assert 'Toda nuestra vida' in ev('gdjs.dialogueTree.getLineText()');close_dialog();print('PASS other captive dialogue',flush=True)
 ev('h.setX(230)');wait('s.getGame().getVariables().get("MonedasTotal").getAsNumber()===1');page.wait_for_timeout(200);assert ev('JSON.parse(localStorage.getItem("sofia-gdevelop-autonomia-v1")).items["plato:monedas"].quantity')==1;print('PASS collect, counter and shared save',flush=True)
 open_scene('Propuesta_Platon_C_Proyecciones');ev('h.setX(970)');page.keyboard.press('e');wait('s.getVariables().get("Dialogo").getAsNumber()===1');page.screenshot(path=str(OUT/'custodio.png'));close_dialog();wait('s.getVariables().get("Combate").getAsNumber()===1');print('PASS E dialogue and combat trigger',flush=True)
 open_scene('Propuesta_Platon_B_Prisioneros');assert ev('s.getObjects("MonedaKenney").length')==2;assert ev('s.getGame().getVariables().get("MonedasTotal").getAsNumber()')==1;print('PASS return does not respawn coin',flush=True)
 page.reload();page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="earth"&&window.__sofiaKit?.ready');open_scene('Propuesta_Platon_B_Prisioneros');wait('s.getObjects("MonedaKenney").length===2');assert ev('s.getGame().getVariables().get("MonedasTotal").getAsNumber()')==1;open_scene('Propuesta_Platon_E_Exterior');ev('h.setX(1700)');page.keyboard.press('Enter');wait('s.getVariables().get("Dialogo").getAsNumber()===1');assert ev('gdjs.dialogueTree.getLineText()');close_dialog();print('PASS Plato E dialogue',flush=True);assert not errors,errors
 (OUT/'validacion.json').write_text(json.dumps({'toque_emulado':bool(os.environ.get('SOFIA_TOUCH')),'telefono_fisico':False,'monedas':21,'clic_prisionero_principal':True,'clic_otros_prisioneros':True,'tecla_E_custodio':True,'dialogo_inicia_combate':True,'contador_guardado_recarga':True,'sin_duplicar_al_volver':True,'errores':errors},indent=2),encoding='utf8');print('PASS reload persistence; no runtime errors',flush=True);br.close()
srv.shutdown()
