from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading
B=Path(__file__).resolve().parents[1];OUT=B/'pruebas/laboratorio-mapas';EXPORT=B/'pruebas/exportaciones/build-laboratorio-mapas';m=json.loads((B/'mapas/laboratorio.json').read_text(encoding='utf8'));oldw=m['width'];m.update(width=48,height=40)
for layer in m['layers']:
 old=layer['data'];layer.update(width=48,height=40,data=[old[y*oldw+x] if x<oldw and y<34 else 0 for y in range(40) for x in range(48)])
for t in m['tilesets'][0]['tiles']:t.pop('type',None)
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(EXPORT),**k)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 br=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=br.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('**/laboratorio.json',lambda route:route.fulfill(status=200,content_type='application/json',body=json.dumps(m)))
 page.goto(f'http://127.0.0.1:{srv.server_port}',wait_until='domcontentloaded',timeout=90000);page.wait_for_function('window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=90000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');page.wait_for_function('window.ss?.getVariables().get("MapaListo").getAsNumber()===1&&window.ss.getObjects("Sofia")[0]?.getBehavior("PlatformerObject").isOnFloor()',timeout=30000)
 state=page.evaluate('()=>({ancho:ss.getVariables().get("AnchoMundo").getAsNumber(),alto:ss.getVariables().get("AltoMundo").getAsNumber(),mascara:ss.getObjects("SolidosTiled")[0].getWidth(),suelo:ss.getObjects("Sofia")[0].getY()})');assert state['ancho']==3072 and state['alto']==2576 and state['mascara']==3072,state;assert abs(state['suelo']-2000)<2,state;assert not errors,errors
 (OUT/'importacion-tiled.json').write_text(json.dumps({'fixture_otra_exportacion_json':True,'solo_class_sin_type_antiguo':True,'limites_automaticos':state,'errores':errors},indent=2),encoding='utf8');print('PASS: otro JSON Tiled de 48x40, clases modernas y límites automáticos',state,flush=True);br.close()
srv.shutdown()
