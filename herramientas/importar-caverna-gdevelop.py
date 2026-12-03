"""Importación explícita de las cinco salas aprobadas a Tiled JSON y datos Phaser.
No modifica GDevelop. No ejecutar de nuevo sobre ediciones posteriores sin comparar.
"""
from pathlib import Path
import json,hashlib,shutil,math,sys
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT.parent/'sofia_gdevelop'
if not (SOURCE/'propuesta-platon-parallax.json').exists(): SOURCE=ROOT/'public/lab/gdevelop'
project=json.loads((SOURCE/'propuesta-platon-parallax.json').read_text(encoding='utf-8-sig'))
path=ROOT/'public/worlds/plato.json';world=json.loads(path.read_text(encoding='utf-8-sig'))
if world['interiors']['entrada'].get('tilemap') and '--refresh' not in sys.argv: raise SystemExit('Ya importado. Edita los TMJ y usa el importador Tiled; no regeneres las salas del autor.')
out=ROOT/'public/maps/plato';out.mkdir(parents=True,exist_ok=True)
assets=ROOT/'public/assets/maps/plato';assets.mkdir(parents=True,exist_ok=True)
resources={r['name']:r.get('file',r['name']) for r in project['resources']['resources']}
sources={};added_assets={};added_behaviors={};added_inventory={}
def prop(**values):return [{'name':k,'type':'bool' if isinstance(v,bool) else 'float' if isinstance(v,(float,int)) else 'string','value':v} for k,v in values.items()]
def image(name):
 source=SOURCE/resources.get(name,name)
 if not source.exists():source=ROOT/'public/lab/gdevelop'/resources.get(name,name)
 sha=hashlib.sha256(source.read_bytes()).hexdigest();dest=assets/(sha[:20]+source.suffix.lower())
 if not dest.exists():shutil.copy2(source,dest)
 w,h=Image.open(dest).size;id='map-'+sha[:20]
 asset={'src':dest.relative_to(ROOT/'public').as_posix(),'width':min(2048,w),'height':min(2048,h),'kind':'rock','label':source.stem[:100]}
 world['assets'][id]=asset;added_assets[id]=asset;sources[id]={'source':resources.get(name,name),'sha256':sha,'file':asset['src']}
 return id,dest,w,h
def merge(rects):
 rows={}
 for x,y,w,h in rects:rows.setdefault((y,h),[]).append((x,w))
 runs=[]
 for (y,h),values in sorted(rows.items()):
  for x,w in sorted(set(values)):
   if runs and runs[-1][1]==y and runs[-1][3]==h and abs(runs[-1][0]+runs[-1][2]-x)<.01:runs[-1][2]+=w
   else:runs.append([x,y,w,h])
 result=[]
 for x,y,w,h in runs:
  previous=next((r for r in result if r[0]==x and r[2]==w and abs(r[1]+r[3]-y)<.01),None)
  if previous:previous[3]+=h
  else:result.append([x,y,w,h])
 return result
