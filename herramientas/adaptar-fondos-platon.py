"""Compone los materiales aprobados de GDevelop sobre la geometría Phaser.

Solo genera presentación: nunca escribe suelos, puertas, diálogos ni progreso.
Ejecutar desde cualquier carpeta: python herramientas/adaptar-fondos-platon.py.
Requiere Pillow. Los PNG resultantes se versionan para no exigir Python al jugar.
"""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
SOURCE = PUBLIC / 'lab/gdevelop'
OUT = PUBLIC / 'assets/compartidos/platon'
OUT.mkdir(parents=True, exist_ok=True)
world_path = PUBLIC / 'worlds/plato.json'
world = json.loads(world_path.read_text(encoding='utf-8-sig'))
used = {}

def load(file):
    path = SOURCE / 'assets' / file
    used[path.relative_to(ROOT).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
    return Image.open(path).convert('RGBA')

def place(canvas, file, box):
    x, y, w, h = map(round, box)
    canvas.alpha_composite(load(file).resize((w, h), Image.Resampling.LANCZOS), (x, y))

def tile(canvas, file, mask):
    material = load(file).resize((64, 64), Image.Resampling.NEAREST)
    plane = Image.new('RGBA', canvas.size)
    for y in range(0, canvas.height, 64):
        for x in range(0, canvas.width, 64):
            plane.alpha_composite(material, (x, y))
    canvas.paste(plane, (0, 0), mask)

rooms = {}
for scene in ['entrada', 'prisioneros', 'fuego', 'ascenso', 'salida']:
    room = world['interiors'][scene]
    width, height, floor = room['width'], room['viewport']['height'], room['floor']
    canvas = Image.new('RGBA', (width, height), '#172437')
    if scene == 'salida':
        place(canvas, 'kenney/bg/background_solid_sky.png', (0, 0, width, height))
        place(canvas, 'kenney/bg/background_clouds.png', (0, 0, width, floor))
        place(canvas, 'propuesta-platon-v2/pointy_mountains.png', (0, 180, width, floor-180))
        place(canvas, 'propuesta-platon-v2/templo-atenea-marmol-v2.png', (820, floor-275, 410, 275))
    else:
        for layer in [7, 6, 5, 3]:
            place(canvas, f'propuesta-platon-v2/cueva-capa-{layer}.png', (0, 0, width, height))

    # La silueta transitable procede exclusivamente del motor receptor.
    mask = Image.new('L', canvas.size)
    draw = ImageDraw.Draw(mask)
    edges = []
    for region in room['regions']:
        x, y, w, h = (region[k] for k in ['x', 'y', 'w', 'h'])
        if region['type'] == 'floor':
            if w < 24:  # No convertir una pequeña corrección del editor en una columna.
                continue
            draw.rectangle((x, y, x+w, height), fill=255)
            edges.append((x, y, x+w, y))
        elif region['type'] == 'stairs':
            bottom = region.get('bottom', y+h)
            draw.polygon([(x,bottom), (x+w,y), (x+w,height), (x,height)], fill=255)
            edges.append((x,bottom,x+w,y))
    tile(canvas, 'kenney/tiles/terrain_stone_block_center.png', mask)
    # Cornisa con el mismo material Kenney, recortada y girada en pendientes.
    cap = load('kenney/tiles/terrain_stone_block_top.png').resize((64,64))
    from math import hypot, atan2, degrees
    for x1,y1,x2,y2 in edges:
        length = round(hypot(x2-x1,y2-y1))
        strip = Image.new('RGBA', (length, 18))
        for x in range(0,length,64): strip.alpha_composite(cap.crop((0,0,64,18)), (x,0))
        strip = strip.rotate(-degrees(atan2(y2-y1,x2-x1)), expand=True, resample=Image.Resampling.BICUBIC)
        canvas.alpha_composite(strip, (round(x1),round(min(y1,y2))))

    if scene in ['prisioneros','fuego']:
        # Sombras oscuras sin antorcha añadida a la habitación de prisioneros.
        for file,x,w,h in [('caballo-palo.png',530,175,220),('cantaro-palo.png',760,105,185),('soldado-palo-v2.png',930,110,235)]:
            art = load('caverna-luz-v1/'+file).resize((w,h))
            shadow = Image.new('RGBA', art.size, '#0b1026')
            shadow.putalpha(art.getchannel('A').point(lambda a: int(a*.65)))
            canvas.alpha_composite(shadow, (x,120))
        if scene == 'fuego':
            for file,x,w,h in [('caballo-palo.png',650,100,145),('cantaro-palo.png',810,70,125),('soldado-palo-v2.png',920,75,155)]:
                place(canvas,'caverna-luz-v1/'+file,(x,floor-h,w,h))
            place(canvas,'caverna-luz-v1/fuego-0.png',(230,floor-165,145,165))
    if scene == 'entrada':
        # Pozo abierto arriba: el regreso continúa siendo el portal existente.
        draw = ImageDraw.Draw(canvas)
        draw.polygon([(90,0),(260,0),(190,190)], fill='#7893ac')
    file = f'{scene}.png'
    canvas.convert('RGB').save(OUT/file, optimize=True)
    asset_id = 'gdevelop-caverna-'+scene
    world['assets'][asset_id] = {'src':'assets/compartidos/platon/'+file,'width':width,'height':height,'kind':'rock','label':'Materiales GDevelop · '+room['name']}
    room['background'] = asset_id
    room.pop('backgroundGround',None)  # Ya está alineado con su rejilla real.
    rooms[scene] = {'file':file,'width':width,'height':height,'floor':floor,'regions':room['regions']}

world_path.write_text(json.dumps(world,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(OUT/'fuentes.json').write_text(json.dumps({'generator':'herramientas/adaptar-fondos-platon.py','sources':used,'rooms':rooms,'scope':'Fondos estáticos adaptados; animación y parallax de GDevelop no se trasladan.'},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Cinco fondos preparados. Geometría, interacciones y progreso conservados.')
