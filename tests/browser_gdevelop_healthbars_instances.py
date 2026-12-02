from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server,threading,json
ROOT=Path(__file__).resolve().parents[1];EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-healthbars-fixture';CAP=ROOT/'artifacts/barras-vida'
# Generate an isolated native fixture; never modify the playable project.
import copy,subprocess
base=ROOT/'public/lab/gdevelop';project=json.loads((base/'kenney-5-niveles.json').read_text(encoding='utf8'));scene=next(s for s in project['layouts'] if s['name']=='Platon_Kenney_C_Sombras')
clone=copy.deepcopy(next(i for i in scene['instances'] if i['name']=='Custodio'));clone['x']=950;clone['persistentUuid']='healthbar-fixture-second-enemy';clone['initialVariables']=[{'name':'Vida','type':'number','value':1},{'name':'VidaMaxima','type':'number','value':5},{'name':'BarraAncho','type':'number','value':100},{'name':'BarraColor','type':'string','value':'190;130;255'},{'name':'EsClonPrueba','type':'number','value':1}];scene['instances'].append(clone)
I=lambda t,a:{'type':{'value':t},'parameters':a}
for key,actions in [('h',[I('SetNumberObjectVariable',['Custodio','Vida','=','0'])]),('r',[I('SetNumberObjectVariable',['Custodio','Vida','=','Custodio.Variable(VidaMaxima)'])]),('x',[I('Delete',['Custodio',''])])]:scene['events'].insert(0,{'type':'BuiltinCommonInstructions::Standard','conditions':[I('KeyReleased',['',key]),I('NumberObjectVariable',['Custodio','EsClonPrueba','=','1'])],'actions':actions,'events':[]})
for resource in project['resources']['resources']:resource['file']=str((base/resource['file']).resolve())
fixture=ROOT/'artifacts/healthbars-fixture.json';fixture.write_text(json.dumps(project),encoding='utf8')
with (ROOT/'artifacts/healthbars-fixture-export.log').open('w',encoding='utf8') as log:subprocess.run(['node',str(ROOT.parent/'engine-comparison/tools/export_gdevelop.cjs'),str(fixture),str(EXPORT),'Platon_Kenney_C_Sombras'],cwd=ROOT,check=True,stdout=log,stderr=subprocess.STDOUT)

class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def ev(x):return page.evaluate('(()=>{let s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
 def wait(x):page.wait_for_function('(()=>{let s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=15000)
 try:
  page.goto(f'http://127.0.0.1:{srv.server_port}');page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)');wait('s?.getName()==="Platon_Kenney_C_Sombras"');wait('s.getObjects("VidaRelleno").length===3');assert ev('s.getObjects("Custodio").length')==2
  widths=ev('s.getObjects("VidaRelleno").map(o=>o.getWidth()).sort((a,b)=>a-b)');assert all(abs(a-b)<.2 for a,b in zip(widths,[20,74,74])),widths;assert '1/5' in ev('s.getObjects("VidaNumero").map(o=>o.getString())');print('PASS independent health/max/width per instance',widths,flush=True)
  page.keyboard.down('d');wait('h.getX()>1000');page.keyboard.up('d');page.wait_for_timeout(170);page.screenshot(path=str(CAP/'varios-enemigos.png'))
  page.keyboard.press('h');wait('s.getObjects("VidaRelleno").filter(o=>o.isVisible()).length===2');assert ev('s.getObjects("VidaRelleno").length')==3;print('PASS zero-health instance hides only its bar',flush=True)
  page.keyboard.press('r');wait('s.getObjects("VidaRelleno").filter(o=>o.isVisible()).length===3');assert max(ev('s.getObjects("VidaRelleno").map(o=>o.getWidth())'))==100;print('PASS healing restores own maximum',flush=True)
  page.keyboard.press('x');wait('s.getObjects("Custodio").length===1');wait('s.getObjects("VidaRelleno").length===2');assert ev('s.getObjects("VidaFondo").length')==2;assert ev('s.getObjects("VidaNumero").length')==2;assert not errors,errors;print('PASS deleted owner leaves no orphan bars',flush=True)
  (CAP/'instances-validation.json').write_text(json.dumps({'multiple_instances':True,'different_maxima':True,'configurable_width':True,'zero_hides_own_bar':True,'healing':True,'orphan_cleanup':True,'errors':errors},indent=2),encoding='utf8')
 except:
  print('FAIL',ev('({enemies:s.getObjects("Custodio").map(o=>[o.getX(),o.getVariables().get("Vida").getAsNumber(),o.getVariables().get("VidaMaxima").getAsNumber()]),bars:s.getObjects("VidaRelleno").map(o=>[o.getX(),o.getWidth(),o.isVisible()])})'),errors,flush=True);page.screenshot(path=str(CAP/'instances-failure.png'));raise
 finally:b.close();srv.shutdown()
