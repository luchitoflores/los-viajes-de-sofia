from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading
B=Path(__file__).resolve().parents[1];EXPORT=B/'pruebas/exportaciones/build-pisos';OUT=B/'pruebas/pisos';OUT.mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',str(e),flush=True)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=22000):
  try:page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
  except:
   print('DETAIL',ev('({up:gdjs.evtTools.input.isKeyPressed(s,"Up"),ladders:s.getObjects("EscaleraPiso").filter(o=>o.getY()>1800).map(o=>[o.getX(),o.getY(),o.getHeight(),o.getBehavior("Platform").activated(),o.getBehavior("Platform").getPlatformType()])})'),flush=True);print('FAIL',x,ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY(),camera:s?.getLayer("").getCameraY(),anim:h?.getAnimationName(),ladder:h?.getBehavior("PlatformerObject").isOnLadder()})'),errors,flush=True);page.screenshot(path=str(OUT/'fallo.png'));raise
 page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Plantilla_Caverna_Por_Pisos"')
 for count in [3,1,4]:
  if count!=3:
   ev('(()=>{const name=s.getName();s.getGame().getGameData().layouts.find(l=>l.name===name).variables.find(v=>v.name==="PisosCantidad").value='+str(count)+';let pending=true;gdjs.registerRuntimeScenePostEventsCallback(scene=>{if(pending){pending=false;gdjs.evtTools.runtimeScene.replaceScene(scene,name,false)}})})()');wait('s.getVariables().get("PisosCantidad").getAsNumber()==='+str(count))
  ground=560+(count-1)*720;wait('h.getBehavior("PlatformerObject").isOnFloor()');page.wait_for_timeout(800)
  actual=ev('h.getY()');assert abs(actual-ground)<2,(actual,ground)
  foot=ev('h.getY()-s.getLayer("").getCameraY()+360');assert abs(foot-560)<2,foot
  ys=ev('[...new Set(s.getObjects("SueloPiso").filter(o=>!o.isHidden()).map(o=>o.getY()))].sort((a,b)=>a-b)');assert ys==[560+i*720 for i in range(count)],ys
  # Stable camera during ordinary jumps away from the ladder.
  camera=ev('s.getLayer("").getCameraY()');page.keyboard.down('Space');page.wait_for_timeout(200);assert ev('h.getY()')<ground-15;assert abs(ev('s.getLayer("").getCameraY()')-camera)<1;page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()')
  print('PASS',count,'floors',ys,'foot screen',foot,flush=True)
  if count>1:
   page.keyboard.down('d');wait('h.getX()>600');page.keyboard.up('d');page.wait_for_timeout(150);ev('h.setX(668)');page.keyboard.down('ArrowUp');wait('h.getY()<'+str(ground-100));assert ev('h.getAnimationName()')=='Climb';wait('h.getY()<560',35000);page.keyboard.up('ArrowUp');page.keyboard.down('d');wait('h.getX()>760');page.keyboard.up('d');wait('h.getBehavior("PlatformerObject").isOnFloor()');page.wait_for_timeout(800);assert abs(ev('h.getY()')-560)<2,ev('[h.getY(),s.getLayer("").getCameraY(),h.getAnimationName()]');assert abs(ev('h.getY()-s.getLayer("").getCameraY()+360')-560)<2
   page.screenshot(path=str(OUT/(str(count)+'-pisos.png')));print('PASS climb from bottom to top',count,flush=True)
  if count>1:
   page.keyboard.down('a');wait('h.getX()<675');page.keyboard.up('a');page.wait_for_timeout(200);ev('h.setX(668)');page.keyboard.down('ArrowDown');wait('h.getY()>660');wait('h.getY()>'+str(ground-2),35000);page.keyboard.up('ArrowDown');page.keyboard.down('d');wait('h.getX()>760');page.keyboard.up('d');wait('h.getBehavior("PlatformerObject").isOnFloor()');page.wait_for_timeout(250);assert abs(ev('h.getY()')-ground)<2,ev('[h.getY(),h.getAnimationName()]');print('PASS descend to bottom',count,flush=True)
  results.append({'pisos':count,'suelos':ys,'pies_en_pantalla':foot,'camara_estable_en_salto':True,'ascenso_escalera':count>1,'descenso_escalera':count>1,'alineacion_a_escalera_fixture':True,'errores':list(errors)})
 assert not errors,errors;browser.close()
srv.shutdown();(OUT/'validacion.json').write_text(json.dumps(results,indent=2),encoding='utf8')
