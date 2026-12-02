"""Import the author's TMX without changing its layout; pack the referenced used tiles."""
from pathlib import Path
from PIL import Image
import xml.etree.ElementTree as ET
import json,copy,uuid,shutil,math,sys,argparse
B=Path(__file__).resolve().parents[1];args=argparse.ArgumentParser();args.add_argument('--source',type=Path,default=Path('C:/Users/USUARIO/Desktop/Tiles/Habitación_3Pisos.tmx'));SRC=args.parse_args().source;OUT=B/'mapas/habitacion-3pisos';OUT.mkdir(exist_ok=True,parents=True)
r=ET.parse(SRC).getroot();W,H,TW,TH=[int(r.get(n)) for n in ['width','height','tilewidth','tileheight']];assert TW==TH==64 and r.get('infinite')=='0'
def copy_file(a,b):
 if a.resolve()!=b.resolve():shutil.copy2(a,b)
original=OUT/'originales';original.mkdir(exist_ok=True);copy_file(SRC,original/SRC.name);copy_file(SRC.with_suffix('.png'),OUT/'referencia.png') if SRC.with_suffix('.png').exists() else None;sets=[]
for ref in r.findall('tileset'):
 tsfile=SRC.parent/ref.get('source');ts=ET.parse(tsfile).getroot();image=ts.find('image');imagefile=tsfile.parent/image.get('source');assert imagefile.exists(),imagefile
 sets.append((int(ref.get('firstgid')),ts,Image.open(imagefile).convert('RGBA')));copy_file(tsfile,original/tsfile.name);dest=original/image.get('source');dest.parent.mkdir(exist_ok=True,parents=True);copy_file(imagefile,dest)
layers=[];used=set()
for layer in r.findall('layer'):
 data=layer.find('data');assert data.get('encoding')=='csv';values=[int(x) for x in data.text.replace('\n','').split(',') if x.strip()];assert len(values)==W*H;used.update(x&0x0fffffff for x in values if x)
 layers.append({'id':int(layer.get('id')),'name':layer.get('name'),'type':'tilelayer','width':W,'height':H,'opacity':float(layer.get('opacity','1')),'visible':layer.get('visible','1')!='0','x':0,'y':0,'data':values})
