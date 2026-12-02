"""Redistribute the separate native GDevelop proposal using the author's five sketches.

Existing controls, images, interaction events and canonical adventure are preserved.
"""
from pathlib import Path
from PIL import Image
import copy
import hashlib
import json
import shutil
import uuid

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT.parent/'sofia_gdevelop'
FILE = BASE/'propuesta-platon-parallax.json'
CANON = BASE/'kenney-5-niveles.json'
canonical_hash = hashlib.sha256(CANON.read_bytes()).hexdigest()
p = json.loads(FILE.read_text(encoding='utf8'))
approved = [BASE/'assets/propuesta-platon-v2'/n for n in ['templo-atenea-marmol-v2.png', 'cristales-grupo-v1.png']]
hashes = [hashlib.sha256(f.read_bytes()).hexdigest() for f in approved]
backup = ROOT/'artifacts/propuesta-before-hand-mockups.json'
if not backup.exists():
    backup.write_bytes(FILE.read_bytes())

def put(s, name, x, y, w=64, h=64, z=10, layer=''):
    item = {'name': name, 'x': x, 'y': y, 'angle': 0, 'zOrder': z, 'layer': layer, 'customSize': True, 'width': w, 'height': h, 'depth': 1, 'locked': False, 'persistentUuid': str(uuid.uuid4()), 'numberProperties': [], 'stringProperties': [], 'initialVariables': []}
    s['instances'].append(item)
    return item

def graphic(s, name, image, platform=False):
    s['objects'] = [o for o in s['objects'] if o['name'] != name]
    obj = copy.deepcopy(next(o for o in s['objects'] if o['name'] == ('Terreno_top' if platform else 'CuevaBase')))
    obj['name'] = name
    if not platform:
        obj['behaviors'] = []
    obj['animations'][0]['directions'][0]['sprites'][0]['image'] = image
    s['objects'].append(obj)
    if not any(r['name'] == image for r in p['resources']['resources']):
        p['resources']['resources'].append({'file': image, 'name': image, 'kind': 'image', 'metadata': '', 'smoothed': True, 'userAdded': True})
    return obj

def grounded(s, name, left, feet, width, z=15):
    obj = next(o for o in s['objects'] if o['name'] == name)
    frame = obj['animations'][0]['directions'][0]['sprites'][0]
    im = Image.open(BASE/frame['image']).convert('RGBA')
    box = im.getchannel('A').point(lambda a: 255 if a > 200 else 0).getbbox()
    scale = width/(box[2]-box[0])
    # Respect existing origins, including the normalized foot origin of the soldier figurine.
    origin = frame.get('originPoint', {'x':0,'y':0})
    return put(s, name, left+(origin['x']-box[0])*scale, feet+(origin['y']-box[3])*scale, im.width*scale, im.height*scale, z)

def floor(s, x, y, count, height):
    for col in range(count):
        for row in range(y, height, 64):
            put(s, 'Terreno_top' if row == y else 'Terreno_center', x+col*64, row)

def roof(s, heights):
    for col, rows in enumerate(heights):
        for row in range(rows):
            put(s, 'TechoCueva' if row == rows-1 else 'Terreno_center', col*64, row*64)
        if rows and col % 7 == 1:
            put(s, 'DienteTecho', col*64+8, rows*64-4, 48, 60, 12)

def ledge(s, x, y, count):
    for k in range(count):
        put(s, 'Repisa_'+('left' if k == 0 else 'right' if k == count-1 else 'middle'), x+k*64, y-14)

def move(s, name, **values):
    for i in s['instances']:
        if i['name'] == name:
            i.update(values)

def walk_events(events):
    for e in events:
        yield e
        yield from walk_events(e.get('events', []))

def reset_spawn(s, x, y):
    move(s, 'Sofia', x=x, y=y)
    for v in s['variables']:
        if v['name'] == 'CameraSueloY':
            height = next(t['value'] for t in s['variables'] if t['name'] == 'AltoMundo')
            v['value'] = max(360, min(height-360, y-120))
    for e in walk_events(s['events']):
        reset = any(c['type']['value'] == 'CollisionNP' and 'PinchosPropuesta' in c['parameters'] or c.get('parameters', [])[:2] == ['Sofia.Y()', '>'] for c in e.get('conditions', []))
        if reset:
            for a in e.get('actions', []):
                if a['type']['value'] in ['SetX', 'SetY'] and a['parameters'][0] == 'Sofia':
                    a['parameters'][2] = str(x if a['type']['value'] == 'SetX' else y)

