"""Importador reutilizable de mapas del autor. Sin --apply solo valida/prepara en memoria.
python herramientas/importar-tiled-phaser.py mapa.tmx --scene entrada [--apply]
Clases: suelo, plataforma, peligro, escalera; objetos: inicio, moneda, npc, puerta, objeto.
"""
from pathlib import Path
import argparse,json,hashlib,io,copy,datetime,subprocess
from PIL import Image
from tiled_data import read_map

ROOT=Path(__file__).resolve().parents[3]
ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('--world',default='plato');ap.add_argument('--scene',required=True);ap.add_argument('--solid-layer',action='append',default=[]);ap.add_argument('--apply',action='store_true');a=ap.parse_args()
if not all(c.isalnum() or c in '-_' for c in a.world+a.scene):raise SystemExit('ID de mundo/escena inválido.')
public=ROOT/'public';worldfile=public/'worlds'/(a.world+'.json');w=json.loads(worldfile.read_text(encoding='utf-8-sig'))
if a.scene not in w['interiors']:raise SystemExit('Crea primero la habitación en el editor; este importador conserva su identidad y guion.')
m=read_map(a.source);tw,th=m['tilewidth'],m['tileheight'];width,height=m['width']*tw,m['height']*th
if width<1280 or width>10000 or height<720 or height>10000:raise SystemExit('El mapa debe medir entre 1280×720 y 10000×10000 píxeles.')
props=lambda x:{p['name']:p.get('value') for p in x.get('properties',[])}
def layers(ls,dx=0,dy=0,visible=True):
 for l in ls:
  ox=dx+l.get('offsetx',0);oy=dy+l.get('offsety',0);show=visible and l.get('visible',True)
  if l['type']=='group':yield from layers(l.get('layers',[]),ox,oy,show)
  else:yield l,ox,oy,show
used=set()
for l,ox,oy,show in layers(m['layers']):
 if l['type']=='tilelayer':
  if not isinstance(l.get('data'),list):raise SystemExit('Exporta las capas JSON como matrices; TMX admite CSV y base64 zlib/gzip.')
  used.update(g&0x1fffffff for g in l['data'] if g)
 for o in l.get('objects',[]):
  if o.get('gid'):used.add(o['gid']&0x1fffffff)
sets=sorted(m['tilesets'],key=lambda s:s['firstgid']);originals={}
def definition(gid):
 s=next(s for s in reversed(sets) if s['firstgid']<=gid);id=gid-s['firstgid'];t=next((t for t in s.get('tiles',[]) if t['id']==id),{'id':id});return s,t
queue=list(used)
while queue:
 gid=queue.pop();s,t=definition(gid)
 for frame in t.get('animation',[]):
  ref=s['firstgid']+frame['tileid']
  if ref not in used:used.add(ref);queue.append(ref)
mapping={gid:gid for gid in used};pending={};assetids=set();normalized=[]
def resource(file,label):
 file=Path(file);data=file.read_bytes();sha=hashlib.sha256(data).hexdigest();id='map-'+sha[:20];dest=public/'assets/maps'/a.world/(sha[:20]+file.suffix.lower());pending[dest]=data
 with Image.open(file) as im:iw,ih=im.size
 w['assets'][id]={'src':dest.relative_to(public).as_posix(),'width':min(2048,iw),'height':min(2048,ih),'kind':'rock','label':label};assetids.add(id)
 return id,'../../'+dest.relative_to(public).as_posix(),iw,ih
for source in sets:
 selected=[gid for gid in used if definition(gid)[0] is source]
 if not selected:continue
 ts=copy.deepcopy(source)
 if source.get('image'):
  asset,image,iw,ih=resource(source['image'],source.get('name','Atlas'));ts.update(image=image,imagewidth=iw,imageheight=ih);ts['properties']=[p for p in ts.get('properties',[]) if p['name']!='asset']+[{'name':'asset','type':'string','value':asset}]
  for gid in selected:
   _,t=definition(gid);originals[gid]={**t,'imagewidth':source['tilewidth'],'imageheight':source['tileheight']}
 else:
  ts['tiles']=[]
  for gid in sorted(selected):
   _,t=definition(gid);asset,image,iw,ih=resource(t['image'],source.get('name','Tile'));tile=copy.deepcopy(t);tile.update(image=image,imagewidth=iw,imageheight=ih);tile['properties']=[p for p in tile.get('properties',[]) if p['name']!='asset']+[{'name':'asset','type':'string','value':asset}];ts['tiles'].append(tile);originals[gid]=tile
 normalized.append(ts)

