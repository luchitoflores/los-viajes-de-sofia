"""Derivados WebP para ejecución. Conserva originales, dimensiones y canal alfa."""
from pathlib import Path
import hashlib, json
from PIL import Image

root=Path(__file__).resolve().parents[1]
public=root/'public'
world=json.loads((public/'worlds/plato.json').read_text(encoding='utf-8'))
ids={world['terrain']}
for item in world['surface']['objects']:
    asset=item.get('spriteId') or world.get('characters',{}).get(item.get('characterId'),{}).get('spriteId') or item.get('asset')
    if asset: ids.add(asset)
for room in world['interiors'].values():
    ids.add(room['background'])
    ids.update(room.get('tilemap',{}).get('assets',[]))
    for item in room['items']:
        asset=item.get('spriteId') or world.get('characters',{}).get(item.get('characterId'),{}).get('spriteId') or item.get('asset')
        if asset: ids.add(asset)
    ids.update(e['asset'] for e in room.get('encounters',[]))
sources={world['assets'][id]['src'] for id in ids if id in world['assets']}
sources.update('assets/'+file for file in ['companion-idle.png','companion-step-a.png','companion-step-b.png','av_sofia.png','planet-terrain.png','galaxy.jpg'])
sources.update('assets/sofia_'+str(i)+'.png' for i in range(8))
sources.update('assets/sofia-actions/'+name+'.png' for name in ['run','jump','crouch','flashlight'])
sources.update(p.relative_to(public).as_posix() for pattern in ['polis-*.png','cave-*.png','cast-*.png'] for p in (public/'assets').glob(pattern))
out=public/'assets/runtime-phaser';out.mkdir(exist_ok=True)
mapping={};records=[]
for source in sorted(sources):
    path=public/source
    if not path.exists(): continue
    sha=hashlib.sha256(path.read_bytes()).hexdigest()
    target=out/(sha[:20]+'.webp')
    with Image.open(path) as image:
        # No redimensionar hojas: sus celdas y pivotes permanecen idénticos.
        image.save(target,'WEBP',quality=88,method=3,exact=True)
        size=list(image.size)
    if target.stat().st_size>=path.stat().st_size: continue
    url=target.relative_to(public).as_posix();mapping[source]=url
    records.append({'source':source,'sha256':sha,'output':url,'size':size,'before':path.stat().st_size,'after':target.stat().st_size})
(out/'fuentes.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
generated=root/'src/generated';generated.mkdir(exist_ok=True)
(generated/'runtime-assets.ts').write_text('// Generado por herramientas/optimizar-recursos-phaser.py. No modifica originales.\nexport const runtimeAssets:Record<string,string>='+json.dumps(mapping,indent=2)+';\n',encoding='utf-8')
print(json.dumps({'images':len(records),'before':sum(r['before'] for r in records),'after':sum(r['after'] for r in records)}),flush=True)
