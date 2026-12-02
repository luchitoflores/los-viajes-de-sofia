from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading,os
B=Path(__file__).resolve().parents[1];OUT=B/('pruebas/integracion/toque' if os.environ.get('SOFIA_TOUCH') else 'pruebas/integracion');OUT.mkdir(exist_ok=True,parents=True);EXPORT=B/'pruebas/exportaciones/build-propuesta-parallax'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(EXPORT),**k)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':932 if os.environ.get('SOFIA_TOUCH') else 1280,'height':430 if os.environ.get('SOFIA_TOUCH') else 720},has_touch=bool(os.environ.get('SOFIA_TOUCH')));errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',str(e),flush=True)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0],d=window.__sofiaKit;return '+x+'})()')
 def wait(x,t=22000):
  try:page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0],d=window.__sofiaKit;return '+x+'})()',timeout=t)
  except:
   print('FAIL',x,ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY(),dialog:s?.getVariables().get("Dialogo").getAsNumber(),worldDialogue:d?.dialogue,worldChanging:d?.changing,worldTime:d?.time,notice:d?.ui?.Status?.getString(),cave:d?.actors?.filter(o=>o.getName().includes("cave")).map(o=>({name:o.getName(),x:o.getX(),y:o.getY(),hidden:o.isHidden(),distance:d.universe?.distance(o),kind:o.getVariables().get("Tipo").getAsString(),dest:o.getVariables().get("Destino").getAsString()})),errors:'+json.dumps(errors)+'})'),flush=True);page.screenshot(path=str(OUT/'fallo.png'));raise
 def tap(n):
  xy=ev('(()=>{const o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');box=page.locator('canvas').bounding_box();xy=[box['x']+xy[0]*box['width']/1280,box['y']+xy[1]*box['height']/720];(page.touchscreen.tap(*xy) if os.environ.get('SOFIA_TOUCH') else page.mouse.click(*xy,delay=90));page.wait_for_timeout(160)
 def finish_native():
  for _ in range(12):
   if ev('s.getVariables().get("Dialogo").getAsNumber()')==0:return
   (tap('CajaDialogo') if os.environ.get('SOFIA_TOUCH') else page.keyboard.press('Enter'));page.wait_for_timeout(130)
  raise AssertionError('Dialogue stuck '+str(ev('({running:gdjs.dialogueTree.isRunning(),text:gdjs.dialogueTree.getLineText(),kind:gdjs.dialogueTree.isDialogueLineType("text"),command:gdjs.dialogueTree.isDialogueLineType("command"),options:gdjs.dialogueTree.isDialogueLineType("options"),selected:gdjs.dialogueTree.getSelectedOption(),requested:s.getVariables().get("DecisionSolicitada").getAsNumber(),consumed:s.getVariables().get("Consumida").getAsNumber()})'))) 
 def walk(x):
  key='d' if ev('h.getX()')<x else 'a';page.keyboard.down(key);wait('h.getX()'+('>' if key=='d' else '<')+str(x-10 if key=='d' else x+10));page.keyboard.up(key);page.wait_for_timeout(150)
 def hop(x,to):
  walk(x);page.keyboard.down('d');page.keyboard.down('Space');wait('h.getX()>'+str(to-32));page.keyboard.up('Space');page.keyboard.up('d');wait('h.getBehavior("PlatformerObject").isOnFloor()')
 try:
  print('START integrated travel',flush=True);page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)')
  if not os.environ.get('SOFIA_COMBAT_PREVIEW'):
   wait('s?.getName()==="earth"&&d?.ready&&!d.universe.busy()');tap('Mapa_ship');wait('d.hero.isHidden()');page.mouse.click(460,223,delay=90);wait('d.flight?.target==="plato"');wait('s.getName()==="plato"&&d?.scene==="plato"&&d.ready&&!d.universe.busy()');print('PASS flight + landing',flush=True)
   tap('Mapa_philosopher');wait('d.dialogue')
   for _ in range(20):
    if not ev('d.dialogue'):break
    page.keyboard.press('Enter');page.wait_for_timeout(160)
   tap('Mapa_cave');wait('s.getName()==="Propuesta_Platon_A_Pozo"');wait('h.getBehavior("PlatformerObject").isOnFloor()');page.keyboard.press('o');page.wait_for_timeout(250);assert ev('s.getLayer("").getCameraZoom()')==1;print('PASS surface -> approved cave; O cannot zoom out',flush=True)
   hop(570,740);hop(830,1080);walk(1130);page.keyboard.press('Enter');page.wait_for_timeout(160);assert ev('s.getGame().getVariables().get("PropuestaLinternaRecogida").getAsNumber()')==1
   hop(1220,1450);page.keyboard.down('d');wait('s.getName()==="Propuesta_Platon_B_Prisioneros"');page.keyboard.up('d');tap('PrisioneroPropuesta0');wait('s.getVariables().get("Dialogo").getAsNumber()===1');finish_native();print('PASS A walk + lamp + B Yarn',flush=True)
   page.keyboard.down('d');wait('s.getName()==="Propuesta_Platon_C_Proyecciones"');page.keyboard.up('d')
  else:
   wait('s?.getName()==="earth"');ev('(()=>{const step=d.step;d.step=()=>{d.step=step;d.travel("Propuesta_Platon_C_Proyecciones",96)}})()');wait('s.getName()==="Propuesta_Platon_C_Proyecciones"');wait('h.getBehavior("PlatformerObject").isOnFloor()')
  walk(950);page.keyboard.press('Enter');wait('s.getVariables().get("Dialogo").getAsNumber()===1');finish_native();wait('s.getVariables().get("Combate").getAsNumber()===1');print('PASS C Yarn -> combat',flush=True)
  hp=ev('h.getVariables().get("Vida").getAsNumber()');wait('h.getVariables().get("Vida").getAsNumber()<'+str(hp));page.keyboard.down('s');page.wait_for_timeout(200);hp=ev('h.getVariables().get("Vida").getAsNumber()');page.wait_for_timeout(3100);assert ev('h.getVariables().get("Vida").getAsNumber()')==hp;page.keyboard.up('s');page.keyboard.down('f');wait('s.getGame().getVariables().get("PlatonLlave").getAsNumber()===1');page.keyboard.up('f');print('PASS damage, crouch evasion, shots, key',flush=True)
  page.screenshot(path=str(OUT/'combate-completado.png'))
  page.keyboard.down('a');wait('s.getName()==="Propuesta_Platon_B_Prisioneros"');page.keyboard.up('a');page.wait_for_timeout(350);tap('PrisioneroPropuesta0');wait('s.getVariables().get("Dialogo").getAsNumber()===1')
  for _ in range(6):
   if ev('gdjs.dialogueTree.isDialogueLineType("options")'):break
   page.keyboard.press('Enter');page.wait_for_timeout(150)
  assert ev('gdjs.dialogueTree.isDialogueLineType("options")');(tap('OpcionUno') if os.environ.get('SOFIA_TOUCH') else page.keyboard.press('1'));page.wait_for_timeout(150);finish_native();assert ev('s.getGame().getVariables().get("PlatonLiberado").getAsNumber()')==1
  print('PASS key -> prisoner choice -> release',flush=True)
  # Scene-preview fixture checks the real return portal without claiming a full ascent playthrough.
  ev('(()=>{let pending=true;gdjs.registerRuntimeScenePostEventsCallback(scene=>{if(pending&&scene.getName()==="Propuesta_Platon_B_Prisioneros"){pending=false;gdjs.evtTools.runtimeScene.replaceScene(scene,"Propuesta_Platon_E_Exterior",false)}})})()');wait('s.getName()==="Propuesta_Platon_E_Exterior"');page.wait_for_timeout(350);walk(2150);tap('PortalSuperficie');wait('s.getName()==="plato"&&d.scene==="plato"&&d.ready');assert ev('d.state.flags.platon_kenney.PlatonLiberado')==1
  print('PASS E portal -> surface + saved rescue state',flush=True);assert not errors,errors
  (OUT/('validacion-combate-preview.json' if os.environ.get('SOFIA_COMBAT_PREVIEW') else 'validacion.json')).write_text(json.dumps({'toque_emulado':bool(os.environ.get('SOFIA_TOUCH')),'telefono_fisico':False,'flight_landing':not bool(os.environ.get('SOFIA_COMBAT_PREVIEW')),'surface_to_approved_cave':not bool(os.environ.get('SOFIA_COMBAT_PREVIEW')),'O_disabled':not bool(os.environ.get('SOFIA_COMBAT_PREVIEW')),'walk_A_B_C':not bool(os.environ.get('SOFIA_COMBAT_PREVIEW')),'lamp_collected':not bool(os.environ.get('SOFIA_COMBAT_PREVIEW')),'Yarn_B_C':not bool(os.environ.get('SOFIA_COMBAT_PREVIEW')),'NPC_shoots':True,'damage':True,'crouch_evades':True,'defeat_awards_key':True,'prisoner_choice_releases':True,'E_portal_preview_fixture':True,'progress_in_existing_save':True,'errors':errors},indent=2),encoding='utf8')
 finally:browser.close();srv.shutdown()
