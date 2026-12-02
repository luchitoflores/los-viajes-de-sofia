"""Polish props, pickup cues and linear two-way walking without quest gates."""
from pathlib import Path
from PIL import Image
import copy
import json
import shutil
import uuid
from fix_proposal_camera_entry import apply as camera_entry

ROOT=Path(__file__).resolve().parents[1]; BASE=ROOT.parent/'sofia_gdevelop'
FILE=BASE/'propuesta-platon-parallax.json'; p=json.loads(FILE.read_text(encoding='utf8'))
ASSET='assets/caverna-luz-v1/'
def op(name,*args):return {'type':{'value':name},'parameters':list(args)}
def ev(c,a,sub=None):return {'type':'BuiltinCommonInstructions::Standard','conditions':c,'actions':a,'events':sub or []}
def var(items,name,value):
    items[:]=[v for v in items if v['name']!=name];items.append({'name':name,'type':'number','value':value})
def resource(image):
    if not any(r['name']==image for r in p['resources']['resources']):p['resources']['resources'].append({'file':image,'name':image,'kind':'image','metadata':'','smoothed':True,'userAdded':True})
def graphic(s,name,image):
    old=next((o for o in s['objects'] if o['name']==name),next(o for o in s['objects'] if o['name']=='CuevaBase'))
    obj=copy.deepcopy(old);obj['name']=name;obj['behaviors']=[];obj['animations']=obj['animations'][:1]
    d=obj['animations'][0]['directions'][0];d['sprites']=d['sprites'][:1]
    d['sprites'][0].update(image=image,originPoint={'name':'origin','x':0,'y':0},centerPoint={'name':'center','automatic':True,'x':0,'y':0},hasCustomCollisionMask=False,customCollisionMask=[])
    s['objects']=[o for o in s['objects'] if o['name']!=name];s['objects'].append(obj);resource(image)
    return obj
def put(s,name,x,y,w,h,z=10):
    s['instances'].append({'name':name,'x':x,'y':y,'angle':0,'zOrder':z,'layer':'','customSize':True,'width':w,'height':h,'depth':1,'locked':False,'persistentUuid':str(uuid.uuid4()),'numberProperties':[],'stringProperties':[],'initialVariables':[]})
def fit(s,name,image,left,feet,maxw,maxh,z=10):
    im=Image.open(BASE/image).convert('RGBA');box=im.getchannel('A').point(lambda a:255 if a>200 else 0).getbbox();scale=min(maxw/(box[2]-box[0]),maxh/(box[3]-box[1]))
    put(s,name,left-box[0]*scale,feet-box[3]*scale,im.width*scale,im.height*scale,z)
def events(items):
    for e in items:
        yield e
        yield from events(e.get('events',[]))

# Finished replacement art; both the object and its projection use the connected pole.
for index in [1,2]:
    s=p['layouts'][index]
    for name in (['SombraSoldado'] if index==1 else ['SombraSoldado','FiguraSoldado']):
        old=next(i for i in s['instances'] if i['name']==name)
        s['instances']=[i for i in s['instances'] if i['name']!=name]
        image=ASSET+'soldado-palo-v2.png';graphic(s,name,image)
        fit(s,name,image,880 if index==1 else 660 if name=='SombraSoldado' else 690,700 if name=='SombraSoldado' else 832,240 if name=='SombraSoldado' else 180,300 if name=='SombraSoldado' else 250,-3 if name=='SombraSoldado' else 10)
        if name=='SombraSoldado':
            x=next(i['x'] for i in s['instances'] if i['name']==name)
            for e in events(s['events']):
                for a in e.get('actions',[]):
                    if a['type']['value']=='SetX' and a['parameters'][0]==name:a['parameters'][2]=f'{x}+10*sin(TimeFromStart()*.8)'

