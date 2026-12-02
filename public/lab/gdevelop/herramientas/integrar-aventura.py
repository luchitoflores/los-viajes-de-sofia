"""One-time integration: keep the approved native geometry; reuse world travel and combat."""
from pathlib import Path
from PIL import Image
import copy, json
BASE=Path(__file__).resolve().parents[1]
FILE=BASE/'propuesta-platon-parallax.json'
BACKUP=BASE/'archivo/base-aprobada-antes-de-integrar.json'
if not BACKUP.exists():BACKUP.write_bytes(FILE.read_bytes())
def read(name):return json.loads((BASE/name).read_text(encoding='utf8'))
p=json.loads(BACKUP.read_text(encoding='utf8'));worlds=read('game.json');old=read('kenney-5-niveles.json')
rooms=p['layouts'];battle=next(s for s in old['layouts'] if s['name']=='Platon_Kenney_C_Sombras')
def op(name,*args,inv=False):
    d={'type':{'value':name},'parameters':list(args)}
    if inv:d['type']['inverted']=True
    return d
def ev(c,a,es=None):return {'type':'BuiltinCommonInstructions::Standard','conditions':c,'actions':a,'events':es or []}
def var(items,name,value):
    if not any(v['name']==name for v in items):items.append({'name':name,'type':'number' if isinstance(value,(int,float)) else 'string','value':value})
def scan(es):
    for e in es:yield e;yield from scan(e.get('events',[]))
def num(name,compare,value):return op('NumberVariable',name,compare,str(value))
def compare(a,sign,b):return op('BuiltinCommonInstructions::CompareNumbers',a,sign,str(b))
def setv(name,value):return op('SetNumberVariable',name,'=',str(value))
def text(name,value):return op('TextContainerCapability::TextContainerBehavior::SetValue',name,'Text','=',value)
def merge(key,sources):
    out={}
    for src in sources:
        for item in src.get(key,[]):out.setdefault(item['name'],copy.deepcopy(item))
    return list(out.values())
p['variables']=merge('variables',[p,old,worlds])
for name in ['PlatonCustodioHablado']:var(p['variables'],name,0)
p['externalEvents']=merge('externalEvents',[worlds,old]);p['objects']=copy.deepcopy(old['objects'])
p['eventsFunctionsExtensions']=merge('eventsFunctionsExtensions',[worlds,old])
for ext in p['externalEvents']:
    if ext['name']=='SofiaKit':
        for e in ext['events']:
            if 'inlineCode' in e:
                e['inlineCode']=e['inlineCode'].replace('globalThis.__sofiaKit=d;','globalThis.__sofiaKit=d; if(game.__sofiaKitKeys)game.__sofiaKitKeys.length=0;').replace('const pointClick=(p,up=p)=>{','const pointClick=(p,up=p)=>{\n  if(d.time<.35)return;')
                e['inlineCode']=e['inlineCode'].replace('&&!state.removed.includes(id(o)));',"&&!state.removed.includes(id(o))).filter(o=>role(o)!=='objeto'||String(value(o,'Acciones'))!=='[]'||value(o,'Dialogo'));")

p['resources']['resources']=list({r['name']:copy.deepcopy(r) for src in [worlds,old,p] for r in src['resources']['resources']}.values())
old_names=['plato__entrada','plato__prisioneros','plato__fuego','plato__ascenso','plato__salida']
mapping=dict(zip(old_names,[s['name'] for s in rooms]))
remaining=[s for s in worlds['layouts'] if s['name'] not in old_names]
remaining=json.loads(json.dumps(remaining).replace('plato__entrada',mapping['plato__entrada']).replace('plato__prisioneros',mapping['plato__prisioneros']).replace('plato__fuego',mapping['plato__fuego']).replace('plato__ascenso',mapping['plato__ascenso']).replace('plato__salida',mapping['plato__salida']))
# Worlds keep the proven shared controller. The native rooms do not run it.
earth=next(s for s in remaining if s['name']=='earth')
earth['events'].insert(0,ev([op('SceneJustBegins','')],[],[{'type':'BuiltinCommonInstructions::JsCode','inlineCode':'if (!runtimeScene.getGame().__sofiaIntegratedStarted) { runtimeScene.getGame().__sofiaIntegratedStarted=true; runtimeScene.getGame().__sofiaLanding=true; }','parameterObjects':''}]))

