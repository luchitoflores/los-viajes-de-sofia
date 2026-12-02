from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading,os
B=Path(__file__).resolve().parents[1];OUT=B/('pruebas/laboratorio-mapas/toque' if os.environ.get('SOFIA_TOUCH') else 'pruebas/laboratorio-mapas');OUT.mkdir(exist_ok=True,parents=True);EXPORT=B/'pruebas/exportaciones/build-laboratorio-mapas'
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
 page.goto(f'http://127.0.0.1:{srv.server_port}',wait_until='domcontentloaded',timeout=90000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Laboratorio_Mapas_Universal"&&h?.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-2000)<2;assert ev('s.getObjects("SueloPiso").length')==0;assert ev('s.getObjects("SolidosTiled")[0].getWidth()')==2560
 right_until(330);wait('s.getVariables().get("MonedasLaboratorio").getAsNumber()===2');right_until(415);wait('s.getVariables().get("CheckpointActual").getAsString()==="Piso inferior"');print('PASS movement, automatic ground collisions, coins, checkpoint',flush=True)
 tap('NPCMapa');wait('s.getVariables().get("Dialogo").getAsNumber()===1');x=ev('h.getX()');page.keyboard.down('d');page.wait_for_timeout(250);page.keyboard.up('d');assert abs(ev('h.getX()')-x)<25;assert 'Guía de mapas' in ev('s.getObjects("TextoDialogo")[0].getString()'),ev('({name:s.getVariables().get("DialogNombre").getAsString(),text:s.getObjects("TextoDialogo")[0].getString()})')
 for _ in range(10):
  if ev('s.getVariables().get("Dialogo").getAsNumber()')==0:break
  tap('CajaDialogo') if os.environ.get('SOFIA_TOUCH') else page.keyboard.press('Enter');page.wait_for_timeout(150)
 assert ev('s.getVariables().get("Dialogo").getAsNumber()')==0;print('PASS configurable Yarn NPC and movement pause',flush=True)
 tap('BotonColisiones') if os.environ.get('SOFIA_TOUCH') else page.keyboard.press('F2');wait('s.getVariables().get("VerColisiones").getAsNumber()===1');page.wait_for_timeout(250);assert not errors,errors;page.screenshot(path=str(OUT/'colisiones.png'));print('PASS actual collision mask overlay',flush=True)
 ev('h.setPosition(850,2000)');wait('s.getVariables().get("EstadoDerrota").getAsNumber()===1');wait('s.getVariables().get("EstadoDerrota").getAsNumber()===0&&h.getX()<500');assert abs(ev('h.getY()')-2000)<3;print('PASS danger, defeat animation, checkpoint respawn',flush=True)
 ev('h.setPosition(844,1280)');wait('s.getVariables().get("CheckpointActual").getAsString()==="Piso intermedio"');ev('h.setPosition(424,2000)');wait('s.getVariables().get("CheckpointActual").getAsString()==="Piso inferior"');print('PASS revisit checkpoints in either direction',flush=True)
 # Fixtures isolate native pickups and solid obstacle from the level route.
 ev('h.setPosition(1020,2000)');wait('s.getVariables().get("CristalesLaboratorio").getAsNumber()===1');ev('h.setPosition(1100,2000)');wait('s.getVariables().get("LlavesLaboratorio").getAsNumber()===1');wait('s.getObjects("BarreraLlave").length===0');print('PASS crystal, key, locked barrier',flush=True)
 ev('h.setPosition(1160,2000)');page.keyboard.down('d');page.wait_for_timeout(800);page.keyboard.up('d');assert ev('h.getX()')<1220;print('PASS solid wall stops Sofia',flush=True)
 ev('h.setPosition(668,2000)');page.wait_for_timeout(150)
 if os.environ.get('SOFIA_TOUCH'):up=hold('Subir');wait('h.getY()<1200',40000);release(up)
 else:page.keyboard.down('ArrowUp');wait('h.getY()<1200',40000);page.keyboard.up('ArrowUp')
 assert ev('s.getLayer("").getCameraY()')<1500;assert ev('s.getLayer("FondoLejano").getCameraY()')!=ev('s.getLayer("FondoMedio").getCameraY()');print('PASS vertical camera and differentiated parallax',flush=True)
 ev('h.setPosition(2050,1280)');page.wait_for_timeout(900);assert ev('s.getLayer("").getCameraX()')>1200;assert ev('localStorage.getItem("sofia-gdevelop-autonomia-v1")') is None;assert not errors,errors
 page.screenshot(path=str(OUT/'mapa.png'));(OUT/'validacion.json').write_text(json.dumps({'toque_emulado':bool(os.environ.get('SOFIA_TOUCH')),'telefono_fisico':False,'mapa_tiled_externo':True,'sin_pisos_impuestos':True,'movimiento_y_suelo':True,'monedas_cristales_llaves':True,'barrera_con_llave':True,'checkpoint_derrota_reaparicion':True,'npc_yarn':True,'colisiones_visibles':True,'camara_horizontal_vertical':True,'parallax':True,'sin_escritura_partida':True,'posicionamiento_fixture_para_componentes':True,'errores':errors},indent=2),encoding='utf8');print('PASS horizontal camera; story save untouched',flush=True);br.close()
srv.shutdown()