def remap(gid):return (gid&0xe0000000)|mapping[gid&0x1fffffff] if gid else 0
regions=[];bindings=[];coinobjects=[];spawn=None
def collision(tile,x,y,ww,hh,flags=0,kind=None):
 cls=kind or tile.get('class') or tile.get('type') or props(tile).get('collision')
 if cls not in ['suelo','solid','plataforma','oneway','peligro','hazard','escalera','stairs']:return
 if cls in ['escalera','stairs']:
  polys=tile.get('objectgroup',{}).get('objects',[]);points=next((o.get('polygon') for o in polys if o.get('polygon')),None)
  if not points:raise ValueError('Una escalera/pendiente necesita un polígono de colisión en Tiled.')
  iw,ih=tile['imagewidth'],tile['imageheight'];left=min(p['y'] for p in points if p['x']==min(v['x'] for v in points));right=min(p['y'] for p in points if p['x']==max(v['x'] for v in points))
  if flags&0x60000000:raise ValueError('La pendiente con volteo vertical/diagonal necesita normalizar su polígono.')
  if flags&0x80000000:left,right=right,left
  regions.append({'id':'slope-'+str(len(regions)),'type':'stairs','x':x,'y':y+right/ih*hh,'w':ww,'h':max(1,abs(right-left)/ih*hh),'bottom':y+left/ih*hh});return
 r={'id':'tile-'+str(len(regions)),'type':'floor' if cls in ['plataforma','oneway'] else 'event' if cls in ['peligro','hazard'] else 'solid','x':x,'y':y,'w':ww,'h':hh}
 if r['type']=='floor':r.update(oneWay=True,h=min(12,hh))
 if r['type']=='event':r.update(hazard=True,x=x+ww*.08,y=y+hh*.48,w=ww*.84,h=hh*.5)
 regions.append(r)
