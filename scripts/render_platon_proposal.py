from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops,ImageOps
import json,hashlib,textwrap
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/propuestas/platon-kenney';OUT.mkdir(parents=True,exist_ok=True)
PACK=ROOT.parent/'tile/kenney-main/2d/New Platformer Pack/Sprites/Tiles';PUB=ROOT/'public/lab/gdevelop/assets';TILE=PUB/'kenney/tiles';BG=PUB/'kenney/bg';manifest={}
GAME=ROOT/'public/lab/gdevelop/kenney-5-niveles.json';game_hash=hashlib.sha256(GAME.read_bytes()).hexdigest()
FONT='C:/Windows/Fonts/arial.ttf';BOLD='C:/Windows/Fonts/arialbd.ttf'
def font(n,bold=False):return ImageFont.truetype(BOLD if bold else FONT,n)
def load(path):
 path=Path(path);manifest[str(path.relative_to(ROOT) if path.is_relative_to(ROOT) else path.relative_to(ROOT.parent))]=True;return Image.open(path).convert('RGBA')
def tile(name):return load(PACK/(name+'.png'))
def paste(im,src,x,y,w=None,h=None,flip=False):
 src=src.copy()
 if flip:src=ImageOps.mirror(src)
 if w is not None:src=src.resize((int(w),int(h)),Image.Resampling.LANCZOS)
 im.alpha_composite(src,(int(x),int(y)))
def tint(im,rgb):
 alpha=im.getchannel('A');out=ImageChops.multiply(im,Image.new('RGBA',im.size,(*rgb,255)));out.putalpha(alpha);return out

def glow(im,center,radii,color,opacity):
 overlay=Image.new('RGBA',im.size);dr=ImageDraw.Draw(overlay);cx,cy=center;rx,ry=radii
 for k in range(100,0,-1):
  t=k/100;dr.ellipse((cx-rx*t,cy-ry*t,cx+rx*t,cy+ry*t),fill=(*color,int(opacity*(1-t)**1.1)))
 return Image.alpha_composite(im,overlay)

def wall(level=1):
 im=Image.new('RGBA',(1280,720),(24,34,52,255));stone=tint(tile('terrain_stone_block_center'),(69,86,120))
 for y in range(0,720,64):
  for x in range(0,1280,64):paste(im,stone,x,y)
 # Lighting overlay, not a new painted background.
 if level<1:im=Image.alpha_composite(im,Image.new('RGBA',im.size,(3,8,20,int((1-level)*150))))
 return im

def block(im,x,y,cols,rows,ceiling=False):
 for row in range(rows):
  for col in range(cols):
   part='center'
   if row==0 and not ceiling:part='top'
   elif row==rows-1 and ceiling:part='bottom'
   if col==0 and part in ['top','bottom']:part+='_left'
   elif col==cols-1 and part in ['top','bottom']:part+='_right'
   paste(im,tile('terrain_stone_block_'+part),x+col*64,y+row*64)

