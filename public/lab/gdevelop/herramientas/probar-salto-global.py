from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading,os
B=Path(__file__).resolve().parents[1];OUT=B/('pruebas/salto-global/toque' if os.environ.get('SOFIA_TOUCH') else 'pruebas/salto-global');OUT.mkdir(exist_ok=True,parents=True);EXPORT=B/'pruebas/exportaciones/build-laboratorio-mapas'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox','--allow-file-access-from-files']);ctx=br.new_context(viewport={'width':932 if os.environ.get('SOFIA_TOUCH') else 1280,'height':430 if os.environ.get('SOFIA_TOUCH') else 720},has_touch=bool(os.environ.get('SOFIA_TOUCH')));page=ctx.new_page();errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',str(e),flush=True)))
 def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x,t=30000):
  try:page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
  except:print('FAIL',x,ev('({scene:s?.getName(),x:h?.getX(),y:h?.getY(),dialog:s?.getVariables().get("Dialogo").getAsNumber(),pending:s?.getVariables().get("DialogPendiente").getAsNumber(),death:s?.getVariables().get("EstadoDerrota").getAsNumber(),errors:'+json.dumps(errors)+'})'),flush=True);page.screenshot(path=str(OUT/'fallo.png'));raise
 def xy(name):
  return ev('(()=>{const o=s.getObjects('+json.dumps(name)+')[0];return s.getLayer(o.getLayer()).convertInverseCoords(o.getDrawableX()+Math.min(o.getWidth()/2,15),o.getDrawableY()+Math.min(o.getHeight()/2,15))})()')
 def tap(name):
  pos=xy(name);box=page.locator('canvas').bounding_box();pos=[box['x']+pos[0]*box['width']/1280,box['y']+pos[1]*box['height']/720];(page.touchscreen.tap(*pos) if os.environ.get('SOFIA_TOUCH') else page.mouse.click(*pos,delay=100))
 def hold(name):
  pos=xy(name);box=page.locator('canvas').bounding_box();c=ctx.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+pos[0]*box['width']/1280,'y':box['y']+pos[1]*box['height']/720}]});return c
 def release(c):c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
 def right_until(x):
  if os.environ.get('SOFIA_TOUCH'):c=hold('Derecha');wait('h.getX()>'+str(x));release(c)
  else:page.keyboard.down('d');wait('h.getX()>'+str(x));page.keyboard.up('d')
 def jump_start():
  if os.environ.get('SOFIA_TOUCH'):
   c=hold('Saltar');page.wait_for_timeout(100);release(c)
  else:page.keyboard.down('Space')
 def jump_end():
  if not os.environ.get('SOFIA_TOUCH'):page.keyboard.up('Space')
 page.goto((EXPORT/'index.html').as_uri(),wait_until='domcontentloaded',timeout=90000);page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Laboratorio_Mapas_Universal"&&h?.getBehavior("PlatformerObject").isOnFloor()',90000);page.wait_for_timeout(300);assert abs(ev('h.getY()')-2880)<2,ev('({x:h.getX(),y:h.getY(),anim:h.getAnimationName(),height:h.getHeight(),platform:h.getBehavior("PlatformerObject")._onFloor._floorPlatform?.owner.getName(),py:h.getBehavior("PlatformerObject")._onFloor._floorPlatform?.owner.getY(),start:s.getVariables().get("InicioY").getAsNumber()})');assert ev('s.getObjects("SueloPiso").length')==0;assert ev('s.getObjects("SolidosTiled")[0].getWidth()')==3840
 def measure(height):
  ev('s.getGame().getVariables().get("FisicaSofia").getChild("AlturaSalto").setNumber('+str(height)+')');page.wait_for_timeout(100)
  ev('(()=>{window.jump={ground:h.getY(),min:h.getY(),start:null,land:null,count:0,wasAir:false};if(!window.jumpTrack){window.jumpTrack=true;gdjs.registerRuntimeScenePostEventsCallback(s=>{const h=s.getObjects("Sofia")[0],j=window.jump;if(!h||!j)return;const time=s.getTimeManager().getTimeFromStart()/1000,air=h.getY()<j.ground-2;j.min=Math.min(j.min,h.getY());if(air&&!j.wasAir){j.count++;j.start??=time}if(!air&&j.wasAir&&h.getBehavior("PlatformerObject").isOnFloor())j.land??=time;j.wasAir=air})}})()')
  if os.environ.get('SOFIA_TOUCH'):c=hold('Saltar')
  else:page.keyboard.down('Space')
  wait('window.jump.land!==null',12000);page.wait_for_timeout(650)
  if os.environ.get('SOFIA_TOUCH'):release(c)
  else:page.keyboard.up('Space')
  data=ev('window.jump');data['height']=data['ground']-data['min'];data['duration']=data['land']-data['start'];assert abs(data['height']-height)<12,data;assert .65<data['duration']<.95,data;assert data['count']==1,data;page.wait_for_timeout(100);print('PASS jump',height,data,flush=True);return data
 results=[measure(300),measure(200)];ev('s.getGame().getVariables().get("FisicaSofia").getChild("AlturaSalto").setNumber(300)');assert not errors,errors;(OUT/'validacion.json').write_text(json.dumps({'toque_emulado':bool(os.environ.get('SOFIA_TOUCH')),'telefono_fisico':False,'solo_probador_mapas':True,'perfil_global_modificable':True,'sin_repeticion_al_mantener':True,'saltos':results,'errores':errors},indent=2),encoding='utf8');br.close()
srv.shutdown()
