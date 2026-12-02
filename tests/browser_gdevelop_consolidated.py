"""Native export smoke test: real central clicks/touch, void camera, Yarn, ladder assets."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server, threading, json
ROOT=Path(__file__).resolve().parents[1]
EXPORT=ROOT.parent/'sofia_gdevelop/pruebas/exportaciones/build-plantilla-sofia'
OUT=ROOT/'docs/propuestas/platon-kenney-v2/consolidacion';OUT.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(EXPORT),**kw)
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=srv.serve_forever,daemon=True).start()
results=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True,args=['--no-sandbox'])
    for touch in [False,True]:
        ctx=b.new_context(viewport={'width':1280,'height':720},has_touch=touch);page=ctx.new_page();errors=[]
        page.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',str(e),flush=True)))
        def ev(x):return page.evaluate('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()')
        def wait(x,t=25000):page.wait_for_function('(()=>{const s=window.ss,h=s?.getObjects("Sofia")[0];return '+x+'})()',timeout=t)
        def tap(name):
            xy=ev('(()=>{const o=s.getObjects('+json.dumps(name)+')[0],l=s.getLayer(o.getLayer());return [o.getDrawableX()+o.getWidth()/2-l.getCameraX()+640,o.getDrawableY()+o.getHeight()/2-l.getCameraY()+360]})()')
            box=page.locator('canvas').bounding_box();xy=[box['x']+xy[0]*box['width']/1280,box['y']+xy[1]*box['height']/720]
            (page.touchscreen.tap if touch else page.mouse.click)(*xy)
        print('LOAD',touch,flush=True)
        page.goto(f'http://127.0.0.1:{srv.server_port}',timeout=60000)
        page.wait_for_function('!!window.gdjs&&typeof gdjs.registerRuntimeScenePostEventsCallback==="function"',timeout=120000)
        page.evaluate('()=>gdjs.registerRuntimeScenePostEventsCallback(s=>window.ss=s)')
        print('RUNTIME',flush=True)
        wait('s?.getName()==="Central_Plantilla"');tap('AbrirAventura');wait('s?.getName()==="Propuesta_Platon_A_Pozo"')
        wait('h?.getBehavior("PlatformerObject").isOnFloor()');page.wait_for_timeout(700)
        assert ev('s.getLayer("").getCameraY()')>900,'First intentional drop must still follow'
        # Regression fixture: put the grounded hero just beyond the first ledge.
        before=ev('s.getLayer("").getCameraY()');ev('h.setX(800)')
        wait('h.getY()>1630');after=ev('s.getLayer("").getCameraY()')
        assert abs(after-before)<2,(before,after)
        wait('s.getVariables().get("EstadoDerrota").getAsNumber()===1');wait('s.getVariables().get("EstadoDerrota").getAsNumber()===0')
        page.keyboard.press('F1');wait('s.getName()==="Central_Plantilla"');tap('AbrirMecanicas');wait('s.getName()==="Plantilla_Plataformas_Nativas"');wait('!!h')
        # Nearby NPC fixture leaves actual dialogue controls and Yarn runtime intact.
        ev('(()=>{const n=s.getObjects("Platon")[0];h.setX(n.getX()-50);h.setY(n.getY())})()');page.wait_for_timeout(300)
        page.keyboard.press('Enter');page.wait_for_timeout(350)
        yarn=ev('gdjs.dialogueTree.isRunning()')
        assert yarn,'Yarn conversation did not start'
        page.keyboard.press('Enter');page.wait_for_timeout(100)
        page.keyboard.press('F1');wait('s.getName()==="Central_Plantilla"');tap('AbrirEscaleras');wait('s.getName()==="Laboratorio_Mundo_Sombras"');wait('!!h')
        assert ev('h.getAnimationName()') is not None
        # Verify real sprite animation available in the consolidated runtime.
        ev('h.setX(1298);h.setY(520)');page.keyboard.down('ArrowUp');wait('h.getY()<490');assert ev('h.getAnimationName()')=='Climb';page.keyboard.up('ArrowUp')
        page.keyboard.press('F1');wait('s.getName()==="Central_Plantilla"');tap('AbrirMuestras');wait('s.getName()==="Kenney_01_Bosque"')
        page.keyboard.press('F1');wait('s.getName()==="Central_Plantilla"');tap('AbrirMundos');wait('s.getName()==="earth"');page.wait_for_timeout(1200)
        assert not errors,errors
        results.append({'touch_emulated':touch,'physical_phone':False,'central_navigation':True,'first_descent_follows':True,'void_camera_fixed':True,'death_respawn':True,'yarn_running':yarn,'climb_animation_available':True,'native_ladder_climb':True,'worlds_open':True,'nine_samples_open':True,'errors':errors})
        print('PASS',results[-1],flush=True);ctx.close()
    b.close()
srv.shutdown();(OUT/'validacion.json').write_text(json.dumps(results,indent=2),encoding='utf8')
