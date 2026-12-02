"""Initialize the native camera at the real room entry before interpolation starts."""
from pathlib import Path
import json

def apply(project):
    for scene in project['layouts']:
        scene['variables'] = [v for v in scene['variables'] if v['name'] != 'CameraEntradaLista']
        scene['variables'].append({'name': 'CameraEntradaLista', 'type': 'number', 'value': 0})
        scene['events'] = [e for e in scene['events'] if e.get('name') != 'CAMARA - entrada sin barrido']
        def op(name, *args):
            return {'type': {'value': name}, 'parameters': list(args)}
        # Keep return-position events before this block. Both start position and
        # returning from E must be resolved before computing the initial camera.
        index = next(i for i, e in enumerate(scene['events']) if any(a['type']['value'] == 'ZoomCamera' for a in e.get('actions', [])))
        scene['events'].insert(index, {
            'type': 'BuiltinCommonInstructions::Group',
            'name': 'CAMARA - entrada sin barrido',
            'events': [{
                'type': 'BuiltinCommonInstructions::Standard',
                'conditions': [op('NumberVariable', 'CameraEntradaLista', '=', '0')],
                'actions': [
                    op('SetNumberVariable', 'CameraSueloY', '=', next((v['value'] for v in scene['variables'] if v['name'] == 'CameraExpresionY'), 'min(Variable(AltoMundo)-360,max(360,Sofia.Y()-120))')),
                    op('SetCameraCenterX', '', '=', 'min(Variable(AnchoMundo)-640,max(640,Sofia.X()))', '""', ''),
                    op('SetCameraCenterY', '', '=', 'Variable(CameraSueloY)', '""', ''),
                    op('ZoomCamera', '', '1', '""', ''),
                    op('SetNumberVariable', 'CameraEntradaLista', '=', '1'),
                ], 'events': [],
            }],
        })
        # The layout updater used to mistake the fall-camera safe margin for a
        # respawn threshold in D. Restore the shared safe margin without moving Sofia.
        for event in scene['events']:
            if any(a['type']['value'] == 'SetNumberVariable' and a['parameters'][0] == 'CameraSueloY' for a in event.get('actions', [])):
                for c in event.get('conditions', []):
                    if c.get('parameters', [])[:2] == ['Sofia.Y()', '>']:
                        c['parameters'][2] = 'CameraY("",0)+220'

if __name__ == '__main__':
    path = Path(__file__).resolve().parents[2]/'sofia_gdevelop/propuesta-platon-parallax.json'
    p = json.loads(path.read_text(encoding='utf8'))
    apply(p)
    path.write_text(json.dumps(p, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
    print('Camera initialized before first rendered frame in all five scenes.', flush=True)
