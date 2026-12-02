"""Corrección acotada de la propuesta; no modifica la aventura canónica."""
from pathlib import Path
import copy
import json
import uuid

ROOT = Path(__file__).resolve().parents[1]
path = ROOT / 'public/lab/gdevelop/propuesta-platon-parallax.json'
p = json.loads(path.read_text(encoding='utf8'))

def instruction(name, *params):
    return {'type': {'value': name}, 'parameters': list(params)}

def event(conditions, actions):
    return {'type': 'BuiltinCommonInstructions::Standard', 'conditions': conditions, 'actions': actions, 'events': []}

def text(name, value):
    return instruction('TextContainerCapability::TextContainerBehavior::SetValue', name, 'Text', '=', json.dumps(value, ensure_ascii=False))

for name in ['PropuestaLinternaRecogida', 'PropuestaPergaminoRecogido']:
    if not any(v['name'] == name for v in p['variables']):
        p['variables'].append({'name': name, 'type': 'number', 'value': 0})

for index, s in enumerate(p['layouts']):
    # Remove the incompatible foreground entirely, retaining all three background planes.
    s['instances'] = [i for i in s['instances'] if i['name'] not in ['MarcoCercano', 'SalidaPropuestaTexto']]
    s['objects'] = [o for o in s['objects'] if o['name'] != 'SalidaPropuestaTexto']
    s['events'] = [e for e in s['events'] if e.get('name') != 'INTERACCIONES Y PASOS DE LA PROPUESTA']
    for o in s['objects']:
        if o['name'] == 'Mensaje':
            value = 'Camina a la derecha para avanzar. Enter o clic recoge objetos cercanos. O: vista general.'
            o['string'] = value
            o['content']['text'] = value
    # World-space sign: fixed to the playable layer, not another parallax plane.
    sign = copy.deepcopy(next(o for o in s['objects'] if o['name'] == 'Mensaje'))
    sign['name'] = 'SalidaPropuestaTexto'
    value = 'Salida hacia la luz →' if index == 3 else ('Fin de la propuesta' if index == 4 else 'Siguiente sala →')
    sign['string'] = sign['content']['text'] = value
    s['objects'].append(sign)
    feet = [1536, 832, 832, 448, 448][index]
    s['instances'].append({'name': sign['name'], 'x': 2250, 'y': feet-145, 'angle': 0, 'zOrder': 40, 'layer': '', 'customSize': True, 'width': 300, 'height': 45, 'depth': 1, 'locked': False, 'persistentUuid': str(uuid.uuid4()), 'numberProperties': [], 'stringProperties': [], 'initialVariables': []})
    events = []
    if index < 3:
        events.append(event([instruction('BuiltinCommonInstructions::CompareNumbers', 'Sofia.X()', '>', '2470')], [instruction('Scene', '', json.dumps(p['layouts'][index+1]['name']), 'yes')]))
    collectibles = []
    if index == 0:
        collectibles.append(('LinternaPropuesta', 'PropuestaLinternaRecogida', 'linterna'))
    if index == 4:
        candidates = [i['name'] for i in s['instances'] if 'Pergamino' in i['name']]
        if candidates:
            collectibles.append((candidates[0], 'PropuestaPergaminoRecogido', 'pergamino'))
    for obj, flag, label in collectibles:
        available = instruction('NumberVariable', flag, '=', '0')
        near = instruction('BuiltinCommonInstructions::CompareNumbers', f'DistanceBetweenPositions(Sofia.X(),Sofia.Y()-35,{obj}.CenterX(),{obj}.CenterY())', '<', '115')
        events.append(event([available, near], [text('Mensaje', f'Enter o clic en el objeto para recoger la {label}.' if label == 'linterna' else 'Enter o clic para recoger el pergamino.')]))
        actions = [instruction('SetNumberVariable', flag, '=', '1'), instruction('Delete', obj, ''), text('Mensaje', f'{label.capitalize()} recogida. Continúa hacia la derecha.')]
        events.append(event([available, near, instruction('KeyReleased', '', 'Return')], actions))
        events.append(event([available, near, instruction('IsCursorOnObject', obj, '', 'yes', ''), instruction('MouseButtonFromTextReleased', '', '"Left"')], copy.deepcopy(actions)))
        events.append(event([instruction('NumberVariable', flag, '=', '1')], [instruction('Delete', obj, '')]))
    s['events'].append({'type': 'BuiltinCommonInstructions::Group', 'name': 'INTERACCIONES Y PASOS DE LA PROPUESTA', 'events': events})

path.write_text(json.dumps(p, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
print('Updated proposal only: pickups, automatic passages, foreground removed')