nodes=[]
def node(title,body,tags=''):
    nodes.append({'title':title,'tags':tags,'body':body,'position':{'x':len(nodes)*240,'y':0},'colorID':0})
node('B_Encuentro','Prisionero: Solo conocemos esas sombras. Para nosotros, eso es todo lo que existe.\nSofía: Voy a buscar qué las produce. Volveré para contártelo.')
node('B_Llave','Sofía: Encontré las figuras y el fuego. Tengo una llave, pero tú decides si quieres salir.\n[[Quiero comprobarlo por mí mismo|B_Liberar]]\n[[Todavía no estoy preparado|B_Esperar]]','decision')
node('B_Liberar','<<set $rescate = 1>>\nPrisionero: Abre mis cadenas. Quiero mirar lo que hay fuera.')
node('B_Esperar','Prisionero: Necesito pensarlo. Puedes volver a hablar conmigo.')
node('B_Regreso','Prisionero: He visto la luz, pero aquí están los que conozco. No quieren escucharme.\n[[Quiero quedarme con ellos|B_Quedarse]]\n[[Quiero volver a salir contigo|B_Salir]]','decision')
node('B_Quedarse','<<set $decision = 1>>\nPrisionero: Me quedaré. No puedo obligarlos a mirar, pero puedo seguir conversando.')
node('B_Salir','<<set $decision = 2>>\nPrisionero: Salgamos otra vez. Ahora sé que puedo elegir.')
node('B_Generico','Prisionero: No es fácil abandonar lo que siempre hemos tomado por verdadero.')
node('C_Custodio','Custodio: El fuego ilumina estas figuras y proyecta sus sombras. Los prisioneros creen que esa pared es el mundo.\nSofía: Entonces pueden estar confundiendo una representación con lo que representa.\nCustodio: Prefiero que sigan mirando la pared. No te entregaré la llave.\n<<set $combate = 1>>')
node('C_Vencido','Sofía: Tengo la llave. Ahora puedo volver y ofrecer al prisionero la oportunidad de salir.')
node('E_PrimerAscenso','Platón: Sus ojos necesitan tiempo para acostumbrarse. Aprender también puede resultar incómodo.\nSofía: No basta con haber salido una vez. Volveremos para escuchar a los demás.')
node('E_Cierre','Platón: Has distinguido las sombras de aquello que las produce y has regresado a dialogar.\nSofía: Y he comprendido que no puedo decidir por otra persona.\nPlatón: Conserva este aprendizaje: examina lo que parece evidente y ayuda sin imponer.')
node('E_Generico','Platón: Puedes regresar a la caverna o utilizar el portal para volver a mi planeta.')
yarn='dialogues/caverna-kenney.yarn.json'
(BASE/yarn).write_text(json.dumps(nodes,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
p['resources']['resources'].append({'name':yarn,'file':yarn,'kind':'json','metadata':'','userAdded':True})

def clean(es):
    out=[]
    for e in es:
        cs=e.get('conditions',[])
        if any(c.get('parameters',[])[-1:] in [['o'],['O']] and c['type']['value'].startswith('Key') for c in cs):continue
        if any(c.get('parameters',[])==['VistaGeneral','=','1'] for c in cs):continue
        if 'events' in e:e['events']=clean(e['events'])
        out.append(e)
    return out

for index,s in enumerate(rooms):
    s['events']=clean(s['events'])
    s['events'].insert(0,ev([],[setv('Consumida',0)]))
    for o in s['objects']:
        if 'string' in o:o['string']=o['string'].replace('PROUESTA 02','PLATÓN').replace('PROPUESTA 02','PLATÓN').replace(' O: vista general.','').replace('O: vista general.','').replace(' · O: vista general','')
    s['instances']=[i for i in s['instances'] if i['name'] not in ['AnteriorNivel','SiguienteNivel','VolverKenney']]
    # Remove inaccessible laboratory shortcuts, retaining walking boundaries.
    for e in scan(s['events']):
        e['actions']=[a for a in e.get('actions',[]) if not(a['type']['value']=='Scene' and 'Kenney_01' in str(a))]
    if index not in [1,2,4]:continue
    for name,value in [('DialogPendiente',0),('DialogNPC',0),('DialogSeleccion',-1),('DialogFinalizado',0),('DecisionSolicitada',0)]:var(s['variables'],name,value)
    for name in ['CajaDialogo','TextoDialogo','OpcionUno','OpcionDos']:
        s['objects'].append(copy.deepcopy(next(o for o in battle['objects'] if o['name']==name)))
        instance=copy.deepcopy(next(i for i in battle['instances'] if i['name']==name))
        instance.update(x=120,y=430,width=1040,height=185,layer='UI',zOrder=10000)
        if name=='TextoDialogo':instance.update(x=145,y=450,width=990,height=120)
        if name=='OpcionUno':instance.update(x=145,y=545,width=470,height=55)
        if name=='OpcionDos':instance.update(x=655,y=545,width=470,height=55)
        s['instances'].append(instance)
    npc=['','PrisioneroPropuesta0','CustodioPropuesta','','PlatonPropuesta'][index]
    if index==2:
        obj=next(o for o in s['objects'] if o['name']==npc);obj['name']='Custodio'
        inst=next(i for i in s['instances'] if i['name']==npc);inst['name']='Custodio'
        image=obj['animations'][0]['directions'][0]['sprites'][0]['image'];height=Image.open(BASE/image).height
        for a in obj['animations']:
            for d in a['directions']:
                for f in d['sprites']:f['originPoint']['y']=height
        inst['y']+=inst['height'];obj['animations'].append(copy.deepcopy(obj['animations'][0]))
        obj['variables']=copy.deepcopy(next(o for o in battle['objects'] if o['name']=='Custodio')['variables'])
        
        npc='Custodio'
        for name,value in [('Combate',0),('Iniciada',0),('Vida',3),('VidaCustodio',3)]:var(s['variables'],name,value)
    alive=[num('EstadoDerrota','=',0)];idle=[num('Dialogo','=',0),num('Consumida','=',0)]+alive
    group=[]
    group.append(ev([op('SceneJustBegins','')],[op('DialogueTree::LoadDialogueFromJsonFile','',yarn)]))
    group.append(ev([num('Dialogo','>',0),op('DialogueTree::IsDialogueLineType','"command"')],[op('DialogueTree::GoToNextLine')]))
    # Text UI has fixed geometry; no scroll, no auxiliary Continue button.
    group.append(ev([], [op('Hide',name,'') for name in ['CajaDialogo','TextoDialogo','OpcionUno','OpcionDos']]))
    group.append(ev([num('Dialogo','>',0)],[op('Show','CajaDialogo',''),op('Show','TextoDialogo',''),text('TextoDialogo','DialogueTree::LineText()')]))
    group.append(ev([num('Dialogo','>',0),op('DialogueTree::IsDialogueLineType','"options"')],[op('Show','OpcionUno',''),op('Show','OpcionDos',''),text('OpcionUno','"1 · "+DialogueTree::Option(0)'),text('OpcionDos','"2 · "+DialogueTree::Option(1)')]))
    # Native approach-to-NPC reuses the platformer controller, not teleportation.
    group.append(ev([num('Dialogo','=',0),num('DialogPendiente','=',1),compare(f'{npc}.X()-Sofia.X()','>',160)],[op('PlatformBehavior::SimulateRightKey','Sofia','PlatformerObject'),op('FlipX','Sofia','no')]))
    group.append(ev([num('Dialogo','=',0),num('DialogPendiente','=',1),compare(f'{npc}.X()-Sofia.X()','<',-160)],[op('PlatformBehavior::SimulateLeftKey','Sofia','PlatformerObject'),op('FlipX','Sofia','yes')]))
    group.append(ev(idle+[op('IsCursorOnObject',npc,'','yes',''),op('MouseButtonFromTextReleased','','"Left"')],[setv('DialogPendiente',1),setv('Destino',f'{npc}.X()-100')]))
    # Start only on click (approach) or a deliberate Enter near the NPC.
    triggers=[op('KeyReleased','','Return'),num('DialogPendiente','=',1)]
    if index==1:
        variants=[([num('PlatonPrimerAscenso','=',1),num('PlatonRegreso','=',0)],'B_Regreso',2),([num('PlatonLlave','=',1),num('PlatonLiberado','=',0)],'B_Llave',1),([], 'B_Encuentro',0)]
    elif index==2:variants=[([num('PlatonLlave','=',1)],'C_Vencido',0),([], 'C_Custodio',3)]
    else:variants=[([num('PlatonRegreso','=',1),num('PlatonCompletado','=',0)],'E_Cierre',5),([num('PlatonLiberado','=',1),num('PlatonPrimerAscenso','=',0)],'E_PrimerAscenso',4),([], 'E_Generico',0)]
    for conditions,title,kind in variants:
        for trigger in triggers:
            cs=idle+[compare(f'abs(Sofia.X()-{npc}.X())','<',180),trigger]+conditions
            if index==2:cs.append(num('Combate','=',0))
            actions=[setv('Dialogo',1),setv('Consumida',1),setv('Destino',-1),setv('DialogPendiente',0),setv('DialogNPC',kind),setv('DialogSeleccion',-1)]
            actions += [op('DialogueTree::SetNumberVariable',json.dumps(k),'0') for k in ['rescate','decision','combate']]
            actions += [op('DialogueTree::StartDialogueFromBranch',json.dumps(title))]
            group.append(ev(cs,actions))
    group.append(ev([num('Dialogo','>',0),num('Consumida','=',0),op('KeyReleased','','Return'),op('DialogueTree::IsDialogueLineType','"text"')],[op('DialogueTree::GoToNextLine'),setv('Consumida',1)]))
    group.append(ev([num('Dialogo','>',0),num('Consumida','=',0),op('IsCursorOnObject','CajaDialogo','','yes',''),op('MouseButtonFromTextReleased','','"Left"'),op('DialogueTree::IsDialogueLineType','"text"')],[op('DialogueTree::GoToNextLine'),setv('Consumida',1)]))
    group.append(ev([num('Dialogo','>',0),op('DialogueTree::IsDialogueLineType','"options"'),op('KeyReleased','','Tab')],[setv('DialogSeleccion','Variable(DialogSeleccion)+1-2*floor((Variable(DialogSeleccion)+1)/2)')]))
    for option,name in enumerate(['OpcionUno','OpcionDos']):
        for trigger in [[op('IsCursorOnObject',name,'','yes',''),op('MouseButtonFromTextReleased','','"Left"')],[op('KeyReleased','','Num'+str(option+1))],[num('DialogSeleccion','=',option),op('KeyReleased','','Return')]]:
            group.append(ev([num('Dialogo','>',0),num('Consumida','=',0),op('DialogueTree::IsDialogueLineType','"options"')]+trigger,[op('DialogueTree::SelectOption',str(option)),setv('Consumida',1),setv('DecisionSolicitada',1)]))
    group.append(ev([num('DecisionSolicitada','=',1),num('Dialogo','>',0),op('DialogueTree::IsDialogueLineType','"options"'),op('DialogueTree::HasSelectedOptionChanged')],[op('DialogueTree::ConfirmSelectOption'),setv('Consumida',1),setv('DecisionSolicitada',0)]))
    finish=[num('Dialogo','>',0),op('DialogueTree::IsDialogueRunning',inv=True)]
    for kind,extra in [(1,[setv('PlatonLiberado','max(GlobalVariable(PlatonLiberado),DialogueTree::Variable("rescate"))')]),(2,[setv('PlatonDecision','DialogueTree::Variable("decision")'),setv('PlatonRegreso','min(1,DialogueTree::Variable("decision"))')]),(3,[setv('Combate','DialogueTree::Variable("combate")'),setv('PlatonCustodioHablado',1),op('ResetTimer','','"Sombra"')]),(4,[setv('PlatonPrimerAscenso',1)]),(5,[setv('PlatonCompletado',1)])]:
        group.append(ev(finish+[num('DialogNPC','=',kind)],extra))
    group.append(ev(finish,[setv('Dialogo',0),setv('Consumida',1),setv('DialogSeleccion',-1)]))
    group.append(ev([num('Dialogo','>',0)],[op('PlatformBehavior::IgnoreDefaultControls','Sofia','PlatformerObject','yes')]))
    group.append(ev([num('Dialogo','=',0)],[op('PlatformBehavior::IgnoreDefaultControls','Sofia','PlatformerObject','no')]))
    s['events'].append({'type':'BuiltinCommonInstructions::Group','name':'HISTORIA · diálogos Yarn e interacción NPC','events':group})
    # New objects remain visible/editable in GDevelop's normal object list.
    for e in scan(s['events']):
        if any(a['type']['value'].startswith('PlatformBehavior::Simulate') for a in e.get('actions',[])) and not any(c.get('parameters',[])[:1]==['Dialogo'] for c in e.get('conditions',[])):e.setdefault('conditions',[]).append(num('Dialogo','=',0))
    if index==2:
        selected=[1,2,45,48,49,50,51,52,53,69,70,73,74]
        combat=copy.deepcopy([battle['events'][i] for i in selected])
        combat.append(ev([],[op('SetX','RayoSombra','=','RayoSombra.X()+300*TimeDelta()*RayoSombra.Variable(Sentido)')]))
        # Defeat animation already handles Sofia's health; never import instant respawn.
        combat=[e for e in combat if not any(a.get('parameters',[])[:1]==['Dialogo'] for a in e.get('actions',[]))]
        win=ev([num('Combate','=',1),op('NumberObjectVariable','Custodio','Vida','<=','0')],[setv('PlatonLlave',1),setv('Combate',0),op('Delete','RayoSombra',''),op('Delete','RayoLuz','')])
        combat.append(win)
        # High shots are explicitly evaded while crouching, beyond the sprite mask.

        # Existing approved controller already moves/damages projectiles and supports crouch.
        for e in battle['events'][72]['events']:
            if any(c['type']['value']=='CollisionNP' and c.get('parameters',[])[:2] in [['RayoLuz','Custodio'],['RayoSombra','Sofia']] for c in e.get('conditions',[])):combat.append(copy.deepcopy(e))
        s['layers'].insert(-1,copy.deepcopy(next(l for l in battle['layers'] if l['name']=='BarrasVida')))
        combat.append(ev([op('SceneJustBegins','')],[op('ResetTimer','','"Inmune"'),op('ResetTimer','','"Sombra"')]))
        combat.append(ev([num('PlatonLlave','=',0),num('Combate','=',0)],[op('Show','Custodio','')]))
        
        for hit in combat:
            if any(c['type']['value']=='CollisionNP' and c.get('parameters',[])[:2]==['RayoSombra','Sofia'] for c in hit.get('conditions',[])):
                hit['conditions'] += [num('Agachada','=',0),num('EstadoDerrota','=',0)]
        s['events'].append({'type':'BuiltinCommonInstructions::Group','name':'COMBATE · custodio, proyectiles y recompensa','events':combat})
    s['objectsFolderStructure']={'folderName':'__ROOT','children':[{'objectName':o['name']} for o in s['objects']]}

# Companion belongs to the rescue, not to every initial preview of a room.
for s in rooms:
    if any(o['name']=='CompaneroEscala' for o in s['objects']):
        s['events'] += [ev([num('PlatonLiberado','=',0)],[op('Hide','CompaneroEscala','')]),ev([num('PlatonLiberado','=',1),num('PlatonDecision','!=',1)],[op('Show','CompaneroEscala','')]),ev([num('PlatonDecision','=',1)],[op('Hide','CompaneroEscala','')])]

# Visible existing portal art, with direct click/Enter; never automatic on proximity.
source=next(s for s in worlds['layouts'] if s['name']=='plato__salida')
portal=copy.deepcopy(next(o for o in source['objects'] if o['name']=='Portal'));portal['name']='PortalSuperficie'
for s,x,y in [(rooms[0],160,1536),(rooms[4],2240,384)]:
    s['objects'].append(copy.deepcopy(portal));inst=copy.deepcopy(s['instances'][0]);inst.update(name='PortalSuperficie',x=x,y=y-115,width=85,height=115,layer='',zOrder=18);s['instances'].append(inst)
    for trigger in [[op('IsCursorOnObject','PortalSuperficie','','yes',''),op('MouseButtonFromTextReleased','','"Left"')],[op('KeyReleased','','Return'),compare('abs(Sofia.X()-PortalSuperficie.X())','<',150)]]:
        s['events'].append(ev([num('Dialogo','=',0)]+trigger,[op('Scene','','"plato"','')]))
    s['objectsFolderStructure']={'folderName':'__ROOT','children':[{'objectName':o['name']} for o in s['objects']]}
bridge = r"""
const game=runtimeScene.getGame(), gv=game.getVariables();
if(game.__sofiaKitKeys)game.__sofiaKitKeys.length=0;
const names=['PlatonLlave','PlatonLiberado','PlatonPrimerAscenso','PlatonRegreso','PlatonDecision','PlatonCompletado','PlatonCustodioHablado','PropuestaLinternaRecogida','PropuestaLinternaEncendida','PropuestaPergaminoRecogido'];
let state=game.__sofiaKitState;
if(!state){try{state=JSON.parse(localStorage.getItem('sofia-gdevelop-autonomia-v1')||'null')}catch{};state??={version:1,flags:{},items:{},removed:[],enemies:{},hp:null,checkpoint:null,last:null};game.__sofiaKitState=state}
if(!game.__sofiaNativeRestored){for(const [k,v] of Object.entries(state.flags?.platon_kenney||{}))if(names.includes(k))gv.get(k).setNumber(v);game.__sofiaNativeRestored=true}
const snapshot=Object.fromEntries(names.map(n=>[n,gv.get(n).getAsNumber()])),encoded=JSON.stringify(snapshot);
if(runtimeScene.__nativeSave!==encoded){runtimeScene.__nativeSave=encoded;state.flags??={};state.items??={};state.flags.platon_kenney=snapshot;gv.get("Historia").getChild("platon_kenney").fromJSObject(snapshot);gv.get("Historia").getChild("aventura_platon_completada").setBoolean(!!snapshot.PlatonCompletado);state.flags.aventura_platon_completada=!!snapshot.PlatonCompletado;if(snapshot.PlatonLlave)state.items['plato:llave-custodio']={name:'Llave del custodio',description:'Abre las cadenas del prisionero.'};if(snapshot.PlatonCompletado)state.items['plato:pergamino-caverna']={name:'Mito de la caverna',description:'Distinguir apariencia y realidad; aprender y dialogar sin imponer.'};try{localStorage.setItem('sofia-gdevelop-autonomia-v1',JSON.stringify(state))}catch{}}
"""
for s in rooms:
    s['events'].insert(0,{'type':'BuiltinCommonInstructions::JsCode','inlineCode':bridge,'parameterObjects':''})
p['layouts']=remaining+rooms;p['firstLayout']='earth'
p['properties'].update(name='Sofía · Mundos y caverna Kenney integrada',version='3.1.0')
p['layoutsFolderStructure']={'folderName':'__ROOT','children':[{'folderName':'01 · Mundos y vuelos','children':[{'itemName':s['name']} for s in remaining]},{'folderName':'02 · Caverna Kenney aprobada','children':[{'itemName':s['name']} for s in rooms]}]}
for key,items,keyname in [('objectsFolderStructure',p['objects'],'objectName'),('externalEventsFolderStructure',p['externalEvents'],'itemName')]:p[key]={'folderName':'__ROOT','children':[{keyname:i['name']} for i in items]}
FILE.write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Integrated world travel + five approved rooms + Yarn NPCs + native custodian combat. Backup:',BACKUP)
