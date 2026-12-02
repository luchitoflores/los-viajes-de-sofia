"""Native GDevelop climb animation regression: real keyboard controls and emulated touch portal.
Export plantilla-plataformas.json with the cave as starting scene, then set GDEVELOP_EXPORT_DIR.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,http.server,threading
ROOT=Path(__file__).resolve().parents[1];EXPORT=Path(os.environ.get('GDEVELOP_EXPORT_DIR',ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-textures'));CAP=ROOT/'artifacts/gdevelop-textures';CAP.mkdir(parents=True,exist_ok=True)
if not (EXPORT/'index.html').exists():raise SystemExit('Define GDEVELOP_EXPORT_DIR con la exportación nativa de Laboratorio_Mundo_Sombras.')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet);threading.Thread(target=server.serve_forever,daemon=True).start();results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 for touch in [False,True]:
  ctx=browser.new_context(viewport={'width':932 if touch else 1280,'height':430 if touch else 720},has_touch=touch);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def ev(e):return page.evaluate('()=>{const s=window.__nativeScene,h=s.getObjects("Sofia")[0];return '+e+'}')
  def wait(e,timeout=40000):page.wait_for_function('()=>{const s=window.__nativeScene;if(!s)return false;const h=s.getObjects("Sofia")[0];return '+e+'}',timeout=timeout)
  def tap(name):
   xy=ev('(()=>{const o=s.getObjects('+json.dumps(name)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()');b=page.locator('canvas').bounding_box();x=b['x']+xy[0]*b['width']/1280;y=b['y']+xy[1]*b['height']/720
   if touch:
    c=ctx.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});page.wait_for_timeout(100);c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
   else:page.mouse.click(x,y)
   page.wait_for_timeout(180)
  try:
   page.goto(f'http://127.0.0.1:{server.server_port}/');page.wait_for_function('!!window.gdjs && typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000);page.evaluate('()=>{gdjs.registerRuntimeScenePostEventsCallback(function(s){window.__nativeScene=s})}');wait('h&&h.getBehavior("PlatformerObject").isOnFloor()',120000)
   for theme in ['Caverna','Exterior','Rio','Sombras','Fuego']:
    wait('s.getName()==='+json.dumps('Laboratorio_Texturas_'+theme));page.screenshot(path=str(CAP/(theme+('-touch' if touch else '')+'.png')));tap('TemaSiguiente')
   wait('s.getName()==="Laboratorio_Planeta_Texturas"');initial=ev('[h.getX(),h.getY()]');page.keyboard.down('ArrowRight');page.wait_for_timeout(700);page.keyboard.up('ArrowRight');assert ev('[h.getX(),h.getY()]')!=initial
   for k in range(4):tap('MaterialPlaneta'+str(k));assert ev('s.getObjects("Planeta")[0].getAnimation()')==k
   page.screenshot(path=str(CAP/('planeta-touch.png' if touch else 'planeta.png')));tap('CatalogoMateriales');wait('s.getName()==="Catalogo_Texturas"')
   page.keyboard.down('ArrowDown');page.wait_for_timeout(500);page.keyboard.up('ArrowDown');assert ev('s.getLayer("").getCameraY()')>400
   page.screenshot(path=str(CAP/('catalogo-touch.png' if touch else 'catalogo.png')));tap('VolverLab');wait('s.getName()==="Laboratorio_Texturas_Caverna"');wait('h.getBehavior("PlatformerObject").isOnFloor()')
   page.keyboard.down('d');wait('h.getX()>300');
   if touch:tap('Saltar')
   else:page.keyboard.down('Space')
   wait('h.getX()>580');page.keyboard.up('d');page.keyboard.up('Space');wait('h.getBehavior("PlatformerObject").isOnFloor()');assert ev('h.getY()')<580
   page.keyboard.down('d');wait('h.getX()>965');page.keyboard.up('d');wait('h.getY()>800&&h.getBehavior("PlatformerObject").isOnFloor()');page.keyboard.down('d');wait('h.getX()>1130');page.keyboard.up('d');wait('h.getY()>1190&&h.getBehavior("PlatformerObject").isOnFloor()');page.keyboard.down('d');wait('h.getX()>1705');page.keyboard.up('d');page.wait_for_timeout(250);page.keyboard.down('ArrowUp');wait('h.getY()<510');assert ev('h.getAnimation()')==2;page.keyboard.up('ArrowUp');page.keyboard.down('d');wait('h.getX()>2160');page.keyboard.up('d');page.wait_for_timeout(300);page.keyboard.press('Enter');wait('s.getName()==="Plantilla_Planeta_Circular"');tap('LabTexturas');wait('s.getName()==="Laboratorio_Texturas_Caverna"');assert not errors,errors
   results.append({'touch_emulated':touch,'physical_phone':False,'five_themes':True,'four_circular_materials':True,'radial_movement':True,'catalog_navigation':True,'real_jump_collision_fall_climb_portal':True,'main_menu_link':True,'errors':errors});print('PASS textures',touch,flush=True)
  except:
   print('STATE',ev('({scene:s.getName(),hero:h?[h.getX(),h.getY()]:null})'),flush=True);print(errors,flush=True);page.screenshot(path=str(CAP/'failure.png'));raise
  finally:ctx.close()
 browser.close()
server.shutdown();(CAP/'validation.json').write_text(json.dumps(results,indent=2),encoding='utf8');print(results)