used=sorted(used);mapping={gid:i+1 for i,gid in enumerate(used)};cols=8;rows=math.ceil(len(used)/cols);atlas=Image.new('RGBA',(cols*64,rows*64));tiles=[];report=[]
for index,gid in enumerate(used):
 first,ts,img=next(t for t in reversed(sets) if t[0]<=gid);local=gid-first;spacing=int(ts.get('spacing','0'));margin=int(ts.get('margin','0'));count=int(ts.get('columns'));x=margin+(local%count)*(64+spacing);y=margin+(local//count)*(64+spacing);tile=img.crop((x,y,x+64,y+64));atlas.alpha_composite(tile,((index%cols)*64,(index//cols)*64));name=ts.get('name');kind='suelo';polys=[]
 if name.startswith('terrain_stone_cloud') or name=='terrain_stone_block':kind='plataforma'
 if name=='spikes':kind='peligro';polys=[[(0,64),(16,32),(32,64)],[(32,64),(48,32),(64,64)]]
 # These atlas tiles form the author's mirrored, continuous two-tile ramp.
 if name=='spritesheet-tiles-default' and local==298:polys=[[(0,0),(64,32),(64,64),(0,64)]]
 if name=='spritesheet-tiles-default' and local==299:polys=[[(0,32),(64,64),(0,64)]]
 obj={'id':index,'type':kind,'class':kind}
 if polys:obj['objectgroup']={'draworder':'index','objects':[{'id':n+1,'x':0,'y':0,'width':0,'height':0,'rotation':0,'visible':True,'polygon':[{'x':px,'y':py} for px,py in poly]} for n,poly in enumerate(polys)]}
 tiles.append(obj);report.append({'gid_original':gid,'gid_empaquetado':index+1,'tileset':name,'tile_local':local,'clase':kind,'poligonos':polys})
for layer in layers:layer['data']=[((gid&0xf0000000)|mapping[gid&0x0fffffff]) if gid else 0 for gid in layer['data']]
atlasname='habitacion-3pisos-atlas.png';atlas.save(OUT/atlasname);mapname='habitacion-3pisos.json';m={'type':'map','version':'1.10','tiledversion':r.get('tiledversion'),'orientation':'orthogonal','renderorder':r.get('renderorder'),'width':W,'height':H,'tilewidth':64,'tileheight':64,'infinite':False,'nextlayerid':int(r.get('nextlayerid')),'nextobjectid':int(r.get('nextobjectid')),'layers':layers,'tilesets':[{'firstgid':1,'name':'Habitacion 3 pisos · tiles originales','tilewidth':64,'tileheight':64,'tilecount':len(used),'columns':cols,'image':atlasname,'imagewidth':cols*64,'imageheight':rows*64,'margin':0,'spacing':0,'tiles':tiles}]};(OUT/mapname).write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf8');(OUT/'importacion.json').write_text(json.dumps({'fuente':str(SRC),'rejilla':[W,H],'pixeles':[W*64,H*64],'gids_y_giros_conservados':True,'tiles':report},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
F=B/'propuesta-platon-parallax.json';p=json.loads(F.read_text(encoding='utf8'));backup=B/'archivo/antes-importar-habitacion3pisos.json'
if not backup.exists():backup.write_bytes(F.read_bytes())
s=next(s for s in p['layouts'] if s['name']=='Laboratorio_Mapas_Universal');
if next(o for o in s['objects'] if o['name']=='MapaTiled')['content']['tilemapJsonFile']=='mapas/habitacion-3pisos/habitacion-3pisos.json':
 print('Mapa actualizado. Objetos, controles y edición de GDevelop conservados.');sys.exit(0)
mapresource='mapas/habitacion-3pisos/'+mapname;atlasresource='mapas/habitacion-3pisos/'+atlasname
for kind,path in [('json',mapresource),('image',atlasresource)]:
 if not any(res['name']==path for res in p['resources']['resources']):p['resources']['resources'].append({'name':path,'file':path,'kind':kind,'metadata':'','userAdded':True})
for o in s['objects']:
 if o['name'] in ['MapaTiled','SolidosTiled','PlataformasTiled','EscalerasTiled','PeligrosTiled']:
  o['content']['tilemapJsonFile']=mapresource
  if o['name']=='MapaTiled':o['content']['tilemapAtlasImage']=atlasresource
for v in s['variables']:
 if v['name'] in ['InicioX','RespawnX']:v['value']=352
 if v['name'] in ['InicioY','RespawnY']:v['value']=32
 if v['name']=='MapaOffsetY':v['value']=0
 if v['name']=='DescensoInicialTerminado':v['value']=0
 if v['name']=='AnchoMundo':v['value']=3840
 if v['name']=='AltoMundo':v['value']=3072
s['title']='Sofía · Tu habitación de tres pisos (Tiled)'
s['instances']=[i for i in s['instances'] if i['name'] not in ['BloqueMapa','BarreraLlave']]
for i in s['instances']:
 if i['name'] in ['MapaTiled','SolidosTiled','PlataformasTiled','EscalerasTiled','PeligrosTiled']:i.update(x=0,y=0,width=3840,height=3072,customSize=False)
 if i['name']=='Sofia':i.update(x=352,y=32)
coins=iter([(460,2816),(540,2816),(1300,2560),(1540,2560),(2050,2304),(1320,1984)])
checks=iter([(600,2806,'Suelo de la caverna'),(1630,2550,'Primera plataforma')]);npcs=iter([(1060,2880,'Guía de mapas'),(2140,2368,'Investigador')])
for i in s['instances']:
 if i['name']=='RecogibleMapa':i['x'],i['y']=next(coins)
 if i['name']=='CheckpointMapa':i['x'],i['y'],name=next(checks);next(v for v in i['initialVariables'] if v['name']=='Nombre')['value']=name
 if i['name']=='NPCMapa':i['x'],i['y'],name=next(npcs);next(v for v in i['initialVariables'] if v['name']=='Nombre')['value']=name
F.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print('TMX integrado:',W*64,'x',H*64,';',len(used),'tiles; mismos giros, rampas y distribución.')
