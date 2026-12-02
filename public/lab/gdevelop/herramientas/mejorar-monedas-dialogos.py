from pathlib import Path
import json,copy,uuid
b=Path('sofia_gdevelop');f=b/'propuesta-platon-parallax.json';backup=b/'archivo/antes-monedas-dialogos-platon.json'
if not backup.exists():backup.write_bytes(f.read_bytes())
p=json.loads(f.read_text(encoding='utf8'));assert not any(v['name']=='MonedasTotal' for v in p['variables']), 'Mejora ya aplicada; no volver a ejecutar sobre ediciones del autor';rooms=[s for s in p['layouts'] if s['name'].startswith('Propuesta_Platon_')]
def op(n,*a):return {'type':{'value':n},'parameters':list(a)}
def ev(c,a):return {'type':'BuiltinCommonInstructions::Standard','conditions':c,'actions':a,'events':[]}
def num(n,sign,v):return op('NumberVariable',n,sign,str(v))
def sv(n,v):return op('SetNumberVariable',n,'=',str(v))
def text(n,s):return op('TextContainerCapability::TextContainerBehavior::SetValue',n,'Text','=',s)
def scan(es):
 for e in es:yield e;yield from scan(e.get('events',[]))
def var(v,n,value):
 if not any(x['name']==n for x in v):v.append({'name':n,'type':'string' if isinstance(value,str) else 'number','value':value})
var(p['variables'],'MonedasTotal',0);p['variables'].append({'name':'MonedasCaverna','type':'structure','children':[]})
placements=[[(420,1470),(740,1330),(1150,1200),(1470,1330)],[(230,770),(1050,770),(1150,770)],[(260,770),(420,770),(650,770)],[(470,1140),(790,1010),(1110,880),(1430,750),(1750,625),(2070,500)],[(280,385),(640,385),(1040,385),(1460,320),(1970,320)]]
for s,positions in zip(rooms,placements):
 coin=next(o for o in s['objects'] if o['name']=='MonedaKenney');var(coin['variables'],'Id','');var(coin['variables'],'Valor',1);var(coin['variables'],'BaseY',0)
 for j,(x,y) in enumerate(positions):
  i=copy.deepcopy(next(i for i in s['instances'] if i['name']=='Sofia'));i.update(name='MonedaKenney',x=x,y=y,width=32,height=32,layer='',zOrder=25,persistentUuid=str(uuid.uuid4()),initialVariables=[{'name':'Id','type':'string','value':s['name']+':moneda:'+str(j+1)},{'name':'Valor','type':'number','value':1},{'name':'BaseY','type':'number','value':y}]);s['instances'].append(i)
 for name,x,y in [('ContadorMonedas',1040,110),('AvisoMoneda',450,150)]:
  o=copy.deepcopy(next(o for o in s['objects'] if o['name']=='Estado'));o['name']=name;o['characterSize']=20;o['content']['characterSize']=20;s['objects'].append(o)
  i=copy.deepcopy(next(i for i in s['instances'] if i['name']=='Sofia'));i.update(name=name,x=x,y=y,width=300,height=40,layer='UI',zOrder=20000,persistentUuid=str(uuid.uuid4()));s['instances'].append(i)
 s['events'].append({'type':'BuiltinCommonInstructions::Link','include':{'includeConfig':0},'target':'MonedasCaverna'})
 s['objectsFolderStructure']['children'] += [{'objectName':'ContadorMonedas'},{'objectName':'AvisoMoneda'}]
