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
  xy=ev('(()=>{let o=s.getObjects('+json.dumps(n)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');page.mouse.click(*xy,delay=80);page.wait_for_timeout(180)
 def walk(x):
  actual=ev('h.getX()');key='d' if actual<x else 'a';page.keyboard.down(key);wait('h.getX()'+('>' if key=='d' else '<')+str(x-12 if key=='d' else x+12));page.keyboard.up(key);page.wait_for_timeout(180)
 def hop(x,target):
  walk(x);page.keyboard.down('d');page.keyboard.down('Space');wait('h.getX()>'+str(target-32),12000);page.keyboard.up('d');page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()');print('HOP',x,target,ev('[h.getX(),h.getY()]'),flush=True)
 try:
  page.goto(f'http://127.0.0.1:{srv.server_port}',timeout=60000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=60000)
  page.evaluate('()=>{window.rooms=[];gdjs.registerRuntimeScenePostEventsCallback(s=>{window.ss=s;let r=window.rooms.at(-1);if(!r||r.name!==s.getName()){r={name:s.getName(),frames:[]};window.rooms.push(r)}let h=s.getObjects("Sofia")[0];if(h&&r.frames.length<12)r.frames.push({x:h.getX(),y:h.getY(),camera:s.getLayer("").getCameraY(),target:s.getVariables().get("CameraSueloY").getAsNumber(),ready:s.getVariables().get("CameraEntradaLista").getAsNumber()})})}')
  wait('s?.getName()==='+json.dumps(names[0]),90000)
  for n in names[1:]:
   tap('SiguienteNivel');wait('s.getName()==='+json.dumps(n));wait('!!h');page.wait_for_timeout(350)
  page.keyboard.down('a');wait('s.getName()==='+json.dumps(names[3]));page.keyboard.up('a');wait('!!h');page.wait_for_timeout(350)
  assert ev('h.getX()')>2400;assert abs(ev('s.getLayer("").getCameraY()-s.getVariables().get("CameraSueloY").getAsNumber()'))<1
  page.keyboard.down('d');wait('s.getName()==='+json.dumps(names[4]));page.keyboard.up('d');wait('!!h');page.wait_for_timeout(350)
  rooms=page.evaluate('window.rooms');checked=0
  for room in rooms:
   if room['name']==names[0]:continue
   first=room['frames'][0];assert first['ready']==1,room;assert abs(first['camera']-first['target'])<.01,room
   # Allow subpixel settling of the platformer's initial ground collision.
   # The old camera sweep moved hundreds of pixels; entry must stay within 2.
   assert max(f['camera'] for f in room['frames'])-min(f['camera'] for f in room['frames'])<2,room
   checked+=1
  assert checked>=6;assert not errors,errors
  (OUT/'validacion-camara-entrada.json').write_text(json.dumps({'entries_checked':checked,'no_vertical_entry_sweep':True,'rooms':rooms,'runtime_errors':errors},indent=2),encoding='utf8')
  print('PASS first-frame camera positions and no vertical sweep across '+str(checked)+' room entries including D return',flush=True)
 finally:b.close();srv.shutdown()
