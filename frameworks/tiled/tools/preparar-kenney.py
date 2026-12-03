"""Explicit authoring preparation: catalog and Tiled ramp copies. Never writes active worlds."""
from pathlib import Path
import json,hashlib,math,io,zipfile
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[3];PUBLIC=ROOT/'public';OUT=PUBLIC/'maps/taller';OUT.mkdir(parents=True,exist_ok=True)
manifest=OUT/'preparacion.json'
if manifest.exists():
 for name,expected in json.loads(manifest.read_text(encoding='utf-8')).items():
  file=OUT/name
  if file.exists() and hashlib.sha256(file.read_bytes()).hexdigest()!=expected:raise SystemExit('Conserva tu edición antes de preparar recursos: '+str(file))
ASSETS=OUT/'assets';ASSETS.mkdir(exist_ok=True)
def props(**d):return [{'name':k,'type':'bool' if isinstance(v,bool) else 'float' if isinstance(v,(int,float)) else 'string','value':v} for k,v in d.items()]
def store(image):
 b=io.BytesIO();image.save(b,'PNG');data=b.getvalue();name=hashlib.sha256(data).hexdigest()[:20]+'.png';p=ASSETS/name
 if not p.exists():p.write_bytes(data)
 return 'assets/'+name
def load(name):return Image.open(PUBLIC/'lab/gdevelop/assets'/name).convert('RGBA')
themes=[]
for theme,material,color in [('caverna','stone','#30384e'),('bosque','grass','#c3e4fa'),('desierto','sand','#f5d3a0')]:
 tiles=[]
 def add(id,img,cls=None,polygon=None):
  d={'id':id,'image':store(img),'width':img.width,'height':img.height}
  if cls:d['class']=cls
  if polygon:d['polygon']=[{'x':x,'y':y} for x,y in polygon]
  tiles.append(d)
 top=load('kenney/tiles/terrain_'+material+'_block_top.png');body=load('kenney/tiles/terrain_'+material+'_block_center.png')
 add('top',top,'suelo');add('body',body,'suelo');add('platform',load('kenney/tiles/terrain_'+material+'_horizontal_middle.png'),'plataforma')
 ramp=Image.new('RGBA',(128,64));plane=Image.new('RGBA',ramp.size)
 for x in [0,64]:plane.alpha_composite(body,(x,0))
 mask=Image.new('L',ramp.size);ImageDraw.Draw(mask).polygon([(0,64),(128,0),(128,64)],fill=255);ramp.paste(plane,(0,0),mask)
 cap=Image.new('RGBA',(160,64));cap.alpha_composite(top,(0,0));cap.alpha_composite(top,(64,0));cap.alpha_composite(top,(128,0));cap=cap.crop((0,0,144,12)).rotate(math.degrees(math.atan2(64,128)),Image.Resampling.BICUBIC,expand=True)
 ramp.alpha_composite(cap,(0,0));add('ramp',ramp,'escalera',[(0,64),(128,0),(128,64)])
 add('coin',load('kenney/tiles/coin_gold.png'))
 add('crystal',load('kenney-caverna-remastered/gemBlue.png'))
 backgrounds=[]
 sources=['propuesta-platon-v2/cueva-capa-7.png','propuesta-platon-v2/cueva-capa-6.png','propuesta-platon-v2/cueva-capa-5.png'] if theme=='caverna' else ['kenney/bg/background_solid_sky.png','kenney/bg/background_clouds.png','kenney/bg/background_color_hills.png' if theme=='bosque' else 'kenney/bg/background_color_desert.png']
 for i,source in enumerate(sources):add('bg'+str(i),load(source));backgrounds.append({'tile':'bg'+str(i),'parallax':[.12,.3,.55][i]})
 themes.append({'id':theme,'name':{'caverna':'Caverna','bosque':'Bosque','desierto':'Desierto'}[theme],'color':color,'tiles':tiles,'backgrounds':backgrounds})
