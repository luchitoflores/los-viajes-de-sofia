"""Non-destructive, searchable classification of the installed Kenney library."""
from pathlib import Path
import csv,json,collections,html
BASE=Path(__file__).resolve().parents[1];SOURCE=BASE.parent/'tile/kenney-main';OUT=BASE/'biblioteca-kenney';OUT.mkdir(exist_ok=True)
RULES={
 'caverna-roca':['cave','cavern','rock','stone','stalact','crystal','gem','mine','underground'],
 'bosque-naturaleza':['forest','tree','plant','grass','bush','leaf','nature','flower','wood','meadow'],
 'rio-agua-costa':['water','river','ocean','sea','beach','boat','fish','wave','bridge','shore'],
 'fuego-lava':['lava','fire','flame','volcano','torch','magma','smoke'],
 'nieve-hielo':['snow','ice','winter','frozen'],
 'desierto':['desert','sand','cactus','palm','pyramid'],
 'medieval-templos':['medieval','castle','knight','dungeon','tower','temple','column','ruin','brick'],
 'industrial-ciudad':['industrial','factory','machine','pipe','gear','conveyor','city','building','road','urban'],
 'espacio-ciencia-ficcion':['space','alien','planet','star','sci-fi','scifi','robot','ufo','astronaut','laser'],
 'personajes-criaturas':['character','player','enemy','monster','animal','creature','zombie','skeleton'],
 'interfaz-senales':['button','interface','icon','input','arrow','cursor','panel','font','gui','hud'],
}
def classify(path):
 s=path.lower();stem=Path(path).stem.lower();themes=[name for name,words in RULES.items() if any(w in s for w in words)] or ['general-revision-visual']
 if s.startswith('ui/'):kind='interfaz'
 elif s.startswith('icons/'):kind='iconos'
 elif any(w in s for w in ['/background/','/backgrounds/','bg_','backdrop','landscape']) or stem.startswith('background'):kind='fondos'
 elif any(w in stem for w in ['spike','saw','trap','thorn','hazard']):kind='trampas'
 elif any(w in stem for w in ['ladder','lever','switch','door','gate','key','portal']):kind='mecanismos-accesos'
 elif any(w in stem for w in ['gem','diamond','crystal','coin','scroll','collect']):kind='coleccionables-decoracion'
 elif any(w in s for w in ['/characters','/enemies','/animals','/players']):kind='personajes'
 elif any(w in s for w in ['/tiles/','tile_','tileset']):kind='tiles'
 elif any(w in s for w in ['/particles','particle pack','/effects']):kind='efectos'
 else:kind='objetos-imagenes'
 confidence='nombre-descriptivo' if not stem.startswith(('tile_','sprite_','image_')) else 'paquete; revisar miniatura'
 return kind,themes,confidence
records=[];missing=[]
with (SOURCE/'index.tsv').open(encoding='utf8',newline='') as f:
 for row in csv.DictReader(f,delimiter='\t'):
  path=row['path']
  if not (SOURCE/path).is_file():missing.append(path);continue
  kind,themes,confidence=classify(path);parts=path.split('/');pack=parts[1] if len(parts)>1 else parts[0]
  records.append({'id':len(records),'ruta':path,'paquete':pack,'tipo':kind,'temas':themes,'medidas':row.get('size',''),'bytes':int(row.get('bytes',0)),'clasificacion':confidence})
