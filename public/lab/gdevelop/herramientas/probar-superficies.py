from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading,math
B=Path(__file__).resolve().parents[1];OUT=B/'pruebas/superficies';OUT.mkdir(exist_ok=True);EXPORT=B/'pruebas/exportaciones/build-propuesta-parallax'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 for touch in [False,True]:
  ctx=browser.new_context(viewport={'width':932 if touch else 1280,'height':430 if touch else 720},has_touch=touch);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def ev(x):return page.evaluate('(()=>{const s=window.ss,d=window.__sofiaKit,h=d?.hero;return '+x+'})()')
  def wait(x):page.wait_for_function('(()=>{const s=window.ss,d=window.__sofiaKit,h=d?.hero;return '+x+'})()',timeout=22000)
  def tap(n):
   xy=ev('(()=>{const o=s.getObjects('+json.dumps(n)+')[0];return [o.getDrawableX()+o.getWidth()/2,o.getDrawableY()+o.getHeight()/2]})()');box=page.locator('canvas').bounding_box();xy=[box['x']+xy[0]*box['width']/1280,box['y']+xy[1]*box['height']/720]
   if touch:
    cdp=ctx.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':xy[0],'y':xy[1]}]});page.wait_for_timeout(90);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
   else:page.mouse.click(*xy,delay=90)
  page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('d?.ready&&!d.universe.busy()');ev('(()=>{const step=d.step;d.step=()=>{d.step=step;d.travel("plato",-8)}})()');wait('d.scene==="plato"&&d.ready&&!d.universe.busy()');page.wait_for_timeout(400)
  samples=[]
  if not touch:
   page.keyboard.down('d')
   for i in range(6):
    page.wait_for_timeout(1850);samples.append(ev('({radius:Math.hypot(h.getX()-640,h.getY()-380),width:h.getWidth(),height:h.getHeight()})'));page.screenshot(path=str(OUT/('orbita-'+str(i)+'.png')))
   page.keyboard.up('d');assert all(abs(v['radius']-210)<.1 for v in samples);assert len({round(v['height'],3) for v in samples})==1
  tap('Mapa_scroll');wait('!!d.state.items["plato:scroll"]');assert 'Recogiste' in ev('d.ui.Status.getString()');assert ev('d.state.flags.pergamino_encontrado')
  # Configure a real existing entrance and collectible as a reversible preview fixture.
  ev('(()=>{let o=s.getObjects("Mapa_temple")[0];o.getVariables().get("Requiere").setString("prueba_pase");o.getVariables().get("Bloqueo").setString("Necesitas la llave de prueba.")})()');tap('Mapa_temple');wait('d.ui.Status.getString()==="Necesitas la llave de prueba."');assert ev('s.getName()')=='plato'
  ev('(()=>{let o=s.getObjects("Mapa_scroll_return")[0];o.getVariables().get("Otorga").setString("prueba_pase");o.getVariables().get("Nombre").setString("Llave de prueba")})()');tap('Mapa_scroll_return');wait('d.state.flags.prueba_pase===true');assert 'Recogiste Llave de prueba' in ev('d.ui.Status.getString()');tap('Mapa_temple');wait('s.getName()==="plato__agora"');assert not errors,errors
  results.append({'toque_emulado':touch,'telefono_fisico':False,'orbita':samples,'recogida_e_inventario':True,'aviso_recogida':True,'puerta_bloqueada_con_mensaje':True,'llave_recogida_abre_puerta':True,'errores':errors});print('PASS surface, pickup, feedback and locked entrance',touch,flush=True);ctx.close()
 browser.close()
srv.shutdown();(OUT/'validacion.json').write_text(json.dumps(results,indent=2),encoding='utf8')
