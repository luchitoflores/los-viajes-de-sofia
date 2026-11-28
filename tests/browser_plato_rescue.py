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
  ctx=browser.new_context(viewport={'width':932 if mobile else 1440,'height':430 if mobile else 960},has_touch=True,reduced_motion='reduce');errors=[]
  fixture={'version':1,'last':'plato','worlds':{'plato':{'introComplete':True,'interior':'fuego','interiorX':160,'trail':[{'interior':None,'x':None},{'interior':'entrada','x':1120},{'interior':'prisioneros','x':1120}],'flags':['intro-complete','prisionero_escuchado','lampara_encendida','caverna_acceso_autorizado'],'equipment':{'lamp':{'equipped':True,'on':True}}}}}
  ctx.add_init_script("if(!localStorage.getItem('rescue-fixture')){localStorage.setItem('rescue-fixture','1');localStorage.setItem('sofia-play-mode-v1','free');localStorage.setItem('sofia-universe-progress-v1',"+json.dumps(json.dumps(fixture))+")}")
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  def wait(e,timeout=40000):page.wait_for_function(e,timeout=timeout)
  def flags():return page.evaluate("JSON.parse(localStorage.getItem('"+KEY+"')).worlds.plato.flags")
  def tapxy(q):
   if mobile:page.touchscreen.tap(q['x'],q['y'])
   else:page.mouse.click(q['x'],q['y'])
  def item(id):
   q=page.evaluate("id=>{const s="+S+",c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),v=s.propViews.find(v=>v.id===id&&v.obj.type==='Zone').obj.getCenter(),q=c.matrix.transformPoint(v.x-c.scrollX,v.y-c.scrollY);return{x:r.left+q.x*r.width/s.scale.width,y:r.top+q.y*r.height/s.scale.height}}",id);tapxy(q)
  def finish():
   for _ in range(160):
    if not page.locator('#veil.world-dialog.visible').count():return
    buttons=page.locator('#panel button:not([hidden])')
    if buttons.count():buttons.first.click()
    elif mobile:page.locator('#panel .bubble-content').tap(position={'x':25,'y':25})
    else:page.keyboard.press('Enter')
    page.wait_for_timeout(70)
   raise AssertionError('Conversation did not finish')
  try:
   page.goto(URL);page.wait_for_selector('[data-action="continue-mode"]',timeout=180000);page.locator('[data-action="continue-mode"]').click();wait(S+".sys.isActive()&&"+S+".combat?.models.has('caverna-encapuchado')")
   page.keyboard.down('ArrowRight');wait(S+'.player.x>360');page.keyboard.up('ArrowRight');page.wait_for_timeout(500);assert not page.locator('#veil.world-dialog.visible').count()
   q=page.evaluate("()=>{const s="+S+",v=s.combat.views.get('caverna-encapuchado'),c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),p=c.matrix.transformPoint(v.x-c.scrollX,v.y-70-c.scrollY);return{x:r.left+p.x*r.width/s.scale.width,y:r.top+p.y*r.height/s.scale.height}}")
   tapxy(q);page.wait_for_selector('#veil.world-dialog.visible');finish();wait(S+E+".status==='active'");assert 'sombras_comprendidas' in flags();assert 'llave_caverna_obtenida' not in flags()
   if mobile:
    for _ in range(20):
     if page.evaluate(S+E+".status")!='active':break
     page.locator('#context-weapon').tap();page.wait_for_timeout(550)
   else:
    page.keyboard.down('f');wait(S+E+".status==='defeated'");page.keyboard.up('f')
   wait(S+E+".status==='defeated'");finish();assert 'llave_caverna_obtenida' in flags();assert 'inventory:llave-caverna:owned' in flags()
   page.screenshot(path=str(OUT/('llave-touch.png' if mobile else 'llave.png')))
   page.keyboard.down('ArrowLeft');wait(S+".dataDef.name.startsWith('B ·')");page.keyboard.up('ArrowLeft');page.wait_for_timeout(400);item('prisionero-encadenado');page.wait_for_selector('#veil.world-dialog.visible');finish();assert 'prisionero_acepta' in flags();item('cadenas-prisionero');wait("JSON.parse(localStorage.getItem('"+KEY+"')).worlds.plato.flags.includes('prisionero_liberado')");finish()
   page.reload();page.wait_for_selector('[data-action="continue-mode"]');page.locator('[data-action="continue-mode"]').click();wait(S+".sys.isActive()");assert 'inventory:llave-caverna:owned' in flags();assert 'prisionero_liberado' in flags();assert not errors,errors
   results.append({'mobile_emulated':mobile,'passive_nearby_does_not_start':True,'clicked_enemy_dialogue':True,'real_combat_victory':True,'inventory_key':True,'consent_then_unlock':True,'reload':True,'errors':errors});print('PASS rescue',mobile,flush=True)
  except:
   page.screenshot(path=str(OUT/'failure.png'));print('URL',page.url,flush=True);print(errors,flush=True);raise
  finally:ctx.close()
 browser.close()
(OUT/'validation.json').write_text(json.dumps(results,indent=2),encoding='utf8')
