"""Finish native fire, personal light and theater props in the separate proposal."""
from pathlib import Path
from PIL import Image
import copy
import json
import uuid
from fix_proposal_camera_entry import apply as camera_entry

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT.parent/'sofia_gdevelop'
FILE = BASE/'propuesta-platon-parallax.json'
p = json.loads(FILE.read_text(encoding='utf8'))
ASSET = 'assets/caverna-luz-v1/'

def op(name, *args): return {'type': {'value': name}, 'parameters': list(args)}
def ev(conditions, actions): return {'type': 'BuiltinCommonInstructions::Standard', 'conditions': conditions, 'actions': actions, 'events': []}
def number(name, value): return op('NumberVariable', name, '=', str(value))
def text(name, value): return op('TextContainerCapability::TextContainerBehavior::SetValue', name, 'Text', '=', json.dumps(value, ensure_ascii=False))

def var(variables, name, value, kind='number'):
    variables[:] = [v for v in variables if v['name'] != name]
    variables.append({'name': name, 'type': kind, 'value': value})

def resource(image):
    if not any(r['name'] == image for r in p['resources']['resources']):
        p['resources']['resources'].append({'file': image, 'name': image, 'kind': 'image', 'metadata': '', 'smoothed': True, 'userAdded': True})

def graphic(s, name, image):
    obj = copy.deepcopy(next(o for o in s['objects'] if o['name'] == 'CuevaBase'))
    obj['name'] = name; obj['behaviors'] = []; obj['variables'] = []
    obj['animations'] = obj['animations'][:1]
    direction = obj['animations'][0]['directions'][0]
    direction['sprites'] = direction['sprites'][:1]
    direction['sprites'][0].update(image=image, originPoint={'name':'origin','x':0,'y':0}, centerPoint={'name':'center','automatic':True,'x':0,'y':0}, hasCustomCollisionMask=False, customCollisionMask=[])
    s['objects'] = [o for o in s['objects'] if o['name'] != name]
    s['objects'].append(obj); resource(image)
    return obj

def put(s, name, x, y, w, h, z=10, layer=''):
    s['instances'].append({'name':name,'x':x,'y':y,'angle':0,'zOrder':z,'layer':layer,'customSize':True,'width':w,'height':h,'depth':1,'locked':False,'persistentUuid':str(uuid.uuid4()),'numberProperties':[],'stringProperties':[],'initialVariables':[]})

def fitted(s, name, image, left, feet, maxw, maxh, z=10):
    im = Image.open(BASE/image).convert('RGBA')
    box = im.getchannel('A').point(lambda a:255 if a>200 else 0).getbbox()
    scale = min(maxw/(box[2]-box[0]), maxh/(box[3]-box[1]))
    put(s, name, left-box[0]*scale, feet-box[3]*scale, im.width*scale, im.height*scale, z)

def events(items):
    for item in items:
        yield item
        yield from events(item.get('events', []))

if not any(v['name'] == 'PropuestaLinternaEncendida' for v in p['variables']):
    var(p['variables'], 'PropuestaLinternaEncendida', 0)