(OUT/'catalogo.json').write_text(json.dumps(records,ensure_ascii=False,separators=(',',':')),encoding='utf8')
(OUT/'catalogo.js').write_text('window.KENNEY='+json.dumps(records,ensure_ascii=False,separators=(',',':'))+';',encoding='utf8')
with (OUT/'catalogo.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['ruta_original','paquete','tipo','temas','medidas','clasificacion'])
 for r in records:w.writerow([r['ruta'],r['paquete'],r['tipo'],','.join(r['temas']),r['medidas'],r['clasificacion']])
summary={'origen':'../../tile/kenney-main','archivos_existentes':len(records),'tipos':dict(collections.Counter(r['tipo'] for r in records)),'temas':dict(collections.Counter(t for r in records for t in r['temas'])),'referencias_ausentes_en_index':missing,'criterio':'Clasificación por nombre y paquete. No equivale a reconocer visualmente el contenido. Se conservan las rutas originales.'}
(OUT/'resumen.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
for dimension in ['tipos','temas']:
 d=OUT/dimension;d.mkdir(exist_ok=True)
 for key in summary[dimension]:
  subset=[r['ruta'] for r in records if (r['tipo']==key if dimension=='tipos' else key in r['temas'])]
  (d/(key+'.json')).write_text(json.dumps(subset,ensure_ascii=False,indent=2),encoding='utf8')
(OUT/'catalogo.html').write_text('''<!doctype html><html lang="es"><meta charset="utf-8"><title>Biblioteca Kenney · Sofía</title><style>body{margin:24px;background:#182231;color:#edf1f5;font:16px system-ui}header{position:sticky;top:0;background:#182231;padding:12px 0;z-index:2}input,select{padding:10px;margin:5px;border-radius:6px;max-width:340px}#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:12px}article{padding:12px;background:#263549;border-radius:9px;overflow-wrap:anywhere;font-size:12px}img{display:block;width:100%;height:130px;object-fit:contain;image-rendering:pixelated;background:repeating-conic-gradient(#d0d5dc 0 25%,#aeb7c2 0 50%) 0/20px 20px}a{color:#9cd7ff}small{display:block;margin:5px 0}</style><header><h1>Biblioteca Kenney</h1><p>Filtra por tipo, temática, paquete o nombre. No se han movido los originales. Los archivos numerados requieren revisar su miniatura.</p><input id="q" placeholder="Buscar: spikes, tree, cave, marble…"><select id="tipo"><option value="">Todos los tipos</option></select><select id="tema"><option value="">Todas las temáticas</option></select><select id="pack"><option value="">Todos los paquetes</option></select><button id="mas">Mostrar más</button><p id="estado"></p></header><main id="grid"></main><script src="catalogo.js"></script><script>
const all=window.KENNEY,types=[...new Set(all.map(r=>r.tipo))].sort(),themes=[...new Set(all.flatMap(r=>r.temas))].sort(),packs=[...new Set(all.map(r=>r.paquete))].sort();
for(const [id,values] of [['tipo',types],['tema',themes],['pack',packs]])for(const value of values){const o=document.createElement('option');o.value=value;o.textContent=value;document.getElementById(id).append(o)}
let limit=120;const q=document.getElementById('q'),tipo=document.getElementById('tipo'),tema=document.getElementById('tema'),pack=document.getElementById('pack');function render(){const words=q.value.toLowerCase().split(/\\s+/).filter(Boolean),rows=all.filter(r=>(!tipo.value||r.tipo===tipo.value)&&(!tema.value||r.temas.includes(tema.value))&&(!pack.value||r.paquete===pack.value)&&words.every(w=>(r.ruta+' '+r.temas.join(' ')+' '+r.tipo).toLowerCase().includes(w)));document.getElementById('estado').textContent=rows.length+' resultados; mostrando '+Math.min(limit,rows.length)+' de '+all.length+' archivos.';const grid=document.getElementById('grid');grid.replaceChildren();for(const r of rows.slice(0,limit)){const card=document.createElement('article'),a=document.createElement('a'),im=document.createElement('img'),caption=document.createElement('p'),meta=document.createElement('small');a.href='../../tile/kenney-main/'+r.ruta.split('/').map(encodeURIComponent).join('/');a.target='_blank';im.src=a.href;im.loading='lazy';im.alt=r.ruta;caption.textContent=r.ruta;meta.textContent=r.tipo+' · '+r.medidas+' · '+r.clasificacion;a.append(im);card.append(a,caption,meta);grid.append(card)}}for(const el of [q,tipo,tema,pack])el.addEventListener('input',()=>{limit=120;render()});document.getElementById('mas').onclick=()=>{limit+=120;render()};render();</script></html>''',encoding='utf8')
(OUT/'LEEME.md').write_text('''# Biblioteca Kenney clasificada\n\nAbrir `catalogo.html` directamente en el navegador. Funciona sin servidor. Filtrar tipos (tiles, fondos, objetos, personajes, trampas, mecanismos, efectos e interfaz), temática y paquete. La ruta de cada miniatura abre el archivo original.\n\nPara Codex: consultar primero `resumen.json`, después `tipos/<tipo>.json` o `temas/<tema>.json`; buscar nombres en `catalogo.csv` y verificar visualmente antes de escoger. Los nombres `tile_0000` no describen un objeto; su clasificación temática se infiere del paquete y se marca para revisión. `objetos-imagenes` es la categoría residual, no una afirmación de contenido concreto.\n\nLas imágenes originales permanecen en `tile/kenney-main/`. No se reorganizan físicamente ni se rompen sus rutas. No se duplican imágenes. Para actualizar el índice: `python herramientas/catalogar-kenney.py` desde sofia_gdevelop. El catálogo es de imágenes del índice local; no asegura cubrir modelos 3D u otros formatos ausentes de ese índice.\n''',encoding='utf8')
print(json.dumps(summary,ensure_ascii=True)[:1600])
