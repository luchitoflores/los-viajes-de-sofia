"""Lectura de Tiled: TMX/TSX y JSON/TMJ/TSJ, sin deducir colisiones de las imágenes."""
from pathlib import Path
import json,base64,gzip,zlib,struct,xml.etree.ElementTree as ET

def props(element):
    result=[]
    for p in element.findall('properties/property'):
        t=p.get('type','string');v=p.get('value',p.text or '')
        if t=='bool':v=v=='true'
        elif t in ['int','float']:v=float(v) if t=='float' else int(v)
        result.append({'name':p.get('name'),'type':t,'value':v})
    return result

def objects(element):
    result=[]
    for o in element.findall('object'):
        d={k:float(o.get(k,'0')) for k in ['x','y','width','height','rotation']}
        d.update(id=int(o.get('id','0')),name=o.get('name',''),type=o.get('type',''),**{'class':o.get('class',o.get('type',''))},properties=props(o),visible=o.get('visible','1')!='0')
        if o.get('gid'):d['gid']=int(o.get('gid'))
        if o.find('point') is not None:d['point']=True
        polygon=o.find('polygon')
        if polygon is not None:d['polygon']=[dict(zip(['x','y'],map(float,p.split(',')))) for p in polygon.get('points','').split()]
        result.append(d)
    return result

def tileset_xml(element,base):
    d={k:int(element.get(k,'0')) for k in ['tilewidth','tileheight','tilecount','columns','spacing','margin']};d.update(name=element.get('name','Tiles'),tiles=[])
    image=element.find('image')
    if image is not None:d.update(image=str((base/image.get('source')).resolve()),imagewidth=int(image.get('width','0')),imageheight=int(image.get('height','0')))
    for tile in element.findall('tile'):
        item={'id':int(tile.get('id')),'class':tile.get('class',tile.get('type','')),'properties':props(tile)}
        image=tile.find('image')
        if image is not None:item.update(image=str((base/image.get('source')).resolve()),imagewidth=int(image.get('width','0')),imageheight=int(image.get('height','0')))
        group=tile.find('objectgroup')
        if group is not None:item['objectgroup']={'objects':objects(group)}
        animation=tile.find('animation')
        if animation is not None:item['animation']=[{'tileid':int(f.get('tileid')),'duration':int(f.get('duration'))} for f in animation]
        d['tiles'].append(item)
    return d

def layers_xml(parent):
    result=[]
    for e in parent:
        if e.tag=='imagelayer':raise ValueError('Convierte la capa de imagen a un objeto tile para conservarla en el motor.')
        if e.tag not in ['layer','objectgroup','group']:continue
        l={'name':e.get('name','Capa'),'id':int(e.get('id','1')),'type':{'layer':'tilelayer'}.get(e.tag,e.tag),'visible':e.get('visible','1')!='0','opacity':float(e.get('opacity','1')),'properties':props(e)}
        for k in ['offsetx','offsety','parallaxx','parallaxy']:l[k]=float(e.get(k,'1' if k.startswith('parallax') else '0'))
        if e.tag=='group':l['layers']=layers_xml(e)
        elif e.tag=='objectgroup':l['objects']=objects(e)
        else:
            l.update(width=int(e.get('width')),height=int(e.get('height')),x=int(e.get('x','0')),y=int(e.get('y','0')));data=e.find('data');encoding=data.get('encoding')
            if encoding=='csv':l['data']=[int(v) for v in (data.text or '').replace('\n','').split(',') if v.strip()]
            elif encoding=='base64':
                raw=base64.b64decode(data.text or '');compression=data.get('compression')
                if compression=='zlib':raw=zlib.decompress(raw)
                elif compression=='gzip':raw=gzip.decompress(raw)
                elif compression:raise ValueError('Compresión Tiled no soportada: '+compression)
                l['data']=list(struct.unpack('<'+'I'*(len(raw)//4),raw))
            else:l['data']=[int(t.get('gid')) for t in data.findall('tile')]
        result.append(l)
    return result

def read_map(file):
    file=Path(file).resolve()
    if file.suffix.lower()=='.tmx':
        e=ET.parse(file).getroot()
        if e.get('infinite','0')!='0':raise ValueError('Primera versión: exporta un mapa finito.')
        m={'type':'map','version':'1.10','orientation':e.get('orientation'),'infinite':False,'layers':layers_xml(e),'tilesets':[],'properties':props(e)}
        m.update({k:int(e.get(k)) for k in ['width','height','tilewidth','tileheight']})
        for ref in e.findall('tileset'):
            source=(file.parent/ref.get('source')).resolve() if ref.get('source') else file
            ts=tileset_xml(ET.parse(source).getroot() if ref.get('source') else ref,source.parent);ts['firstgid']=int(ref.get('firstgid'));m['tilesets'].append(ts)
    else:
        m=json.loads(file.read_text(encoding='utf-8-sig'))
        for n,ref in enumerate(m['tilesets']):
            base=file.parent
            if ref.get('source'):
                source=(base/ref['source']).resolve();base=source.parent
                ts=tileset_xml(ET.parse(source).getroot(),base) if source.suffix.lower()=='.tsx' else json.loads(source.read_text(encoding='utf-8-sig'))
                ts['firstgid']=ref['firstgid'];m['tilesets'][n]=ref=ts
            if ref.get('image') and not Path(ref['image']).is_absolute():ref['image']=str((base/ref['image']).resolve())
            for tile in ref.get('tiles',[]):
                if tile.get('image') and not Path(tile['image']).is_absolute():tile['image']=str((base/tile['image']).resolve())
    if m.get('infinite') or m.get('orientation')!='orthogonal':raise ValueError('Se admiten mapas finitos ortogonales; no se convierten silenciosamente mapas isométricos o infinitos.')
    def validate_layers(ls):
        for l in ls:
            if l['type']=='imagelayer':raise ValueError('Convierte la capa de imagen a un objeto tile para conservarla en el motor.')
            if l.get('layers'):validate_layers(l['layers'])
    validate_layers(m['layers'])
    return m
