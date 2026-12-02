"""Native scene composition and grounded camera for the separate GDevelop proposal."""
from pathlib import Path
from PIL import Image
import copy
import json
import shutil
import uuid

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT.parent / 'sofia_gdevelop'
FILE = BASE / 'propuesta-platon-parallax.json'
p = json.loads(FILE.read_text(encoding='utf8'))
if any(v['name'] == 'CameraSueloY' for v in p['layouts'][0]['variables']):
    raise SystemExit('This one-time data update has already been applied; edit the native project instead.')
pack = ROOT.parent / 'tile/kenney-main/2d/New Platformer Pack/Sprites/Tiles'

def op(name, *params):
    return {'type': {'value': name}, 'parameters': list(params)}

def event(conditions, actions):
    return {'type': 'BuiltinCommonInstructions::Standard', 'conditions': conditions, 'actions': actions, 'events': []}

def resource(path):
    if not any(r['name'] == path for r in p['resources']['resources']):
        p['resources']['resources'].append({'file': path, 'name': path, 'kind': 'image', 'metadata': '', 'smoothed': True, 'userAdded': True})

def sprite(s, name, path):
    o = copy.deepcopy(next(o for o in s['objects'] if o['name'] == 'CuevaBase'))
    o['name'] = name
    o['behaviors'] = []
    o['animations'][0]['directions'][0]['sprites'][0]['image'] = path
    s['objects'].append(o)
    resource(path)

def put(s, name, x, y, w, h, z=-2, angle=0):
    i = {'name': name, 'x': x, 'y': y, 'angle': angle, 'zOrder': z, 'layer': '', 'customSize': True, 'width': w, 'height': h, 'depth': 1, 'locked': False, 'persistentUuid': str(uuid.uuid4()), 'numberProperties': [], 'stringProperties': [], 'initialVariables': []}
    s['instances'].append(i)
    return i

for s in p['layouts']:
    spawn = next(i for i in s['instances'] if i['name'] == 'Sofia')
    height = next(v['value'] for v in s['variables'] if v['name'] == 'AltoMundo')
    s['variables'].append({'name': 'CameraSueloY', 'type': 'number', 'value': max(360, min(height-360, spawn['y']-120))})
    # Grounded anchor: ordinary jumps do not move the vertical camera.
    s['events'].insert(0, event([op('PlatformBehavior::IsOnFloor', 'Sofia', 'PlatformerObject')], [op('SetNumberVariable', 'CameraSueloY', '=', 'min(Variable(AltoMundo)-360,max(360,Sofia.Y()-120))')]))
    # Follow long falls only once Sofia approaches the lower safe margin.
    s['events'].insert(1, event([op('BuiltinCommonInstructions::CompareNumbers', 'Sofia.Y()', '>', 'CameraY("",0)+220')], [op('SetNumberVariable', 'CameraSueloY', '=', 'min(Variable(AltoMundo)-360,max(360,Sofia.Y()-120))')]))
    for e in s['events']:
        for a in e.get('actions', []):
            if a['type']['value'] == 'SetCameraCenterY' and a['parameters'][3] == '""' and 'Sofia.Y()-120' in a['parameters'][2]:
                a['parameters'][2] = 'lerp(CameraY("",0),Variable(CameraSueloY),min(1,TimeDelta()*7))'
    # Snap opaque sprite bounds to actual supporting rock, instead of trusting PNG canvas edges.
    solids = [i for i in s['instances'] if i['name'].startswith('Terreno_') or i['name'] == 'TechoCueva']
    for i in s['instances']:
        if i['name'] not in ['PinchosPropuesta', 'DienteTecho']:
            continue
        o = next(o for o in s['objects'] if o['name'] == i['name'])
        im = Image.open(BASE / o['animations'][0]['directions'][0]['sprites'][0]['image'])
        box = im.getbbox()
        candidates = [t for t in solids if t['x'] <= i['x']+i['width']/2 < t['x']+t['width']]
        if not candidates or not box:
            continue
        if i['name'] == 'PinchosPropuesta':
            below = [t for t in candidates if t['y'] >= i['y']-8]
            if below:
                support = min(below, key=lambda t: abs(t['y']-(i['y']+i['height'])))
                i['y'] = support['y']-box[3]/im.height*i['height']+1
        else:
            above = [t for t in candidates if t['y']+t['height'] <= i['y']+30]
            if above:
                support = max(above, key=lambda t: t['y']+t['height'])
                i['y'] = support['y']+support['height']-box[1]/im.height*i['height']-3
    # The open exterior has no ceiling: remove floating ceiling crystals there.
    if s is p['layouts'][4]:
        s['instances'] = [i for i in s['instances'] if i['name'] not in ['Cristal', 'HaloAzul', 'DienteTecho']]

e = p['layouts'][4]
e['instances'] = [i for i in e['instances'] if i['name'] not in ['TemploExterior', 'ColumnaRuinas'] and not (i['name'].startswith('Terreno_') and i['x'] >= 1536)]
# Flat summit terrace, including the approach, temple, philosopher and return passage.
for x in range(1536, 2560, 64):
    for y in range(512, 1152, 64):
        put(e, 'Terreno_top' if y == 512 else 'Terreno_center', x, y, 64, 64, 0)
for i in e['instances']:
    if i['name'] in ['Sofia', 'PlatonPropuesta', 'PrisioneroPropuesta']:
        i['y'] = 512
    if i['name'] == 'PergaminoPropuesta':
        i['y'] = 456
# A modular classical facade entirely from the same Kenney stone tile family.
for name, source in [('TemploFuste', 'terrain_stone_vertical_middle.png'), ('TemploCapitel', 'terrain_stone_horizontal_middle.png'), ('TemploCornisa', 'terrain_stone_block_top.png'), ('TemploFrontonA', 'terrain_stone_ramp_short_a.png'), ('TemploFrontonB', 'terrain_stone_ramp_short_b.png')]:
    target = 'assets/propuesta-platon-v2/'+source
    shutil.copyfile(pack/source, BASE/target)
    sprite(e, name, target)
for x in [2048, 2144, 2240, 2336]:
    put(e, 'TemploCapitel', x-12, 480, 72, 32)
    for y in [288, 352, 416]:
        put(e, 'TemploFuste', x, y, 48, 64)
    put(e, 'TemploCapitel', x-12, 264, 72, 32)
for x in range(2016, 2400, 64):
    put(e, 'TemploCornisa', x, 232, 64, 32)
for n in range(3):
    put(e, 'TemploFrontonA', 2016+n*64, 200-n*32, 64, 64)
    put(e, 'TemploFrontonB', 2208+n*64, 136+n*32, 64, 64)
# Fallen blocks and a short column on the same terrace.
put(e, 'TemploFuste', 1740, 448, 48, 64)
put(e, 'TemploCapitel', 1728, 424, 72, 32)
put(e, 'TemploCornisa', 1856, 480, 64, 32)
FILE.write_text(json.dumps(p, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
print('Flat Kenney summit and grounded camera written', flush=True)