b=p['layouts'][1]
var(b['variables'],'OscuridadAmbiente',175)
masks=[i for i in b['instances'] if i['name']=='OscuridadLinterna']
if len(masks)>2:b['instances'].remove(masks[-1])
for e in events(b['events']):
    for a in e.get('actions',[]):
        if a['type']['value']=='Opacity' and a['parameters'][0]=='OscuridadTotal':a['parameters'][2]='Variable(OscuridadAmbiente)'
b['events']=[e for e in b['events'] if e.get('name')!='PULIDO - oscuridad ambiental']
b['events'].append({'type':'BuiltinCommonInstructions::Group','name':'PULIDO - oscuridad ambiental','events':[ev([],[op('Opacity','OscuridadLinterna','=','min(255,(1-sqrt(1-Variable(OscuridadAmbiente)/255))*255*255/155)')])]})

a=p['layouts'][0];graphic(a,'LinternaPropuesta',ASSET+'linterna-v2.png')
a['instances']=[i for i in a['instances'] if i['name']!='LinternaPropuesta']
fit(a,'LinternaPropuesta',ASSET+'linterna-v2.png',1126,1246,54,46,20)
star='assets/caverna-luz-v1/destello.png'
source=ROOT.parent/'tile/kenney-main/2d/Particle Pack/PNG (Transparent)/star_04.png'
if not source.exists():source=next((ROOT.parent/'tile/kenney-main/2d/Particle Pack/PNG (Transparent)').glob('star*.png'))
shutil.copyfile(source,BASE/star)
for index,name,flag in [(0,'LinternaPropuesta','PropuestaLinternaRecogida'),(4,'PergaminoPropuesta','PropuestaPergaminoRecogido')]:
    s=p['layouts'][index]
    s['events']=[e for e in s['events'] if e.get('name')!='PULIDO - recogible visible']
    s['instances']=[i for i in s['instances'] if i['name'] not in ['AuraRecogible','DestelloRecogible']]
    obj=next(o for o in s['objects'] if o['name']==name)
    for key,value in [('AnimacionLista',0),('BaseFlotacion',0)]:var(obj['variables'],key,value)
    graphic(s,'AuraRecogible','assets/propuesta-platon-v2/halo.png');graphic(s,'DestelloRecogible',star)
    put(s,'AuraRecogible',0,0,110,100,15);put(s,'DestelloRecogible',0,0,16,16,25)
    s['events'].append({'type':'BuiltinCommonInstructions::Group','name':'PULIDO - recogible visible','events':[
        ev([op('NumberObjectVariable',name,'AnimacionLista','=','0')],[op('SetNumberObjectVariable',name,'BaseFlotacion','=',name+'.Y()'),op('SetNumberObjectVariable',name,'AnimacionLista','=','1')]),
        ev([op('NumberVariable',flag,'=','0')],[op('SetY',name,'=',name+'.Variable(BaseFlotacion)+4*sin(TimeFromStart()*2.6)'),op('Show','AuraRecogible',''),op('Show','DestelloRecogible',''),op('ChangeColor','AuraRecogible','"255;222;105"'),op('Opacity','AuraRecogible','=','80+30*sin(TimeFromStart()*3)'),op('SetX','AuraRecogible','=',name+'.CenterX()-55'),op('SetY','AuraRecogible','=',name+'.CenterY()-50'),op('ChangeColor','DestelloRecogible','"255;245;170"'),op('Opacity','DestelloRecogible','=','115+100*sin(TimeFromStart()*4)'),op('SetX','DestelloRecogible','=',name+'.CenterX()+28*cos(TimeFromStart()*2.2)-8'),op('SetY','DestelloRecogible','=',name+'.CenterY()-20+12*sin(TimeFromStart()*2.2)')]),
        ev([op('NumberVariable',flag,'=','1')],[op('Hide','AuraRecogible',''),op('Hide','DestelloRecogible','')]),
    ]})

# Continue the cave up to its actual edge: no bright rectangular backdrop.
d=p['layouts'][3]
d['instances']=[i for i in d['instances'] if i['name']!='CieloDelUmbral']
for x in range(2304,2560,64):
    if not any(i['name']=='TechoCueva' and i['x']==x for i in d['instances']):
        put(d,'Terreno_center',x,0,64,64);put(d,'TechoCueva',x,64,64,64)

