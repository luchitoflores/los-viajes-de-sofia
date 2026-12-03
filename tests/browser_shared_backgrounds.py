from playwright.sync_api import sync_playwright
import json, os
from pathlib import Path
errors=[];report={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox','--allow-file-access-from-files'])
 c=b.new_context(viewport={'width':1440,'height':900},has_touch=True)
 page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 print('Navegador abierto',flush=True)
 for room in ['entrada','prisioneros','fuego','ascenso','salida']:
  print('Probando '+room,flush=True)
  page.goto(os.environ.get('SOFIA_URL','http://127.0.0.1:4173/').rstrip('/')+'/#/edicion?world=plato&scene='+room,wait_until='domcontentloaded',timeout=45000)
  page.on('console',lambda m: print(m.text,flush=True) if m.type=='error' else None)
  page.wait_for_function("id=>{const s=window.__sofiaGame?.scene.getScene('World');return s?.sys.isActive()&&s.dataDef?.tilemap?.src.endsWith('/'+id+'.tmj')&&s.player?.active}",arg=room,timeout=45000)
  report[room]=page.evaluate("(()=>{const s=window.__sofiaGame.scene.getScene('World');return {background:s.backgroundView.texture.key,floor:s.dataDef.floor,playerY:s.player.y}})()")
  page.screenshot(path='captures/phaser-compartido-'+room+'.png')
 page.set_viewport_size({'width':932,'height':430});page.wait_for_timeout(500)
 page.touchscreen.tap(600,260);page.screenshot(path='captures/phaser-compartido-movil.png')
 report['errors']=errors;report['physicalPhone']=False
 assert not errors,errors
 Path('captures/fondos-compartidos-validacion.json').write_text(json.dumps(report,indent=2))
 print(json.dumps(report),flush=True);b.close()