for index, s in enumerate(p['layouts']):
    var(s['variables'], 'CameraPiesPantalla', 560)
    var(s['variables'], 'CameraMinY', 360 if index == 0 else -360)
    expr = 'min(Variable(AltoMundo)-200,max(Variable(CameraMinY),Sofia.Y()-(Variable(CameraPiesPantalla)-360)))'
    var(s['variables'], 'CameraExpresionY', expr, 'string')
    spawn = next(i for i in s['instances'] if i['name'] == 'Sofia')
    height = next(v['value'] for v in s['variables'] if v['name'] == 'AltoMundo')
    var(s['variables'], 'CameraSueloY', min(height-200,max(360 if index==0 else -360,spawn['y']-200)))
    for item in events(s['events']):
        for action in item.get('actions', []):
            if action['type']['value'] == 'SetNumberVariable' and action['parameters'][0] == 'CameraSueloY':
                action['parameters'][2] = expr
    s['events'] = [e for e in s['events'] if not e.get('name','').startswith('LUZ V1')]
    if index == 4:
        for mountain in s['instances']:
            if mountain['name'] == 'MontanasMockup': mountain['height'] = 420
        graphic(s, 'PergaminoPropuesta', ASSET+'pergamino.png')
        s['instances'] = [i for i in s['instances'] if i['name'] != 'PergaminoPropuesta']
        fitted(s, 'PergaminoPropuesta', ASSET+'pergamino.png', 2400, 364, 48, 66, 20)
    if index not in [1,2]: continue
    light_events = []
    puppet_specs = [('Caballo','caballo-palo.png',300,350), ('Jarron','cantaro-palo.png',510,620), ('Soldado','soldado-palo.png',690,880)]
    for label, filename, figure_x, shadow_x in puppet_specs:
        figure = {'Caballo':'FiguraCaballo','Jarron':'FiguraVasija','Soldado':'FiguraSoldado'}[label]
        shadow = 'Sombra'+label
        graphic(s, shadow, ASSET+filename)
        s['instances'] = [i for i in s['instances'] if i['name'] != shadow]
        fitted(s, shadow, ASSET+filename, shadow_x if index==1 else figure_x-30, 700, 240, 300, -3)
        original_x = next(i['x'] for i in s['instances'] if i['name']==shadow)
        # Use the actual new prop alpha as its shadow, instead of unrelated artwork.
        light_events.append(ev([], [op('ChangeColor',shadow,'"0;0;0"'),op('Opacity',shadow,'=','215'),op('SetX',shadow,'=',f'{original_x}+10*sin(TimeFromStart()*.8)')]))
        for item in events(s['events']):
            item['actions'] = [a for a in item.get('actions', []) if not (a['type']['value']=='SetX' and a['parameters'][0]==shadow)]
        if index==2:
            graphic(s, figure, ASSET+filename)
            s['instances'] = [i for i in s['instances'] if i['name'] != figure]
            fitted(s, figure, ASSET+filename, figure_x, 832, 180, 250)
    if index == 1:
        s['instances'] = [i for i in s['instances'] if i['name'] not in ['HaloCalido','OscuridadLinterna','OscuridadTotal','ControlLinterna']]
        var(s['variables'], 'RadioLinterna', 260)
        graphic(s, 'OscuridadLinterna', 'assets/platon-kenney/oscuridad.png')
        size = 4096*260/200
        for n in range(3): put(s,'OscuridadLinterna',0,0,size,size,1000+n)
        graphic(s, 'OscuridadTotal', 'assets/kenney/bg/background_solid_cloud.png')
        put(s,'OscuridadTotal',-1280,-1152,4096,4096,1010)
        button = copy.deepcopy(next(o for o in s['objects'] if o['name']=='Mensaje'))
        button['name']='ControlLinterna';button['string']=button['content']['text']='Encender · L'
        s['objects']=[o for o in s['objects'] if o['name']!='ControlLinterna'];s['objects'].append(button)
        put(s,'ControlLinterna',1080,158,180,45,20,'UI')
        toggle = [op('SetNumberVariable','PropuestaLinternaEncendida','=','1-GlobalVariable(PropuestaLinternaEncendida)')]
        light_events += [
            ev([number('PropuestaLinternaRecogida',1),op('KeyReleased','','l')],copy.deepcopy(toggle)),
            ev([number('PropuestaLinternaRecogida',1),op('IsCursorOnObject','ControlLinterna','','yes',''),op('MouseButtonFromTextReleased','','"Left"')],copy.deepcopy(toggle)),
            ev([], [op('ChangeColor','OscuridadTotal','"0;0;0"'),op('Opacity','OscuridadTotal','=','245'),op('ResizableCapability::ResizableBehavior::SetWidth','OscuridadLinterna','Resizable','=','4096*Variable(RadioLinterna)/200'),op('ResizableCapability::ResizableBehavior::SetHeight','OscuridadLinterna','Resizable','=','4096*Variable(RadioLinterna)/200'),op('SetX','OscuridadLinterna','=','Sofia.X()-2048*Variable(RadioLinterna)/200'),op('SetY','OscuridadLinterna','=','Sofia.Y()-65-2048*Variable(RadioLinterna)/200')]),
            ev([number('PropuestaLinternaEncendida',0)], [op('Show','OscuridadTotal',''),op('Hide','OscuridadLinterna',''),text('ControlLinterna','Encender · L')]),
            ev([number('PropuestaLinternaEncendida',1)], [op('Hide','OscuridadTotal',''),op('Show','OscuridadLinterna',''),text('ControlLinterna','Apagar · L')]),
            ev([number('PropuestaLinternaRecogida',0)], [text('ControlLinterna','Linterna en A'),text('Mensaje','Recoge la linterna en A. L o el control Linterna la enciende y apaga.')]),
            ev([number('PropuestaLinternaRecogida',1)], [text('Mensaje','L o el control Linterna: encender / apagar. La luz sigue a Sofía.')]),
        ]
    else:
        s['instances'] = [i for i in s['instances'] if i['name'] not in ['PedestalFiguras','Fuego','CustodioPropuesta','HaloCalido']]
        fire = graphic(s,'Fuego',ASSET+'fuego-0.png')
        direction=fire['animations'][0]['directions'][0]
        direction['looping']=True;direction['timeBetweenFrames']=0.13
        template=copy.deepcopy(direction['sprites'][0]);direction['sprites']=[]
        for n in range(4):
            image=ASSET+f'fuego-{n}.png';resource(image)
            im=Image.open(BASE/image).convert('RGBA');alpha=im.getchannel('A').point(lambda a:255 if a>200 else 0);box=alpha.getbbox()
            base=alpha.crop((0,max(0,box[3]-110),im.width,box[3])).getbbox()
            frame=copy.deepcopy(template);frame['image']=image
            frame['originPoint']={'name':'origin','x':(base[0]+base[2])/2,'y':box[3]}
            direction['sprites'].append(frame)
        put(s,'Fuego',955,832,210,210,15)
        graphic(s,'CustodioPropuesta',ASSET+'encapuchado.png')
        fitted(s,'CustodioPropuesta',ASSET+'encapuchado.png',1110,832,104,118,30)
        put(s,'HaloCalido',-145,-48,2200,1600,-5)
        surface_names=[o['name'] for o in s['objects'] if o['name'].startswith(('Terreno_','Cueva')) or o['name']=='TechoCueva']
        s['objectsGroups']=[g for g in s['objectsGroups'] if g['name']!='SuperficiesFuego']
        s['objectsGroups'].append({'name':'SuperficiesFuego','objects':[{'name':n} for n in surface_names]})
        light_events.append(ev([], [op('ChangeColor','SuperficiesFuego','"255;"+ToString(198+14*sin(TimeFromStart()*9)+5*sin(TimeFromStart()*13))+";"+ToString(140+14*sin(TimeFromStart()*11))'),op('Opacity','HaloCalido','=','72+12*sin(TimeFromStart()*9)+6*sin(TimeFromStart()*13)'),op('SetX','HaloCalido','=','Fuego.X()-1100+12*sin(TimeFromStart()*4)'),op('SetY','HaloCalido','=','Fuego.Y()-880+8*sin(TimeFromStart()*5)')]))
    s['events'].append({'type':'BuiltinCommonInstructions::Group','name':'LUZ V1 - teatro y linterna','events':light_events})

camera_entry(p)
for s in p['layouts']:
    s['objectsFolderStructure']={'folderName':'__ROOT','children':[{'folderName':'Escena y recursos','children':[{'objectName':o['name']} for o in s['objects']]}]}
FILE.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Native fire frames, matching puppet shadows, hooded NPC, flashlight and 560px foot framing applied.',flush=True)
