"""One-time addition to the CURRENT saved project. Never rebuild authored scenes."""
from pathlib import Path
import copy,json,uuid
B=Path(__file__).resolve().parents[1];F=B/'propuesta-platon-parallax.json';p=json.loads(F.read_text(encoding='utf8'));NAME='Laboratorio_Mapas_Universal'
assert not any(x['name']==NAME for x in p['layouts']), 'La escena ya existe: editarla desde GDevelop.'
backup=B/'archivo/antes-laboratorio-mapas.json'
if not backup.exists():backup.write_bytes(F.read_bytes())
s=copy.deepcopy(next(x for x in p['layouts'] if x['name']=='Plantilla_Caverna_Por_Pisos'));s['name']=NAME;s['title']='Sofía · Laboratorio universal de mapas'
source=next(x for x in p['layouts'] if x['name']=='Propuesta_Platon_B_Prisioneros');end=next(x for x in p['layouts'] if x['name']=='Propuesta_Platon_E_Exterior')
def op(n,*a,inv=False):
 r={'type':{'value':n},'parameters':list(a)}
 if inv:r['type']['inverted']=True
 return r
def ev(c,a,es=None):return {'type':'BuiltinCommonInstructions::Standard','conditions':c,'actions':a,'events':es or []}
def num(n,c,v):return op('NumberVariable',n,c,str(v))
def cmp(a,c,b):return op('BuiltinCommonInstructions::CompareNumbers',a,c,str(b))
def setv(n,v):return op('SetNumberVariable',n,'=',str(v))
def text(n,v):return op('TextContainerCapability::TextContainerBehavior::SetValue',n,'Text','=',v)
def foreach(o,c,a):return {'type':'BuiltinCommonInstructions::ForEach','object':o,'conditions':c,'actions':a,'events':[]}
def variable(n,v):return {'name':n,'type':'string' if isinstance(v,str) else 'number','value':v}
def put(n,v):
 x=next((x for x in s['variables'] if x['name']==n),None)
 if x:x.update(value=v)
 else:s['variables'].append(variable(n,v))
def scan(es):
 for e in es:yield e;yield from scan(e.get('events',[]))
for n,v in [('PisosCantidad',3),('PisosCaidaInicial',0),('CameraMinY',360),('MonedasLaboratorio',0),('CristalesLaboratorio',0),('LlavesLaboratorio',0),('VerColisiones',0),('CheckpointActual','Inicio'),('DialogPendiente',0),('NPCObjetivo',''),('UltimaRecogida',''),('AvisoActivo',0),('Consumida',0)]:put(n,v)
# Keep the checkpoint alive after initial setup. Existing map geometry uses the same floor convention.
config=s['events'][0]['events'];config[0]['actions']=[a for a in config[0]['actions'] if (a.get('parameters') or [None])[0]!='RespawnY'];config[1]['actions'].insert(0,setv('RespawnY','Variable(PisosOrigenY)+Variable(PisosSueloLocal)+(Variable(PisosCantidad)-1)*Variable(PisosAltura)'))
# Stop the inherited tool demo from showing an attack control with no enemy in this map lab.
s['instances']=[i for i in s['instances'] if i['name'] not in ['Atacar','AgacharControl','PanelUI'] or i['name']=='PanelUI' and i['y']<100]
# All keyboard/touch movement pauses during a conversation.
for e in scan(s['events']):
 if any(a.get('type',{}).get('value','').startswith('PlatformBehavior::Simulate') for a in e.get('actions',[])) and not any((c.get('parameters') or [None])[0]=='Dialogo' for c in e.get('conditions',[])):e['conditions'].append(num('Dialogo','=',0))
 for a in e.get('actions',[]):
  if a.get('type',{}).get('value')=='Scene':a['parameters'][1]='CurrentSceneName()'
 for a in e.get('actions',[]):
  if a.get('type',{}).get('value')=='SetX' and (a.get('parameters') or [None])[0]=='Sofia' and a['parameters'][-1]=='96':a['parameters'][-1]='128'
