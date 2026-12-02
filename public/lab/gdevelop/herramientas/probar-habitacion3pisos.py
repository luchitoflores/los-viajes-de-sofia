from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading,os
B=Path(__file__).resolve().parents[1];OUT=B/('pruebas/habitacion3pisos/toque' if os.environ.get('SOFIA_TOUCH') else 'pruebas/habitacion3pisos');OUT.mkdir(exist_ok=True,parents=True);EXPORT=B/'pruebas/exportaciones/build-laboratorio-mapas'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);ctx=br.new_context(viewport={'width':932 if os.environ.get('SOFIA_TOUCH') else 1280,'height':430 if os.environ.get('SOFIA_TOUCH') else 720},has_touch=bool(os.environ.get('SOFIA_TOUCH')));page=ctx.new_page();errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',str(e),flush=True)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=30000):
  try:page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
  except:print('FAIL',x,ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY(),dialog:s?.getVariables().get("Dialogo").getAsNumber(),pending:s?.getVariables().get("DialogPendiente").getAsNumber(),death:s?.getVariables().get("EstadoDerrota").getAsNumber(),errors:'+json.dumps(errors)+'})'),flush=True);page.screenshot(path=str(OUT/'fallo.png'));raise
 def xy(name):
  return ev('(()=>{const o=s.getObjects('+json.dumps(name)+')[0];return s.getLayer(o.getLayer()).convertInverseCoords(o.getDrawableX()+Math.min(o.getWidth()/2,15),o.getDrawableY()+Math.min(o.getHeight()/2,15))})()')
 def tap(name):
  pos=xy(name);box=page.locator('canvas').bounding_box();pos=[box['x']+pos[0]*box['width']/1280,box['y']+pos[1]*box['height']/720];(page.touchscreen.tap(*pos) if os.environ.get('SOFIA_TOUCH') else page.mouse.click(*pos,delay=100))
 def hold(name):
  pos=xy(name);box=page.locator('canvas').bounding_box();c=ctx.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+pos[0]*box['width']/1280,'y':box['y']+pos[1]*box['height']/720}]});return c
 def release(c):c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
 def right_until(x):
  if os.environ.get('SOFIA_TOUCH'):c=hold('Derecha');wait('h.getX()>'+str(x));release(c)
  else:page.keyboard.down('d');wait('h.getX()>'+str(x));page.keyboard.up('d')
 def jump_start():
  if os.environ.get('SOFIA_TOUCH'):
   c=hold('Saltar');page.wait_for_timeout(100);release(c)
  else:page.keyboard.down('Space')
 def jump_end():
  if not os.environ.get('SOFIA_TOUCH'):page.keyboard.up('Space')
 page.goto(f'http://127.0.0.1:{srv.server_port}',wait_until='domcontentloaded',timeout=90000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Laboratorio_Mapas_Universal"&&h?.getBehavior("PlatformerObject").isOnFloor()');page.wait_for_timeout(300);page.screenshot(path=str(OUT/'aterrizaje.png'));assert abs(ev('h.getY()')-2880)<2,ev('({x:h.getX(),y:h.getY(),anim:h.getAnimationName(),height:h.getHeight(),platform:h.getBehavior("PlatformerObject")._onFloor._floorPlatform?.owner.getName(),py:h.getBehavior("PlatformerObject")._onFloor._floorPlatform?.owner.getY(),start:s.getVariables().get("InicioY").getAsNumber()})');assert ev('s.getObjects("SueloPiso").length')==0;assert ev('s.getObjects("SolidosTiled")[0].getWidth()')==3840
 right_until(625);wait('s.getVariables().get("CheckpointActual").getAsString()==="Suelo de la caverna"');assert ev('s.getVariables().get("MonedasLaboratorio").getAsNumber()')==2;page.screenshot(path=str(OUT/'suelo.png'));print('PASS initial shaft fall, original ground, collectibles and checkpoint',flush=True)
 jump_start();right_until(915);jump_end();wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('h.getY()')<2880-60;print('PASS original ramp after jumping its 32px entry step',ev('h.getY()'),flush=True)
 jump_start();right_until(1250);jump_end();wait('h.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-2624)<3,ev('[h.getX(),h.getY()]');print('PASS jump onto first authored platform',flush=True)
 right_until(1635);wait('s.getVariables().get("CheckpointActual").getAsString()==="Primera plataforma"');jump_start();right_until(1940);jump_end();wait('h.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-2368)<3,ev('({x:h.getX(),y:h.getY(),trace:window.trace})');print('PASS jump onto upper authored platform',flush=True);page.screenshot(path=str(OUT/'plataforma.png'))
 right_until(2050);tap('BotonHablar');wait('s.getVariables().get("Dialogo").getAsNumber()===1')
 for _ in range(10):
  if ev('s.getVariables().get("Dialogo").getAsNumber()')==0:break
  tap('CajaDialogo') if os.environ.get('SOFIA_TOUCH') else page.keyboard.press('Enter');page.wait_for_timeout(150)
 assert ev('s.getVariables().get("Dialogo").getAsNumber()')==0;print('PASS configured NPC conversation',flush=True)
 # Component fixture checks the rotated ceiling spikes and checkpoint recovery.
 ev('h.setPosition(110,2470)');wait('s.getVariables().get("EstadoDerrota").getAsNumber()===1');wait('s.getVariables().get("EstadoDerrota").getAsNumber()===0');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-2624)<3;print('PASS inverted spike mask and checkpoint respawn',flush=True)
 tap('BotonColisiones') if os.environ.get('SOFIA_TOUCH') else page.keyboard.press('F2');wait('s.getVariables().get("VerColisiones").getAsNumber()===1');page.wait_for_timeout(200);page.screenshot(path=str(OUT/'colisiones.png'));assert not errors,errors;assert ev('localStorage.getItem("sofia-gdevelop-autonomia-v1")') is None
 ev('h.setPosition(3450,2880)');right_until(3650);page.wait_for_timeout(500);assert ev('s.getLayer("").getCameraX()')>3000;print('PASS entire imported map width',flush=True)
 (OUT/'validacion.json').write_text(json.dumps({'toque_emulado':bool(os.environ.get('SOFIA_TOUCH')),'telefono_fisico':False,'tmx_original_60x48':True,'caida_inicial':True,'rampa_con_giros':True,'saltos_2624_y_2368':True,'pinchos_invertidos_fixture':True,'checkpoint':True,'npc_configurado':True,'ancho_completo_3840':True,'colisiones_visibles':True,'sin_guardado_historia':True,'errores':errors},indent=2),encoding='utf8');print('PASS native tilemap and collision overlay; no story writes',flush=True);br.close()
srv.shutdown()
