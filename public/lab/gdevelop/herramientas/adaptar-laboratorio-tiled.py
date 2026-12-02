from pathlib import Path
from PIL import Image
import json,copy,uuid
B=Path('sofia_gdevelop');F=B/'propuesta-platon-parallax.json';d=json.loads(F.read_text(encoding='utf8'));s=next(s for s in d['layouts'] if s['name']=='Laboratorio_Mapas_Universal');g=next(e for e in d['externalEvents'] if e['name']=='LaboratorioMapas')
assert not any(o['name']=='MapaTiled' for o in s['objects']), 'Adaptación ya aplicada: editar el proyecto directamente.'
def op(n,*a,inv=False):
 r={'type':{'value':n},'parameters':list(a)}
 if inv:r['type']['inverted']=True
 return r
def ev(c,a):return {'type':'BuiltinCommonInstructions::Standard','conditions':c,'actions':a,'events':[]}
def setv(n,v):return op('SetNumberVariable',n,'=',str(v))
def num(n,c,v):return op('NumberVariable',n,c,str(v))
def cmp(a,c,b):return op('BuiltinCommonInstructions::CompareNumbers',a,c,str(b))
def put(n,v):
 x=next((v1 for v1 in s['variables'] if v1['name']==n),None)
 if x:x['value']=v
 else:s['variables'].append({'name':n,'type':'string' if isinstance(v,str) else 'number','value':v})