# Label the lab independently of the original proposal; text content is configured below every frame.
heroInstance=copy.deepcopy(next(i for i in s['instances'] if i['name']=='Sofia'))
def inst(n,x,y,w,h,vs=None,layer='',z=30):
 i=copy.deepcopy(heroInstance);i.update(name=n,x=x,y=y,width=w,height=h,layer=layer,zOrder=z,angle=0,persistentUuid=str(uuid.uuid4()),numberProperties=[],stringProperties=[],initialVariables=[variable(k,v) for k,v in (vs or {}).items()]);s['instances'].append(i);return i
# Uniform floor geometry remains native; add one explicit solid obstacle and sharp hazards.
block=copy.deepcopy(next(o for o in s['objects'] if o['name']=='Terreno_center'));block['name']='BloqueMapa';s['objects'].append(block);inst('BloqueMapa',1220,1872,96,128)
inst('PinchosPropuesta',830,1964,96,36);inst('PinchosPropuesta',1900,1964,96,36)
# One reusable collectible object with three appearances and editable type/value/description.
coin=copy.deepcopy(next(o for o in s['objects'] if o['name']=='MonedaKenney'));coin['name']='RecogibleMapa';coin['variables']=[variable('Tipo','moneda'),variable('Valor',1),variable('Nombre','Moneda'),variable('Descripcion','Moneda de prueba')]
coin['animations'][0]['name']='Moneda'
for name,path in [('Cristal','assets/kenney-caverna-remastered/gemBlue.png'),('Llave','assets/kenney/tiles/key_yellow.png')]:
 a=copy.deepcopy(coin['animations'][0]);a['name']=name;a['directions'][0]['sprites']=a['directions'][0]['sprites'][:1];a['directions'][0]['sprites'][0]['image']=path;coin['animations'].append(a)
s['objects'].append(coin)
for typ,x,y in [('moneda',250,1938),('moneda',310,1938),('cristal',1020,1938),('llave',1100,1938),('cristal',930,1218),('moneda',1160,498)]:inst('RecogibleMapa',x,y,32,32,{'Tipo':typ,'Valor':1,'Nombre':{'moneda':'Moneda','cristal':'Cristal azul','llave':'Llave dorada'}[typ],'Descripcion':{'moneda':'Objeto de colección.','cristal':'Cristal de exploración.','llave':'Permite abrir la barrera de prueba.'}[typ]})
# Checkpoint art reuses the native Kenney flag; position determines the spawn point.
flag=copy.deepcopy(coin);flag['name']='CheckpointMapa';flag['variables']=[variable('Nombre','Checkpoint'),variable('Activado',0)];flag['animations']=flag['animations'][:1];flag['animations'][0]['directions'][0]['sprites']=flag['animations'][0]['directions'][0]['sprites'][:1];flag['animations'][0]['directions'][0]['sprites'][0]['image']='assets/kenney/tiles/flag_green_a.png';s['objects'].append(flag)
inst('CheckpointMapa',400,1926,48,74,{'Nombre':'Piso inferior'});inst('CheckpointMapa',820,1206,48,74,{'Nombre':'Piso intermedio'})
# Locked barrier demonstrates an actual use for the key; author can duplicate/move it.
gate=copy.deepcopy(block);gate['name']='BarreraLlave';gate['variables']=[variable('RequiereLlaves',1)];s['objects'].append(gate);inst('BarreraLlave',1450,1808,64,192,{'RequiereLlaves':1})
s['objectsGroups'].append({'name':'SolidosLaboratorio','objects':[{'name':n} for n in ['BloqueMapa','BarreraLlave','SueloPiso']]});next(g for g in s['objectsGroups'] if g['name']=='SolidosParaCabeza')['objects'] += [{'name':n} for n in ['BloqueMapa','BarreraLlave','SueloPiso']]
# Configurable NPC, with two example identities and editable Yarn branch IDs.
npc=copy.deepcopy(next(o for o in end['objects'] if o['name']=='PlatonPropuesta'));npc['name']='NPCMapa';npc['variables']=[variable('Id','guia'),variable('Nombre','Guía'),variable('Dialogo','Guia_Mapa'),variable('PuedeHablar',1)];s['objects'].append(npc)
inst('NPCMapa',540,2000,104,117,{'Id':'guia','Nombre':'Guía de mapas','Dialogo':'Guia_Mapa','PuedeHablar':1});inst('NPCMapa',1100,1280,104,117,{'Id':'investigador','Nombre':'Investigador','Dialogo':'Investigador_Mapa','PuedeHablar':1})
for name in ['CajaDialogo','TextoDialogo']:
 s['objects'].append(copy.deepcopy(next(o for o in source['objects'] if o['name']==name)));s['instances'].append(copy.deepcopy(next(i for i in source['instances'] if i['name']==name)))
