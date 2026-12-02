"""Compose the approved template without regenerating or deleting authored scenes."""
from pathlib import Path
import copy
import json

BASE = Path(__file__).resolve().parents[2] / 'sofia_gdevelop'
def read(name):
    return json.loads((BASE / name).read_text(encoding='utf8'))
def write(name, data):
    (BASE / name).write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
def op(name, *args):
    return {'type': {'value': name}, 'parameters': list(args)}
def event(conditions, actions):
    return {'type':'BuiltinCommonInstructions::Standard','conditions':conditions,'actions':actions,'events':[]}

approved = read('propuesta-platon-parallax.json')
for scene in approved['layouts']:
    # Only the intentional FIRST descent in A follows a fall. Missing a jump
    # must not drag the view into the void; landing still updates floor height.
    scene['variables'] = [v for v in scene['variables'] if v['name'] != 'DescensoInicialTerminado']
    scene['variables'].append({'name':'DescensoInicialTerminado','type':'number','value':0})
    scene['events'] = [e for e in scene['events'] if e.get('name') != 'CAMARA - fin del descenso inicial']
    for e in scene['events']:
        if any(a['type']['value']=='SetNumberVariable' and a['parameters'][0]=='CameraSueloY' for a in e.get('actions',[])) and any(c.get('parameters',[])[:2]==['Sofia.Y()','>'] for c in e.get('conditions',[])):
            e['conditions'] = [c for c in e['conditions'] if c.get('parameters', [''])[0] != 'DescensoInicialTerminado']
            e['conditions'] += [op('NumberVariable','DescensoInicialTerminado','=','0' if scene is approved['layouts'][0] else '-1')]
    scene['events'].insert(0, {'type':'BuiltinCommonInstructions::Group','name':'CAMARA - fin del descenso inicial','events':[
        event([op('PlatformBehavior::IsOnFloor','Sofia','PlatformerObject')],[op('SetNumberVariable','DescensoInicialTerminado','=','1')])
    ]})
write('propuesta-platon-parallax.json', approved)

worlds=read('game.json'); native=read('plantilla-plataformas.json'); samples=read('kenney-5-niveles.json')
master=copy.deepcopy(approved)
native_names={'Plantilla_Plataformas_Nativas','Plantilla_Fin_Demo','Plantilla_Planeta_Circular','Plantilla_ERCA','Plantilla_Miniguegos','Laboratorio_Mundo_Sombras'}
groups=[('01 · Aventura aprobada',approved['layouts']),('02 · Mundos y vuelos conservados',worlds['layouts']),('03 · Mecánicas reutilizables (Yarn, combate, escaleras)',[s for s in native['layouts'] if s['name'] in native_names]+[s for s in samples['layouts'] if s['name']=='Platon_Kenney_C_Sombras']),('04 · Nueve muestras Kenney',[s for s in samples['layouts'] if s['name'].startswith('Kenney_')]),('Archivo · Laboratorios anteriores (compatibilidad)',[s for s in native['layouts'] if s['name'] not in native_names and not s['name'].startswith('Kenney_')])]
master['layouts']=copy.deepcopy([s for _,scenes in groups for s in scenes])
for key in ['objects','variables','externalEvents','eventsFunctionsExtensions','externalLayouts','objectsGroups']:
    unique={}
    for source in [approved,worlds,native,samples]:
        for item in source.get(key,[]):
            name=item['name']
            if name in unique:
                assert unique[name]==item, f'Conflicting {key}: {name}'
            unique[name]=copy.deepcopy(item)
    master[key]=list(unique.values())
resources={}
for source in [approved,worlds,native,samples]:
    for r in source['resources']['resources']:
        if r['name'] in resources:assert resources[r['name']].get('file')==r.get('file'),r['name']
        resources.setdefault(r['name'],copy.deepcopy(r))
master['resources']['resources']=list(resources.values())
master['objectsFolderStructure']={'folderName':'__ROOT','children':[{'objectName':o['name']} for o in master['objects']]}
master['externalEventsFolderStructure']={'folderName':'__ROOT','children':[{'itemName':o['name']} for o in master['externalEvents']]}
master['externalLayoutsFolderStructure']={'folderName':'__ROOT','children':[{'itemName':o['name']} for o in master['externalLayouts']]}

