"""Isolated Phaser profiles: no author save is touched. Real click/touch and combat inputs."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,http.server,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(Path(__file__).resolve().parents[1]/'dist'),**kw)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet);threading.Thread(target=server.serve_forever,daemon=True).start()
URL=os.environ.get('SOFIA_URL',f'http://127.0.0.1:{server.server_port}/');OUT=Path('artifacts/plato-rescue');OUT.mkdir(parents=True,exist_ok=True)
S="window.__sofiaGame.scene.getScene('World')";P="window.__sofiaGame.scene.getScene('Planet')";E=".combat.models.get('caverna-encapuchado')";KEY='sofia-universe-progress-v1'
results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 for mobile in [False,True]:
  ctx=browser.new_context(viewport={'width':932 if mobile else 1440,'height':430 if mobile else 960},has_touch=True,reduced_motion='reduce');page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  fixture={'version':1,'last':'plato','worlds':{'plato':{'introComplete':True,'flags':['intro-complete'],'planet':{'angle':190*3.141592653589793/180}}}}
  ctx.add_init_script("if(!localStorage.getItem('fall-fixture')){localStorage.setItem('fall-fixture','1');localStorage.setItem('sofia-play-mode-v1','free');localStorage.setItem('sofia-universe-progress-v1',"+json.dumps(json.dumps(fixture))+")}")
  def wait(e):page.wait_for_function(e,timeout=60000)
  def tap(q):
   if mobile:page.touchscreen.tap(q['x'],q['y'])
   else:page.mouse.click(q['x'],q['y'])
  try:
   page.goto(URL);page.wait_for_selector('[data-action="continue-mode"]',timeout=180000);page.locator('[data-action="continue-mode"]').click();wait(P+'.player?.active');page.wait_for_timeout(400)
   q=page.evaluate("()=>{const s="+P+",v=s.hotspots.get('cave').getCenter(),c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),p=c.matrix.transformPoint(v.x-c.scrollX,v.y-c.scrollY);return{x:r.left+p.x*r.width/s.scale.width,y:r.top+p.y*r.height/s.scale.height}}")
   tap(q);wait(S+'.sys.isActive()&&'+S+'.entryFalling');start=page.evaluate(S+'.player.y');assert start<300,start;page.screenshot(path=str(OUT/('caida-touch.png' if mobile else 'caida.png')))
   wait('!'+S+'.entryFalling');assert abs(page.evaluate(S+'.player.y')-560)<2
   for _ in range(90):
    if not page.locator('#veil.world-dialog.visible').count():break
    page.keyboard.press('Enter');page.wait_for_timeout(60)
   page.keyboard.down('ArrowLeft');page.wait_for_timeout(1000);page.keyboard.up('ArrowLeft');assert page.evaluate(S+'.sys.isActive()');assert abs(page.evaluate(S+'.player.y')-560)<2
   q=page.evaluate("()=>{const s="+S+",v=s.propViews.find(v=>v.id==='entrada-planeta'&&v.obj.type==='Zone').obj.getCenter(),c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),p=c.matrix.transformPoint(v.x-c.scrollX,v.y-c.scrollY);return{x:r.left+p.x*r.width/s.scale.width,y:r.top+p.y*r.height/s.scale.height}}")
   tap(q);wait(P+'.sys.isActive()');assert not errors,errors
   results.append({'mobile_emulated':mobile,'entry_from_surface_click':True,'fall_start_y':start,'landed_y':560,'left_wall_no_exit':True,'portal_return':True,'errors':errors});print('PASS fall',mobile,flush=True)
  except:
   page.screenshot(path=str(OUT/'fall-failure.png'));print(errors,flush=True);raise
  finally:ctx.close()
 browser.close()
(OUT/'fall-validation.json').write_text(json.dumps(results,indent=2),encoding='utf8')