for name,x,y,w,h in [('LabHUD',22,78,800,28),('LabAviso',420,146,700,35),('BotonColisiones',1000,108,260,40),('BotonHablar',1080,574,170,45)]:
 obj=copy.deepcopy(next(o for o in s['objects'] if o['name']=='Mensaje'));obj['name']=name;obj['characterSize']=20;obj['content']['characterSize']=20;s['objects'].append(obj);inst(name,x,y,w,h,layer='UI',z=20000)
# Debug draws the real runtime hitboxes; it never becomes collision geometry itself.
s['objects'].append({'name':'ColisionesMapa','type':'PrimitiveDrawing::Drawer','variables':[],'effects':[],'behaviors':[],'fillColor':'0;0;0','outlineColor':'0;255;180','fillOpacity':0,'outlineOpacity':230,'outlineSize':2,'absoluteCoordinates':True,'clearBetweenFrames':True,'antialiasing':True});inst('ColisionesMapa',0,0,1,1,z=50000)
YARN='dialogues/laboratorio-mapas.yarn.json';nodes=[{'title':'Guia_Mapa','tags':'','body':'Guía: Este laboratorio reúne las piezas de un mapa jugable. Puedes duplicar suelos, peligros, recogibles, checkpoints y personajes desde GDevelop.\nSofía: Cada pieza conserva su comportamiento al duplicarla.\nGuía: Recoge la llave para abrir la barrera. La bandera cambia el lugar donde reapareces. Con F2 puedes ver las colisiones reales.','position':{'x':0,'y':0},'colorID':0},{'title':'Investigador_Mapa','tags':'','body':'Investigador: Has llegado al piso intermedio. La cámara sigue la escalera y vuelve a encuadrar los pies a la misma altura.\nSofía: Puedo editar tu nombre y la conversación que utilizas en las variables de esta aparición.','position':{'x':300,'y':0},'colorID':0}];(B/YARN).write_text(json.dumps(nodes,ensure_ascii=False,indent=2)+'\n',encoding='utf8');p['resources']['resources'].append({'name':YARN,'file':YARN,'kind':'json','metadata':'','userAdded':True})
common=[ev([op('SceneJustBegins','')],[op('DialogueTree::LoadDialogueFromJsonFile','',YARN)]),ev([],[text('Titulo','"LABORATORIO · Mapas universales"'),text('Mensaje','"A/D: mover · Espacio: saltar · ↑/↓: escalera · E/Enter: hablar · F2: colisiones"'),text('Controles','"Prueba independiente: no modifica tu partida de Platón"'),text('LabHUD','"Monedas: "+ToString(Variable(MonedasLaboratorio))+"  · Cristales: "+ToString(Variable(CristalesLaboratorio))+"  · Llaves: "+ToString(Variable(LlavesLaboratorio))+"  · Checkpoint: "+VariableString(CheckpointActual)'),text('BotonColisiones','"Colisiones: "+ToString(Variable(VerColisiones))'),text('BotonHablar','"Hablar"'),op('Hide','LabAviso',''),op('Hide','CajaDialogo',''),op('Hide','TextoDialogo','')])]
# Native collection; no progress/inventory write to the story profile.
for typ,anim,count in [('moneda',0,'MonedasLaboratorio'),('cristal',1,'CristalesLaboratorio'),('llave',2,'LlavesLaboratorio')]:
 common.append(ev([op('StringObjectVariable','RecogibleMapa','Tipo','=',json.dumps(typ))],[op('ChangeAnimation','RecogibleMapa','=',str(anim))]))
 common.append(foreach('RecogibleMapa',[op('StringObjectVariable','RecogibleMapa','Tipo','=',json.dumps(typ)),op('CollisionNP','RecogibleMapa','Sofia','',''),num('Dialogo','=',0),num('EstadoDerrota','=',0)],[op('SetNumberVariable',count,'+','RecogibleMapa.Variable(Valor)'),op('SetStringVariable','UltimaRecogida','=','RecogibleMapa.VariableString(Nombre)+": "+RecogibleMapa.VariableString(Descripcion)'),setv('AvisoActivo',1),op('ResetTimer','','"LabAviso"'),op('Delete','RecogibleMapa','')]))