# Native central screen: one clear entry point, no extra JavaScript controller.
hub=copy.deepcopy(approved['layouts'][0]);hub.update(name='Central_Plantilla',events=[],instances=[],objects=[],variables=[])
hub['r']=24;hub['v']=34;hub['b']=48
text=next(o for o in approved['layouts'][0]['objects'] if o['name']=='Mensaje')
buttons=[('TituloCentral','SOFÍA · PLANTILLA PRINCIPAL',None),('AbrirAventura','1 · Caverna de Platón — versión aprobada',approved['firstLayout']),('AbrirMundos','2 · Mundos, superficies y vuelos','earth'),('AbrirMecanicas','3 · Yarn, combate y misiones','Plantilla_Plataformas_Nativas'),('AbrirCombate','4 · Combate con el custodio y proyectiles','Platon_Kenney_C_Sombras'),('AbrirEscaleras','5 · Escaleras con animación de Sofía','Laboratorio_Mundo_Sombras'),('AbrirMuestras','6 · Nueve escenarios Kenney de muestra','Kenney_01_Bosque')]
for i,(name,label,target) in enumerate(buttons):
    obj=copy.deepcopy(text);obj['name']=name;obj['string']=label;obj['characterSize']=30 if i==0 else 24
    hub['objects'].append(obj)
    instance=copy.deepcopy(next(v for v in approved['layouts'][0]['instances'] if v['name']=='Mensaje'))
    instance.update(name=name,x=100,y=95+i*80,width=1080,height=60,layer='UI')
    hub['instances'].append(instance)
    if target:hub['events'].append(event([op('SourisSurObjet',name,'',''),op('MouseButtonReleased','','Left')],[op('Scene','',json.dumps(target),'')]))
hub['objectsFolderStructure']={'folderName':'__ROOT','children':[{'objectName':o['name']} for o in hub['objects']]}
master['layouts'].insert(0,hub)
master['layoutsFolderStructure']={'folderName':'__ROOT','children':[{'itemName':hub['name']}]+[{'folderName':name,'children':[{'itemName':s['name']} for s in scenes]} for name,scenes in groups]}
master['firstLayout']=hub['name']
master['properties'].update(name='Sofía · Plantilla principal',description='Caverna aprobada, mundos conservados, mecánicas nativas y nueve muestras Kenney.',version='3.0.0')
names={s['name'] for s in master['layouts']}
assert len(names)==len(master['layouts'])
def walk(es):
    for e in es:
        yield e
        yield from walk(e.get('events',[]))
for scene in master['layouts']:
    # F1 always returns to the central screen without deleting progression.
    scene['events'].append(event([op('KeyReleased','','F1')],[op('Scene','',json.dumps(hub['name']),'')]))
    for e in walk(scene['events']):
        for a in e.get('actions',[]):
            if a['type']['value']=='Scene' and a['parameters'][1].startswith('"'):
                target=json.loads(a['parameters'][1])
                if target.startswith('Platon_Kenney_') and target not in names:
                    old_rooms=[s['name'] for s in samples['layouts'] if s['name'].startswith('Platon_Kenney_')]
                    a['parameters'][1]=json.dumps(approved['layouts'][old_rooms.index(target)]['name'])
                else:assert target in names,(scene['name'],a)
for r in resources.values():
    if r.get('file') and not r['file'].startswith('http'):assert (BASE/r['file']).exists(),r['file']
write('plantilla-sofia.json',master)
write('CATALOGO-PROYECTOS.json',{'principal':'plantilla-sofia.json','muestras':'carpeta 04 del proyecto principal: nueve escenas Kenney','fuentes_compatibilidad':['game.json','plantilla-plataformas.json','kenney-5-niveles.json','propuesta-platon-parallax.json'],'nota':'Fuentes históricas conservadas para scripts, pruebas y recuperación. No abrirlas como plantilla de trabajo. Ningún recurso eliminado.','escenas':{name:[s['name'] for s in scenes] for name,scenes in groups}})
print(f'Consolidated {len(master["layouts"])} scenes, {len(resources)} resources; all native scene links and local files resolve.')
