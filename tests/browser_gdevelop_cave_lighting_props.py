from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import http.server,threading,json,io
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/propuestas/platon-kenney-v2/luz-y-recursos';OUT.mkdir(parents=True,exist_ok=True);EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-propuesta-parallax'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();names=['Propuesta_Platon_A_Pozo','Propuesta_Platon_B_Prisioneros','Propuesta_Platon_C_Proyecciones','Propuesta_Platon_D_Escalada','Propuesta_Platon_E_Exterior']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=15000):page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
 def tap(n):
  xy=ev('(()=>{let o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');page.mouse.click(*xy,delay=80);page.wait_for_timeout(180)
 def walk(x):
  actual=ev('h.getX()');key='d' if actual<x else 'a';page.keyboard.down(key);wait('h.getX()'+('>' if key=='d' else '<')+str(x-12 if key=='d' else x+12));page.keyboard.up(key);page.wait_for_timeout(180)
 def hop(x,target):
  walk(x);page.keyboard.down('d');page.keyboard.down('Space');wait('h.getX()>'+str(target-32),12000);page.keyboard.up('d');page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()');print('HOP',x,target,ev('[h.getX(),h.getY()]'),flush=True)
 try:
  print('START cave light and native animation test',flush=True)
  page.goto(f'http://127.0.0.1:{srv.server_port}',timeout=60000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=60000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==='+json.dumps(names[0]),90000);wait('h.getBehavior("PlatformerObject").isOnFloor()',20000)
  hop(570,740);hop(830,1080);walk(1130);page.keyboard.press('Enter');page.wait_for_timeout(100);assert ev('s.getGame().getVariables().get("PropuestaLinternaRecogida").getAsNumber()')==1
  tap('SiguienteNivel');wait('s.getName()==='+json.dumps(names[1]));wait('!!h');page.wait_for_timeout(400);page.screenshot(path=str(OUT/'B-apagada.png'))
  page.keyboard.press('l');page.wait_for_timeout(250);assert ev('s.getGame().getVariables().get("PropuestaLinternaEncendida").getAsNumber()')==1;page.screenshot(path=str(OUT/'B-encendida.png'))
  from PIL import ImageStat
  off=Image.open(OUT/'B-apagada.png').convert('L');on=Image.open(OUT/'B-encendida.png').convert('L');near=(60,435,135,555);far=(1080,360,1180,460)
  assert ImageStat.Stat(on.crop(near)).mean[0]>ImageStat.Stat(off.crop(near)).mean[0]*3
  assert ImageStat.Stat(on.crop(far)).mean[0]<30
  walk(640);assert abs(ev('s.getObjects("OscuridadLinterna")[0].getX()-(h.getX()-2048*1.3)'))<1
  page.screenshot(path=str(OUT/'B-foco-prisioneros.png'))
  ev('s.getVariables().get("RadioLinterna").setNumber(200)');page.wait_for_timeout(150);assert abs(ev('s.getObjects("OscuridadLinterna")[0].getWidth()')-4096)<1
  ev('s.getVariables().get("RadioLinterna").setNumber(260)');page.wait_for_timeout(150)
  tap('ControlLinterna');page.wait_for_timeout(100);assert ev('s.getGame().getVariables().get("PropuestaLinternaEncendida").getAsNumber()')==0;page.keyboard.press('l');page.wait_for_timeout(100)
  print('PASS flashlight pickup, keyboard/button toggle, local light and following Sofia',flush=True)
  tap('SiguienteNivel');wait('s.getName()==='+json.dumps(names[2]));wait('!!h');page.wait_for_timeout(300)
  frames=set();glows=[];gif=[]
  for _ in range(12):
   frames.add(ev('s.getObjects("Fuego")[0].getAnimationFrame()'));glows.append(ev('s.getObjects("HaloCalido")[0].getOpacity()'));gif.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB').resize((768,432)));page.wait_for_timeout(100)
  assert len(frames)>=3,frames;assert max(glows)-min(glows)>8,glows
  gif[0].save(OUT/'fuego-animado.gif',save_all=True,append_images=gif[1:],duration=120,loop=0);page.screenshot(path=str(OUT/'C-fuego.png'))
  assert ev('s.getGame().getVariables().get("PropuestaLinternaEncendida").getAsNumber()')==1
  tap('AnteriorNivel');wait('s.getName()==='+json.dumps(names[1]));wait('!!h');assert ev('s.getGame().getVariables().get("PropuestaLinternaEncendida").getAsNumber()')==1
  for n in names[2:]:
   page.wait_for_timeout(300);tap('SiguienteNivel');wait('s.getName()==='+json.dumps(n));wait('!!h');page.wait_for_timeout(200)
  walk(1750);page.wait_for_timeout(1000);screenfeet=ev('h.getY()-s.getLayer("").getCameraY()+360');assert abs(screenfeet-560)<2,screenfeet;page.screenshot(path=str(OUT/'E-paisaje.png'))
  walk(2400);page.screenshot(path=str(OUT/'E-pergamino.png'));page.keyboard.press('Enter');page.wait_for_timeout(150);assert ev('s.getGame().getVariables().get("PropuestaPergaminoRecogido").getAsNumber()')==1
  assert not errors,errors
  (OUT/'validacion.json').write_text(json.dumps({'flashlight_keyboard_and_click':True,'near_light_far_dark':True,'light_follows_and_survives_room_change':True,'fire_frames_seen':sorted(frames),'fire_light_opacity_range':[min(glows),max(glows)],'screen_foot_baseline':screenfeet,'runtime_errors':errors},indent=2),encoding='utf8');print('PASS real fire animation, flickering room light and 560px landscape framing',flush=True)
 except:
  print('FAIL',ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY()})'),errors,flush=True);raise
 finally:b.close();srv.shutdown()
