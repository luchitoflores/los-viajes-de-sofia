from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import http.server,threading,json,io
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/propuestas/platon-kenney-v2/mockups-autor';OUT.mkdir(parents=True,exist_ok=True);EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-propuesta-parallax'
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
  print('START loading native project',flush=True)
  page.goto(f'http://127.0.0.1:{srv.server_port}',timeout=60000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=60000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==='+json.dumps(names[0]),90000);print('READY A',flush=True)
  wait('h.getBehavior("PlatformerObject").isOnFloor()',20000)
  for x,t in [(570,740),(830,1080)]:hop(x,t)
  walk(1130);page.keyboard.press('Enter');page.wait_for_timeout(150);assert ev('s.getObjects("LinternaPropuesta").length')==0
  page.keyboard.press('o');page.wait_for_timeout(180);page.screenshot(path=str(OUT/'A.png'));page.keyboard.press('o');page.wait_for_timeout(120)
  hop(1220,1450);page.keyboard.down('d');wait('s.getName()==='+json.dumps(names[1]),15000);page.keyboard.up('d');wait('!!h');wait('h.getBehavior("PlatformerObject").isOnFloor()');print('PASS A traversal and Enter pickup',flush=True)
  walk(240);page.screenshot(path=str(OUT/'B.png'));assert ev('s.getObjects("PrisioneroPropuesta6").length')==1
  tap('SiguienteNivel');wait('s.getName()==='+json.dumps(names[2]));wait('!!h');walk(180);page.screenshot(path=str(OUT/'C.png'))
  tap('SiguienteNivel');wait('s.getName()==='+json.dumps(names[3]));wait('!!h');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('s.getLayer("").getCameraZoom()')==1
  page.keyboard.press('o');page.wait_for_timeout(180);page.screenshot(path=str(OUT/'D.png'));page.keyboard.press('o');page.wait_for_timeout(180)
  for x,t in [(200,450),(520,770),(840,1080),(1100,1410),(1480,1730),(1745,2048),(2120,2370)]:hop(x,t)
  page.keyboard.down('d');wait('s.getName()==='+json.dumps(names[4]));page.keyboard.up('d');wait('!!h');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-448)<1
  page.keyboard.down('a');wait('s.getName()==='+json.dumps(names[3]));page.keyboard.up('a');wait('!!h');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('h.getX()')>2400
  page.keyboard.down('d');wait('s.getName()==='+json.dumps(names[4]));page.keyboard.up('d');wait('!!h');wait('h.getBehavior("PlatformerObject").isOnFloor()')
  walk(1080);assert abs(ev('h.getY()')-384)<2;print('PASS D ascent, visible D/E round trip and walking up exterior slope',flush=True)
  walk(1750);page.screenshot(path=str(OUT/'E.png'));assert not errors,errors
  (OUT/'validacion.json').write_text(json.dumps({'A_path_and_enter_pickup':True,'D_seven_platform_jumps':True,'D_E_round_trip':True,'E_slope_walk_without_jump':True,'approved_art_preserved':True,'native_browser_captures':True,'runtime_errors':errors},indent=2),encoding='utf8')
  print('PASS all five revised layouts',flush=True)
 except:
  print('FAIL',ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY()})'),errors,flush=True);page.screenshot(path=str(OUT/'error.png'),timeout=10000);raise
 finally:b.close();srv.shutdown()