common.append(ev([num('AvisoActivo','=',1),op('CompareTimer','','"LabAviso"','<','3')],[op('Show','LabAviso',''),text('LabAviso','VariableString(UltimaRecogida)')]))
common.append(foreach('CheckpointMapa',[op('CollisionNP','CheckpointMapa','Sofia','',''),op('NumberObjectVariable','CheckpointMapa','Activado','=', '0'),num('EstadoDerrota','=',0)],[op('SetNumberObjectVariable','CheckpointMapa','Activado','=','1'),setv('RespawnX','CheckpointMapa.X()+24'),setv('RespawnY','CheckpointMapa.Y()+CheckpointMapa.Height()'),op('SetStringVariable','CheckpointActual','=','CheckpointMapa.VariableString(Nombre)'),op('SetStringVariable','UltimaRecogida','=','"Checkpoint activado: "+CheckpointMapa.VariableString(Nombre)'),setv('AvisoActivo',1),op('ResetTimer','','"LabAviso"')]))
common.append(foreach('BarreraLlave',[cmp('Variable(LlavesLaboratorio)','>=','BarreraLlave.Variable(RequiereLlaves)')],[op('Delete','BarreraLlave','')]))
for trigger in [[op('KeyReleased','','F2')],[op('IsCursorOnObject','BotonColisiones','','yes',''),op('MouseButtonFromTextReleased','','"Left"')]]:common.append(ev(trigger,[setv('VerColisiones','1-Variable(VerColisiones)')]))
# Native click-to-approach and keyed conversation start.
idle=[num('Dialogo','=',0),num('EstadoDerrota','=',0),num('Consumida','=',0)]
common.append(ev(idle+[op('IsCursorOnObject','NPCMapa','','yes',''),op('MouseButtonFromTextReleased','','"Left"'),op('NumberObjectVariable','NPCMapa','PuedeHablar','=','1')],[op('SetStringVariable','NPCObjetivo','=','NPCMapa.VariableString(Id)'),setv('DialogPendiente',1)]))
for sign,action in [('>','Right'),('<','Left')]:common.append(foreach('NPCMapa',[num('Dialogo','=',0),num('DialogPendiente','=',1),op('StringObjectVariable','NPCMapa','Id','=','VariableString(NPCObjetivo)'),cmp('NPCMapa.X()-Sofia.X()',sign,'140' if sign=='>' else '-140')],[op('PlatformBehavior::Simulate'+action+'Key','Sofia','PlatformerObject')]))
for trigger in [[num('DialogPendiente','=',1),op('StringObjectVariable','NPCMapa','Id','=','VariableString(NPCObjetivo)')],[op('KeyReleased','','Return')],[op('KeyReleased','','e')],[op('IsCursorOnObject','BotonHablar','','yes',''),op('MouseButtonFromTextReleased','','"Left"')]]:
 common.append(foreach('NPCMapa',idle+[op('NumberObjectVariable','NPCMapa','PuedeHablar','=','1'),cmp('abs(NPCMapa.X()-Sofia.X())','<','155'),cmp('abs(NPCMapa.Y()-Sofia.Y())','<','160')]+trigger,[setv('Dialogo',1),setv('Consumida',1),setv('DialogPendiente',0),setv('Destino',-1),op('DialogueTree::StartDialogueFromBranch','NPCMapa.VariableString(Dialogo)')]))