names={'entrada':'A_Pozo','prisioneros':'B_Prisioneros','fuego':'C_Proyecciones','ascenso':'D_Escalada','salida':'E_Exterior'}
maps={}
for room_id,suffix in names.items():
 scene=next(s for s in project['layouts'] if s['name']=='Propuesta_Platon_'+suffix)
 objects={o['name']:o for o in scene['objects']};variables={v['name']:v.get('value') for v in scene['variables']}
 width,height=int(variables['AnchoMundo']),int(variables['AltoMundo']);cols,rows=math.ceil(width/64),math.ceil(height/64)
 gids={};tiles=[];layers={};normal=[];oneway=[];hazards=[];slopes=[];coins=[];used=set();oid=1
 def tile(frame):
  name=frame['image']
  if name in gids:return gids[name]
  id,dest,w,h=image(name);used.add(id);gid=len(tiles)+1;gids[name]=gid
  tiles.append({'id':gid-1,'image':'../../'+dest.relative_to(ROOT/'public').as_posix(),'imagewidth':w,'imageheight':h,'properties':prop(asset=id)})
  return gid
 def layer(name,type='objectgroup',depth=-5,px=1,py=1):
  if name not in layers:
   layers[name]={'id':len(layers)+1,'name':name,'type':type,'visible':True,'opacity':1,'offsetx':0,'offsety':0,'parallaxx':px,'parallaxy':py,'properties':prop(depth=depth)}
   if type=='tilelayer':layers[name].update(width=cols,height=rows,x=0,y=0,data=[0]*(cols*rows))
   else:layers[name]['objects']=[]
  return layers[name]
 for instance in scene['instances']:
  name=instance['name'];obj=objects.get(name)
  if not obj or obj.get('type')!='Sprite':continue
  if name in ['Sofia','PanelUI','SensorCabeza','CajaDialogo','AuraRecogible','DestelloRecogible','OscuridadLinterna','OscuridadTotal','PortalSuperficie','LinternaPropuesta','PergaminoPropuesta','Custodio','PlatonPropuesta','CompaneroEscala'] or name.startswith('PrisioneroPropuesta'):continue
  if name not in ['CuevaBase','CuevaLejana','CuevaMedia','CuevaCercana','TechoCueva','DienteTecho','DienteSuelo','PinchosPropuesta','GrupoCristalesTerminado','SombraCaballo','SombraJarron','SombraSoldado','FiguraCaballo','FiguraVasija','FiguraSoldado','Fuego','HaloCalido','RampaExterior','MontanasMockup','PinoMockup','TemploAteneaTerminado','MonedaKenney'] and not name.startswith(('Terreno_','Repisa_')):continue
  direction=obj['animations'][0]['directions'][0];frames=direction['sprites'];frame=frames[0];gid=tile(frame)
  if len(frames)>1:tiles[gid-1]['animation']=[{'tileid':tile(f)-1,'duration':round(direction.get('timeBetweenFrames',.13)*1000)} for f in frames]
  _,_,iw,ih=image(frame['image']);w=instance.get('width',iw);h=instance.get('height',ih)
  origin=frame.get('originPoint',{});ox=origin.get('x',0)/iw;oy=origin.get('y',0)/ih
  x=instance['x']-ox*w;y=instance['y']-oy*h;angle=instance.get('angle',0)
  if name=='MonedaKenney':coins.append({'x':x+w/2,'y':y+h,'w':w,'h':h,'gid':gid});continue
  behavior=next((b for b in obj.get('behaviors',[]) if b['type']=='PlatformBehavior::PlatformBehavior'),None)
  if behavior:
   tiles[gid-1]['class']='escalera' if name=='RampaExterior' else 'plataforma' if behavior.get('platformType')=='Jumpthru' else 'suelo'
   if frame.get('customCollisionMask'):tiles[gid-1]['objectgroup']={'type':'objectgroup','objects':[{'id':n+1,'x':0,'y':0,'polygon':poly} for n,poly in enumerate(frame['customCollisionMask'])]}
   if name=='RampaExterior':slopes.append({'id':'rampa-exterior','type':'stairs','x':x,'y':y+h,'w':w,'h':h,'bottom':y})
   elif behavior.get('platformType')=='Jumpthru':oneway.append((x,y,w,min(12,h)))
   else:normal.append((x,y,w,h))
  if name=='PinchosPropuesta':tiles[gid-1]['class']='peligro';hazards.append((x+w*.08,y+h*.48,w*.84,h*.5))
  background=instance.get('layer','')
  speeds={'FondoLejano':(.12,.08,-100),'FondoMedio':(.3,.14,-80),'FondoCercano':(.55,.2,-60)}
  if background in speeds:
   px,py,depth=speeds[background];target=layer(background,depth=depth,px=px,py=py)
  elif name.startswith(('Terreno_','Repisa_')) and angle==0 and x%64==0 and y%64==0 and w==64 and h==64:
   target=layer('Terreno',type='tilelayer',depth=-10);index=round(y/64)*cols+round(x/64)
   if 0<=index<len(target['data']):target['data'][index]=gid
   continue
  else:target=layer('Decoración '+str(instance.get('zOrder',0)),depth=min(10,instance.get('zOrder',0))-8)
  pp={}
  if name.startswith('Sombra'):pp.update(tint=0x080d1f,alpha=.72,sway=True)
  if name=='HaloCalido':pp.update(alpha=.28)
  if name=='Fuego':pp.update(depth=5)
  target['objects'].append({'id':oid,'name':name,'gid':gid,'x':x,'y':y+h,'width':w,'height':h,'rotation':angle,'visible':True,'properties':prop(**pp)});oid+=1
 regions=[]
 for kind,rects in [('solid',normal),('floor',oneway),('hazard',hazards)]:
  for index,(x,y,w,h) in enumerate(merge(rects) if kind!='hazard' else rects):
   regions.append({'id':kind+'-'+str(index),'type':'event' if kind=='hazard' else kind,'x':round(x,4),'y':round(y,4),'w':round(w,4),'h':round(h,4),**({'oneWay':True} if kind=='floor' else {}),**({'hazard':True} if kind=='hazard' else {})})
 regions+=slopes
 gameplay=layer('Jugabilidad',depth=0)
 for r in regions:gameplay['objects'].append({'id':oid,'name':r['id'],'class':'peligro' if r.get('hazard') else 'plataforma' if r.get('oneWay') else 'escalera' if r['type']=='stairs' else 'suelo','x':r['x'],'y':r['y'],'width':r['w'],'height':r['h'],'properties':prop(gameplay=True,generated=True,**({'bottom':r['bottom']} if 'bottom' in r else {}))});oid+=1
 room=world['interiors'][room_id];room.update(width=width,height=height,floor=variables['RespawnY'],spawn={'x':variables['RespawnX'],'y':variables['RespawnY']},regions=regions)
 room.pop('backgroundGround',None);room.pop('entryFall',None)
 room['tilemap']={'src':'maps/plato/'+room_id+'.tmj','assets':sorted(used),'actorHeight':118,'jumpHeight':300,'airTime':.8,'maxFall':1800,'speed':280,'revision':'kenney-original-1'}
 if room_id=='entrada':room['entryFall']={'height':variables['RespawnY']-next(i['y'] for i in scene['instances'] if i['name']=='Sofia')}
 def support(x,near):
  ys=[r['y'] for r in regions if r['type'] in ['solid','floor'] and r['x']<=x<=r['x']+r['w']]
  return min(ys,key=lambda y:abs(y-near)) if ys else near
 left={'x':64,'y':support(64,room['floor'])};right={'x':width-64,'y':support(width-64,room['floor']-1000 if room_id=='ascenso' else room['floor'])}
 bindings={'entrada-prisioneros':right,'entrada-planeta':{'x':160,'y':1536},'lampara-sofia':{'x':1153,'y':1248},'antorcha-entrada':{'x':450,'y':1450},'prisioneros-entrada':left,'prisioneros-fuego':right,'prisioneros-ascenso':right,'prisionero-encadenado':{'x':430,'y':832},'prisionero-se-queda':{'x':430,'y':832},'otros-encadenados':{'x':590,'y':832},'cadenas-prisionero':{'x':430,'y':832},'pared-proyecciones':{'x':780,'y':650},'fuego-prisioneros':left,'fuego-ascenso':right,'ascenso-prisioneros':left,'ascenso-salida':right,'salida-ascenso':left,'salida-planeta':{'x':2240,'y':384},'platon-salida':{'x':1800,'y':384},'prisionero-libre-salida':{'x':1660,'y':384}}
 for item in room['items']:
  if item['id']=='paso-piedra-visible':continue
  if item['id'] in bindings:
   item.update(bindings[item['id']]);item.pop('hotspot',None)
  if item.get('passage')=='left':item.update(x=48,y=left['y'])
  if item.get('passage')=='right':item.update(x=width-48,y=right['y'])
 room['items']=[i for i in room['items'] if i['id'] not in ['paso-piedra-visible','antorcha-entrada','prisioneros-ascenso','otros-encadenados-2','otros-encadenados-3'] and not i['id'].startswith('kenney-coin-')]
 if room_id=='prisioneros':
  original=next(i for i in room['items'] if i['id']=='otros-encadenados')
  for k,x in enumerate([750,910]):room['items'].append({**original,'id':'otros-encadenados-'+str(k+2),'x':x,'instanceId':'otros-encadenados-'+str(k+2)})
 if room_id=='fuego':
  for e in room.get('encounters',[]):e.update(x=1083,y=832,scale=.75,zone={'min':820,'max':1230},checkpoint={'x':96,'y':832});e['hitbox']={'width':60,'height':114}
  room['lighting']['lights']=[{'x':955,'y':725,'radius':630}]
 # Preserve the story's stable IDs while drawing all collectible coins at their original coordinates.
 coinfiles=[SOURCE/'assets/kenney/tiles/coin_gold.png',SOURCE/'assets/kenney/tiles/coin_gold_side.png']
 sheet=Image.new('RGBA',(128,64))
 for n,file in enumerate(coinfiles):
  if not file.exists():file=ROOT/'public/lab/gdevelop/assets/kenney/tiles'/file.name
  sheet.alpha_composite(Image.open(file).convert('RGBA').resize((64,64)),(n*64,0))
 coinpath=assets/'moneda-animada.png';sheet.save(coinpath)
 coinasset={'src':coinpath.relative_to(ROOT/'public').as_posix(),'width':32,'height':32,'kind':'scroll','label':'Moneda Kenney','animation':{'columns':2,'rows':1,'frames':2,'frameRate':5,'anchorY':1}}
 world['assets']['kenney-coin']=coinasset;added_assets['kenney-coin']=coinasset
 added_inventory['moneda-kenney']={'name':'Monedas de exploración','asset':'kenney-coin','description':'Monedas encontradas al recorrer las habitaciones.','category':'coleccion','functionality':'Recuerdo de exploración; no sustituye los objetivos de aprendizaje.'}
 for n,c in enumerate(coins):
  id='kenney-coin-'+room_id+'-'+str(n+1);behavior={'actions':[{'type':'collect','item':'moneda-kenney','text':'Moneda recogida.'}]}
  world['interactions'][id]=behavior;added_behaviors[id]=behavior
  room['items'].append({'id':id,'type':'scroll','x':c['x'],'y':c['y'],'asset':'kenney-coin','label':'Moneda de exploración','behavior':id,'collectOnTouch':True})
  gameplay['objects'].append({'id':oid,'name':id,'class':'moneda','gid':c['gid'],'x':c['x']-16,'y':c['y'],'width':32,'height':32,'properties':prop(gameplay=True)});oid+=1
 for item in room['items']:
  if item['id'].startswith('kenney-coin-'):continue
  gameplay['objects'].append({'id':oid,'name':item['id'],'class':'npc' if item.get('characterId') else 'puerta' if item['type']=='door' else 'objeto','x':item['x'],'y':item['y'],'point':True,'properties':prop(gameplay=True,behavior=item.get('behavior',''))});oid+=1
 gameplay['objects'].append({'id':oid,'name':'inicio','class':'inicio','x':room['spawn']['x'],'y':room['spawn']['y'],'point':True,'properties':prop(gameplay=True)});oid+=1
 room['tilemap']['assets']=sorted(used)
 room['tilemap']['cameraMinY']=min(0,min([room['spawn']['y']]+[o['y'] for o in room['items'] if o['type']=='door'])-560)
 map={'backgroundcolor':'#bee3ff' if room_id=='salida' else '#30384e','type':'map','version':'1.10','tiledversion':'1.11.2','orientation':'orthogonal','renderorder':'right-down','infinite':False,'width':cols,'height':rows,'tilewidth':64,'tileheight':64,'nextobjectid':oid,'nextlayerid':len(layers)+1,'layers':sorted(layers.values(),key=lambda l:next((p['value'] for p in l['properties'] if p['name']=='depth'),0)),'tilesets':[{'firstgid':1,'name':'Recursos originales de la caverna','tilewidth':64,'tileheight':64,'columns':0,'tilecount':len(tiles),'tiles':tiles}],'properties':prop(sourceScene=scene['name'],spawnX=room['spawn']['x'],spawnY=room['spawn']['y'],floor=room['floor'],cameraMinY=room['tilemap']['cameraMinY'],**({'entryFallHeight':room['entryFall']['height']} if room.get('entryFall') else {}))}
 (out/(room_id+'.tmj')).write_text(json.dumps(map,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8');maps[room_id]={'sourceScene':scene['name'],'instances':len(scene['instances']),'regions':len(regions),'coins':len(coins)}
world.setdefault('inventoryItems',{}).update(added_inventory)
path.write_text(json.dumps(world,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
packpath=ROOT/'public/worlds/plato-visuals.json';pack=json.loads(packpath.read_text(encoding='utf-8'))
pack.update(assets=added_assets,interactions=added_behaviors,inventoryItems=added_inventory)
for id in names:
 room=world['interiors'][id];entry=pack['rooms'][id];entry['layout']={k:room[k] for k in ['height','width','floor','spawn','regions','tilemap','items','lighting','entryFall','encounters'] if k in room};entry['replaces']=list(set(entry['replaces']+[entry['asset']['src']]))
packpath.write_text(json.dumps(pack,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(out/'fuentes.json').write_text(json.dumps({'project':'propuesta-platon-parallax.json','sha256':hashlib.sha256((SOURCE/'propuesta-platon-parallax.json').read_bytes()).hexdigest(),'scenes':maps,'assets':sources},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(maps),flush=True)
