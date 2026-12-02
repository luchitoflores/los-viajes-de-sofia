from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import http.server,threading,json,io
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/propuestas/platon-kenney-v2/derrota-sofia';OUT.mkdir(parents=True,exist_ok=True);EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-propuesta-parallax'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();names=['Propuesta_Platon_A_Pozo','Propuesta_Platon_B_Prisioneros','Propuesta_Platon_C_Proyecciones','Propuesta_Platon_D_Escalada','Propuesta_Platon_E_Exterior']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=15000):page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
 def tap(n):
  xy=ev('(()=>{let o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');page.mouse.click(*xy,delay=80);page.wait_for_timeout(200)
 def walk(x):
  actual=ev('h.getX()');key='d' if actual<x else 'a';page.keyboard.down(key);wait('h.getX()'+('>' if key=='d' else '<')+str(x-12 if key=='d' else x+12));page.keyboard.up(key);page.wait_for_timeout(180)
 def hop(x,target):
  walk(x);page.keyboard.down('d');page.keyboard.down('Space');wait('h.getX()>'+str(target-32),12000);page.keyboard.up('d');page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()');print('HOP',x,target,ev('[h.getX(),h.getY()]'),flush=True)
 try:
  print('START Sofia native defeat validation',flush=True)
  page.goto(f'http://127.0.0.1:{srv.server_port}',timeout=60000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=60000);page.evaluate('()=>{window.deaths=[];window.lastDead=false;gdjs.registerRuntimeScenePostEventsCallback(s=>{window.ss=s;let h=s.getObjects("Sofia")[0];if(!h)return;let dead=s.getVariables().get("EstadoDerrota").getAsNumber()===1;let sample={x:h.getX(),y:h.getY(),frame:h.getAnimationFrame(),anim:h.getAnimationName(),width:h.getWidth(),height:h.getHeight(),hp:h.getVariables().get("Vida").getAsNumber()};if(dead){if(!window.lastDead)window.deaths.push({scene:s.getName(),samples:[]});window.deaths.at(-1).samples.push(sample)}else if(window.lastDead)window.deaths.at(-1).restored=sample;window.lastDead=dead})}');wait('s?.getName()==='+json.dumps(names[0]),90000);wait('h.getBehavior("PlatformerObject").isOnFloor()',20000)
  hop(570,740);hop(830,1080);walk(1130);page.keyboard.press('Enter');page.wait_for_timeout(150);assert ev('s.getGame().getVariables().get("PropuestaLinternaRecogida").getAsNumber()')==1
  for n in names[1:4]:
   tap('SiguienteNivel');wait('s.getName()==='+json.dumps(n));wait('!!h');page.wait_for_timeout(250)
  wait('h.getBehavior("PlatformerObject").isOnFloor()');base_size=ev('[h.getWidth(),h.getHeight()]')
  page.keyboard.down('d');wait('s.getVariables().get("EstadoDerrota").getAsNumber()===1',20000)
  assert ev('h.getAnimationName()')=='Derrota'
  wait('s.getVariables().get("EstadoDerrota").getAsNumber()===0',7000);page.keyboard.up('d');wait('h.getBehavior("PlatformerObject").isOnFloor()')
  # Sample in native post-events; screenshot encoding can stall rendering and skip poses.
  death=page.evaluate('window.deaths[0]');indices={v['frame'] for v in death['samples']};assert len(indices)>=4,indices
  assert max(v['x'] for v in death['samples'])-min(v['x'] for v in death['samples'])<1
  assert max(v['y'] for v in death['samples'])-min(v['y'] for v in death['samples'])<1
  assert abs(death['restored']['x']-128)<2;assert abs(death['restored']['y']-1344)<2
  assert ev('[h.getWidth(),h.getHeight()]')==base_size
  assert ev('h.getVariables().get("Vida").getAsNumber()')==ev('h.getVariables().get("VidaMaxima").getAsNumber()')
  assert ev('s.getGame().getVariables().get("PropuestaLinternaRecogida").getAsNumber()')==1
  page.screenshot(path=str(OUT/'reaparicion.png'))
  walk(200);assert ev('h.getX()')>180;page.wait_for_timeout(750)
  # Controlled health fixture: the same animation must also respond to zero HP.
  ev('h.getVariables().get("Vida").setNumber(0)');wait('s.getVariables().get("EstadoDerrota").getAsNumber()===1');assert ev('h.getAnimationName()')=='Derrota';wait('s.getVariables().get("EstadoDerrota").getAsNumber()===0',5000)
  for n in [names[2],names[1],names[0]]:
   tap('AnteriorNivel');wait('s.getName()==='+json.dumps(n));wait('!!h');page.wait_for_timeout(200)
  assert ev('h.getX()')>2400;page.keyboard.down('a');wait('s.getVariables().get("EstadoDerrota").getAsNumber()===1',20000);page.keyboard.up('a');assert ev('h.getY()')>1700
  wait('s.getVariables().get("EstadoDerrota").getAsNumber()===0',5000);wait('h.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getX()')-320)<2;assert abs(ev('h.getY()')-1536)<2
  assert not errors,errors
  (OUT/'validacion.json').write_text(json.dumps({'trap_defeat':True,'out_of_world_fall_defeat':True,'zero_health_defeat':True,'death_frames_observed':sorted(indices),'movement_blocked_during_defeat':True,'movement_restored_after_respawn':True,'size_restored':base_size,'collected_flashlight_preserved':True,'runtime_errors':errors},indent=2),encoding='utf8');print('PASS traps, falls, zero HP, actual animation, frozen input, safe respawn and preserved collection',flush=True)
 except:
  print('FAIL',ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY(),anim:h?.getAnimationName(),state:s?.getVariables().get("EstadoDerrota").getAsNumber()})'),errors,flush=True);raise
 finally:b.close();srv.shutdown()