# A real editable Tiled example, with a small atlas packed from existing Kenney art.
folder=B/'mapas';folder.mkdir(exist_ok=True);atlas=Image.new('RGBA',(384,64));images=['assets/kenney/tiles/terrain_stone_horizontal_middle.png','assets/kenney/tiles/terrain_stone_block_center.png','assets/kenney/tiles/terrain_stone_horizontal_middle.png','assets/kenney-caverna-remastered/ladderMid.png','assets/kenney-trampas/pinchos-metal-puntiagudos.png','assets/kenney-caverna-remastered/gemBlue.png']
for i,path in enumerate(images):
 img=Image.open(B/path).convert('RGBA');img.thumbnail((64,64),Image.Resampling.LANCZOS);atlas.alpha_composite(img,(i*64+(64-img.width)//2,64-img.height))
atlas.save(folder/'laboratorio-kenney.png');W,H=40,34
terrain=[0]*(W*H);ladder=[0]*(W*H);danger=[0]*(W*H)
for row in [9,20,31]:
 for col in range(0 if row==31 else 4,W):terrain[row*W+col]=1 if row==31 else 3
for row in range(8,32):ladder[row*W+10]=4
for col in [13,29]:danger[30*W+col]=5
layers=[]
for i,(name,data) in enumerate([('Terreno',terrain),('Escaleras',ladder),('Peligros',danger)]):layers.append({'data':data,'height':H,'id':i+1,'name':name,'opacity':1,'type':'tilelayer','visible':True,'width':W,'x':0,'y':0})
tiles=[]
for i,typ in enumerate(['suelo','suelo','plataforma','escalera','peligro','decoracion']):
 tile={'id':i,'type':typ,'class':typ}
 if typ=='peligro':tile['objectgroup']={'draworder':'index','objects':[{'id':1,'x':0,'y':40,'width':64,'height':24,'rotation':0,'type':'peligro','class':'peligro','visible':True}]}
 tiles.append(tile)
mapdata={'compressionlevel':-1,'height':H,'infinite':False,'layers':layers,'nextlayerid':4,'nextobjectid':2,'orientation':'orthogonal','renderorder':'right-down','tiledversion':'1.10.2','tileheight':64,'tilesets':[{'firstgid':1,'columns':6,'image':'laboratorio-kenney.png','imageheight':64,'imagewidth':384,'margin':0,'name':'Laboratorio Kenney','spacing':0,'tilecount':6,'tileheight':64,'tilewidth':64,'tiles':tiles}],'tilewidth':64,'type':'map','version':'1.10','width':W}
(folder/'laboratorio.json').write_text(json.dumps(mapdata,indent=2)+'\n',encoding='utf8')
for kind,path in [('json','mapas/laboratorio.json'),('image','mapas/laboratorio-kenney.png')]:
 if not any(r['name']==path for r in d['resources']['resources']):d['resources']['resources'].append({'name':path,'file':path,'kind':kind,'metadata':'','userAdded':True})
# Remove the example's imposed floors. The Tiled JSON is the only terrain source now.
s['instances']=[i for i in s['instances'] if i['name'] not in ['SueloPiso','EscaleraPiso','GuiaPiso1','GuiaPiso2','GuiaPiso3','GuiaPiso4','PinchosPropuesta']]
s['events']=[e for e in s['events'] if not e.get('name','').startswith('PISOS') and e.get('object')!='SueloPiso']
for n,v in [('MapaListo',0),('InicioX',128),('InicioY',2000),('MapaOffsetY',16),('Combate',0),('RespawnX',128),('RespawnY',2000),('DescensoInicialTerminado',1)]:put(n,v)
base=copy.deepcopy(next(i for i in s['instances'] if i['name']=='Sofia'))
for name,typ,tag,color,behavior in [('MapaTiled','TileMap::TileMap','', '255;255;255',None),('SolidosTiled','TileMap::CollisionMask','suelo','65;230;130','Platform'),('PlataformasTiled','TileMap::CollisionMask','plataforma','90;230;160','Jumpthru'),('EscalerasTiled','TileMap::CollisionMask','escalera','60;150;255','Ladder'),('PeligrosTiled','TileMap::CollisionMask','peligro','255;65;65',None)]:
 content={'tilemapJsonFile':'mapas/laboratorio.json','tilesetJsonFile':''}
 if typ=='TileMap::TileMap':content.update(tilemapAtlasImage='mapas/laboratorio-kenney.png',displayMode='visible',layerIndex=0,levelIndex=0,animationSpeedScale=1,animationFps=4,collisionMaskTag='',isCollisionMaskEnabled=False)
 else:content.update(collisionMaskTag=tag,layerIndex=0,useAllLayers=True,debugMode=False,fillColor=color,outlineColor=color,fillOpacity=28,outlineOpacity=220,outlineSize=2)
 obj={'name':name,'type':typ,'variables':[],'effects':[],'behaviors':[],'content':content}
 if behavior:obj['behaviors']=[{'name':'Platform','type':'PlatformBehavior::PlatformBehavior','canBeGrabbed':False,'platformType':behavior,'yGrabOffset':0}]
 s['objects'].append(obj);i=copy.deepcopy(base);i.update(name=name,x=0,y=16,customSize=False,width=2560,height=2176,zOrder=10 if typ=='TileMap::TileMap' else 1000,persistentUuid=str(uuid.uuid4()),numberProperties=[],stringProperties=[],initialVariables=[]);s['instances'].append(i)
for group in s['objectsGroups']:
 if group['name']=='SolidosParaCabeza':group['objects'] += [{'name':'SolidosTiled'},{'name':'PlataformasTiled'}]
# Native map-loading gate and bounds derived from the imported map, not a fixed number of floors.
s['events'].insert(0,{'type':'BuiltinCommonInstructions::Group','name':'TILED · carga, límites y punto de inicio','events':[
 ev([op('SceneJustBegins','')],[op('ActivateBehavior','Sofia','PlatformerObject','no'),op('SetX','Sofia','=','Variable(InicioX)'),op('SetY','Sofia','=','Variable(InicioY)'),setv('RespawnX','Variable(InicioX)'),setv('RespawnY','Variable(InicioY)')]),
 ev([num('MapaListo','=',0),cmp('MapaTiled.Width()','>',0),cmp('SolidosTiled.Width()','>',0)],[setv('AnchoMundo','MapaTiled.Width()'),setv('AltoMundo','MapaTiled.Height()+Variable(MapaOffsetY)'),setv('MapaListo',1),op('ActivateBehavior','Sofia','PlatformerObject','yes')]),
 ev([op('PlatformBehavior::IsOnLadder','Sofia','PlatformerObject'),num('EstadoDerrota','=',0)],[setv('CameraSueloY','max(360,Sofia.Y()-(Variable(CameraPiesPantalla)-360))'),op('ChangeAnimation','Sofia','=','2'),op('ChangeSprite','Sofia','=','mod(floor(abs(Sofia.Y())/16),6)')]),
 ev([],[op('ActivateBehavior','PlataformasTiled','Platform','yes')]),
 ev([op('KeyPressed','','Down'),op('PlatformBehavior::IsOnLadder','Sofia','PlatformerObject')],[op('ActivateBehavior','PlataformasTiled','Platform','no')]),
 ev([op('IsCursorOnObject','Bajar','','yes',''),op('MouseButtonFromTextPressed','','"Left"'),op('PlatformBehavior::IsOnLadder','Sofia','PlatformerObject')],[op('ActivateBehavior','PlataformasTiled','Platform','no')])
]})
# The existing native defeat/respawn sequence now listens to Tiled hazard masks as well.
def scan(es):
 for e in es:yield e;yield from scan(e.get('events',[]))
for e in scan(s['events']):
 for c in e.get('conditions',[]):
  if c.get('type',{}).get('value')=='CollisionNP' and 'PinchosPropuesta' in c.get('parameters',[]):c['parameters']=[('PeligrosTiled' if x=='PinchosPropuesta' else x) for x in c['parameters']]
# Fix the header expression (GDevelop uses NewLine(), not JavaScript newline literals).
for e in g['events']:
 for a in e.get('actions',[]):
  if (a.get('parameters') or [None])[0]=='TextoDialogo' and a['type']['value'].endswith('SetValue'):a['parameters'][-1]='VariableString(DialogNombre)+NewLine()+DialogueTree::LineText()'
 if e['type']=='BuiltinCommonInstructions::JsCode':
  e['inlineCode']=e['inlineCode'].replace("draw.clear();if(!runtimeScene.getVariables().get('VerColisiones').getAsNumber())return;","draw.clear();const enabled=!!runtimeScene.getVariables().get('VerColisiones').getAsNumber();for(const n of ['SolidosTiled','PlataformasTiled','EscalerasTiled','PeligrosTiled'])for(const o of runtimeScene.getObjects(n))o.setDebugMode(enabled);if(!enabled)return;")
for i in s['instances']:
 if i['name']=='RecogibleMapa':i['numberProperties']=[{'name':'animation','value':{'moneda':0,'cristal':1,'llave':2}[next(v['value'] for v in i['initialVariables'] if v['name']=='Tipo')]}]
s['objectsFolderStructure']['children'].insert(0,{'folderName':'00 · Mapa de Tiled (cambiar archivo aquí)','children':[{'objectName':n} for n in ['MapaTiled','SolidosTiled','PlataformasTiled','EscalerasTiled','PeligrosTiled']]})
F.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print('Laboratorio adaptado a Tilemap externo real y máscaras por clases de Tiled.')