bridge=r'''const game=runtimeScene.getGame(),gv=game.getVariables(),state=game.__sofiaKitState;
if(state){
 if(!game.__sofiaCoinsRestored){const saved=state.flags?.monedas_caverna||{};gv.get('MonedasCaverna').fromJSObject(saved);gv.get('MonedasTotal').setNumber(Object.values(saved).reduce((a,v)=>a+Number(v||0),0));game.__sofiaCoinsRestored=true}
 const coins=gv.get('MonedasCaverna').toJSObject(),encoded=JSON.stringify(coins);
 if(game.__sofiaCoinsSnapshot!==encoded){game.__sofiaCoinsSnapshot=encoded;state.flags??={};state.items??={};state.flags.monedas_caverna=coins;const total=gv.get('MonedasTotal').getAsNumber();if(total>0)state.items['plato:monedas']={name:'Monedas de la caverna · '+total,description:'Monedas recogidas al explorar las habitaciones de Platón.',quantity:total};try{localStorage.setItem('sofia-gdevelop-autonomia-v1',JSON.stringify(state))}catch{}}
}'''
key='MonedasCaverna[MonedaKenney.VariableString(Id)]'
common=[{'type':'BuiltinCommonInstructions::JsCode','inlineCode':bridge,'parameterObjects':''},ev([],[op('SetY','MonedaKenney','=','MonedaKenney.Variable(BaseY)+sin(TimeFromStart()*3)*4'),text('ContadorMonedas','"Monedas: "+ToString(GlobalVariable(MonedasTotal))'),op('Hide','AvisoMoneda','')]),ev([num(key,'>',0)],[op('Delete','MonedaKenney','')]),{'type':'BuiltinCommonInstructions::ForEach','object':'MonedaKenney','conditions':[op('CollisionNP','MonedaKenney','Sofia','',''),num(key,'=',0),num('Dialogo','=',0),num('EstadoDerrota','=',0)],'actions':[sv(key,'MonedaKenney.Variable(Valor)'),op('SetNumberVariable','MonedasTotal','+','MonedaKenney.Variable(Valor)'),op('Delete','MonedaKenney',''),text('AvisoMoneda','"+1 moneda recogida"'),op('ResetTimer','','"AvisoMoneda"')],'events':[]},ev([op('CompareTimer','','"AvisoMoneda"','<','2.5'),num('MonedasTotal','>',0)],[op('Show','AvisoMoneda','')])]
common[2].update(type='BuiltinCommonInstructions::ForEach',object='MonedaKenney')
p['externalEvents'].append({'name':'MonedasCaverna','associatedLayout':rooms[0]['name'],'events':common});p['externalEventsFolderStructure']['children'].append({'itemName':'MonedasCaverna'})
# Complete the prisoners already drawn in B; reuse the Yarn UI and branch effects.
s=rooms[1];group=next(e for e in s['events'] if e.get('name','').startswith('HISTORIA'))
var(s['variables'],'DialogObjetivo','PrisioneroPropuesta0');var(s['variables'],'DialogDestinoX',430)
for e in scan(group['events']):
 for c in e.get('conditions',[]):
  c['parameters']=[v.replace('PrisioneroPropuesta0.X()-Sofia.X()','Variable(DialogDestinoX)-Sofia.X()') if isinstance(v,str) and v.startswith('PrisioneroPropuesta0.X()-') else v for v in c.get('parameters',[])]
 if any((a.get('parameters') or [None])[0]=='DialogPendiente' and a.get('parameters',[])[-1]=='1' for a in e.get('actions',[])):
  e['actions'] += [op('SetStringVariable','DialogObjetivo','=','"PrisioneroPropuesta0"'),sv('DialogDestinoX','PrisioneroPropuesta0.X()')]
 if any(a.get('type',{}).get('value')=='DialogueTree::StartDialogueFromBranch' for a in e.get('actions',[])):
  # A pending click on another captive must not start the main captive's branch.
  if any((c.get('parameters') or [None])[0]=='DialogPendiente' for c in e.get('conditions',[])):e['conditions'].append(op('StringVariable','DialogObjetivo','=','"PrisioneroPropuesta0"'))
idle=[num('Dialogo','=',0),num('Consumida','=',0),num('EstadoDerrota','=',0)]
for npc in ['PrisioneroPropuesta2','PrisioneroPropuesta4','PrisioneroPropuesta6']:
 group['events'].append(ev(idle+[op('IsCursorOnObject',npc,'','yes',''),op('MouseButtonFromTextReleased','','"Left"')],[sv('DialogPendiente',1),sv('DialogDestinoX',npc+'.X()'),op('SetStringVariable','DialogObjetivo','=',json.dumps(npc))]))
 group['events'].append(ev(idle+[num('DialogPendiente','=',1),op('StringVariable','DialogObjetivo','=',json.dumps(npc)),op('BuiltinCommonInstructions::CompareNumbers','abs(Sofia.X()-'+npc+'.X())','<','180')],[sv('Dialogo',1),sv('Consumida',1),sv('Destino',-1),sv('DialogPendiente',0),sv('DialogNPC',0),op('DialogueTree::StartDialogueFromBranch','"B_Otros"')]))
# E as an accessible alternative to Enter in all three conversation scenes.
for s in rooms:
 for e in list(scan(s['events'])):
  if any(c.get('type',{}).get('value')=='KeyReleased' and c.get('parameters')==['','Return'] for c in e.get('conditions',[])) and any(a.get('type',{}).get('value','').startswith('DialogueTree::') for a in e.get('actions',[])):
   clone=copy.deepcopy(e)
   for c in clone['conditions']:
    if c.get('parameters')==['','Return']:c['parameters']=['','e']
   e.setdefault('events',[]) # attach siblings through root, after normal rendering
   s['events'].append(clone)
f.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
y=b/'dialogues/caverna-kenney.yarn.json';nodes=json.loads(y.read_text(encoding='utf8'));nodes.append({'title':'B_Otros','tags':'','body':'Prisionero: Toda nuestra vida hemos mirado estas sombras. ¿Por qué deberíamos creer que existe algo más?\nSofía: Voy a buscar de dónde vienen. Después podremos hablar de lo que encuentre.','position':{'x':3600,'y':0},'colorID':0});y.write_text(json.dumps(nodes,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Monedas colocadas:',sum(map(len,placements)),'; conversación para los cuatro prisioneros.')


