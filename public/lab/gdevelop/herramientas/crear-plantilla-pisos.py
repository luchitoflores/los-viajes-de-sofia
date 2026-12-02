"""Add the reusable floor template to the CURRENT saved project, preserving authored rooms."""
from pathlib import Path
import json,copy,uuid,math
B=Path(__file__).resolve().parents[1];F=B/'propuesta-platon-parallax.json';p=json.loads(F.read_text(encoding='utf8'));backup=B/'archivo/antes-plantilla-pisos.json'
if not backup.exists():backup.write_bytes(F.read_bytes())
NAME='Plantilla_Caverna_Por_Pisos'
assert not any(s['name']==NAME for s in p['layouts']),'Template already exists: edit it directly.'
s=copy.deepcopy(next(s for s in p['layouts'] if s['name']=='Propuesta_Platon_D_Escalada'));s['name']=NAME;s['title']='Plantilla de caverna · pisos uniformes'
q=json.loads((B/'plantilla-plataformas.json').read_text(encoding='utf8'));lab=next(x for x in q['layouts'] if x['name']=='Laboratorio_Mundo_Sombras')
k=json.loads((B/'kenney-5-niveles.json').read_text(encoding='utf8'));klab=next(x for x in k['layouts'] if x['name']=='Kenney_04_Caverna')
def op(n,*a,inv=False):
 d={'type':{'value':n},'parameters':list(a)}
 if inv:d['type']['inverted']=True
 return d
def ev(c,a,children=None):return {'type':'BuiltinCommonInstructions::Standard','conditions':c,'actions':a,'events':children or []}
def num(n,c,v):return op('NumberVariable',n,c,str(v))
def setv(n,v):return op('SetNumberVariable',n,'=',str(v))
def put(n,v):
 old=next((x for x in s['variables'] if x['name']==n),None)
 if old:old['value']=v
 else:s['variables'].append({'name':n,'type':'number','value':v})
def scan(es):
 for e in es:
  yield e;yield from scan(e.get('events',[]))
# No story/save hooks in the editable playground. Shared movement and defeat stay native.
s['events']=[e for e in s['events'] if e['type']!='BuiltinCommonInstructions::JsCode' and not e.get('name','').startswith(('PULIDO','INTERACCIONES','HISTORIA','COMBATE'))]
for e in scan(s['events']):
 for a in e.get('actions',[]):
  if a['type']['value']=='Scene':a['parameters'][1]=json.dumps(NAME)
 for c in e.get('conditions',[]):
  if c.get('parameters',[])[:2]==['Sofia.Y()','>']:
   if any(a.get('parameters',[])[:1]==['EstadoDerrota'] for a in e.get('actions',[])):c['parameters'][2]='Variable(AltoMundo)+200'
   if any(a.get('parameters',[])[:1]==['CameraSueloY'] for a in e.get('actions',[])):
    for cc in e['conditions']:
     if cc.get('parameters',[])[:1]==['DescensoInicialTerminado']:cc['parameters'][2]='0'
 if any(a['type']['value']=='PlatformBehavior::SimulateJumpKey' for a in e.get('actions',[])) and any(c.get('parameters',[])[-1:]==['Up'] for c in e.get('conditions',[])):e['conditions'].append(op('PlatformBehavior::IsOnLadder','Sofia','PlatformerObject',inv=True))
 if any(a.get('parameters',[])==['Agachada','=','1'] for a in e.get('actions',[])):e['conditions'].append(op('PlatformBehavior::IsOnLadder','Sofia','PlatformerObject',inv=True))
