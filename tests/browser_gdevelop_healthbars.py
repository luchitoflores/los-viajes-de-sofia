from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json
ROOT=Path(__file__).resolve().parents[1];EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-healthbars';CAP=ROOT/'artifacts/barras-vida';CAP.mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{let s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=10000):page.wait_for_function('(()=>{let s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
 def tap(n):
  xy=ev('(()=>{let o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');page.mouse.click(*xy)
 try:
  page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Platon_Kenney_C_Sombras"',120000);wait('h.getBehavior("PlatformerObject").isOnFloor()');floor=ev('h.getY()');wait('s.getObjects("VidaRelleno").length===2');assert all(abs(w-74)<.1 for w in ev('s.getObjects("VidaRelleno").map(o=>o.getWidth())'));print('PASS initial linked bars 3/3',flush=True)
  for key in ['ArrowUp','Space']:
   page.keyboard.down(key);page.wait_for_timeout(100);wait('h.getY()<'+str(floor-20));page.keyboard.up(key);wait('h.getBehavior("PlatformerObject").isOnFloor()');print('PASS jump',key,flush=True)
  page.keyboard.down('ArrowDown');wait('s.getVariables().get("Agachada").getAsNumber()===1');assert abs(ev('h.getY()')-floor)<1;assert ev('h.getAnimationName()')=='Crouch';page.screenshot(path=str(CAP/'agachada.png'));page.keyboard.up('ArrowDown');wait('s.getVariables().get("Agachada").getAsNumber()===0');print('PASS crouch stable feet',flush=True)
  page.keyboard.down('f');wait('s.getObjects("RayoLuz").length>0');page.screenshot(path=str(CAP/'disparo-sofia.png'));page.keyboard.up('f');print('PASS practice fire before dialogue',flush=True)
  page.keyboard.down('d');wait('h.getX()>1360');page.keyboard.up('d');page.wait_for_timeout(200)
  for expected in [301,302,303,0]:page.keyboard.press('Enter');wait('s.getVariables().get("Dialogo").getAsNumber()==='+str(expected));page.wait_for_timeout(80)
  wait('s.getVariables().get("Vida").getAsNumber()<3',7000);life=ev('s.getVariables().get("Vida").getAsNumber()');assert abs(ev('s.getObjects("VidaRelleno").find(o=>Math.abs(o.getX()-(h.getX()-37))<1).getWidth()')-74*life/3)<.2;assert str(life)+'/3' in ev('s.getObjects("VidaNumero").map(o=>o.getString())');assert 'Sofía: '+str(life)+'/3' in ev('s.getObjects("ObjetivoAventura")[0].getString()');page.screenshot(path=str(CAP/'vida-reducida.png'));print('PASS real damage updates bar and number',life,flush=True)
  page.keyboard.down('s');wait('s.getVariables().get("Agachada").getAsNumber()===1');page.wait_for_timeout(3400);assert ev('s.getVariables().get("Vida").getAsNumber()')==life;page.screenshot(path=str(CAP/'esquivar-enemigo.png'));print('PASS crouch avoids subsequent enemy shots',flush=True);page.keyboard.up('s');wait('s.getVariables().get("Agachada").getAsNumber()===0')
  wait('h.getX()<200&&s.getVariables().get("Vida").getAsNumber()===3',12000);assert abs(ev('s.getObjects("VidaRelleno").find(o=>Math.abs(o.getX()-(h.getX()-37))<1).getWidth()')-74)<.2;print('PASS respawn restores full bar',flush=True);page.keyboard.down('f');wait('s.getGame().getVariables().get("PlatonLlave").getAsNumber()===1');page.keyboard.up('f');assert not errors,errors;page.keyboard.press('Enter');wait('s.getVariables().get("Dialogo").getAsNumber()===0');wait('s.getObjects("VidaRelleno").filter(o=>o.isVisible()).length===1');page.screenshot(path=str(CAP/'enemigo-derrotado.png'))
  print('PASS hold-F defeats enemy and awards key; errors',errors,flush=True)
  (CAP/'validation.json').write_text(json.dumps({'up_jump':True,'space_jump':True,'crouch_stable_feet':True,'practice_fire':True,'enemy_damage_standing':True,'crouch_dodges':True,'hold_fire_wins_key':True,'errors':errors},indent=2),encoding='utf8')
 except:
  print('FAIL STATE',ev('({x:h?.getX(),y:h?.getY(),dialog:s?.getVariables().get("Dialogo").getAsNumber(),crouch:s?.getVariables().get("Agachada").getAsNumber(),life:s?.getVariables().get("Vida").getAsNumber(),guard:s?.getVariables().get("VidaCustodio").getAsNumber()})'),errors,flush=True);page.screenshot(path=str(CAP/'failure.png'));raise
 finally:b.close();srv.shutdown()