for l,ox,oy,show in layers(m['layers']):
 if not show:continue
 if l['type']=='tilelayer':
  l['data']=[remap(g) for g in l['data']]
  for n,g in enumerate(l['data']):
   if g:collision(originals[g&0x1fffffff],ox+(n%l.get('width',m['width'])+l.get('x',0))*tw,oy+(n//l.get('width',m['width'])+l.get('y',0))*th,tw,th,g,'suelo' if l['name'] in a.solid_layer else None)
 else:
  for o in l.get('objects',[]):
   if o.get('visible') is False:continue
   op=props(o);cls=o.get('class') or o.get('type','');gid=o.get('gid')
   if gid:o['gid']=gid=remap(gid)
   if op.get('generated'):continue
   if cls in ['inicio','spawn']:spawn={'x':o['x']+ox,'y':o['y']+oy}
   elif cls in ['npc','puerta','objeto','moneda','coin']:
    bindings.append((o,op,cls,ox,oy));o.setdefault('properties',[]).append({'name':'gameplay','type':'bool','value':True})
   elif gid:
    if o.get('rotation') and (originals[gid&0x1fffffff].get('class') or originals[gid&0x1fffffff].get('type')):raise ValueError('Normaliza la rotación de la colisión del objeto antes de importar.')
    collision(originals[gid&0x1fffffff],o['x']+ox,o['y']+oy-o.get('height',th),o.get('width',tw),o.get('height',th),gid)
   elif cls in ['suelo','plataforma','peligro']:
    collision({'class':cls},o['x']+ox,o['y']+oy,o.get('width',tw),o.get('height',th))
# Coalesce identical adjoining rectangular colliders, keeping platforms, hazards and slopes distinct.
for axis,dimension in [('x','w'),('y','h')]:
 merged=[]
 for r in sorted(regions,key=lambda r:(r['type'],r.get('oneWay',False),r['y'] if axis=='x' else r['x'],r[axis])):
  if r['type']=='stairs' or r.get('hazard'):merged.append(r);continue
  match=next((p for p in merged if p['type']==r['type'] and p.get('oneWay')==r.get('oneWay') and p['y' if axis=='x' else 'x']==r['y' if axis=='x' else 'x'] and p['h' if axis=='x' else 'w']==r['h' if axis=='x' else 'w'] and abs(p[axis]+p[dimension]-r[axis])<.01),None)
  if match:match[dimension]+=r[dimension]
  else:merged.append(r)
 regions=merged
for i,r in enumerate(regions):r['id']='tiled-'+str(i)
if not regions:raise SystemExit('No hay colisiones: asigna clases suelo/plataforma/peligro a los tiles o usa --solid-layer NOMBRE.')
room=w['interiors'][a.scene];mp=props(m);spawn=spawn or {'x':mp.get('spawnX',room['spawn']['x']),'y':mp.get('spawnY',room['spawn']['y'])}
for o,op,cls,ox,oy in bindings:
 item=next((i for i in room['items'] if i['id']==o.get('name')),None)
 if item:item.update(x=o['x']+ox+(o.get('width',0)/2 if o.get('gid') else 0),y=o['y']+oy);item.pop('hotspot',None)
 elif cls in ['moneda','coin']:
  id=o.get('name') or 'coin-'+a.scene+'-'+str(o['id']);asset='kenney-coin' if 'kenney-coin' in w['assets'] else props(originals[o['gid']&0x1fffffff]).get('asset')
  item={'id':id,'type':'scroll','label':'Moneda de exploración','asset':asset,'x':o['x']+ox+(o.get('width',32)/2 if o.get('gid') else 0),'y':o['y']+oy,'collectOnTouch':True,'behavior':id};room['items'].append(item);w['interactions'][id]={'actions':[{'type':'collect','text':'Moneda recogida.'}]}
 elif cls in ['npc','puerta','objeto']:raise ValueError('Vincula el objeto '+str(o.get('name'))+' a un ID existente del editor. El importador no inventa sus diálogos ni acciones.')
m['tilesets']=normalized
data=(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n').encode('utf-8');revision=hashlib.sha256(data).hexdigest()[:20]
room.update(width=width,height=height,floor=mp.get('floor',max(r['y'] for r in regions if r['type'] in ['solid','floor','stairs'])),spawn=spawn,regions=regions,tilemap={'src':'maps/'+a.world+'/'+a.scene+'.tmj','assets':sorted(assetids),'actorHeight':118,'jumpHeight':300,'airTime':.8,'maxFall':1800,'speed':280,'revision':revision,'cameraMinY':mp.get('cameraMinY',-560)})
room.pop('backgroundGround',None)
if mp.get('entryFallHeight'):room['entryFall']={'height':float(mp['entryFallHeight'])}
else:room.pop('entryFall',None)
outside=[i['id'] for i in room['items'] if not (0<=i['x']<=width and 0<=i['y']<=height)]
if outside:raise SystemExit('Mapa no aplicado: estos objetos existentes quedan fuera del nuevo tamaño: '+', '.join(outside)+'. Añade sus puntos con el mismo ID en Tiled o reubícalos explícitamente antes de incorporar el mapa. El probador independiente no necesita estos vínculos narrativos.')

audit=ROOT/'.sofia-auditoria';audit.mkdir(exist_ok=True);candidate=audit/'tiled-candidate.json';candidate.write_text(json.dumps(w,ensure_ascii=False),encoding='utf-8')
check=subprocess.run(['node','--experimental-strip-types','--input-type=module','-e',"import fs from 'node:fs';import {parseWorld} from './src/worlds/schema.ts';parseWorld(JSON.parse(fs.readFileSync('.sofia-auditoria/tiled-candidate.json','utf8')));"],cwd=ROOT)
if check.returncode:raise SystemExit('Mapa no aplicado: datos inválidos.')
if a.apply:
 backup=ROOT/'.sofia-project-backups/tiled'/datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup.mkdir(parents=True,exist_ok=True);(backup/worldfile.name).write_bytes(worldfile.read_bytes())
 target=public/room['tilemap']['src'];target.parent.mkdir(parents=True,exist_ok=True)
 if target.exists():(backup/target.name).write_bytes(target.read_bytes())
 for file,content in pending.items():file.parent.mkdir(parents=True,exist_ok=True);file.write_bytes(content)
 target.write_bytes(data);worldfile.write_text(json.dumps(w,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 if a.world=='plato':
  packfile=public/'worlds/plato-visuals.json';pack=json.loads(packfile.read_text(encoding='utf-8'));pack.setdefault('assets',{}).update({id:w['assets'][id] for id in assetids});pack.setdefault('interactions',{}).update({i['behavior']:w['interactions'][i['behavior']] for i in room['items'] if i.get('collectOnTouch')});entry=pack['rooms'][a.scene];entry['layout']={k:room[k] for k in ['height','width','floor','spawn','regions','tilemap','items','lighting','entryFall','encounters'] if k in room};packfile.write_text(json.dumps(pack,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'applied':a.apply,'world':a.world,'scene':a.scene,'size':[width,height],'regions':len(regions),'assets':len(assetids),'revision':revision,'cameraMinY':mp.get('cameraMinY',-560)}),flush=True)
