from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,time
URL=os.environ.get('SOFIA_URL','http://127.0.0.1:4176/')
W="window.__sofiaGame.scene.getScene('World')";P="window.__sofiaGame.scene.getScene('Planet')"
errors=[];report={};Path('captures').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':1440,'height':900},has_touch=True)
 ctx.add_init_script("if(!localStorage.getItem('tiled-fixture')){localStorage.setItem('sofia-play-mode-v1','free');localStorage.setItem('sofia-universe-progress-v1',JSON.stringify({version:1,last:'plato',worlds:{plato:{introComplete:true,flags:['busqueda_linterna_iniciada'],interior:null}}}));localStorage.setItem('tiled-fixture','1')}")
 p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
 def pos():return p.evaluate(W+'.platformBody')
 def settle():p.wait_for_function(W+'.platformBody&&!'+W+'.platformBody.airborne',timeout=10000)
 def walk(x):
  s=pos();direction=1 if x>s['x'] else -1;p.keyboard.down('ArrowRight' if direction>0 else 'ArrowLeft')
  try:p.wait_for_function("v=>{const s=window.__sofiaGame.scene.getScene('World').platformBody;return (s.x-v.x)*v.d>=-5}",arg={'x':x,'d':direction},timeout=10000)
  finally:p.keyboard.up('ArrowRight' if direction>0 else 'ArrowLeft')
 def jump(x,y):
  print('jump',x,y,flush=True);p.keyboard.down('ArrowRight');p.keyboard.down('ArrowUp');p.wait_for_timeout(65);p.keyboard.up('ArrowUp')
  try:p.wait_for_function("x=>window.__sofiaGame.scene.getScene('World').platformBody.x>=x-5",arg=x,timeout=6000)
  finally:p.keyboard.up('ArrowRight')
  settle();assert abs(pos()['y']-y)<2,(x,y,pos());p.wait_for_timeout(350)
 def click_item(scene,id,planet=False):
  q=p.evaluate("args=>{const s=window.__sofiaGame.scene.getScene(args.scene),c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),o=args.planet?s.hotspots.get(args.id):s.propViews.find(v=>v.id===args.id&&v.obj.type==='Zone').obj,a=o.getCenter(),v=c.matrix.transformPoint(a.x-c.scrollX,a.y-c.scrollY);return {x:r.left+v.x*r.width/s.scale.width,y:r.top+v.y*r.height/s.scale.height}}",{'scene':scene,'id':id,'planet':planet})
  p.mouse.click(q['x'],q['y'])
 def close_dialogues():
  for _ in range(30):
   if not p.locator('#veil.world-dialog.visible').count():return
   buttons=p.locator('#panel button:not([hidden])')
   if buttons.count()>1:buttons.first.click()
   else:p.keyboard.press('Enter')
   p.wait_for_timeout(60)
 p.goto(URL,wait_until='domcontentloaded',timeout=120000);p.wait_for_function("window.__sofiaGame?.scene.getScene('Planet')?.player?.active",timeout=120000)
 p.locator('[data-action="continue-mode"]').click();p.wait_for_timeout(600);p.locator('#planet-view').click();p.wait_for_timeout(1200);click_item('Planet','cave',True)
 p.wait_for_function(W+'.sys.isActive()&&'+W+'.platformBody',timeout=60000);initial=pos()['y'];settle();report['fall']={'initial':initial,'landing':pos()['y']};assert pos()['y']==1536 and initial<600,report
 p.wait_for_timeout(300);close_dialogues();walk(600);jump(752,1394);walk(866);jump(1090,1266);walk(1130);click_item('World','lampara-sofia');p.wait_for_timeout(400)
 assert not p.evaluate(W+".propViews.some(v=>v.id==='lampara-sofia')")
 p.keyboard.press('l');p.wait_for_timeout(200);p.keyboard.down('ArrowRight')
 p.wait_for_function(W+".dataDef.tilemap.src.includes('prisioneros.tmj')",timeout=20000);p.keyboard.up('ArrowRight');report['lampThenWalkToB']=True
 p.goto(URL+'#/edicion?world=plato&scene=ascenso',wait_until='domcontentloaded');p.wait_for_function("window.__sofiaGame?.scene.getScene('World')?.dataDef?.tilemap?.src.includes('ascenso.tmj')&&!!document.querySelector('#core-test-scene')",timeout=60000)
 p.locator('#core-test-flags').evaluate("e=>{for(let x=e.parentElement;x;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true}");p.locator('#core-test-flags').fill('prisionero_liberado,primer_ascenso_completado');p.locator('#core-test-scene').click();p.wait_for_timeout(200)
 for launch,x,y in [(232,448,1202),(550,768,1074),(870,1088,946),(1190,1408,818),(1510,1728,690),(1830,2048,562),(2150,2370,448)]:walk(launch);jump(x,y)
 p.wait_for_timeout(6000);report['ascent']={'hero':pos(),'follower':p.evaluate(W+'.followerBody'),'cameraY':p.evaluate(W+'.cameras.main.scrollY')};assert report['ascent']['follower']['y']<650,report['ascent']
 p.screenshot(path='captures/tiled-ascenso-jugado.png')
 p.keyboard.down('ArrowRight');p.wait_for_function(W+".dataDef.tilemap.src.includes('salida.tmj')",timeout=10000);p.keyboard.up('ArrowRight');report['walkToE']=True;p.wait_for_timeout(900);close_dialogues();settle()
 p.keyboard.down('ArrowLeft');p.wait_for_function(W+".dataDef.tilemap.src.includes('ascenso.tmj')",timeout=15000);p.keyboard.up('ArrowLeft');p.wait_for_timeout(300);assert pos()['y']<600,pos();report['returnFromEAtTop']=True
 p.set_viewport_size({'width':932,'height':430});p.wait_for_timeout(350)
 r=p.locator('canvas').bounding_box();tx=r['x']+r['width']*.45;ty=r['y']+r['height']*.55;cdp=ctx.new_cdp_session(p)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':tx,'y':ty}]});p.wait_for_timeout(50)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':tx,'y':ty-75}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 p.wait_for_function(W+'.platformBody.airborne',timeout=3000);report['mobileSwipeJump']=True;settle();p.screenshot(path='captures/tiled-movil-recorrido.png')
 assert not errors,errors;report['errors']=errors;report['physicalPhone']=False;Path('captures/tiled-caverna-validacion.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report),flush=True);b.close()