def floor(im,y=576):block(im,0,y,20,(720-y+63)//64)
def roof(im,x,y,cols,rows):block(im,x,y,cols,rows,True)
def shelf(im,x,y,count):
 for k in range(count):paste(im,tile('terrain_stone_horizontal_'+('left' if k==0 else 'right' if k==count-1 else 'middle')),x+k*64,y)
def gem(im,x,y):paste(im,tile('gem_blue'),x,y,28,28)
def spike(im,x,y,down=False):
 src=tile('spikes')
 if down:src=ImageOps.flip(src)
 paste(im,src,x,y,64,32)
def actor(im,name,x,feet,w=104,h=117):
 src=load(PUB/name);paste(im,src,x-w/2,feet-304/314*h,w,h)
def free(im,x,feet):actor(im,'platon-kenney/companero-idle.png',x,feet)
def shadow(im,name,x,y,w,h):paste(im,load(PUB/'kenney-ambientes'/name),x,y,w,h)

def roomA():
 im=wall(.82)
 # The opening is above, never a lateral door.
 paste(im,load(BG/'background_solid_sky.png'),192,0,256,64)
 roof(im,0,0,3,6);roof(im,448,0,3,6);roof(im,640,0,10,2)
 shelf(im,896,384,5);spike(im,960,128,True);spike(im,1088,128,True)
 im=glow(im,(320,110),(190,300),(170,218,255),85)
 floor(im);gem(im,1200,272);gem(im,520,250);gem(im,40,330)
 actor(im,'sofia-0.png',320,576)
 src=load(PUB/'flashlight.png');src=src.crop(src.getchannel('A').getbbox());paste(im,src,718,534,34,34)
 paste(im,tile('rock'),1030,534,64,48)
 return im

def roomB():
 im=wall(.48);roof(im,0,0,20,2)
 # Light arrives from the room behind; no flame exists in this room.
 im=glow(im,(900,355),(420,220),(239,178,75),120)
 shadow(im,'sombra-caballo.png',650,276,150,118);shadow(im,'sombra-soldado-1.png',840,232,100,162);shadow(im,'sombra-jarron.png',1010,285,104,115)
 floor(im)
 for x,n in [(690,0),(840,2),(990,4)]:actor(im,'prisoner-'+str(n)+'.png',x,576)
 im=glow(im,(210,520),(130,110),(135,210,245),38);actor(im,'sofia-0.png',210,576)
 # A low entry opening, followed by a broad readable storytelling space.
 roof(im,0,128,3,3)
 return im

def roomC():
 im=wall(.74);roof(im,0,0,20,2)
 im=glow(im,(390,427),(280,240),(255,164,56),115)
 im=glow(im,(1015,315),(330,205),(245,184,85),100)
 shelf(im,512,384,6)
 # Actual Kenney figures on the raised stage and enlarged projected silhouettes.
 src=load(ROOT.parent/'tile/kenney-main/2d/Block Pack/character_horse.png');src=src.crop(src.getchannel('A').getbbox());paste(im,src,545,312,64,72)
 paste(im,load(PUB/'platon-kenney/custodio.png'),680-32,384-304/314*72,64,72)
 src=load(ROOT.parent/'tile/kenney-main/2d/Generic Items/Colored/genericItem_color_114.png');src=src.crop(src.getchannel('A').getbbox());paste(im,src,800,330,56,54)
 shadow(im,'sombra-caballo.png',865,230,140,108);shadow(im,'sombra-soldado-1.png',1040,190,90,150);shadow(im,'sombra-jarron.png',1150,255,88,90)
 paste(im,tile('torch_on_a'),355,443,64,80)
 floor(im);actor(im,'sofia-0.png',180,576);actor(im,'platon-kenney/custodio.png',1080,576)
 return im

def roomD():
 im=wall(.9);roof(im,0,0,15,1);roof(im,768,64,3,2);spike(im,832,192,True)
 # Native long-ramp pieces form a gentle, continuous uphill route.
 block(im,0,640,5,2)
 for run in range(6):
  x0=320+run*128;y0=640-run*64
  for part,n in enumerate(['b','a']):
   x=x0+part*64;paste(im,tile('terrain_stone_ramp_long_'+n),x,y0-64,flip=True)
   for yy in range(y0,720,64):paste(im,tile('terrain_stone_block_center'),x,yy)
 block(im,1088,256,3,8)
 # Bright opening is beyond the upper plateau, no ladder needed for the story route.
 sky=load(BG/'background_solid_sky.png');paste(im,sky,1088,0,192,256)
 paste(im,load(BG/'background_clouds.png'),1088,0,192,192)
 im=glow(im,(1190,210),(280,250),(211,235,255),60)
 gem(im,500,220);gem(im,50,360)
 actor(im,'sofia-0.png',700,640-(700-320)/2)
 free(im,540,640-(540-320)/2)
 return im

def roomE():
 im=Image.new('RGBA',(1280,720),(197,227,249,255))
 for x in range(-128,1280,512):paste(im,load(BG/'background_clouds.png'),x,0,512,512)
 for x in range(0,1280,512):paste(im,load(BG/'background_fade_hills.png'),x,116,512,512)
 for x in range(-100,1280,512):paste(im,load(BG/'background_color_hills.png'),x,160,512,512)
 roof(im,0,0,3,6);roof(im,192,0,2,4);roof(im,320,0,2,2)
 floor(im)
 # Small ruined columns, made with the same stone kit, not a giant painted temple.
 for x in [1056,1184]:
  for y in [448,512]:paste(im,tile('terrain_stone_vertical_middle'),x,y)
  paste(im,tile('terrain_stone_vertical_top'),x,384)
 actor(im,'sofia-0.png',500,576);free(im,360,576);actor(im,'plato.png',880,576)
 paste(im,load(PUB/'scroll.png'),980,516,40,54)
 return im

rooms=[('A','Entrada por el pozo','Caída desde arriba, linterna y una cámara inferior despejada.',roomA),('B','Sala de los prisioneros','Prisioneros de espaldas. Sombras visibles; el fuego está en C.',roomB),('C','Fuego y figuras','Se distingue el origen de las sombras. Zona de encuentro a la derecha.',roomC),('D','Camino del ascenso','Pendiente continua, techo próximo y luz al final. Se sube caminando.',roomD),('E','Salida a la luz','La misma piedra se abre al cielo, las colinas y el encuentro con Platón.',roomE)]
images=[]
for key,title,note,fn in rooms:
 im=fn().convert('RGB');im.save(OUT/(key+'.png'));images.append(im)
W=1920;cellw=912;cellh=588;top=150;board=Image.new('RGB',(W,top+cellh*3+36),'#152132');dr=ImageDraw.Draw(board)
dr.text((32,25),'PLATÓN · PROPUESTA VISUAL CON KENNEY',font=font(42,True),fill='#f3ead9')
dr.text((32,85),'Cinco habitaciones · mismo kit de piedra · lectura clara de la oscuridad hacia la luz',font=font(25),fill='#b7ccdc')
for k,((key,title,note,fn),im) in enumerate(zip(rooms,images)):
 x=32+(k%2)*944;y=top+(k//2)*cellh
 dr.text((x,y),key+' · '+title,font=font(30,True),fill='#f3ead9')
 board.paste(im.resize((912,513),Image.Resampling.LANCZOS),(x,y+43))
 dr.text((x,y+561),note,font=font(19),fill='#bdceda')
x=976;y=top+cellh*2;dr.text((x,y),'UN SOLO LENGUAJE VISUAL',font=font(28,True),fill='#f3ead9')
for k,(n,label) in enumerate([('terrain_stone_block_top','Suelo'),('terrain_stone_block_center','Roca'),('terrain_stone_ramp_long_a','Pendiente'),('terrain_stone_horizontal_middle','Repisa'),('gem_blue','Cristal'),('torch_on_a','Fuego')]):
 xx=x+(k%3)*280;yy=y+64+(k//3)*130;im=tile(n);board.paste(im,(xx,yy),im);dr.text((xx+76,yy+20),label,font=font(21),fill='#d4e1eb')
notes=['• Piezas reales de 64 px; sin ampliar las texturas.','• Fondo azul discreto, contornos de paso visibles.','• Nada de rocas flotantes ni decorado gigante.','• Peligros secundarios en A y D; ruta principal libre.','• Sofía, Platón y compañero conservan su arte.','• Maqueta estática: no modifica los niveles actuales.']
for k,line in enumerate(notes):dr.text((x,y+350+k*34),line,font=font(21),fill='#bdceda')
board.save(OUT/'propuesta-cinco-habitaciones.png')
(OUT/'fuentes.json').write_text(json.dumps({'kind':'static visual proposal composed from real assets; no new AI art','tile_size':64,'game_project_unchanged':hashlib.sha256(GAME.read_bytes()).hexdigest()==game_hash,'sources':list(manifest)},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(str(OUT/'propuesta-cinco-habitaciones.png'));print('Gameplay unchanged:',hashlib.sha256(GAME.read_bytes()).hexdigest()==game_hash)