for index, s in enumerate(p['layouts']):
    remove = {'TechoCueva', 'DienteTecho', 'RocaRedonda', 'GrupoCristalesTerminado', 'PinchosPropuesta', 'MontanasMockup', 'PinoMockup', 'PedestalFiguras', 'RampaExterior'}
    s['instances'] = [i for i in s['instances'] if not (i['name'].startswith('Terreno_') or i['name'].startswith('Repisa_') or i['name'] in remove)]
    s['events'] = [e for e in s['events'] if e.get('name') != 'MOCKUP - rampa exterior']
    height = next(v['value'] for v in s['variables'] if v['name'] == 'AltoMundo')
    if index == 0:
        roof(s, [18]*2+[0]*6+[13]*7+[10]*8+[12]*8+[15]*9)
        floor(s, 0, 1536, 10, height)
        floor(s, 960, 1472, 3, height)
        floor(s, 1408, 1536, 18, height)
        ledge(s, 640, 1408, 4)
        ledge(s, 1024, 1280, 4)
        ledge(s, 1408, 1408, 3)
        put(s, 'PinchosPropuesta', 992, 1440, 96, 32)
        move(s, 'LinternaPropuesta', x=1130, y=1240)
        reset_spawn(s, 320, 32)
        # Reset at the safe landing rather than repeating the long initial drop.
        for e in walk_events(s['events']):
            if any(c['type']['value'] == 'CollisionNP' and 'PinchosPropuesta' in c['parameters'] or c.get('parameters', [])[:2] == ['Sofia.Y()', '>'] for c in e.get('conditions', [])):
                for a in e.get('actions', []):
                    if a['type']['value'] == 'SetY' and a['parameters'][0] == 'Sofia': a['parameters'][2] = '1536'
    elif index in [1, 2]:
        floor(s, 0, 832, 20, height)
        roof(s, [9]*2+[7]*2+[4]*12+[5]*2+[8]*2)
        for v in s['variables']:
            if v['name'] == 'AnchoMundo': v['value'] = 1280
        for event in walk_events(s['events']):
            for c in event.get('conditions', []):
                if c.get('parameters', []) == ['Sofia.X()', '>', '2470']: c['parameters'][2] = '1230'
                if c.get('parameters', []) == ['Sofia.X()', '>', '2536']: c['parameters'][2] = '1256'
            for a in event.get('actions', []):
                if a['type']['value'] == 'SetX' and a['parameters'] == ['Sofia', '=', '2536']: a['parameters'][2] = '1256'
                if a['type']['value'] == 'SetCameraCenterX' and a['parameters'][2] == '1280.0' and a['parameters'][3] == '""': a['parameters'][2] = '640'
        move(s, 'SalidaPropuestaTexto', x=1030, y=685)
        reset_spawn(s, 96, 832)
        if index == 1:
            if not any(o['name'] == 'PrisioneroPropuesta6' for o in s['objects']):
                o = copy.deepcopy(next(o for o in s['objects'] if o['name'] == 'PrisioneroPropuesta4'))
                o['name'] = 'PrisioneroPropuesta6'; s['objects'].append(o)
            s['instances'] = [i for i in s['instances'] if i['name'] != 'PrisioneroPropuesta6']
            put(s, 'PrisioneroPropuesta6', 910, 832, 104, 117, 30)
            for name, x in [('PrisioneroPropuesta0', 430), ('PrisioneroPropuesta2', 590), ('PrisioneroPropuesta4', 750)]:
                move(s, name, x=x, y=832)
            shadows = [('SombraCaballo', 370, 530, 185, 140), ('SombraJarron', 670, 540, 110, 128), ('SombraSoldado', 900, 500, 100, 170)]
            move(s, 'HaloCalido', x=280, y=470, width=850, height=370)
        else:
            graphic(s, 'PedestalFiguras', 'assets/kenney/tiles/terrain_stone_vertical_middle.png') if (BASE/'assets/kenney/tiles/terrain_stone_vertical_middle.png').exists() else graphic(s, 'PedestalFiguras', 'assets/kenney/tiles/terrain_stone_block_center.png')
            for name, x, width in [('FiguraCaballo', 315, 128), ('FiguraVasija', 510, 80), ('FiguraSoldado', 675, 58)]:
                s['instances'] = [i for i in s['instances'] if i['name'] != name]
                grounded(s, name, x, 704, width, 10)
                put(s, 'PedestalFiguras', x+width/2-16, 704, 32, 128, 5)
            shadows = [('SombraCaballo', 280, 500, 185, 140), ('SombraJarron', 500, 510, 120, 128), ('SombraSoldado', 670, 490, 100, 170)]
            s['instances'] = [i for i in s['instances'] if i['name'] != 'Fuego']
            grounded(s, 'Fuego', 905, 832, 75, 10)
            move(s, 'CustodioPropuesta', x=1110, y=832)
            for n, i in enumerate([i for i in s['instances'] if i['name'] == 'HaloCalido']):
                i.update(x=730 if n == 0 else 210, y=470, width=520, height=370)
        for name, x, y, w, h in shadows:
            move(s, name, x=x, y=y, width=w, height=h)
            for event in walk_events(s['events']):
                for a in event.get('actions', []):
                    if a['type']['value'] == 'SetX' and a['parameters'][0] == name:
                        a['parameters'][2] = f'{x}+12*sin(TimeFromStart()*.6)'
    elif index == 3:
        move(s, 'CieloDelUmbral', x=2304, y=0, width=256, height=448)
        roof(s, [12]*6+[8]*6+[6]*10+[4]*10+[0]*8)
        floor(s, 0, 1472, 40, height)
        floor(s, 0, 1344, 4, height)
        for x, y in [(384, 1216), (704, 1088), (1024, 960), (1344, 832), (1664, 704), (1984, 576)]:
            ledge(s, x, y, 3)
        for x, y in [(1088, 1216), (1792, 960)]: ledge(s, x, y, 2)
        floor(s, 2304, 448, 4, height)
        for x in [576, 1088, 1664, 2112]: put(s, 'PinchosPropuesta', x, 1440, 128, 32)
        reset_spawn(s, 128, 1344)
        for event in walk_events(s['events']):
            for c in event.get('conditions', []):
                if c.get('parameters', [])[:2] == ['Sofia.Y()', '>'] and any(a['type']['value'] == 'SetY' and a['parameters'][0] == 'Sofia' for a in event.get('actions', [])):
                    c['parameters'][2] = str(height+50)
    else:
        # The cave edge stays at Y=448; a visible slope leads to the temple terrace.
        floor(s, 0, 448, 13, height)
        floor(s, 896, 384, 26, height)
        for row in range(448, height, 64): put(s, 'Terreno_center', 832, row)
        path = 'assets/propuesta-platon-v2/terrain_stone_ramp_short_b.png'
        shutil.copyfile(ROOT.parent/'tile/kenney-main/2d/New Platformer Pack/Sprites/Tiles/terrain_stone_ramp_short_b.png', BASE/path)
        obj = graphic(s, 'RampaExterior', path, True)
        obj['animations'][0]['directions'][0]['sprites'][0]['customCollisionMask'] = [[{'x':0,'y':0},{'x':64,'y':64},{'x':0,'y':64}]]
        put(s, 'RampaExterior', 832, 384)
        s['events'].append({'type':'BuiltinCommonInstructions::Group','name':'MOCKUP - rampa exterior','events':[{'type':'BuiltinCommonInstructions::Standard','conditions':[],'actions':[{'type':{'value':'FlipX'},'parameters':['RampaExterior','yes']}],'events':[]}]})
        for name, source in [('MontanasMockup', 'Background Elements/Flat/pointy_mountains.png'), ('PinoMockup', 'Background Elements Remastered/treePine.png')]:
            target = 'assets/propuesta-platon-v2/'+Path(source).name
            shutil.copyfile(ROOT.parent/'tile/kenney-main/2d'/source, BASE/target)
            graphic(s, name, target)
        s['instances'] = [i for i in s['instances'] if i['name'] not in ['CuevaMedia','CuevaCercana','TemploAteneaTerminado']]
        for x in [-1280,0,1280,2560]: put(s, 'MontanasMockup', x, 130, 1280, 310, -12, 'FondoMedio')
        for x, feet, width in [(400,448,170),(650,448,130),(1190,384,180)]: grounded(s, 'PinoMockup', x, feet, width, -2)
        grounded(s, 'TemploAteneaTerminado', 1960, 384, 420, -2)
        move(s, 'PlatonPropuesta', x=1800, y=384)
        move(s, 'CompaneroEscala', x=1520, y=384)
        move(s, 'PergaminoPropuesta', x=2400, y=328)
        reset_spawn(s, 96, 448)
    if index < 4:
        # Small approved crystal groups embedded in rock, never obstructing landings.
        caps = [i for i in s['instances'] if i['name'] == 'Terreno_top']
        for t in caps[6::15]: grounded(s, 'GrupoCristalesTerminado', t['x']+4, t['y']+61, 58, 13)
    s['objectsGroups'] = [{'name':'SolidosParaCabeza','objects':[{'name':o['name']} for o in s['objects'] if any(b.get('platformType') == 'NormalPlatform' for b in o.get('behaviors', []))]}]
    s['objectsFolderStructure'] = {'folderName':'__ROOT','children':[{'folderName':'Escena y recursos conservados','children':[{'objectName':o['name']} for o in s['objects']]}]}

FILE.write_text(json.dumps(p, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
assert hashlib.sha256(CANON.read_bytes()).hexdigest() == canonical_hash
assert [hashlib.sha256(f.read_bytes()).hexdigest() for f in approved] == hashes
print('Five hand-mockup layouts applied; canonical adventure and approved artwork unchanged.', flush=True)
