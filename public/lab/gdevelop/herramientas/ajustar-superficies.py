"""Historical one-time adjustment; do not regenerate over editor changes."""
from pathlib import Path
import json,math
b=Path(__file__).resolve().parents[1];f=b/'propuesta-platon-parallax.json';p=json.loads(f.read_text(encoding='utf8'))
def put(items,n,v,keep=False):
 o=next((x for x in items if x['name']==n),None)
 if o is None:items.append({'name':n,'type':'boolean' if isinstance(v,bool) else 'number' if isinstance(v,(float,int)) else 'string','value':v})
 elif not keep:o['value']=v
def val(o,n,d=''):return next((v.get('value',d) for v in o.get('variables',[]) if v['name']==n),d)
angles=dict(zip(['ship','philosopher','temple','scroll','house','door','cave','vase','scroll_return','olive_east','rocks_garden','olive_cave','olive_west','rocks_west','olive_landing'],[-35,5,50,92,135,135,185,230,270,112,160,208,300,333,-78]))
for s in p['layouts']:
 if not any(v['name']=='Modo' and v.get('value')=='superficie' for v in s['variables']):continue
 for n,v in [('CentroX',640),('CentroY',380),('Radio',210)]:put(s['variables'],n,v)
 objects={o['name']:o for o in s['objects']}
 for i in s['instances']:
  o=objects.get(i['name'])
  if not o:continue
  role=val(o,'Tipo')
  if role=='planeta':i.update(x=640,y=380,width=420,height=420)
  if role in ['jugador','npc','companero','nave','entrada','objeto','portal']:
   a=angles.get(i['name'].removeprefix('Mapa_')) if s['name']=='plato' else None
   if a is None:a=math.degrees(math.atan2(i['x']-640,375-i['y']))
   if role=='jugador':a=-8
   put(o['variables'],'AlturaSuperficie',0)
   i.update(x=640+math.sin(math.radians(a))*210,y=380-math.cos(math.radians(a))*210,angle=a)
   w,h=(104,117) if role in ['jugador','npc','companero'] else (100,116) if role=='nave' else (48,57) if role=='objeto' and val(o,'Acciones')=='[]' else (55,65) if role=='objeto' else (65,77)
   i.update(width=w,height=h)
   for an in o.get('animations',[]):
    for d in an['directions']:
     for frame in d['sprites']:frame['centerPoint']={'automatic':False,'name':'center','x':frame['originPoint']['x'],'y':frame['originPoint']['y']}
  if role=='objeto':
   for n,v in [('Recogible',False),('Descripcion',''),('Otorga',''),('UnaVez',True)]:put(o['variables'],n,v,True)
   if i['name'] in ['Mapa_scroll','Mapa_scroll_return']:
    for n,v in [('Recogible',True),('Descripcion','Un pergamino de preguntas para examinar lo que parece evidente.'),('Otorga','pergamino_encontrado')]:put(o['variables'],n,v)
  if role in ['entrada','portal']:
   put(o['variables'],'Requiere','',True);put(o['variables'],'Bloqueo','Este acceso está bloqueado. Necesitas cumplir su requisito.',True)
for ext in p['externalEvents']:
 for e in ext['events']:
  if 'inlineCode' not in e:continue
  code=e['inlineCode']
  if ext['name']=='SofiaUniverso':code=code.replace('({o,a:angle(o),height:Math.hypot(o.getX()-cx,o.getY()-cy)-radius})','({o,a:Number(value(o,"AnguloSuperficie",angle(o)*180/Math.PI))*Math.PI/180,height:Number(value(o,"AlturaSuperficie",Math.hypot(o.getX()-cx,o.getY()-cy)-radius))})')
  if ext['name']=='SofiaKit':
   marker="  if(value(o,'Acciones')){try{execute(JSON.parse(value(o,'Acciones')),o)}catch(e){notice('Revisa Acciones: '+e.message)}return}"
   assert marker in code
   pickup="""  if(r==='objeto'&&value(o,'Recogible',false)){
   const name=String(value(o,'Nombre',o.getName())),description=String(value(o,'Descripcion','Objeto recogido.'));
   give(value(o,'Otorga'));state.items[id(o)]={name,description};
   if(value(o,'UnaVez',true)){if(!state.removed.includes(id(o)))state.removed.push(id(o));o.hide(true)}
   save();uiRefresh();notice('Recogiste '+name+'. '+description);return;
  }
"""
   code=code.replace(marker,pickup+marker).replace("String(value(o,'Acciones'))!=='[]'||value(o,'Dialogo')", "String(value(o,'Acciones'))!=='[]'||value(o,'Dialogo')||value(o,'Recogible',false)")
  e['inlineCode']=code
f.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print('Applied surface spacing, foot rotation pivots and native editor pickup properties.')
