from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json,time,os
CHOICE=int(os.environ.get("PLATON_DECISION","2"))
ROOT=Path(__file__).resolve().parents[1];EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-plato-story';CAP=ROOT/'artifacts/platon-aventura';CAP.mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=15000):page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
 def state():return ev('({scene:s.getName(),x:h.getX(),y:h.getY(),dialog:s.getVariables().get("Dialogo").getAsNumber(),complete:s.getGame().getVariables().get("PlatonCompletado").getAsNumber()})')
 def walk(x):
  for _ in range(35):
   actual=ev('h.getX()')
   if abs(actual-x)<20:return
   key='d' if actual<x else 'a';page.keyboard.down(key)
   wait('h.getX()'+('>' if key=='d' else '<')+str(x-20 if key=='d' else x+20));page.keyboard.up(key);page.wait_for_timeout(170)
  raise AssertionError('walk alignment')
 def go(scene,key):
  page.keyboard.down(key);wait('s.getName()==='+json.dumps(scene),20000);page.keyboard.up(key);page.wait_for_timeout(200);print('ROOM',scene,flush=True)
 def enter(expected):page.keyboard.press('Enter');wait('s.getVariables().get("Dialogo").getAsNumber()==='+str(expected));page.wait_for_timeout(90)
 def tap(n):
  q=ev('(()=>{const o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');page.mouse.click(*q);page.wait_for_timeout(100)
 try:
  page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Platon_Kenney_A_Entrada"',120000);wait('h.getBehavior("PlatformerObject").isOnFloor()',20000)
  walk(740);tap('Linterna');wait('s.getVariables().get("Dialogo").getAsNumber()===101');enter(0);assert ev('s.getGame().getVariables().get("PlatonLampara").getAsNumber()')==1
  go('Platon_Kenney_B_Prisioneros','d');walk(580);enter(201);enter(202);enter(0);page.screenshot(path=str(CAP/'B-prisioneros.png'))
  go('Platon_Kenney_C_Sombras','d');walk(1380);enter(301);enter(302);enter(303);enter(0);wait('s.getVariables().get("Combate").getAsNumber()===1');page.screenshot(path=str(CAP/'C-combate.png'))
  for _ in range(6):
   if ev('s.getGame().getVariables().get("PlatonLlave").getAsNumber()')==1:break
   page.keyboard.press('f');page.wait_for_timeout(500)
  wait('s.getGame().getVariables().get("PlatonLlave").getAsNumber()===1');wait('s.getVariables().get("Dialogo").getAsNumber()===304');enter(0)
  go('Platon_Kenney_B_Prisioneros','a');walk(830);enter(203);page.keyboard.press('1');wait('s.getVariables().get("Dialogo").getAsNumber()===204');enter(0);assert ev('s.getGame().getVariables().get("PlatonLiberado").getAsNumber()')==1
  go('Platon_Kenney_C_Sombras','d');go('Platon_Kenney_D_Ascenso','d');walk(1000);page.screenshot(path=str(CAP/'D-ascenso.png'));go('Platon_Kenney_E_Luz','d');walk(800);enter(501);enter(502);enter(503);enter(0)
  go('Platon_Kenney_D_Ascenso','a');go('Platon_Kenney_C_Sombras','a');go('Platon_Kenney_B_Prisioneros','a');walk(600);page.wait_for_timeout(300);walk(ev('s.getObjects("Companero")[0].getX()+50'));enter(205);enter(206);page.keyboard.press(str(CHOICE));wait('s.getVariables().get("Dialogo").getAsNumber()==='+str(207 if CHOICE==1 else 208));enter(0)
  go('Platon_Kenney_C_Sombras','d');go('Platon_Kenney_D_Ascenso','d');go('Platon_Kenney_E_Luz','d');walk(800);enter(504);enter(505);enter(506);enter(0);assert ev('s.getGame().getVariables().get("PlatonCompletado").getAsNumber()')==1
  page.screenshot(path=str(CAP/'E-pergamino.png'));assert not errors,errors;print('PASS complete real-controls route',state(),flush=True);(CAP/'validation.json').write_text(json.dumps({'route':'lamp, guard, key, release, first ascent, return, decision 2, second ascent, parchment','decision':CHOICE,'real_controls':True,'physical_phone':False,'errors':errors},indent=2),encoding='utf8')
 except:
  print('FAILED STATE',state(),errors,flush=True);page.screenshot(path=str(CAP/'failure.png'));raise
 finally:b.close();srv.shutdown()