for n,v in [('PisosCantidad',3),('PisosAltura',720),('PisosSueloLocal',560),('PisosOrigenY',0),('PisosCaidaInicial',1),('PisosListos',0),('PisoActual',3),('AltoMundo',2160),('CameraMinY',360),('RespawnX',96),('RespawnY',2000),('CameraEntradaLista',0),('CameraSueloY',360),('DescensoInicialTerminado',0)]:put(n,v)
# Repeat the approved Kenney ledge as editable native tiles. PisoNumero is 1-based.
floor=copy.deepcopy(next(o for o in s['objects'] if o['name']=='Repisa_middle'));floor['name']='SueloPiso';floor['variables']=[{'name':'PisoNumero','type':'number','value':1},{'name':'SoloPisoInferior','type':'number','value':0},{'name':'Desnivel','type':'number','value':0}]
ladder=copy.deepcopy(next(o for o in klab['objects'] if o['name']=='EscaleraKenney'));ladder['name']='EscaleraPiso';ladder['variables']=[{'name':'Conexion','type':'number','value':1},{'name':'Tramo','type':'number','value':0}]
s['objects'] += [floor,ladder]
hero=next(o for o in s['objects'] if o['name']=='Sofia');climb=copy.deepcopy(next(a for a in next(o for o in lab['objects'] if o['name']=='Sofia')['animations'] if a['name']=='Climb'));hero['animations'].append(climb)
# Only import artwork used by the existing climb animation.
resources={r['name']:r for r in p['resources']['resources']};available={r['name']:r for src in [q,k] for r in src['resources']['resources']}
for obj in [ladder,hero]:
 for an in obj.get('animations',[]):
  for direction in an['directions']:
   for frame in direction['sprites']:
    if frame['image'] not in resources:resources[frame['image']]=copy.deepcopy(available[frame['image']])
p['resources']['resources']=list(resources.values())
# Keep the three background planes, UI and Sofia; replace only the NEW template's geometry.
s['instances']=[i for i in s['instances'] if i['layer'] in ['FondoLejano','FondoMedio','FondoCercano','UI'] or i['name']=='Sofia']
s['instances']=[i for i in s['instances'] if i['name'] not in ['AnteriorNivel','SiguienteNivel','VolverKenney','AbrirPlaton']]
base=copy.deepcopy(next(i for i in next(x for x in p['layouts'] if x['name']=='Propuesta_Platon_D_Escalada')['instances'] if i['name']=='Repisa_middle'))
def inst(name,x,y,w,h,variables):
 i=copy.deepcopy(base);i.update(name=name,x=x,y=y,width=w,height=h,persistentUuid=str(uuid.uuid4()),initialVariables=[{'name':n,'type':'number','value':v} for n,v in variables.items()]);s['instances'].append(i)
for level in range(1,5):
 y=560+(level-1)*720
 for x in range(0,2560,64):inst('SueloPiso',x,y,64,64,{'PisoNumero':level,'SoloPisoInferior':1 if x<256 else 0,'Desnivel':0})
for level in range(1,4):
 for part in range(12):inst('EscaleraPiso',640,560+(level-1)*720+part*64,56,64,{'Conexion':level,'Tramo':part})
# Editor-only guides show the floor grid without adding HUD clutter to the game.
guide=copy.deepcopy(next(o for o in s['objects'] if o['name']=='Mensaje'));guide['name']='GuiaPisosEditor';guide['string']='PISO: suelo local Y=560; separación 720';guide['characterSize']=28;s['objects'].append(guide)
layer=copy.deepcopy(s['layers'][-1]);layer['name']='GuiasPisosEditor';s['layers'].append(layer)
for level in range(1,5):
 i=copy.deepcopy(next(i for i in s['instances'] if i['name']=='Mensaje'));i.update(name='GuiaPisosEditor',x=16,y=560+(level-1)*720-160,layer='GuiasPisosEditor',persistentUuid=str(uuid.uuid4()));s['instances'].append(i)
for o in s['objects']:
 if o['name']=='Titulo':o['string']='PLANTILLA · Caverna por pisos'
 if o['name']=='Mensaje':o['string']='A/D o joystick: caminar · ↑/↓ sobre la escalera: subir/bajar · Espacio: saltar'
