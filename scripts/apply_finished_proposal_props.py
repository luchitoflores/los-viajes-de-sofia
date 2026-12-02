"""Install finished decorative resources and align the D/E walking passage."""
from pathlib import Path
from PIL import Image
import copy
import json
import uuid

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT.parent / 'sofia_gdevelop'
FILE = BASE / 'propuesta-platon-parallax.json'
p = json.loads(FILE.read_text(encoding='utf8'))

def prop(s, name, image):
    s['objects'] = [o for o in s['objects'] if o['name'] != name]
    o = copy.deepcopy(next(o for o in s['objects'] if o['name'] == 'CuevaBase'))
    o['name'] = name
    o['behaviors'] = []
    o['variables'] = []
    o['animations'][0]['directions'][0]['sprites'][0]['image'] = image
    s['objects'].append(o)
    if not any(r['name'] == image for r in p['resources']['resources']):
        p['resources']['resources'].append({'file': image, 'name': image, 'kind': 'image', 'metadata': '', 'smoothed': True, 'userAdded': True})

def put(s, name, x, y, w, h, z=0):
    s['instances'].append({'name': name, 'x': x, 'y': y, 'angle': 0, 'zOrder': z, 'layer': '', 'customSize': True, 'width': w, 'height': h, 'depth': 1, 'locked': False, 'persistentUuid': str(uuid.uuid4()), 'numberProperties': [], 'stringProperties': [], 'initialVariables': []})

def grounded_prop(s, name, image, left, feet, visible_width, z=-2):
    # Only measure alpha; preserve the generated PNG unchanged.
    im = Image.open(BASE/image)
    box = im.getchannel('A').point(lambda value: 255 if value > 200 else 0).getbbox()
    scale = visible_width/(box[2]-box[0])
    put(s, name, left-box[0]*scale, feet-box[3]*scale, im.width*scale, im.height*scale, z)

d, e = p['layouts'][3:]
e['instances'] = [i for i in e['instances'] if not (i['name'].startswith('Terreno_') or i['name'].startswith('Templo') or i['name'] in ['ColumnaRuinas', 'TemploAteneaTerminado', 'RegresoCaverna', 'RocaRedonda', 'TechoCueva', 'DienteTecho'])]
for x in range(0, 2560, 64):
    for y in range(448, 1152, 64):
        put(e, 'Terreno_top' if y == 448 else 'Terreno_center', x, y, 64, 64)
for i in e['instances']:
    if i['name'] == 'Sofia':
        i.update(x=96, y=448)
    elif i['name'] == 'PlatonPropuesta':
        i.update(x=1160, y=448)
    elif i['name'] == 'CompaneroEscala':
        i.update(x=1580, y=448)
    elif i['name'] == 'PergaminoPropuesta':
        i.update(x=1480, y=392)
for v in e['variables']:
    if v['name'] == 'CameraSueloY':
        v['value'] = 360
temple = 'assets/propuesta-platon-v2/templo-atenea-marmol-v2.png'
prop(e, 'TemploAteneaTerminado', temple)
grounded_prop(e, 'TemploAteneaTerminado', temple, 810, 448, 620)

# One complete cluster per object, replacing independently scattered gems.
crystals = 'assets/propuesta-platon-v2/cristales-grupo-v1.png'
for s in p['layouts'][:4]:
    s['instances'] = [i for i in s['instances'] if i['name'] not in ['Cristal', 'GrupoCristalesTerminado', 'HaloAzul']]
    prop(s, 'GrupoCristalesTerminado', crystals)
    caps = sorted([i for i in s['instances'] if i['name'] == 'Terreno_top' and i['y'] >= 448], key=lambda i: i['x'])
    # Embed clusters in the vertical stone face, clear of the walking surface.
    for t in caps[5::12]:
        grounded_prop(s, 'GrupoCristalesTerminado', crystals, t['x']+5, t['y']+62, 58, 3)

# Remove the unrelated column standing at the opening.
d['instances'] = [i for i in d['instances'] if i['name'] != 'ColumnaDelUmbral']
def walk_events(events, scene):
    for event in events:
        for condition in event.get('conditions', []):
            args = condition.get('parameters', [])
            if args[:2] == ['Sofia.X()', '>'] and scene is d and args[2] == '2470':
                args[2] = '2520'
            if args[:2] == ['Sofia.X()', '<'] and scene is e and args[2] == '1640':
                args[2] = '32'
        if any(c.get('parameters', [])[:1] == ['PropuestaRegresoExterior'] for c in event.get('conditions', [])) and scene is d:
            for a in event.get('actions', []):
                if a['type']['value'] == 'SetX' and a['parameters'][0] == 'Sofia':
                    a['parameters'][2] = '2480'
            event['actions'].append({'type': {'value': 'FlipX'}, 'parameters': ['Sofia', 'yes']})
        # A fall on the exterior returns to the visible entrance, not its old stairs.
        if scene is e:
            for a in event.get('actions', []):
                if a['type']['value'] == 'SetX' and a['parameters'] == ['Sofia', '=', '2050']:
                    a['parameters'][2] = '96'
                if a['type']['value'] == 'SetY' and a['parameters'] == ['Sofia', '=', '448']:
                    a['parameters'][2] = '448'
        walk_events(event.get('events', []), scene)
walk_events(d['events'], d)
walk_events(e['events'], e)

# Label the actual return edge in the world, outside the character's path.
e['objects'] = [o for o in e['objects'] if o['name'] != 'RegresoCaverna']
label = copy.deepcopy(next(o for o in e['objects'] if o['name'] == 'Mensaje'))
label['name'] = 'RegresoCaverna'
label['string'] = label['content']['text'] = '← Caverna'
e['objects'].append(label)
put(e, label['name'], 24, 300, 200, 32, 4)

FILE.write_text(json.dumps(p, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
print('Finished props installed. D right edge <-> E left edge, both at ground Y=448.', flush=True)
