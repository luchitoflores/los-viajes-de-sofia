from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import http.server,threading,json,io
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/propuestas/platon-kenney-v2/pulido-y-regreso';OUT.mkdir(parents=True,exist_ok=True);EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-propuesta-parallax'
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
 def cross(name,key):
  page.keyboard.down(key);wait('s.getName()==='+json.dumps(name),25000);page.keyboard.up(key);wait('!!h');wait('h.getBehavior("PlatformerObject").isOnFloor()');page.wait_for_timeout(100)
 def left_hop(start,target,y):
  walk(start);page.keyboard.down('a');page.keyboard.down('Space');wait('h.getX()<'+str(target+24),15000);page.keyboard.up('a');page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-y)<2,ev('[h.getX(),h.getY()]');print('BACK HOP',start,target,y,flush=True)
 try:
  print('START two-way walk and pickup cue validation',flush=True)
  page.goto(f'http://127.0.0.1:{srv.server_port}',timeout=60000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=60000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==='+json.dumps(names[0]),90000);wait('h.getBehavior("PlatformerObject").isOnFloor()',20000)
  hop(570,740);hop(830,1080);walk(1130)
  ys=[];glints=[];record=[]
  for _ in range(10):
   ys.append(ev('s.getObjects("LinternaPropuesta")[0].getY()'));glints.append(ev('s.getObjects("DestelloRecogible")[0].getOpacity()'));record.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB').resize((768,432)));page.wait_for_timeout(100)
  assert max(ys)-min(ys)>3;assert max(glints)-min(glints)>30
  record[0].save(OUT/'linterna-recogible.gif',save_all=True,append_images=record[1:],duration=120,loop=0)
  page.keyboard.press('Enter');page.wait_for_timeout(150);assert ev('s.getObjects("LinternaPropuesta").length')==0;assert not ev('s.getObjects("AuraRecogible")[0].isVisible()');assert not ev('s.getObjects("DestelloRecogible")[0].isVisible()')
  hop(1220,1450);cross(names[1],'d');page.screenshot(path=str(OUT/'B-oscuridad-ambiente.png'))
  from PIL import ImageStat
  ambient=ImageStat.Stat(Image.open(OUT/'B-oscuridad-ambiente.png').convert('L').crop((250,300,1050,600))).mean[0];assert 8<ambient<70,ambient
  page.keyboard.press('l');cross(names[2],'d');page.screenshot(path=str(OUT/'C-soldado-unido.png'));cross(names[3],'d')
  for x,t in [(200,450),(520,770),(840,1080),(1100,1410),(1480,1730),(1745,2048),(2120,2370)]:hop(x,t)
  page.screenshot(path=str(OUT/'D-salida-caverna.png'));assert ev('s.getObjects("CieloDelUmbral").length')==0;cross(names[4],'d');walk(2400)
  ys=[]
  for _ in range(10):ys.append(ev('s.getObjects("PergaminoPropuesta")[0].getY()'));page.wait_for_timeout(100)
  assert max(ys)-min(ys)>3
  page.screenshot(path=str(OUT/'E-pergamino-brillante.png'));page.keyboard.press('Enter');page.wait_for_timeout(150);assert ev('s.getObjects("PergaminoPropuesta").length')==0;assert not ev('s.getObjects("AuraRecogible")[0].isVisible()')
  print('PASS A to E walking, both animated pickups and cave exit',flush=True)
  cross(names[3],'a');assert ev('h.getX()')>2400;assert abs(ev('h.getY()')-448)<2
  for x,t,y in [(2320,2110,562),(2000,1780,690),(1680,1460,818),(1360,1140,946),(1040,820,1074),(720,500,1202),(400,200,1344)]:left_hop(x,t,y)
  cross(names[2],'a');assert ev('h.getX()')>1100;cross(names[1],'a');assert ev('h.getX()')>1100;cross(names[0],'a');assert ev('h.getX()')>2400;assert abs(ev('h.getY()')-1536)<2
  walk(1500);page.keyboard.down('Space');wait('!h.getBehavior("PlatformerObject").isOnFloor()');page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert abs(ev('h.getY()')-1394)<2
  left_hop(1420,1210,1266);left_hop(1050,820,1394);left_hop(660,520,1536);walk(320);assert ev('s.getName()')==names[0]
  assert not errors,errors
  (OUT/'validacion.json').write_text(json.dumps({'walked_A_to_E_and_back_to_start_of_A':True,'reverse_D_platform_route_without_reset':True,'return_to_A_skips_initial_fall':True,'both_pickups_bob_and_sparkle':True,'glow_hides_after_pickup':True,'ambient_luminance':ambient,'no_white_exit_backdrop':True,'runtime_errors':errors},indent=2),encoding='utf8');print('PASS complete E to A return, no room restrictions or runtime errors',flush=True)
 except:
  print('FAIL',ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY()})'),errors,flush=True);page.screenshot(path=str(OUT/'error.png'),timeout=10000);raise
 finally:b.close();srv.shutdown()
