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
  page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==='+json.dumps(names[0]),120000);wait('h.getBehavior("PlatformerObject").isOnFloor()',20000);page.screenshot(path=str(OUT/'A.png'))
  before=ev('[s.getLayer("").getCameraX(),s.getLayer("FondoLejano").getCameraX(),s.getLayer("FondoMedio").getCameraX(),s.getLayer("FondoCercano").getCameraX()]');walk(960);after=ev('[s.getLayer("").getCameraX(),s.getLayer("FondoLejano").getCameraX(),s.getLayer("FondoMedio").getCameraX(),s.getLayer("FondoCercano").getCameraX()]');delta=after[0]-before[0];assert delta>200
  for i,rate in enumerate([.1,.26,.52],1):assert abs((after[i]-before[i])-delta*rate)<1
  print('PASS real three-plane parallax',before,after,flush=True)
  tap('SiguienteNivel');wait('s.getName()==='+json.dumps(names[1]));wait('h.getBehavior("PlatformerObject").isOnFloor()');page.screenshot(path=str(OUT/'B.png'))
  tap('SiguienteNivel');wait('s.getName()==='+json.dumps(names[2]));wait('h.getBehavior("PlatformerObject").isOnFloor()');page.screenshot(path=str(OUT/'C.png'))
  frames=[];page.keyboard.down('a')
  for _ in range(22):
   frames.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB').resize((768,432)));page.wait_for_timeout(80)
  page.keyboard.up('a');frames[0].save(OUT/'parallax-en-movimiento.gif',save_all=True,append_images=frames[1:],duration=110,loop=0,optimize=False)
  tap('SiguienteNivel');wait('s.getName()==='+json.dumps(names[3]));wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('s.getLayer("").getCameraZoom()')==1;page.screenshot(path=str(OUT/'D-inicio-cerca.png'));page.keyboard.press('o');page.wait_for_timeout(150);page.screenshot(path=str(OUT/'D-mapa.png'));page.keyboard.press('o');page.wait_for_timeout(150)
  page.wait_for_timeout(1800);camera_before=ev('s.getLayer("").getCameraY()');page.keyboard.press('Space');page.wait_for_timeout(650);assert abs(ev('s.getLayer("").getCameraY()')-camera_before)<3;wait('h.getBehavior("PlatformerObject").isOnFloor()');print('PASS ordinary jump keeps vertical camera stable',flush=True)
  for start,target in [(200,450),(520,770),(840,1080),(1100,1410),(1480,1730),(1745,2048),(2120,2370)]:hop(start,target)
  page.screenshot(path=str(OUT/'D.png'));page.keyboard.down('d');wait('s.getName()==='+json.dumps(names[4]));page.keyboard.up('d');wait('h.getBehavior("PlatformerObject").isOnFloor()');page.screenshot(path=str(OUT/'E.png'));page.keyboard.down('a');wait('s.getName()==='+json.dumps(names[3]));page.keyboard.up('a');wait('!!h');assert ev('h.getX()')>2350;page.screenshot(path=str(OUT/'D-regreso.png'));assert not errors,errors
  (OUT/'validacion.json').write_text(json.dumps({'three_background_planes':[.10,.26,.52],'playable_layer':True,'foreground_layer':False,'parallax_measured':True,'ascent_completed_with_real_controls':True,'D_starts_close':True,'return_from_E_to_D_near_exit':True,'images_are_native_gdevelop_captures':True,'errors':errors},indent=2),encoding='utf8');print('PASS complete ascent to light; five scenes captured',flush=True)
 except:
  print('FAIL',ev('({room:s?.getName(),x:h?.getX(),y:h?.getY(),anim:h?.getAnimationName()})'),errors,flush=True);page.screenshot(path=str(OUT/'failure.png'));raise
 finally:b.close();srv.shutdown()