# Native global arrival data, consumed before camera initialization in the new room.
for name,value in [('PropuestaEntradaPendiente',0),('PropuestaEntradaX',0),('PropuestaEntradaY',0),('PropuestaEntradaIzquierda',0)]:
    if not any(v['name']==name for v in p['variables']):var(p['variables'],name,value)
names=[s['name'] for s in p['layouts']]
starts=[(320,32),(96,832),(96,832),(128,1344),(96,448)]
ends=[(2464,1536),(1184,832),(1184,832),(2464,448),(2464,384)]
def travel(target,back):
    x,y=ends[target] if back else starts[target]
    return [op('SetNumberVariable','PropuestaEntradaX','=',str(x)),op('SetNumberVariable','PropuestaEntradaY','=',str(y)),op('SetNumberVariable','PropuestaEntradaIzquierda','=',str(int(back))),op('SetNumberVariable','PropuestaEntradaPendiente','=','1'),op('Scene','',json.dumps(names[target]),'yes')]
for index,s in enumerate(p['layouts']):
    def clean(items):
        result=[]
        for e in items:
            if e.get('name','').startswith('PULIDO - entrada y pasos'):continue
            if any(c.get('parameters',[])[:1]==['PropuestaRegresoExterior'] for c in e.get('conditions',[])):continue
            if any(a['type']['value']=='Scene' for a in e.get('actions',[])):
                button=next((c['parameters'][0] for c in e.get('conditions',[]) if c['type']['value']=='IsCursorOnObject'),None)
                if button=='AnteriorNivel':
                    if index==0:continue
                    e['actions']=travel(index-1,True)
                elif button=='SiguienteNivel':
                    if index==4:continue
                    e['actions']=travel(index+1,False)
                elif button not in ['ReiniciarNivel','VolverKenney']:continue
            e['events']=clean(e.get('events',[]));result.append(e)
        return result
    s['events']=clean(s['events'])
    arrival=ev([op('NumberVariable','PropuestaEntradaPendiente','=','1')],[op('SetX','Sofia','=','GlobalVariable(PropuestaEntradaX)'),op('SetY','Sofia','=','GlobalVariable(PropuestaEntradaY)'),op('SetNumberVariable','PropuestaEntradaPendiente','=','0')],[ev([op('NumberVariable','PropuestaEntradaIzquierda','=','1')],[op('FlipX','Sofia','yes')]),ev([op('NumberVariable','PropuestaEntradaIzquierda','=','0')],[op('FlipX','Sofia','no')])])
    s['events'].insert(0,{'type':'BuiltinCommonInstructions::Group','name':'PULIDO - entrada y pasos llegada','events':[arrival]})
    passages=[]
    if index>0:passages.append(ev([op('BuiltinCommonInstructions::CompareNumbers','Sofia.X()','<','32')],travel(index-1,True)))
    if index<4:
        width=next(v['value'] for v in s['variables'] if v['name']=='AnchoMundo')
        conditions=[op('BuiltinCommonInstructions::CompareNumbers','Sofia.X()','>',str(width-40))]
        if index==3:conditions.append(op('BuiltinCommonInstructions::CompareNumbers','Sofia.Y()','<','500'))
        passages.append(ev(conditions,travel(index+1,False)))
    if index==0:passages.append(ev([],[op('Hide','AnteriorNivel','')]))
    if index==4:passages.append(ev([],[op('Hide','SiguienteNivel','')]))
    s['events'].append({'type':'BuiltinCommonInstructions::Group','name':'PULIDO - entrada y pasos bordes','events':passages})

camera_entry(p)
for s in p['layouts']:
    s['objectsFolderStructure']={'folderName':'__ROOT','children':[{'folderName':'Escena y recursos','children':[{'objectName':o['name']} for o in s['objects']]}]}
FILE.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Connected soldier, new flashlight, softer darkness, pickup cues and bidirectional A-E route applied.',flush=True)
