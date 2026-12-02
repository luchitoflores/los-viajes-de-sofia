"""Reusable native defeat state using the existing Sofia health variables."""
from pathlib import Path
import copy
import json

ROOT=Path(__file__).resolve().parents[1];BASE=ROOT.parent/'sofia_gdevelop';FILE=BASE/'propuesta-platon-parallax.json'
p=json.loads(FILE.read_text(encoding='utf8'));meta=json.loads((BASE/'assets/sofia-derrota/alineacion.json').read_text())
def op(name,*args):return {'type':{'value':name},'parameters':list(args)}
def ev(c,a,sub=None):return {'type':'BuiltinCommonInstructions::Standard','conditions':c,'actions':a,'events':sub or []}
def var(items,name,value):
    items[:]=[v for v in items if v['name']!=name];items.append({'name':name,'type':'number','value':value})
def events(items):
    for e in items:
        yield e
        yield from events(e.get('events',[]))
def alive():return op('NumberVariable','EstadoDerrota','=','0')
def add_alive(e):
    if not any(c.get('parameters',[])[:1]==['EstadoDerrota'] for c in e.get('conditions',[])):e.setdefault('conditions',[]).append(alive())

for s in p['layouts']:
    s['events']=[e for e in s['events'] if not e.get('name','').startswith('SOFIA - derrota')]
    obj=next(o for o in s['objects'] if o['name']=='Sofia');instance=next(i for i in s['instances'] if i['name']=='Sofia')
    fallback={v['name']:v['value'] for v in s['variables']}
    respawn=[fallback.get('RespawnX',instance['x']),fallback.get('RespawnY',instance['y'])]
    lethal=[]
    for e in events(s['events']):
        positions={a['type']['value']:a['parameters'][2] for a in e.get('actions',[]) if a['type']['value'] in ['SetX','SetY'] and a['parameters'][0]=='Sofia'}
        danger=any(c['type']['value']=='CollisionNP' and 'PinchosPropuesta' in c['parameters'] or c.get('parameters',[])[:2]==['Sofia.Y()','>'] for c in e.get('conditions',[]))
        if danger and 'SetX' in positions and 'SetY' in positions:
            respawn=[float(positions['SetX']),float(positions['SetY'])];lethal.append(e)
    for name,value in [('EstadoDerrota',0),('TiempoDerrota',0),('TiempoGracia',0),('DuracionDerrota',1.15),('RespawnX',respawn[0]),('RespawnY',respawn[1]),('AnchoSofiaViva',instance['width']),('AltoSofiaViva',instance['height']),('AnchoSofiaDerrota',instance['width']*meta['canvas'][0]/meta['reference_canvas'][0])]:var(s['variables'],name,value)
    for name in ['Vida','VidaMaxima']:
        if not any(v['name']==name for v in obj['variables']):var(obj['variables'],name,3)
    obj['animations']=[a for a in obj['animations'] if a['name']!='Derrota'];index=len(obj['animations'])
    frames=[]
    for n in range(6):
        image=f'assets/sofia-derrota/derrota-{n:02}.png'
        frames.append({'hasCustomCollisionMask':False,'image':image,'points':[],'originPoint':{'name':'origin','x':meta['origin'][0],'y':meta['origin'][1]},'centerPoint':{'automatic':False,'name':'center','x':meta['origin'][0],'y':meta['origin'][1]},'customCollisionMask':[]})
        if not any(r['name']==image for r in p['resources']['resources']):p['resources']['resources'].append({'file':image,'name':image,'kind':'image','metadata':'','smoothed':True,'userAdded':True})
    obj['animations'].append({'name':'Derrota','useMultipleDirections':False,'directions':[{'looping':False,'timeBetweenFrames':0.12,'sprites':frames}]})
    start=[op('SetNumberVariable','EstadoDerrota','=','1'),op('SetNumberVariable','TiempoDerrota','=','0'),op('SetNumberVariable','Destino','=','-1'),op('SetNumberObjectVariable','Sofia','Vida','=','0'),op('ActivateBehavior','Sofia','PlatformerObject','no'),op('ChangeAnimation','Sofia','=',str(index)),op('ChangeSprite','Sofia','=','0'),op('ResizableCapability::ResizableBehavior::SetWidth','Sofia','Resizable','=','Variable(AnchoSofiaDerrota)'),op('ResizableCapability::ResizableBehavior::SetHeight','Sofia','Resizable','=','Variable(AltoSofiaViva)'),op('Opacity','Sofia','=','255')]
    for e in lethal:
        e['actions']=copy.deepcopy(start);add_alive(e);e['conditions'].append(op('NumberVariable','TiempoGracia','<=','0'))
    # Stop the locomotion/animation controllers while the defeat owns Sofia.
    for i,e in enumerate(s['events']):
        if e['type']=='BuiltinCommonInstructions::Group' and (e.get('name','').startswith('01 ') or e.get('name','').startswith('CONTROLES')):
            s['events'][i]=ev([alive()],[],[e])
    for e in events(s['events']):
        if e['type']!='BuiltinCommonInstructions::Standard':continue
        if any(a['type']['value']=='Scene' for a in e.get('actions',[])) or any(c['type']['value'] in ['KeyReleased','MouseButtonFromTextReleased'] for c in e.get('conditions',[])):
            add_alive(e)
    health=ev([alive(),op('NumberVariable','TiempoGracia','<=','0'),op('NumberObjectVariable','Sofia','Vida','<=','0')],copy.deepcopy(start))
    s['events'].insert(1,{'type':'BuiltinCommonInstructions::Group','name':'SOFIA - derrota por vida','events':[health]})
    camera_expr=next(v['value'] for v in s['variables'] if v['name']=='CameraExpresionY')
    restore=[op('SetX','Sofia','=','Variable(RespawnX)'),op('SetY','Sofia','=','Variable(RespawnY)'),op('ChangeAnimation','Sofia','=','0'),op('ChangeSprite','Sofia','=','0'),op('ResizableCapability::ResizableBehavior::SetWidth','Sofia','Resizable','=','Variable(AnchoSofiaViva)'),op('ResizableCapability::ResizableBehavior::SetHeight','Sofia','Resizable','=','Variable(AltoSofiaViva)'),op('Opacity','Sofia','=','255'),op('SetNumberObjectVariable','Sofia','Vida','=','Sofia.Variable(VidaMaxima)'),op('ActivateBehavior','Sofia','PlatformerObject','yes'),op('SetNumberVariable','TiempoGracia','=','0.65'),op('SetNumberVariable','EstadoDerrota','=','0'),op('SetNumberVariable','CameraSueloY','=',camera_expr)]
    s['events'].append({'type':'BuiltinCommonInstructions::Group','name':'SOFIA - derrota y reaparicion','events':[
        ev([op('NumberVariable','TiempoGracia','>','0')],[op('SetNumberVariable','TiempoGracia','-','TimeDelta()')]),
        ev([op('NumberVariable','EstadoDerrota','=','1')],[op('SetNumberVariable','TiempoDerrota','+','TimeDelta()'),op('Opacity','Sofia','=','255*min(1,max(0,(Variable(DuracionDerrota)-Variable(TiempoDerrota))/0.25))')]),
        ev([op('NumberVariable','EstadoDerrota','=','1'),op('NumberVariable','TiempoDerrota','>=','Variable(DuracionDerrota)')],restore,[ev([op('NumberVariable','VistaGeneral','=','0')],[op('SetCameraCenterX','','=','min(Variable(AnchoMundo)-640,max(640,Sofia.X()))','""',''),op('SetCameraCenterY','','=','Variable(CameraSueloY)','""','')])]),
    ]})
FILE.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Six-frame native defeat animation applied to traps, falls and zero HP in all five rooms.',flush=True)