common.append(ev([num('Dialogo','=',1)],[op('Show','CajaDialogo',''),op('Show','TextoDialogo',''),text('TextoDialogo','DialogueTree::LineText()')]))
for trigger in [[op('KeyReleased','','Return')],[op('KeyReleased','','e')],[op('IsCursorOnObject','CajaDialogo','','yes',''),op('MouseButtonFromTextReleased','','"Left"')]]:common.append(ev([num('Dialogo','=',1),num('Consumida','=',0),op('DialogueTree::IsDialogueLineType','"text"')]+trigger,[op('DialogueTree::GoToNextLine'),setv('Consumida',1)]))
common.append(ev([num('Dialogo','=',1),op('DialogueTree::IsDialogueRunning',inv=True)],[setv('Dialogo',0),setv('Consumida',1)]))
for state in [0,1]:common.append(ev([num('Dialogo','=',state)],[op('Show' if state==0 else 'Hide',n,'') for n in ['Izquierda','Derecha','Subir','Bajar','Saltar','BotonHablar']]))
# A tiny rendering-only bridge is used because the native overlay must show actual sprite polygons.
common.append({'type':'BuiltinCommonInstructions::JsCode','parameterObjects':'','inlineCode':'''const draw=runtimeScene.getObjects('ColisionesMapa')[0];if(!draw)return;draw.clear();if(!runtimeScene.getVariables().get('VerColisiones').getAsNumber())return;
const types={SueloPiso:'65;230;130',EscaleraPiso:'60;150;255',BloqueMapa:'65;230;130',BarreraLlave:'240;180;40',Sofia:'30;240;255',PinchosPropuesta:'255;65;65',RecogibleMapa:'255;230;65',CheckpointMapa:'170;255;90',NPCMapa:'210;120;255'};
for(const [name,color] of Object.entries(types)){draw.setOutlineColor(color);for(const o of runtimeScene.getObjects(name)){if(o.isHidden()||(o.hasBehavior('Platform')&&!o.getBehavior('Platform').activated()))continue;for(const box of o.getHitBoxes()){const v=box.vertices;for(let k=0;k<v.length;k++)draw.drawLineV2(v[k][0],v[k][1],v[(k+1)%v.length][0],v[(k+1)%v.length][1],2)}}}'''})
p['externalEvents'].append({'name':'LaboratorioMapas','associatedLayout':NAME,'events':common});p['externalEventsFolderStructure']['children'].append({'itemName':'LaboratorioMapas'});s['events'].append({'type':'BuiltinCommonInstructions::Link','include':{'includeConfig':0},'target':'LaboratorioMapas'})
s['objectsFolderStructure']={'folderName':'__ROOT','children':[{'folderName':'01 · Personaje y NPC','children':[{'objectName':n} for n in ['Sofia','NPCMapa']]},{'folderName':'02 · Mapa y colisiones','children':[{'objectName':n} for n in ['SueloPiso','EscaleraPiso','BloqueMapa','BarreraLlave','PinchosPropuesta']]},{'folderName':'03 · Recogibles y checkpoints','children':[{'objectName':n} for n in ['RecogibleMapa','CheckpointMapa']]},{'folderName':'04 · Presentación y biblioteca','children':[{'objectName':o['name']} for o in s['objects'] if o['name'] not in ['Sofia','NPCMapa','SueloPiso','EscaleraPiso','BloqueMapa','BarreraLlave','PinchosPropuesta','RecogibleMapa','CheckpointMapa']]}]}
p['layouts'].append(s);p['layoutsFolderStructure']['children'].append({'folderName':'04 · Laboratorio de mapas','children':[{'itemName':NAME}]});F.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print('Laboratorio_Mapas_Universal agregado; escenas anteriores conservadas.')
