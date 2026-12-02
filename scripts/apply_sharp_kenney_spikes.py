"""Replace flattened rounded spikes with original faceted Kenney metal spikes."""
from pathlib import Path
from PIL import Image
import json
import shutil

ROOT=Path(__file__).resolve().parents[1];BASE=ROOT.parent/'sofia_gdevelop'
source=ROOT.parent/'tile/kenney-main/2d/Platformer Pack Remastered/Tiles/spikes.png'
folder=BASE/'assets/kenney-trampas';folder.mkdir(exist_ok=True)
target=folder/'pinchos-metal-puntiagudos.png';shutil.copyfile(source,target)
image='assets/kenney-trampas/pinchos-metal-puntiagudos.png'
file=BASE/'propuesta-platon-parallax.json';p=json.loads(file.read_text(encoding='utf8'))
if not any(r['name']==image for r in p['resources']['resources']):p['resources']['resources'].append({'file':image,'name':image,'kind':'image','metadata':'','smoothed':True,'userAdded':True})
triangles=[[(1,127),(21,65),(42,127)],[(44,127),(64,66),(84,127)],[(86,127),(106,65),(127,127)]]
alpha=Image.open(target).convert('RGBA').getchannel('A')
assert all(alpha.getpixel(point)>100 for triangle in triangles for point in triangle)
count=0
for s in p['layouts']:
    obj=next(o for o in s['objects'] if o['name']=='PinchosPropuesta')
    frame=obj['animations'][0]['directions'][0]['sprites'][0]
    frame.update(image=image,hasCustomCollisionMask=True,customCollisionMask=[[{'x':x,'y':y} for x,y in triangle] for triangle in triangles])
    for i in s['instances']:
        if i['name']!='PinchosPropuesta':continue
        ground=i['y']+i['height']
        # The 128x128 source has a transparent upper half. Uniform scaling keeps
        # each blade tall and pointed instead of flattening a 128px strip to 32px.
        i['height']=i['width'];i['y']=ground-i['height'];count+=1
file.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
(folder/'fuente.json').write_text(json.dumps({'source':str(source.relative_to(ROOT.parent)),'asset':image,'original_image_unmodified':True,'native_source_dimensions':[128,128],'visible_spike_height':64,'collision':'three inset triangles inside the visible blades','instances_updated':count},indent=2)+'\n',encoding='utf8')
print(f'{count} spike strips replaced, proportional size and three precise collision triangles.',flush=True)
