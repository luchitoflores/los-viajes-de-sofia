from pathlib import Path
import xml.etree.ElementTree as E,json,shutil,hashlib,subprocess,zipfile
from PIL import Image
r=Path(__file__).resolve().parents[3];src=r.parent/'tile/kenney_new-platformer-pack-1.1';out=r/'public/maps/taller/atlas';out.mkdir(exist_ok=True)
manifest=out/'preparacion.json'
if manifest.exists():
 for name,sha in json.loads(manifest.read_text(encoding='utf-8')).items():
  file=out/name
  if file.exists() and hashlib.sha256(file.read_bytes()).hexdigest()!=sha:raise SystemExit('Conserva tu edición antes de regenerar: '+str(file))
source=src/'Spritesheets' if (src/'Spritesheets').exists() else out
meta={}
for variant,size in [('default',64),('double',128)]:
 name='spritesheet-tiles-'+variant;(out/(name+'.png')).write_bytes((source/(name+'.png')).read_bytes());(out/(name+'.xml')).write_bytes((source/(name+'.xml')).read_bytes());entries=list(E.parse(source/(name+'.xml')).getroot());im=Image.open(out/(name+'.png'));cols=(im.width+1)//(size+1);tiles=[];lookup={}
 for e in entries:
  n=e.get('name');x,y=int(e.get('x')),int(e.get('y'));id=y//(size+1)*cols+x//(size+1);lookup[n]=id;t={'id':id,'properties':[{'name':'nombre','type':'string','value':n}]};cls=('plataforma' if '_horizontal_' in n else 'suelo') if n.startswith('terrain_') else 'peligro' if n=='spikes' else ''
  ends=(0,size/2) if '_ramp_long_a' in n else (size/2,size) if '_ramp_long_b' in n else (0,size) if '_ramp_short_b' in n else None
  if ends:
   cls='escalera';t['objectgroup']={'objects':[{'id':1,'x':0,'y':0,'width':0,'height':0,'visible':True,'rotation':0,'polygon':[{'x':0,'y':ends[0]},{'x':size,'y':ends[1]},{'x':size,'y':size},{'x':0,'y':size}]}]}
  if cls:t['class']=cls
  tiles.append(t)
 meta[variant]={'firstgid':1,'name':'Kenney tiles '+variant,'tilewidth':size,'tileheight':size,'spacing':1,'margin':0,'columns':cols,'tilecount':cols*((im.height+1)//(size+1)),'image':name+'.png','imagewidth':im.width,'imageheight':im.height,'properties':[{'name':'asset','type':'string','value':'kenney-atlas-'+variant}],'tiles':tiles,'lookup':lookup}
(out/'catalogo.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf-8');(out/'LICENSE-KENNEY.txt').write_bytes(((src/'License.txt') if (src/'License.txt').exists() else out/'LICENSE-KENNEY.txt').read_bytes())
old=json.loads((r/'public/maps/taller/kenney.json').read_text(encoding='utf-8'));themes=[]
for theme,material in [('caverna','stone'),('bosque','grass'),('desierto','sand')]:
 prev=next(t for t in old['themes'] if t['id']==theme);atlas={k:v for k,v in meta['default'].items() if k!='lookup'};atlas['image']='atlas/'+atlas['image'];look=meta['default']['lookup'];roles={key:look[name]+1 for key,name in {'top':f'terrain_{material}_block_top','body':f'terrain_{material}_block_center','platform':f'terrain_{material}_horizontal_middle','rampLower':f'terrain_{material}_ramp_long_b','rampUpper':f'terrain_{material}_ramp_long_a','coin':'coin_gold','crystal':'gem_blue'}.items()};tiles=[t for t in prev['tiles'] if t['id'].startswith('bg')];themes.append({**prev,'tiles':tiles,'atlas':atlas,'roles':roles})
(r/'public/maps/taller/kenney-atlas.json').write_text(json.dumps({'version':2,'themes':themes},ensure_ascii=False,indent=2),encoding='utf-8');print('Atlas originales y metadatos preparados; no se recortaron imágenes.')

subprocess.run(['node','--experimental-strip-types',str(r/'frameworks/tiled/tools/preparar-plantillas.mjs')],cwd=r,check=True)
base=out.parent;files=list(out.glob('*'));files += [base/t['image'] for theme in themes for t in theme['tiles']]
with zipfile.ZipFile(base/'platon-atlas-tiled.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(set(files)):
  if p.is_file() and p.name!='preparacion.json':z.write(p,p.relative_to(base))
 z.writestr('LEEME.txt','Abrir atlas/rampas-ascenso.tmx en Tiled. Terreno de tiles de 64x64, atlas original compartido y separacion 1px. Conservar atlas y assets juntos. Default=64px; double=128px. No sustituye las habitaciones actuales del juego.\n')
protected=[p for p in out.glob('*') if p.is_file() and p.name!='preparacion.json']+[base/'kenney-atlas.json']
manifest.write_text(json.dumps({p.relative_to(out).as_posix() if p.parent==out else '../'+p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in protected},indent=2),encoding='utf-8')