s['uiSettings'].update(grid=True,gridWidth=64,gridHeight=720,gridOffsetY=560,snap=True,zoomFactor=.45,selectedLayer='')
floorY='Variable(PisosOrigenY)+Variable(PisosSueloLocal)+(SueloPiso.Variable(PisoNumero)-1)*Variable(PisosAltura)+SueloPiso.Variable(Desnivel)'
config=[
 ev([],[setv('PisosCantidad','min(4,max(1,floor(Variable(PisosCantidad))))'),setv('AltoMundo','Variable(PisosCantidad)*Variable(PisosAltura)+Variable(PisosOrigenY)'),setv('CameraPiesPantalla','Variable(PisosSueloLocal)'),setv('RespawnY','Variable(PisosOrigenY)+Variable(PisosSueloLocal)+(Variable(PisosCantidad)-1)*Variable(PisosAltura)'),op('SetY','SueloPiso','=',floorY),op('SetY','EscaleraPiso','=','Variable(PisosOrigenY)+Variable(PisosSueloLocal)+(EscaleraPiso.Variable(Conexion)-1)*Variable(PisosAltura)+EscaleraPiso.Variable(Tramo)*64')]),
 ev([num('PisosListos','=',0)],[op('SetX','Sofia','=','96'),op('SetY','Sofia','=','Variable(RespawnY)*(1-Variable(PisosCaidaInicial))+32*Variable(PisosCaidaInicial)'),setv('PisosListos',1)]),
 ev([],[op('Show','SueloPiso',''),op('ActivateBehavior','SueloPiso','Platform','yes'),op('Show','EscaleraPiso',''),op('ActivateBehavior','EscaleraPiso','Platform','yes'),op('Hide','GuiaPisosEditor','')]),
 ev([op('NumberObjectVariable','SueloPiso','PisoNumero','>','Variable(PisosCantidad)')],[op('Hide','SueloPiso',''),op('ActivateBehavior','SueloPiso','Platform','no')]),
 ev([op('NumberObjectVariable','SueloPiso','SoloPisoInferior','=','1'),op('NumberObjectVariable','SueloPiso','PisoNumero','!=','Variable(PisosCantidad)')],[op('Hide','SueloPiso',''),op('ActivateBehavior','SueloPiso','Platform','no')]),
 ev([op('NumberObjectVariable','EscaleraPiso','Conexion','>=','Variable(PisosCantidad)')],[op('Hide','EscaleraPiso',''),op('ActivateBehavior','EscaleraPiso','Platform','no')]),
]
s['events'].insert(0,{'type':'BuiltinCommonInstructions::Group','name':'PISOS · configuración común (editar variables de escena)','events':config})
s['events'].append({'type':'BuiltinCommonInstructions::Group','name':'PISOS · escalada y cámara estable','events':[
 ev([num('EstadoDerrota','=',0),op('PlatformBehavior::IsOnLadder','Sofia','PlatformerObject')],[setv('CameraSueloY','max(360,Sofia.Y()-(Variable(CameraPiesPantalla)-360))'),op('ChangeAnimation','Sofia','=','5'),op('ChangeSprite','Sofia','=','mod(floor(abs(Sofia.Y())/16),6)')]),
 ev([],[setv('PisoActual','min(Variable(PisosCantidad),max(1,1+round((Sofia.Y()-Variable(PisosOrigenY)-Variable(PisosSueloLocal))/Variable(PisosAltura))))'),op('TextContainerCapability::TextContainerBehavior::SetValue','Estado','Text','=','"Piso "+ToString(Variable(PisoActual))+"/"+ToString(Variable(PisosCantidad))+" · separación "+ToString(Variable(PisosAltura))+" · pies en pantalla: "+ToString(Variable(CameraPiesPantalla))')])
]})
s['objectsFolderStructure']={'folderName':'__ROOT','children':[{'objectName':o['name']} for o in s['objects']]}
p['layouts'].append(s);p['layoutsFolderStructure']['children'].append({'folderName':'03 · Plantilla editable por pisos','children':[{'itemName':NAME}]})
F.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print('Added configurable 1–4 floor native template; story rooms preserved byte-for-byte as data.')
