from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import http.server,threading,json,io
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/propuestas/platon-kenney-v2';OUT.mkdir(parents=True,exist_ok=True);EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-propuesta-parallax'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();names=['Propuesta_Platon_A_Pozo','Propuesta_Platon_B_Prisioneros','Propuesta_Platon_C_Proyecciones','Propuesta_Platon_D_Escalada','Propuesta_Platon_E_Exterior']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=15000):page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
 def tap(n):
  xy=ev('(()=>{let o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');page.mouse.click(*xy);page.wait_for_timeout(100)
 def walk(x):
  actual=ev('h.getX()');key='d' if actual<x else 'a';page.keyboard.down(key);wait('h.getX()'+('>' if key=='d' else '<')+str(x-12 if key=='d' else x+12));page.keyboard.up(key);page.wait_for_timeout(180)
 def hop(x,target):
  walk(x);page.keyboard.down('d');page.keyboard.down('Space');wait('h.getX()>'+str(target-32),12000);page.keyboard.up('d');page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()');print('HOP',x,target,ev('[h.getX(),h.getY()]'),flush=True)
 try:
  page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==='+json.dumps(names[0]),120000)
  for n in names[1:]:
   tap('SiguienteNivel');wait('s.getName()==='+json.dumps(n));wait('!!h');page.wait_for_timeout(180)
  wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('[h.getX(),h.getY()]')==[96,448]
  for _ in range(3):
   page.keyboard.down('a');wait('s.getName()==='+json.dumps(names[3]));page.keyboard.up('a');wait('!!h');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('h.getX()')>2400;assert abs(ev('h.getY()')-448)<1
   page.keyboard.down('d');wait('s.getName()==='+json.dumps(names[4]));page.keyboard.up('d');wait('!!h');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('h.getX()')<160;assert abs(ev('h.getY()')-448)<1;page.wait_for_timeout(300);assert ev('s.getName()')==names[4]
  print('PASS three natural D/E round trips; same floor height, no transition loops',flush=True)
  walk(1060);page.screenshot(path=str(OUT/'E-acabado.png'));assert ev('s.getObjects("TemploAteneaTerminado").length')==1
  assert not errors,errors
  (OUT/'validacion-paso-natural.json').write_text(json.dumps({'three_round_trips':True,'floor_D_and_E':448,'temple_is_one_finished_object':True,'runtime_errors':errors},indent=2),encoding='utf8')
  print('PASS finished temple rendered; no runtime errors',flush=True)
 except:
  print('FAIL',ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY()})'),errors,flush=True);raise
 finally:b.close();srv.shutdown()