(OUT/'kenney.json').write_text(json.dumps({'version':1,'license':'Kenney CC0; derivados de recursos ya presentes','themes':themes},ensure_ascii=False,indent=2),encoding='utf-8')
backup=ROOT/'art-source/variantes/platon-rampas-2026-12-02';world=json.loads((backup/'plato.json').read_text(encoding='utf-8'));entries=[]
for id in ['entrada','prisioneros','fuego','ascenso','salida']:
 room=world['interiors'][id];image=Image.open(backup/(id+'.png')).convert('RGBA');width,height=image.size;mask=Image.new('L',image.size);draw=ImageDraw.Draw(mask);parts=[]
 for r in room['regions']:
  if r['type'] not in ['floor','stairs'] or r['w']<24:continue
  x,y,w,h=[r[k] for k in ['x','y','w','h']];bottom=r.get('bottom',y+h)
  poly=[(x,bottom),(x+w,y),(x+w,height),(x,height)] if r['type']=='stairs' else [(x,y),(x+w,y),(x+w,height),(x,height)]
  draw.polygon(poly,fill=255);parts.append((r,poly))
 bg=image.copy();bg.putalpha(Image.eval(mask,lambda a:255-a));tiles=[];objects=[];oid=1
 def tile(img,cls='',polygon=None):
  t={'id':len(tiles),'image':store(img),'imagewidth':img.width,'imageheight':img.height,'class':cls,'properties':props(asset='rampa-'+id+'-'+str(len(tiles)))}
  if polygon:t['objectgroup']={'objects':[{'id':1,'x':0,'y':0,'polygon':[{'x':x,'y':y} for x,y in polygon]}]}
  tiles.append(t);return len(tiles)
 bgid=tile(bg);background=[{'id':oid,'gid':bgid,'x':0,'y':height,'width':width,'height':height}];oid+=1
 for r,poly in parts:
  x=int(r['x']);top=int(min(p[1] for p in poly));right=min(width,int(r['x']+r['w']));localmask=Image.new('L',image.size);ImageDraw.Draw(localmask).polygon(poly,fill=255);part=image.crop((x,top,right,height));part.putalpha(localmask.crop((x,top,right,height)));local=[(px-x,py-top) for px,py in poly]
  gid=tile(part,'escalera' if r['type']=='stairs' else 'suelo',local if r['type']=='stairs' else None);objects.append({'id':oid,'name':r['id'],'gid':gid,'x':x,'y':height,'width':part.width,'height':part.height});oid+=1
 # The earlier ramp controller extended the landing through this short join.
 extra=[]
 if id=='ascenso':extra.append({'id':oid,'name':'union-pie-rampa','class':'suelo','x':165,'y':560,'width':62,'height':160});oid+=1
 gameplay=[{'id':oid,'name':'inicio','class':'inicio','point':True,**room['spawn']}];oid+=1
 for item in room['items']:gameplay.append({'id':oid,'name':item['id'],'class':'npc' if item.get('characterId') else 'puerta' if item['type']=='door' else 'objeto','point':True,'x':item['x'],'y':item['y'],'properties':props(gameplay=True)});oid+=1
 m={'type':'map','version':'1.10','orientation':'orthogonal','infinite':False,'width':math.ceil(width/16),'height':math.ceil(height/16),'tilewidth':16,'tileheight':16,'backgroundcolor':'#172437','properties':props(floor=room['floor'],cameraMinY=0,variant='rampas-respaldo',source='platon-rampas-2026-12-02'),'layers':[{'id':1,'name':'Fondo conservado sin terreno','type':'objectgroup','objects':background,'properties':props(depth=-40)},{'id':2,'name':'Terreno y rampas editables','type':'objectgroup','objects':objects,'properties':props(depth=-10)},{'id':3,'name':'Conexiones físicas','type':'objectgroup','objects':extra},{'id':4,'name':'Jugabilidad (IDs originales)','type':'objectgroup','objects':gameplay}], 'tilesets':[{'firstgid':1,'name':'Piezas de la variante con rampas','tilewidth':16,'tileheight':16,'columns':0,'tilecount':len(tiles),'tiles':tiles}]}
 for l in m['layers']:
  l.update(visible=True,opacity=1,x=0,y=0)
  for o in l.get('objects',[]):
   o.setdefault('visible',True);o.setdefault('rotation',0);o.setdefault('width',0);o.setdefault('height',0)
 for t in tiles:
  for o in t.get('objectgroup',{}).get('objects',[]):o.update(visible=True,rotation=0,width=0,height=0)
 file=OUT/('rampas-'+id+'.tmj');file.write_text(json.dumps(m,ensure_ascii=False,indent=2),encoding='utf-8');entries.append({'id':'rampas-'+id,'name':'Rampas · '+room['name'],'map':file.name})
(OUT/'rampas.json').write_text(json.dumps(entries,ensure_ascii=False,indent=2),encoding='utf-8')
# One portable project for Tiled; shared images are stored once.
with zipfile.ZipFile(OUT/'platon-rampas-tiled.zip','w',zipfile.ZIP_DEFLATED) as z:
 files=set()
 for e in entries:
  p=OUT/e['map'];z.write(p,p.name);m=json.loads(p.read_text(encoding='utf-8'))
  files.update(t['image'] for s in m['tilesets'] for t in s['tiles'])
 for name in sorted(files):z.write(OUT/name,name)
 z.writestr('LEEME.txt','Abrir rampas-ascenso.tmj en Tiled. Fondo separado del terreno. Las rampas son piezas recortadas del diseño aprobado con polígono editable; no son un atlas Kenney nuevo. Los NPC conservan IDs de referencia, sus diálogos permanecen en Phaser. No reemplaza el mundo publicado.\n')
manifest.write_text(json.dumps({p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [OUT/'kenney.json',OUT/'rampas.json',OUT/'platon-rampas-tiled.zip',*[OUT/e['map'] for e in entries]]},indent=2),encoding='utf-8')
print(json.dumps({'themes':len(themes),'rampMaps':len(entries),'output':str(OUT)},ensure_ascii=False))
