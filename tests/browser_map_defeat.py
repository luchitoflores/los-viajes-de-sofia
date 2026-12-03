from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
BASE=os.environ.get('SOFIA_URL','http://127.0.0.1:4179/').rstrip('/')+'/'
out=Path('captures/derrota');out.mkdir(parents=True,exist_ok=True);report={};errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
 c=b.new_context(viewport={'width':1440,'height':900});p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
 for mode in ['taller','aventura']:
  expression='window.__tiledTester.scene' if mode=='taller' else 'window.__sofiaGame.scene.getScene("World")'
  body='body' if mode=='taller' else 'platformBody';hero='hero' if mode=='taller' else 'player'
  if mode=='taller':
   p.goto(BASE+'mapas.html?map=plato/ascenso.tmj',wait_until='domcontentloaded');p.wait_for_function('window.__tiledTester?.scene?.hero?.active',timeout=90000)
  else:
   p.goto(BASE+'index.html#/edicion?world=plato&scene=ascenso',wait_until='domcontentloaded');p.wait_for_function('window.__sofiaGame?.scene.getScene("World")?.player?.active',timeout=90000);p.locator('#core-test-scene').click();p.wait_for_timeout(300)
  p.locator('canvas').click(position={'x':200,'y':200});p.keyboard.down('ArrowRight')
  p.wait_for_function(expression+'.defeat.phase==="hurt"',timeout=15000)
  hit=p.evaluate(expression+'.'+body);p.screenshot(path=str(out/(mode+'-golpe.png')))
  p.wait_for_function(expression+'.defeat.phase==="dying"',timeout=3000)
  frames=set()
  for _ in range(9):frames.add(p.evaluate(expression+'.'+hero+'.texture.key'));p.wait_for_timeout(60)
  p.wait_for_function(expression+'.defeat.phase==="hold"',timeout=3000);last=p.evaluate(expression+'.'+hero+'.texture.key');assert last=='sofia-defeat-5',last
  assert abs(p.evaluate(expression+'.'+body+'.x')-hit['x'])<1,'Se movió durante la derrota'
  p.screenshot(path=str(out/(mode+'-muerte.png')))
  p.wait_for_function(expression+'.defeat.phase==="ready"',timeout=3000);p.keyboard.up('ArrowRight');p.wait_for_timeout(120)
  returned=p.evaluate(expression+'.'+body);assert abs(returned['x']-128)<5 and returned['y']==1344,returned
  assert len(frames)>=3,frames
  report[mode]={'hurtAt':hit,'deathFrames':sorted(frames),'lastFrame':last,'returned':returned}
 assert not errors,errors;report['errors']=errors;(out/'validacion.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report),flush=True);b.close()
